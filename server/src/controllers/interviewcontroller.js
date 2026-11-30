
const Groq = require("groq-sdk");
const Interview = require("../models/Interview.js");

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

const TOTAL_QUESTIONS = 3;
const difficultyLevels = ["Easy", "Medium", "Hard"];

function getNextDifficulty(current, score) {
  const index = difficultyLevels.indexOf(current);

  if (score >= 80) {
    return difficultyLevels[Math.min(index + 1, 2)];
  }

  if (score < 50) {
    return difficultyLevels[Math.max(index - 1, 0)];
  }

  return current;
}

function normalizeText(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function getWords(text) {
  const stopWords = new Set([
    "the", "and", "for", "are", "was", "were",
    "what", "how", "why", "when", "where",
    "you", "your", "with", "from", "that",
    "this", "can", "could", "would", "should",
    "does", "did", "have", "has", "had",
    "explain", "describe", "tell", "about",
  ]);

  return new Set(
    String(text || "")
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((word) => word.length > 2 && !stopWords.has(word))
  );
}

function getSimilarity(first, second) {
  const a = getWords(first);
  const b = getWords(second);

  if (!a.size || !b.size) return 0;

  const intersection = [...a].filter((word) => b.has(word)).length;
  const union = new Set([...a, ...b]).size;

  return intersection / union;
}

function isDuplicateQuestion(question, history = []) {
  const normalized = normalizeText(question);

  return history.some((previous) => {
    const previousNormalized = normalizeText(previous);

    if (normalized === previousNormalized) return true;

    const currentWords = getWords(question);
    const previousWords = getWords(previous);

    // Similarity check for sufficiently detailed questions.
    if (currentWords.size >= 5 && previousWords.size >= 5) {
      return getSimilarity(question, previous) >= 0.75;
    }

    return false;
  });
}

function isRepeatedAnswer(answer, evaluations = []) {
  const normalized = normalizeText(answer);
  const answerWords = getWords(answer);

  return evaluations.some((item) => {
    if (!item.answer) return false;

    if (normalizeText(item.answer) === normalized) return true;

    const previousWords = getWords(item.answer);

    if (answerWords.size >= 6 && previousWords.size >= 6) {
      return getSimilarity(answer, item.answer) >= 0.9;
    }

    return false;
  });
}

function parseEvaluation(raw) {
  try {
    const cleaned = raw.replace(/```json|```/gi, "").trim();
    const match = cleaned.match(/\{[\s\S]*\}/);

    if (!match) throw new Error("JSON not found");

    const parsed = JSON.parse(match[0]);

    return {
      score: Math.max(0, Math.min(100, Number(parsed.score) || 0)),
      feedback: String(
        parsed.feedback || "Keep practising your technical explanations."
      ),
      weakTopics: Array.isArray(parsed.weakTopics)
        ? parsed.weakTopics.map(String).slice(0, 5)
        : [],
    };
  } catch {
    return {
      score: 50,
      feedback: raw || "Your answer was received. Continue practising.",
      weakTopics: [],
    };
  }
}

function createProgressReport(interview) {
  const evaluations = interview.evaluations || [];

  const skippedCount = evaluations.filter(
    (item) => item.skipped
  ).length;

  const repeatedCount = evaluations.filter(
    (item) => item.answerRepeated
  ).length;

  const answered = evaluations.filter(
    (item) => !item.skipped
  );

  const strengths = [
    ...new Set(
      answered
        .filter((item) => item.score >= 75)
        .map((item) => item.topic || interview.domain)
    ),
  ];

  return {
    domain: interview.domain,
    totalQuestions: evaluations.length,
    answeredQuestions: answered.length,
    skippedQuestions: skippedCount,
    repeatedAnswers: repeatedCount,
    averageScore: interview.score,
    currentDifficulty: interview.currentDifficulty,
    strengths,
    weakTopics: interview.weakTopics || [],

    evaluations: evaluations.map((item) => ({
      question: item.question,
      score: item.score,
      feedback: item.feedback,
      difficulty: item.difficulty,
      skipped: item.skipped,
      answerRepeated: item.answerRepeated,
    })),

    difficultyProgression: (interview.difficultyHistory || []).map(
      (item) => ({
        questionNumber: item.questionNumber,
        question: item.question,
        score: item.score,
        previousDifficulty: item.previousDifficulty,
        nextDifficulty: item.nextDifficulty,
        reason: item.reason,
        skipped: item.skipped,
        timestamp: item.timestamp,
      })
    ),
  };
}

async function generateUniqueQuestion({
  domain,
  difficulty,
  questionHistory = [],
  previousAnswer = "",
  previousQuestion = "",
  score = 0,
  weakTopics = [],
  evaluations = [],
}) {
  const history = questionHistory || [];

  const recentContext = (evaluations || [])
    .slice(-4)
    .map((item, index) => ({
      question: item.question,
      answer: item.answer,
      score: item.score,
      feedback: item.feedback,
      difficulty: item.difficulty,
      skipped: item.skipped,
    }));

  for (let attempt = 0; attempt < 4; attempt++) {
    const response = await groq.chat.completions.create({
      model: "openai/gpt-oss-120b",
      messages: [
        {
          role: "system",
          content: `You are a senior ${domain} technical interviewer.

Generate exactly ONE interview question at ${difficulty} difficulty.

Rules:
1. Never repeat or rephrase any previously asked question.
2. Maintain context from the candidate's previous answers.
3. Make the next question relevant to the candidate's previous answer.
4. If the candidate showed weakness, test that weak concept.
5. If the candidate answered correctly, ask a deeper follow-up question.
6. Ask only one clear and concise question.
7. Do not include an answer, explanation, heading or numbering.
8. Return only the question.`,
        },
        {
          role: "user",
          content: `Domain: ${domain}
Required difficulty: ${difficulty}

Previous question: ${previousQuestion}

Previous answer: ${previousAnswer}

Previous score: ${score}

Weak topics: ${weakTopics.join(", ") || "None"}

Interview context:
${JSON.stringify(recentContext)}

All previously asked questions:
${JSON.stringify(history)}

Generate a context-aware question that is not a duplicate.`,
        },
      ],
      temperature: 0.7,
      max_tokens: 200,
    });

    const question =
      response.choices?.[0]?.message?.content?.trim();

    if (
      question &&
      !isDuplicateQuestion(question, history)
    ) {
      return question;
    }
  }

  const fallbacks = [
    `Explain how you would apply ${domain} concepts to solve a real-world problem.`,
    `Describe a challenging ${domain} scenario and explain your approach to solving it.`,
    `What best practices would you follow when developing a ${domain} solution?`,
    `How would you test and improve the reliability of a ${domain} application?`,
    `Explain how you would troubleshoot a complex issue in ${domain}.`,
  ];

  const uniqueFallback = fallbacks.find(
    (question) => !isDuplicateQuestion(question, history)
  );

  if (uniqueFallback) return uniqueFallback;

  // Last-resort unique question for a very short interview.
  return `For question ${history.length + 1}, explain a different practical concept in ${domain} and give an example.`;
}

function calculateDuration(interview) {
  return Math.max(
    1,
    Math.round((Date.now() - interview.createdAt.getTime()) / 60000)
  );
}

function addDifficultyHistory(
  interview,
  question,
  score,
  previousDifficulty,
  nextDifficulty,
  reason,
  skipped = false
) {
  if (!interview.difficultyHistory) {
    interview.difficultyHistory = [];
  }

  interview.difficultyHistory.push({
    questionNumber: interview.evaluations.length,
    question,
    score,
    previousDifficulty,
    nextDifficulty,
    reason,
    skipped,
    timestamp: new Date(),
  });
}

const startInterview = async (req, res) => {
  try {
    const { domain } = req.body;

    if (!domain) {
      return res.status(400).json({
        message: "Domain is required",
      });
    }

    const firstQuestion = await generateUniqueQuestion({
      domain,
      difficulty: "Easy",
      questionHistory: [],
    });

    const interview = await Interview.create({
      userId: req.userId,
      domain,
      currentDifficulty: "Easy",
      questionHistory: [firstQuestion],
      messages: [{ role: "ai", content: firstQuestion }],
      difficultyHistory: [],
    });

    return res.status(201).json({
      sessionId: interview._id,
      question: firstQuestion,
      difficulty: "Easy",
    });
  } catch (err) {
    console.error("startInterview error:", err);

    return res.status(500).json({
      message: "Failed to start interview",
      error: err.message,
    });
  }
};

const submitAnswer = async (req, res) => {
  try {
    const { sessionId, answer } = req.body;

    if (
      !sessionId ||
      typeof answer !== "string" ||
      !answer.trim()
    ) {
      return res.status(400).json({
        message: "Missing required fields",
      });
    }

    const interview = await Interview.findOne({
      _id: sessionId,
      userId: req.userId,
    });

    if (!interview) {
      return res.status(404).json({
        message: "Session not found",
      });
    }

    if (interview.isComplete) {
      return res.status(400).json({
        message: "Interview is already completed",
      });
    }

    const question =
      interview.questionHistory[
        interview.questionHistory.length - 1
      ] || "";

    const answerDifficulty =
      interview.currentDifficulty || "Easy";

    const answerRepeated = isRepeatedAnswer(
      answer,
      interview.evaluations || []
    );

    const evaluationResponse = await groq.chat.completions.create({
      model: "openai/gpt-oss-120b",
      messages: [
        {
          role: "system",
          content: `You are an expert ${interview.domain} technical interview evaluator.

Evaluate technical correctness, clarity, depth and problem-solving.
Consider the question's difficulty.
Give a fair score from 0 to 100.
Identify weak topics.

Return ONLY valid JSON:
{"score":75,"feedback":"Your feedback here","weakTopics":["topic 1"]}`,
        },
        {
          role: "user",
          content: `Question: ${question}

Candidate answer: ${answer}

Previous interview context:
${JSON.stringify(
  (interview.evaluations || []).slice(-3).map((item) => ({
    question: item.question,
    answer: item.answer,
    score: item.score,
  }))
)}`,
        },
      ],
      temperature: 0.3,
      max_tokens: 300,
    });

    const rawEvaluation =
      evaluationResponse.choices?.[0]?.message?.content || "";

    const evaluation = parseEvaluation(rawEvaluation);

    if (answerRepeated) {
      evaluation.score = Math.min(evaluation.score, 30);

      evaluation.feedback =
        "Warning: This answer repeats a previous response. Try giving a different and more detailed answer. " +
        evaluation.feedback;
    }

    interview.messages.push(
      { role: "user", content: answer },
      { role: "ai", content: evaluation.feedback }
    );

    interview.evaluations.push({
      question,
      answer,
      score: evaluation.score,
      feedback: evaluation.feedback,
      difficulty: answerDifficulty,
      topic: evaluation.weakTopics[0] || interview.domain,
      skipped: false,
      answerRepeated,
    });

    interview.questionsAnswered = interview.evaluations.length;

    interview.weakTopics = [
      ...new Set([
        ...(interview.weakTopics || []),
        ...evaluation.weakTopics,
      ]),
    ];

    const nextDifficulty = getNextDifficulty(
      answerDifficulty,
      evaluation.score
    );

    const reason = answerRepeated
      ? "Repeated answer: score capped and difficulty adjusted."
      : evaluation.score >= 80
        ? "Strong answer: difficulty increased where possible."
        : evaluation.score < 50
          ? "Weak answer: difficulty decreased where possible."
          : "Average answer: difficulty maintained.";

    addDifficultyHistory(
      interview,
      question,
      evaluation.score,
      answerDifficulty,
      nextDifficulty,
      reason,
      false
    );

    interview.currentDifficulty = nextDifficulty;

    const isComplete =
      interview.questionsAnswered >= TOTAL_QUESTIONS;

    if (isComplete) {
      const scores = interview.evaluations.map(
        (item) => item.score
      );

      interview.score = Math.round(
        scores.reduce((total, value) => total + value, 0) /
          scores.length
      );

      interview.isComplete = true;
      interview.feedback = evaluation.feedback;
      interview.duration = calculateDuration(interview);

      const progressReport = createProgressReport(interview);

      await interview.save();

      return res.json({
        feedback: evaluation.feedback,
        answerScore: evaluation.score,
        score: interview.score,
        isComplete: true,
        questionsAnswered: interview.questionsAnswered,
        answerRepeated,
        progressReport,
      });
    }

    const nextQuestion = await generateUniqueQuestion({
      domain: interview.domain,
      difficulty: nextDifficulty,
      questionHistory: interview.questionHistory,
      previousQuestion: question,
      previousAnswer: answer,
      score: evaluation.score,
      weakTopics: interview.weakTopics,
      evaluations: interview.evaluations,
    });

    interview.questionHistory.push(nextQuestion);

    interview.messages.push({
      role: "ai",
      content: nextQuestion,
    });

    await interview.save();

    return res.json({
      feedback: evaluation.feedback,
      answerScore: evaluation.score,
      answerRepeated,
      nextQuestion,
      difficulty: nextDifficulty,
      isComplete: false,
      questionsAnswered: interview.questionsAnswered,
    });
  } catch (err) {
    console.error("submitAnswer error:", err);

    return res.status(500).json({
      message: "Internal server error",
      error: err.message,
    });
  }
};

const skipQuestion = async (req, res) => {
  try {
    const { sessionId } = req.body;

    if (!sessionId) {
      return res.status(400).json({
        message: "Session ID is required",
      });
    }

    const interview = await Interview.findOne({
      _id: sessionId,
      userId: req.userId,
    });

    if (!interview) {
      return res.status(404).json({
        message: "Session not found",
      });
    }

    if (interview.isComplete) {
      return res.status(400).json({
        message: "Interview is already completed",
      });
    }

    const question =
      interview.questionHistory[
        interview.questionHistory.length - 1
      ] || "";

    const difficulty = interview.currentDifficulty || "Easy";

    interview.evaluations.push({
      question,
      answer: "",
      score: 0,
      feedback: "Question skipped by candidate.",
      difficulty,
      topic: interview.domain,
      skipped: true,
      answerRepeated: false,
    });

    interview.messages.push({
      role: "user",
      content: "[Question skipped]",
    });

    interview.questionsAnswered = interview.evaluations.length;

    // A skipped question does not increase or decrease difficulty.
    addDifficultyHistory(
      interview,
      question,
      0,
      difficulty,
      difficulty,
      "Question skipped: difficulty maintained.",
      true
    );

    const isComplete =
      interview.questionsAnswered >= TOTAL_QUESTIONS;

    if (isComplete) {
      const scores = interview.evaluations.map(
        (item) => item.score
      );

      interview.score = Math.round(
        scores.reduce((total, value) => total + value, 0) /
          scores.length
      );

      interview.isComplete = true;
      interview.feedback =
        "Interview completed. Skipped questions were counted.";

      interview.duration = calculateDuration(interview);

      const progressReport = createProgressReport(interview);

      await interview.save();

      return res.json({
        isComplete: true,
        score: interview.score,
        questionsAnswered: interview.questionsAnswered,
        skipped: true,
        progressReport,
      });
    }

    const nextQuestion = await generateUniqueQuestion({
      domain: interview.domain,
      difficulty,
      questionHistory: interview.questionHistory,
      previousQuestion: question,
      weakTopics: interview.weakTopics || [],
      evaluations: interview.evaluations,
    });

    interview.questionHistory.push(nextQuestion);

    interview.messages.push({
      role: "ai",
      content: nextQuestion,
    });

    await interview.save();

    return res.json({
      isComplete: false,
      skipped: true,
      questionsAnswered: interview.questionsAnswered,
      nextQuestion,
      difficulty,
      feedback: "Question skipped. Let's move to the next question.",
    });
  } catch (err) {
    console.error("skipQuestion error:", err);

    return res.status(500).json({
      message: "Failed to skip question",
      error: err.message,
    });
  }
};

const getInterviews = async (req, res) => {
  try {
    const interviews = await Interview.find({
      userId: req.userId,
      isComplete: true,
    })
      .select("domain score duration questionsAnswered createdAt")
      .sort({ createdAt: -1 });

    const mapped = interviews.map((i) => ({
      id: i._id,
      topic: i.domain,
      score: i.score,
      duration: i.duration,
      date: i.createdAt,
    }));

    return res.json({ interviews: mapped });
  } catch (err) {
    return res.status(500).json({
      message: "Failed to fetch interviews",
      error: err.message,
    });
  }
};

const getInterview = async (req, res) => {
  try {
    const interview = await Interview.findOne({
      _id: req.params.id,
      userId: req.userId,
    });

    if (!interview) {
      return res.status(404).json({
        message: "Interview not found",
      });
    }

    return res.json({ interview });
  } catch (err) {
    return res.status(500).json({
      message: "Server error",
      error: err.message,
    });
  }
};

module.exports = {
  startInterview,
  submitAnswer,
  skipQuestion,
  getInterviews,
  getInterview,
};
