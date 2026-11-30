const express = require("express");
const {
  startRecruiterSession,
  submitRecruiterAnswer,
} = require("../controllers/recruitercontroller.js");
const { protect } = require("../middleware/auth.js");

const router = express.Router();

router.use(protect);

router.post("/start", startRecruiterSession);
router.post("/answer", submitRecruiterAnswer);

module.exports = router;
