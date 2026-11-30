const mongoose = require("mongoose");

const RecruiterSessionSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  role: {
    type: String,
    required: true,
  },
  companyType: {
    type: String,
    required: true,
  },
  messages: [
    {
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
    },
  ],
  score: {
    type: Number,
    default: 0,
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

module.exports = mongoose.model("RecruiterSession", RecruiterSessionSchema);
