const Groq = require("groq-sdk");
const RecruiterSession = require("../models/Recruiter.js");

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

const startRecruiterSession = async (req, res) => {
  try {
    const { role, companyType } = req.body;

    if (!role || !companyType) {
      return res.status(400).json({
        message: "Job role and company type are required",
      });
    }

    const completion = await groq.chat.completions.create({
      model: "openai/gpt-oss-120b",
      messages: [
        {
          role: "system",
          content: `You are a professional HR recruiter interviewing a candidate for ${role} at a ${companyType} company. Ask one relevant professional interview question at a time. Start with a suitable opening interview question. Return only the question.`,
        },
        {
          role: "user",
          content: "Start the recruiter interview.",
        },
      ],
      temperature: 0.7,
      max_tokens: 150,
    });

    const question =
      completion.choices[0].message.content.trim();

    const session = await RecruiterSession.create({
      userId: req.userId,
      role,
      companyType,
      messages: [{ role: "ai", content: question }],
    });

    res.status(201).json({
      sessionId: session._id,
      question,
    });
  } catch (error) {
    console.error("Recruiter start error:", error);
    res.status(500).json({
      message: "Failed to start recruiter interview",
    });
  }
};

const submitRecruiterAnswer = async (req, res) => {
  try {
    const { sessionId, answer } = req.body;

    if (!sessionId || !answer || !answer.trim()) {
      return res.status(400).json({
        message: "Session ID and answer are required",
      });
    }

    const session = await RecruiterSession.findOne({
      _id: sessionId,
      userId: req.userId,
      isComplete: false,
    });

    if (!session) {
      return res.status(404).json({
        message: "Active recruiter session not found",
      });
    }

    session.messages.push({
      role: "user",
      content: answer,
    });

    const completion = await groq.chat.completions.create({
      model: "openai/gpt-oss-120b",
      messages: [
        {
          role: "system",
          content: `You are an experienced HR recruiter interviewing for ${session.role} at a ${session.companyType} company. Evaluate the candidate's latest answer for clarity, relevance, professionalism and communication. Give brief constructive feedback, then ask exactly one relevant next interview question. If the conversation has reached 5 candidate answers, instead provide final feedback and a score out of 100. Return valid JSON with keys: feedback, nextQuestion, isComplete, score. nextQuestion must be an empty string when complete. score must be a number from 0 to 100 when complete, otherwise 0.`,
        },
        ...session.messages.map((message) => ({
          role: message.role === "ai" ? "assistant" : "user",
          content: message.content,
        })),
      ],
      temperature: 0.6,
      max_tokens: 700,
    });

    const raw = completion.choices[0].message.content.trim();
    console.log("RECRUITER AI RAW RESPONSE:", raw);
    const jsonMatch = raw.match(/\{[\s\S]*\}/);

    if (!jsonMatch) {
      throw new Error("AI returned an invalid response");
    }

    const result = JSON.parse(jsonMatch[0]);

    if (
      typeof result.feedback !== "string" ||
      typeof result.isComplete !== "boolean"
    ) {
      throw new Error("AI response format is invalid");
    }

    session.messages.push({
      role: "ai",
      content: result.feedback,
    });

    if (result.isComplete) {
      session.score = Math.max(
        0,
        Math.min(100, Number(result.score) || 0)
      );
      session.feedback = result.feedback;
      session.isComplete = true;
      await session.save();

      return res.json({
        feedback: result.feedback,
        score: session.score,
        isComplete: true,
      });
    }

    if (typeof result.nextQuestion !== "string" || !result.nextQuestion.trim()) {
      throw new Error("AI did not generate the next question");
    }

    session.messages.push({
      role: "ai",
      content: result.nextQuestion,
    });

    await session.save();

    return res.json({
      feedback: result.feedback,
      nextQuestion: result.nextQuestion,
      isComplete: false,
    });
  } catch (error) {
    console.error("Recruiter answer error:", error);
    res.status(500).json({
      message: "Failed to evaluate recruiter answer",
    });
  }
};

module.exports = {
  startRecruiterSession,
  submitRecruiterAnswer,
};


