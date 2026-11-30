"use client";

import { useState } from "react";
import axiosInstance from "@/lib/axios";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

interface Message {
  role: "ai" | "user";
  content: string;
}

export default function RecruiterPage() {
  const [role, setRole] = useState("");
  const [companyType, setCompanyType] = useState("Product Based");
  const [sessionId, setSessionId] = useState("");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [score, setScore] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const startInterview = async () => {
    if (!role.trim()) {
      setError("Please enter a job role.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      setFeedback("");
      setMessages([]);
      setScore(null);

      const response = await axiosInstance.post("/api/recruiter/start", {
        role,
        companyType,
      });

      setSessionId(response.data.sessionId);
      setQuestion(response.data.question);
      setMessages([{ role: "ai", content: response.data.question }]);
    } catch (err: any) {
      setError(err.response?.data?.message || "Could not start interview. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const submitAnswer = async () => {
    if (!answer.trim()) {
      setError("Please enter your answer.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const submittedAnswer = answer.trim();

      const response = await axiosInstance.post("/api/recruiter/answer", {
        sessionId,
        answer: submittedAnswer,
      });

      setMessages((previous) => [
        ...previous,
        { role: "user", content: submittedAnswer },
      ]);

      setFeedback(response.data.feedback);
      setAnswer("");

      if (response.data.isComplete) {
        setScore(response.data.score);
        setQuestion("");
      } else {
        setQuestion(response.data.nextQuestion);
        setMessages((previous) => [
          ...previous,
          { role: "ai", content: response.data.nextQuestion },
        ]);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || "Could not submit answer. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const resetInterview = () => {
    setSessionId("");
    setQuestion("");
    setAnswer("");
    setFeedback("");
    setMessages([]);
    setScore(null);
    setError("");
  };

  return (
    <main className="min-h-screen bg-background px-4 py-8">
      <div className="mx-auto max-w-4xl space-y-6">
        <div>
          <p className="text-sm font-semibold text-primary">AI POWERED PRACTICE</p>
          <h1 className="mt-2 text-3xl font-bold">Recruiter Simulator</h1>
          <p className="mt-2 text-muted-foreground">
            Practice HR interviews with an AI recruiter and receive feedback on your answers.
          </p>
        </div>

        {!sessionId && (
          <Card className="space-y-5 p-6">
            <h2 className="text-xl font-semibold">Configure Your Interview</h2>

            <div className="space-y-2">
              <label className="text-sm font-medium">Job Role</label>
              <input
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="Example: Python Developer"
                className="w-full rounded-lg border border-border bg-background px-4 py-3 outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Company Type</label>
              <select
                value={companyType}
                onChange={(e) => setCompanyType(e.target.value)}
                className="w-full rounded-lg border border-border bg-background px-4 py-3 outline-none"
              >
                <option>Product Based</option>
                <option>Service Based</option>
                <option>Startup</option>
                <option>MNC</option>
              </select>
            </div>

            <Button onClick={startInterview} disabled={loading} className="w-full">
              {loading ? "Starting..." : "Start Recruiter Interview"}
            </Button>
          </Card>
        )}

        {sessionId && (
          <>
            <Card className="space-y-4 p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xl font-semibold">Interview Conversation</h2>
                <span className="rounded-full bg-primary/10 px-3 py-1 text-sm text-primary">
                  {role}
                </span>
              </div>

              <div className="max-h-96 space-y-4 overflow-y-auto">
                {messages.map((message, index) => (
                  <div
                    key={index}
                    className={`rounded-xl p-4 ${
                      message.role === "ai"
                        ? "bg-muted"
                        : "ml-6 bg-primary/10"
                    }`}
                  >
                    <p className="mb-1 text-xs font-semibold text-muted-foreground">
                      {message.role === "ai" ? "AI RECRUITER" : "YOUR ANSWER"}
                    </p>
                    <p className="whitespace-pre-wrap text-sm">{message.content}</p>
                  </div>
                ))}
              </div>

              {question && (
                <div className="space-y-3 border-t border-border pt-4">
                  <h3 className="font-semibold">Your Answer</h3>
                  <textarea
                    value={answer}
                    onChange={(e) => setAnswer(e.target.value)}
                    rows={4}
                    placeholder="Type your answer here..."
                    className="w-full rounded-lg border border-border bg-background p-4 outline-none focus:ring-2 focus:ring-primary"
                  />
                  <Button
                    onClick={submitAnswer}
                    disabled={loading}
                    className="w-full"
                  >
                    {loading ? "Evaluating..." : "Submit Answer"}
                  </Button>
                </div>
              )}

              {feedback && (
                <div className="rounded-xl border border-border p-4">
                  <h3 className="font-semibold text-primary">Recruiter Feedback</h3>
                  <p className="mt-2 whitespace-pre-wrap text-sm">{feedback}</p>
                </div>
              )}

              {score !== null && (
                <div className="space-y-3 rounded-xl bg-primary/10 p-5 text-center">
                  <h2 className="text-xl font-bold">Interview Completed!</h2>
                  <p className="text-4xl font-black text-primary">{score}/100</p>
                  <p className="text-sm text-muted-foreground">Your recruiter interview score</p>
                  <Button onClick={resetInterview}>Start New Interview</Button>
                </div>
              )}
            </Card>
          </>
        )}

        {error && (
          <p className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
            {error}
          </p>
        )}
      </div>
    </main>
  );
}
