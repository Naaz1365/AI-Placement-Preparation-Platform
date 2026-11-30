const express = require("express");
const { protect, authorize } = require("../middleware/auth.js");
const User = require("../models/User.js");

const router = express.Router();

router.get("/users", protect, authorize("admin"), async (req, res) => {
  try {
    const users = await User.find()
      .select("name email role createdAt")
      .sort({ createdAt: -1 })
      .limit(100);

    res.json({
      count: users.length,
      users,
    });
  } catch (error) {
    console.error("ADMIN USERS ERROR:", error);
    res.status(500).json({ message: "Unable to fetch users" });
  }
});

module.exports = router;
