
const mongoose = require("mongoose");

const MessageSchema = new mongoose.Schema({
  role: {
    type: String,
    enum: ["ai", "user"],
    required: true,
  },
  content: {
    type: String,
    required: true,
  },
  timestamp: {
    type: Date,
    default: Date.now,
  },
});

const EvaluationSchema = new mongoose.Schema({
  question: String,
  answer: String,
  score: {
    type: Number,
    min: 0,
    max: 100,
    default: 0,
  },
  feedback: String,
  difficulty: {
    type: String,
    enum: ["Easy", "Medium", "Hard"],
    default: "Medium",
  },
  topic: String,
  skipped: {
    type: Boolean,
    default: false,
  },
  answerRepeated: {
    type: Boolean,
    default: false,
  },
});

const DifficultyHistorySchema = new mongoose.Schema({
  questionNumber: {
    type: Number,
    default: 0,
  },
  question: String,
  score: {
    type: Number,
    min: 0,
    max: 100,
    default: 0,
  },
  previousDifficulty: {
    type: String,
    enum: ["Easy", "Medium", "Hard"],
  },
  nextDifficulty: {
    type: String,
    enum: ["Easy", "Medium", "Hard"],
  },
  reason: String,
  skipped: {
    type: Boolean,
    default: false,
  },
  timestamp: {
    type: Date,
    default: Date.now,
  },
});

const InterviewSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  domain: {
    type: String,
    required: true,
  },
  score: {
    type: Number,
    default: 0,
  },
  duration: {
    type: Number,
    default: 0,
  },
  questionsAnswered: {
    type: Number,
    default: 0,
  },
  currentDifficulty: {
    type: String,
    enum: ["Easy", "Medium", "Hard"],
    default: "Medium",
  },
  evaluations: {
    type: [EvaluationSchema],
    default: [],
  },
  difficultyHistory: {
    type: [DifficultyHistorySchema],
    default: [],
  },
  questionHistory: {
    type: [String],
    default: [],
  },
  weakTopics: {
    type: [String],
    default: [],
  },
  messages: {
    type: [MessageSchema],
    default: [],
  },
  feedback: {
    type: String,
    default: "",
  },
  isComplete: {
    type: Boolean,
    default: false,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model("Interview", InterviewSchema);
