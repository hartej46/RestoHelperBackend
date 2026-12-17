import { Request } from "express";
import rateLimit, { ipKeyGenerator, Store, IncrementResponse } from "express-rate-limit";
import redisClient from "../db/redis.ts";

interface RedisRateLimitStoreOptions {
    windowMs: number;
    prefix: string;
}

class RedisRateLimitStore implements Store {
    windowMs: number;
    prefix: string;
    localKeys = false;

    constructor(options: RedisRateLimitStoreOptions) {
        this.windowMs = options.windowMs;
        this.prefix = options.prefix;
    }

    private getKey(key: string): string {
        return `${this.prefix}:${key}`;
    }

    async increment(key: string): Promise<IncrementResponse> {
        const fullKey = this.getKey(key);
        const totalHits = await redisClient.incr(fullKey);

        if (totalHits === 1) {
            await redisClient.pExpire(fullKey, this.windowMs);
        }

        let ttlMs = await redisClient.pTTL(fullKey);
        if (ttlMs < 0) {
            await redisClient.pExpire(fullKey, this.windowMs);
            ttlMs = this.windowMs;
        }

        return {
            totalHits,
            resetTime: new Date(Date.now() + ttlMs),
        };
    }

    async decrement(key: string): Promise<void> {
        const fullKey = this.getKey(key);
        const current = await redisClient.get(fullKey);
        if (typeof current === "string" && parseInt(current, 10) > 0) {
            await redisClient.decr(fullKey);
        }
    }

    async resetKey(key: string): Promise<void> {
        await redisClient.del(this.getKey(key));
    }
}

interface LimiterConfig {
    windowMs: number;
    limit: number;
    prefix: string;
    message: string;
    keyGenerator?: (req: Request) => string;
    skip?: (req: Request) => boolean;
}

const createLimiter = (config: LimiterConfig) =>
    rateLimit({
        windowMs: config.windowMs,
        limit: config.limit,
        standardHeaders: "draft-8",
        legacyHeaders: false,
        passOnStoreError: true,
        store: new RedisRateLimitStore({
            windowMs: config.windowMs,
            prefix: config.prefix,
        }),
        keyGenerator: config.keyGenerator,
        skip: config.skip,
        handler: (_req, res) => {
            return res.status(429).json({
                success: false,
                message: config.message,
            });
        },
    });

const getClientIpKey = (req: Request): string => ipKeyGenerator(req.ip ?? "0.0.0.0");

const getIdentifierAndIpKey = (req: Request): string => {
    const ip = getClientIpKey(req);
    const body = (req.body ?? {}) as Record<string, unknown>;
    const rawIdentifier =
        typeof body.email === "string"
            ? body.email.trim().toLowerCase()
            : typeof body.phone_no === "string"
              ? body.phone_no.trim()
              : typeof body.sessionId === "string"
                ? body.sessionId.trim()
                : "";

    return rawIdentifier ? `${ip}:${rawIdentifier}` : ip;
};

export const apiRateLimiter = createLimiter({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    prefix: "rl:api",
    message: "Too many requests, please try again later",
    keyGenerator: getClientIpKey,
    skip: (req) => req.path.endsWith("/webhook/whatsapp"),
});

export const authRateLimiter = createLimiter({
    windowMs: 15 * 60 * 1000,
    limit: 15,
    prefix: "rl:auth",
    message: "Too many authentication attempts, please try again later",
    keyGenerator: getClientIpKey,
});

export const otpRequestRateLimiter = createLimiter({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    prefix: "rl:otp_req",
    message: "Too many OTP or verification requests, please try again after 15 minutes",
    keyGenerator: getIdentifierAndIpKey,
});

export const otpVerifyRateLimiter = createLimiter({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    prefix: "rl:otp_verify",
    message: "Too many verification attempts, please try again after 15 minutes",
    keyGenerator: getIdentifierAndIpKey,
});
