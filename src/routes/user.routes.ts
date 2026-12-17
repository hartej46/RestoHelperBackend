import { Router } from "express";
import {
    deleteUserAccount,
    getCurrentUser,
    loginUser,
    logoutAllUsers,
    logoutUser,
    newUserSignUp,
    resetPassword,
    resetPasswordOtp,
    requestPasswordResetWhatsApp,
    getPasswordResetWhatsAppEvents,
    getPasswordResetWhatsAppStatus,
    getUserSessions,
    revokeUserSession,
    updateUserEmail,
    updateUserPhoneNumber,
    validateEmailOtp,
    verifyWhatsAppWebhook,
    verifyWhatsAppWebhookHandshake,
    getPhoneVerificationStatus,
    getSignupPhoneVerificationEvents,
} from "../controllers/user.controller.ts";
import { authentication } from "../middlewares/auth.middleware.ts";
import { validateNewUser } from "../middlewares/validateBody.ts";
import {
    authRateLimiter,
    otpRequestRateLimiter,
    otpVerifyRateLimiter,
} from "../middlewares/rateLimiter.middleware.ts";

const userRouter = Router();

userRouter.post("/signup", authRateLimiter, validateNewUser, newUserSignUp);
userRouter.post("/verify-otp", otpVerifyRateLimiter, validateEmailOtp);
userRouter.post("/login", authRateLimiter, loginUser);
userRouter.post("/reset-password/otp", otpRequestRateLimiter, resetPasswordOtp);
userRouter.post("/reset-password/whatsapp", otpRequestRateLimiter, requestPasswordResetWhatsApp);
userRouter.get("/reset-password/whatsapp/events", getPasswordResetWhatsAppEvents);
userRouter.get("/reset-password/whatsapp/status", getPasswordResetWhatsAppStatus);
userRouter.post("/reset-password", otpVerifyRateLimiter, resetPassword);
userRouter.get("/webhook/whatsapp", verifyWhatsAppWebhookHandshake);
userRouter.post("/webhook/whatsapp", verifyWhatsAppWebhook);
userRouter.get("/me", authentication, getCurrentUser);
userRouter.post("/logout", authentication, logoutUser);
userRouter.post("/logout-all", authentication, logoutAllUsers);
userRouter.delete("/me", authentication, deleteUserAccount);
userRouter.get("/sessions", authentication, getUserSessions);
userRouter.delete("/sessions/:sessionId", authentication, revokeUserSession);
userRouter.patch("/phone-number", authentication, updateUserPhoneNumber);
userRouter.get("/phone-number/verification", authentication, getPhoneVerificationStatus);
userRouter.get("/signup/phone-verification/events", getSignupPhoneVerificationEvents);
userRouter.patch("/email", authentication, updateUserEmail);

export default userRouter;
