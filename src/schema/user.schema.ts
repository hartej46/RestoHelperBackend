import { z } from "zod";

export const CreateUserSchema = z.object({
    name: z.string().trim().min(2, "Name must be at least 2 characters"),
    phone_no: z.string().regex(/^\+?[1-9]\d{1,14}$/, "Invalid phone number format"),
    email: z.string().email("Invalid email address").toLowerCase(),
    password: z.string().min(8, "Password must be at least 8 characters long"),
});

export const validateOtpSchema = z.object({
    email: z.string().email("Invalid email address").toLowerCase(),
    emailOtp: z.string().regex(/^\d{6}$/, "Email OTP must be exactly 6 digits"),
});

export const resetPasswordOtpSchema = z.object({
    email: z.string().trim().email("Invalid email address").toLowerCase(),
});

export const resetPasswordWhatsAppSchema = z
    .object({
        email: z.string().trim().email("Invalid email address").toLowerCase().optional(),
        phone_no: z
            .string()
            .trim()
            .regex(/^\+?[1-9]\d{1,14}$/, "Invalid phone number format")
            .optional(),
    })
    .refine((data) => data.email || data.phone_no, {
        message: "You must provide either an email or a phone number",
        path: ["email"],
    });

export const resetPasswordSchema = z.union([
    z.object({
        email: z.string().trim().email("Invalid email address").toLowerCase(),
        otp: z
            .string()
            .trim()
            .regex(/^\d{6}$/, "OTP must be exactly 6 digits"),
        password: z.string().min(8, "Password must be at least 8 characters long"),
    }),
    z.object({
        sessionId: z.string().trim().min(1, "Session id is required"),
        password: z.string().min(8, "Password must be at least 8 characters long"),
    }),
]);

export const validateLoginSchema = z
    .object({
        email: z.string().trim().email("Invalid email address").toLowerCase().optional(),
        phoneNumber: z
            .string()
            .trim()
            .regex(/^\+?[1-9]\d{1,14}$/, "Invalid phone number")
            .optional(),

        password: z.string().min(8, "Password must be at least 8 characters long"),
    })
    .refine((data) => data.email || data.phoneNumber, {
        message: "You must provide either an email or a phone number to log in",
        path: ["email"],
    });

export type requestBodyCreateUser = z.infer<typeof CreateUserSchema>;

export type requestBodyLogin = z.infer<typeof validateLoginSchema>;

export type requestBodyResetPasswordWhatsApp = z.infer<typeof resetPasswordWhatsAppSchema>;

export type requestBodyResetPassword = z.infer<typeof resetPasswordSchema>;
