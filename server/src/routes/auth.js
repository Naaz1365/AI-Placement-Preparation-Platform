
const express = require("express");

const {
  register,
    login,
  logout,
  getMe,
} = require("../controllers/authcontroller.js");

const { protect } = require("../middleware/auth.js");
const {
  loginLimiter,
  registerLimiter,
} = require("../middleware/rateLimiter.js");

const {
  generateCsrfToken,
} = require("../middleware/csrf.js");

const router = express.Router();

router.get("/csrf-token", (req, res) => {
  const csrfToken = generateCsrfToken();

  res.cookie("csrfToken", csrfToken, {
    httpOnly: false,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    path: "/",
    maxAge: 60 * 60 * 1000,
  });

  res.json({ csrfToken });
});

router.post("/register", registerLimiter, register);
router.post("/login", loginLimiter, login);
router.post("/logout", logout);
router.get("/me", protect, getMe);

module.exports = router;
