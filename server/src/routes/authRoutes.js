import { Router } from 'express';
import {
  deleteCurrentUser,
  getCurrentUser,
  patchCurrentUser,
  postChangePassword,
  postLogin,
  postRegister,
  postRequestLoginOtp,
  postRequestPasswordReset,
  postResetPassword,
  postVerifyLoginOtp,
  postVerifyRegistration,
} from '../controllers/authController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import {
  otpRequestRateLimiter,
  otpVerifyRateLimiter,
} from '../middleware/securityMiddleware.js';

const router = Router();

// Registration is a two-step flow: request a code, then verify it.
router.post('/register', otpRequestRateLimiter, postRegister);
router.post('/register/verify', otpVerifyRateLimiter, postVerifyRegistration);

router.post('/login', postLogin);
router.post('/login/otp-request', otpRequestRateLimiter, postRequestLoginOtp);
router.post('/login/otp-verify', otpVerifyRateLimiter, postVerifyLoginOtp);

// Password reset is a two-step flow: request a code, then set a new password.
router.post('/password-reset/request', otpRequestRateLimiter, postRequestPasswordReset);
router.post('/password-reset/verify', otpVerifyRateLimiter, postResetPassword);

router.get('/me', requireAuth, getCurrentUser);
router.patch('/me', requireAuth, patchCurrentUser);
router.post('/me/password', requireAuth, postChangePassword);
router.delete('/me', requireAuth, deleteCurrentUser);

export default router;
