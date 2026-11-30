
const Challenge = require("../models/Challenge.js");

const POINTS = {
  Easy: 10,
  Medium: 20,
  Hard: 30,
};

const createChallenge = async (req, res) => {
  try {
    const { title, description, category, difficulty } = req.body;

    if (!title || !description || !category) {
      return res.status(400).json({
        message: "Title, description and category are required",
      });
    }

    const challenge = await Challenge.create({
      title,
      description,
      category,
      difficulty: difficulty || "Easy",
      createdBy: req.userId,
    });

    res.status(201).json({
      message: "Challenge created successfully",
      challenge,
    });
  } catch (error) {
    console.error("Create challenge error:", error);
    res.status(500).json({ message: "Failed to create challenge" });
  }
};

const getChallenges = async (req, res) => {
  try {
    const challenges = await Challenge.find()
      .populate("createdBy", "name")
      .sort({ createdAt: -1 });

    res.json({ challenges });
  } catch (error) {
    console.error("Get challenges error:", error);
    res.status(500).json({ message: "Failed to fetch challenges" });
  }
};

const submitChallenge = async (req, res) => {
  try {
    const { answer } = req.body;

    if (!answer || !answer.trim()) {
      return res.status(400).json({ message: "Answer is required" });
    }

    const challenge = await Challenge.findById(req.params.id);

    if (!challenge) {
      return res.status(404).json({ message: "Challenge not found" });
    }

    const existing = challenge.participants.find(
      (participant) => participant.userId.toString() === req.userId
    );

    const points = POINTS[challenge.difficulty] || 10;

    if (existing) {
      existing.answer = answer.trim();
      existing.submittedAt = new Date();

      // Award points only if this is a legacy submission without a score.
      if (!existing.score) {
        existing.score = points;
      }
    } else {
      challenge.participants.push({
        userId: req.userId,
        answer: answer.trim(),
        score: points,
        submittedAt: new Date(),
      });
    }

    await challenge.save();

    res.json({
      message: "Answer submitted successfully",
      points: existing?.score || points,
    });
  } catch (error) {
    console.error("Submit challenge error:", error);
    res.status(500).json({ message: "Failed to submit answer" });
  }
};

const getLeaderboard = async (req, res) => {
  try {
    console.log(
  "CURRENT LOGGED-IN USER:",
  req.user.name,
  "ID:",
  req.userId
);
   const challenges = await Challenge.find().populate(
  "participants.userId",
  "name"
);

    const leaderboardMap = new Map();

    challenges.forEach((challenge) => {
      challenge.participants.forEach((participant) => {
        const user = participant.userId;

        if (!user || !user._id) return;

        const userId = String(user._id).trim();
        console.log("LEADERBOARD USER:", user.name, "ID:", userId);

        if (!leaderboardMap.has(userId)) {
          leaderboardMap.set(userId, {
            userId,
            name: user.name || "User",
            email: user.email,
            totalPoints: 0,
            challengesCompleted: 0,
          });
        }

        const entry = leaderboardMap.get(userId);

        entry.totalPoints += Number(participant.score) || 0;
        entry.challengesCompleted += 1;
      });
    });

    const leaderboard = Array.from(leaderboardMap.values())
      .sort((a, b) => b.totalPoints - a.totalPoints)
      .map((entry, index) => ({
        ...entry,
        rank: index + 1,
      }));

    res.json({ leaderboard });
  } catch (error) {
    console.error("Leaderboard error:", error);
    res.status(500).json({
      message: "Failed to fetch leaderboard",
    });
  }
};

module.exports = {
  createChallenge,
  getChallenges,
  submitChallenge,
  getLeaderboard,
};
