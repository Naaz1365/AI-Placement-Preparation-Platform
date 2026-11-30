
const crypto = require("crypto");

const getSecret = () => {
  const secret = process.env.JWT_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error("Invalid JWT_SECRET configuration");
  }

  return secret;
};

const generateCsrfToken = () => {
  const nonce = crypto.randomBytes(32).toString("hex");

  const signature = crypto
    .createHmac("sha256", getSecret())
    .update(nonce)
    .digest("hex");

  return `${nonce}.${signature}`;
};

const verifyCsrf = (req, res, next) => {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) {
    return next();
  }

  try {
    const cookieToken = req.cookies?.csrfToken;
    const headerToken = req.headers["x-csrf-token"];

    if (
      typeof cookieToken !== "string" ||
      typeof headerToken !== "string" ||
      cookieToken !== headerToken
    ) {
      return res.status(403).json({
        message: "CSRF validation failed",
      });
    }

    const parts = cookieToken.split(".");

    if (parts.length !== 2) {
      return res.status(403).json({
        message: "Invalid CSRF token",
      });
    }

    const [nonce, signature] = parts;

    const expectedSignature = crypto
      .createHmac("sha256", getSecret())
      .update(nonce)
      .digest("hex");

    const actual = Buffer.from(signature, "hex");
    const expected = Buffer.from(expectedSignature, "hex");

    if (
      actual.length !== expected.length ||
      !crypto.timingSafeEqual(actual, expected)
    ) {
      return res.status(403).json({
        message: "Invalid CSRF token",
      });
    }

    next();
  } catch (error) {
    console.error("CSRF validation error:", error.message);

    res.status(403).json({
      message: "CSRF validation failed",
    });
  }
};

module.exports = {
  generateCsrfToken,
  verifyCsrf,
};
