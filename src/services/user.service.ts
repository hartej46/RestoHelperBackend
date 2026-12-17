import { Request, Response } from "express";
import AppError from "../utils/error.ts";
import { JwtTokenPayload, User } from "../models/User.model.ts";
import { verifyAccessToken, verifyRefreshToken } from "../utils/token.ts";
import { csrfTokenOptions, refreshTokenOption } from "../constant.ts";
import redisClient from "../db/redis.ts";
import { getPhoneVerificationKey } from "../utils/angelos.ts";

export type WhatsAppVerificationType = "SIGNUP" | "PHONE_UPDATE" | "PASSWORD_RESET";

export interface WhatsAppVerificationRecord {
    type?: WhatsAppVerificationType;
    status: "PENDING" | "VERIFIED";
    sessionId?: string;
    userId?: string;
    email?: string;
    phone_no: string;
}

export const getSessionIdFromRequest = (req: Request) => {
    const accessToken = req.headers.authorization?.startsWith("Bearer ")
        ? req.headers.authorization.split(" ")[1]
        : undefined;

    try {
        const payload = verifyAccessToken(accessToken ?? "") as JwtTokenPayload;
        if (payload.sessionId) return payload.sessionId;
    } catch (error: unknown) {
        const refreshToken = req.cookies?.refreshToken;

        try {
            const payload = verifyRefreshToken(refreshToken ?? "") as JwtTokenPayload;
            if (payload.sessionId) return payload.sessionId;
        } catch (refreshError: unknown) {
            throw new AppError("Authentication is required", 401);
        }
    }

    throw new AppError("Authentication is required", 401);
};

export const clearAuthenticationCookies = (res: Response) => {
    res.clearCookie("csrfToken", csrfTokenOptions);
    res.clearCookie("refreshToken", refreshTokenOption);
};

export const getAuthenticatedUser = (req: Request) => {
    const user = (req as typeof req & { user?: User }).user;
    if (!user) throw new AppError("Authentication is required", 401);
    return user;
};

interface OtpCacheRecord {
    attempts?: number;
    [key: string]: unknown;
}

/**
 * Verifies an OTP stored as JSON in Redis while enforcing a maximum failed-attempt limit.
 * Throws a uniform 401 for missing or mismatched OTPs to avoid leaking state.
 */
export const verifyOtpWithAttemptLimit = async <T extends OtpCacheRecord>(
    redisKey: string,
    submittedOtp: string,
    otpField: keyof T,
    maxAttempts = 5
): Promise<T> => {
    const raw = await redisClient.get(redisKey);
    if (typeof raw !== "string" || !raw.trim()) {
        throw new AppError("Invalid or expired OTP", 401);
    }

    let record: T;
    try {
        record = JSON.parse(raw) as T;
    } catch {
        throw new AppError("Corrupted data encountered in cache", 500);
    }

    const attempts = typeof record.attempts === "number" ? record.attempts : 0;
    if (attempts >= maxAttempts) {
        await redisClient.del(redisKey);
        throw new AppError("Too many failed OTP attempts. Please request a new OTP.", 429);
    }

    const expectedOtp = record[otpField];
    if (expectedOtp === undefined || String(submittedOtp) !== String(expectedOtp)) {
        const nextAttempts = attempts + 1;
        if (nextAttempts >= maxAttempts) {
            await redisClient.del(redisKey);
            throw new AppError("Too many failed OTP attempts. Please request a new OTP.", 429);
        }

        const remainingTtl = await redisClient.ttl(redisKey);
        const ttlToUse = remainingTtl > 0 ? remainingTtl : 300;
        await redisClient.set(redisKey, JSON.stringify({ ...record, attempts: nextAttempts }), {
            EX: ttlToUse,
        });
        throw new AppError("Invalid or expired OTP", 401);
    }

    return record;
};

/**
 * Streams real-time WhatsApp QR verification status updates over SSE.
 */
export const streamWhatsAppVerificationEvents = async (
    req: Request,
    res: Response,
    expectedType: WhatsAppVerificationType
) => {
    const sessionId = typeof req.query.sessionId === "string" ? req.query.sessionId.trim() : "";
    if (!sessionId) throw new AppError("Session id is required", 400);

    const key = getPhoneVerificationKey(sessionId);
    const verification = await redisClient.get(key);

    if (typeof verification !== "string" || !verification) {
        throw new AppError("Verification session not found", 404);
    }

    const verificationData = JSON.parse(verification) as WhatsAppVerificationRecord;
    if (verificationData.type !== expectedType || verificationData.sessionId !== sessionId) {
        throw new AppError("Verification session not found", 404);
    }

    res.status(200);
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders();

    let closed = false;
    let interval: NodeJS.Timeout | undefined;
    const closeStream = () => {
        if (closed) return;
        closed = true;
        if (interval) clearInterval(interval);
        res.end();
    };

    const sendStatus = async () => {
        if (closed) return;

        const currentValue = await redisClient.get(key);
        if (typeof currentValue !== "string" || !currentValue) {
            res.write(
                `event: expired\ndata: ${JSON.stringify({ success: false, status: "EXPIRED" })}\n\n`
            );
            closeStream();
            return;
        }

        const currentData = JSON.parse(currentValue) as WhatsAppVerificationRecord;
        if (currentData.status === "VERIFIED") {
            res.write(
                `event: verified\ndata: ${JSON.stringify({
                    success: true,
                    status: "VERIFIED",
                    userId: currentData.userId,
                    sessionId,
                })}\n\n`
            );
            closeStream();
            return;
        }

        res.write(
            `event: pending\ndata: ${JSON.stringify({ success: true, status: "PENDING" })}\n\n`
        );
    };

    req.on("close", closeStream);
    await sendStatus();
    if (!closed) {
        interval = setInterval(() => {
            sendStatus().catch(() => closeStream());
        }, 1000);
    }
};
