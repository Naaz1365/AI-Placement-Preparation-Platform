const express = require("express");
const {
  startInterview,
  submitAnswer,
  skipQuestion,
  getInterviews,
  getInterview,
} = require("../controllers/interviewcontroller.js");
const { protect } = require("../middleware/auth.js");

const router = express.Router();

router.use(protect);

router.post("/start", startInterview);
router.post("/submit-answer", submitAnswer);
router.post("/skip", skipQuestion);
router.get("/", getInterviews);
router.get("/:id", getInterview);

module.exports = router;
