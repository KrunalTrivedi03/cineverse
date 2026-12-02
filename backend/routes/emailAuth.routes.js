const router = require("express").Router();
const rateLimit = require("express-rate-limit");
const { checkEmail, register, verifyEmailOTP, resendOTP } = require("../controllers/authController");

const limit = (max) => rateLimit({
  windowMs: 15 * 60_000,
  max,
  message: { message: "Too many attempts. Try again later." },
});

router.post("/check-email", limit(60), checkEmail);
router.post("/register", limit(15), register);
router.post("/verify-otp", limit(20), verifyEmailOTP);
router.post("/resend-otp", limit(15), resendOTP);

module.exports = router;
