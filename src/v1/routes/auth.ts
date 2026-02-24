import express from "express";
import * as authController from "../controllers/auth.controller"
import {authorizeUser} from "../middleware";
import {rateLimit} from "express-rate-limit";

const router = express.Router();

/*
 Auth Routes
*/
router.post('/login', authController.login);
router.post('/register', authController.register);
router.post('/forgot-password', authController.forgotPassword);
router.post('/verify-email', authController.verifyEmailLink);
router.post('/request-email-verification', authController.verifyEmail);
router.post('/verify-otp', authController.verifyOTP);
router.post('/reset-password', authController.resetPassword);
router.post('/resend-otp', rateLimit({
    windowMs: 25 * 1000, // 25 Seconds
    limit: 1, // Limit each IP to 1 requests per `window` (here, per 25 seconds).
    standardHeaders: 'draft-7', // draft-6: `RateLimit-*` headers; draft-7: combined `RateLimit` header
    legacyHeaders: false, // Disable the `X-RateLimit-*` headers.
}), authController.resendOTP);
router.get('/logout', authorizeUser, authController.logout);

export const authRoutes = router;