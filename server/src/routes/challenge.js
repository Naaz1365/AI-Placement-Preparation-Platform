const express = require("express");

const {
  createChallenge,
  getChallenges,
  submitChallenge,
  getLeaderboard,
} = require("../controllers/challengecontroller.js");

const { protect } = require("../middleware/auth.js");

const router = express.Router();

router.use(protect);

router.get("/leaderboard", getLeaderboard);
router.post("/", createChallenge);
router.get("/", getChallenges);
router.post("/:id/submit", submitChallenge);

module.exports = router;