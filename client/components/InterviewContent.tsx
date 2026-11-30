
"use client";

import ChatContainer from "@/components/ChatContainer";
import { InputBox } from "@/components/InputBox";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useAuth } from "@/hooks/useAuth";
import axiosInstance from "@/lib/axios";
import { useRouter, useSearchParams } from "next/navigation";
import React, { useEffect, useState } from "react";

interface Message {
  id: string;
  content: string;
  isUser: boolean;
  timestamp: Date;
}

interface ProgressReport {
  domain: string;
  totalQuestions: number;
  answeredQuestions: number;
  skippedQuestions: number;
  repeatedAnswers: number;
  averageScore: number;
  currentDifficulty: string;
  strengths: string[];
  weakTopics: string[];

  difficultyProgression?: {
    questionNumber: number;
    question: string;
    score: number;
    previousDifficulty: string;
    nextDifficulty: string;
    reason: string;
    skipped: boolean;
    timestamp?: string;
  }[];

  evaluations: {
    question: string;
    score: number;
    feedback: string;
    difficulty: string;
    skipped: boolean;
    answerRepeated: boolean;
  }[];
}

const TOTAL_QUESTIONS = 3;

const domainEmoji: Record<string, string> = {
  JavaScript: "",
  "JavaScript/Node.js": "",
  React: "",
  Python: "",
  "Data Science": "",
  DevOps: "",
  "System Design": "",
  "Database Design": "",
  General: "",
};

const InterviewContent = () => {
  const router = useRouter();
  const { isLoggedIn, isLoading: authLoading } = useAuth();
  const searchParams = useSearchParams();
  const domain = searchParams.get("domain") || "General";

  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [sessionId, setSessionId] = useState("");
  const [interviewScore, setInterviewScore] = useState<number | null>(null);
  const [progressReport, setProgressReport] = useState<ProgressReport | null>(null);
  const [isInterviewComplete, setIsInterviewComplete] = useState(false);
  const [questionsAnswered, setQuestionsAnswered] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [showExitConfirm, setShowExitConfirm] = useState(false);

  useEffect(() => {
    if (!authLoading && !isLoggedIn) {
      router.push("/login");
    }
  }, [isLoggedIn, authLoading, router]);

  const startInterview = async () => {
    try {
      setIsLoading(true);
      setMessages([]);
      setSessionId("");

      const { data } = await axiosInstance.post(
        "/api/interviews/start",
        { domain }
      );

      if (data) {
        setSessionId(data.sessionId);
        setQuestionsAnswered(0);

        setMessages([
          {
            id: "1",
            content: data.question || "Tell me about yourself",
            isUser: false,
            timestamp: new Date(),
          },
        ]);
      }
    } catch (error: any) {
      console.error("START INTERVIEW ERROR:", error);
      console.error("SERVER RESPONSE:", error.response?.data);
const errorMessage = [
  error.response?.data?.message,
  error.response?.data?.error,
  error.message,
]
  .filter(Boolean)
  .join(" | ") || "Unknown error";

      setMessages([
        {
          id: "1",
          content: `Interview Error: ${errorMessage}`,
          isUser: false,
          timestamp: new Date(),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isLoggedIn) {
      startInterview();
    }
  }, [isLoggedIn]);

  useEffect(() => {
    if (isInterviewComplete) return;

    const timer = setInterval(() => {
      setElapsedSeconds((seconds) => seconds + 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [isInterviewComplete]);

  const formatTime = (seconds: number) =>
    `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(
      seconds % 60
    ).padStart(2, "0")}`;

  const handleSendMessage = async (userMessage: string) => {
    if (!userMessage.trim() || !sessionId || isLoading) return;

    setMessages((previous) => [
      ...previous,
      {
        id: Date.now().toString(),
        content: userMessage,
        isUser: true,
        timestamp: new Date(),
      },
    ]);

    setIsLoading(true);

    try {
      const { data } = await axiosInstance.post(
        "/api/interviews/submit-answer",
        {
          sessionId,
          answer: userMessage,
          domain,
          questionsAnswered,
        }
      );

      if (data) {
        const newCount = questionsAnswered + 1;
        setQuestionsAnswered(newCount);

        setMessages((previous) => [
          ...previous,
          {
            id: (Date.now() + 1).toString(),
            content: `${data.feedback || "Your answer has been evaluated."} ${data.answerScore !== undefined ? `Answer Score: ${data.answerScore}/100` : ""}`,
            isUser: false,
            timestamp: new Date(),
          },
        ]);

       if (data.isComplete || newCount >= TOTAL_QUESTIONS) {
                  setInterviewScore(data.score ?? 0);
                   setProgressReport(data.progressReport ?? null);
                   setIsInterviewComplete(true);

        } else if (data.nextQuestion) {
          setMessages((previous) => [
            ...previous,
            {
              id: (Date.now() + 2).toString(),
              content: `[${data.difficulty || "Adaptive"} Difficulty] ${data.nextQuestion}`,
              isUser: false,
              timestamp: new Date(),
            },
          ]);
        }
      }
    } catch (error: any) {
      console.error("SUBMIT ANSWER ERROR:", error);
      console.error("SERVER RESPONSE:", error.response?.data);

      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.message ||
        "Unknown error";

      setMessages((previous) => [
        ...previous,
        {
          id: (Date.now() + 3).toString(),
          content: `Answer Error: ${errorMessage}`,
          isUser: false,
          timestamp: new Date(),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };
  
const handleSkipQuestion = async () => {
  if (!sessionId || isLoading || isInterviewComplete) return;

  setIsLoading(true);

  try {
    const { data } = await axiosInstance.post("/api/interviews/skip", {
      sessionId,
    });

    const newCount = data.questionsAnswered ?? questionsAnswered + 1;
    setQuestionsAnswered(newCount);

    setMessages((previous) => [
      ...previous,
      {
        id: `${Date.now()}-skip`,
        content: "Question skipped.",
        isUser: true,
        timestamp: new Date(),
      },
      {
        id: `${Date.now()}-feedback`,
        content: data.feedback || "Question skipped successfully.",
        isUser: false,
        timestamp: new Date(),
      },
    ]);

   if (data.isComplete) {
  setInterviewScore(data.score ?? 0);
  setProgressReport(data.progressReport ?? null);
  setIsInterviewComplete(true);

    } else if (data.nextQuestion) {
      setMessages((previous) => [
        ...previous,
        {
          id: `${Date.now()}-next`,
          content: `[${data.difficulty || "Adaptive"} Difficulty] ${data.nextQuestion}`,
          isUser: false,
          timestamp: new Date(),
        },
      ]);
    }
  } catch (error: any) {
    console.error("SKIP QUESTION ERROR:", error);
    setMessages((previous) => [
      ...previous,
      {
        id: `${Date.now()}-error`,
        content:
          error.response?.data?.message || "Unable to skip this question.",
        isUser: false,
        timestamp: new Date(),
      },
    ]);
  } finally {
    setIsLoading(false);
  }
};
  const handleEndInterview = () => {
    router.push("/dashboard");
  };

  if (authLoading) return null;
  if (!isLoggedIn) return null;

  const score = interviewScore ?? 0;

  const scoreLabel =
    score >= 80
      ? {
          text: "Excellent! You're interview-ready ",
          color: "text-green-600 dark:text-green-400",
        }
      : score >= 60
      ? {
          text: "Good effort! A few more sessions will get you there ",
          color: "text-blue-600 dark:text-blue-400",
        }
      : {
          text: "Keep practicing! Every session makes you stronger ",
          color: "text-orange-600 dark:text-orange-400",
        };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <div className="border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-16 z-30">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-3">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary/20 to-accent/20 border border-primary/20 flex items-center justify-center text-xl flex-shrink-0">
                {domainEmoji[domain] || ""}
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h1 className="text-base font-bold text-foreground truncate">
                    {domain} Interview
                  </h1>

                  {!isInterviewComplete && (
                    <span className="flex items-center gap-1 text-xs bg-green-500/10 text-green-600 dark:text-green-400 border border-green-500/20 px-2 py-0.5 rounded-full font-medium flex-shrink-0">
                      <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                      Live
                    </span>
                  )}
                </div>

                <p className="text-xs text-muted-foreground">
                  AI Mock Interview Session
                </p>
              </div>
            </div>

            {!isInterviewComplete && (
              <div className="hidden sm:flex flex-col items-center gap-1.5">
                <ProgressDots
                  current={questionsAnswered}
                  total={TOTAL_QUESTIONS}
                />
                <p className="text-xs text-muted-foreground">
                  Question {Math.min(questionsAnswered + 1, TOTAL_QUESTIONS)} of{" "}
                  {TOTAL_QUESTIONS}
                </p>
              </div>
            )}

            <div className="flex items-center gap-2 flex-shrink-0">
              {!isInterviewComplete && (
                <div className="hidden sm:flex items-center gap-1.5 bg-muted/50 border border-border/60 px-3 py-1.5 rounded-full">
                  <span className="text-xs text-muted-foreground"></span>
                  <span className="text-sm font-mono font-semibold text-foreground tabular-nums">
                    {formatTime(elapsedSeconds)}
                  </span>
                </div>
              )}

              <Button
                variant="outline"
                size="sm"
                onClick={handleEndInterview}
                className="rounded-full text-xs border-border/60 hover:border-destructive/50 hover:text-destructive hover:bg-destructive/5 transition-colors"
              >
                {isInterviewComplete ? "Go to Dashboard" : "Exit"}
              </Button>
            </div>
          </div>

          {!isInterviewComplete && (
            <div className="sm:hidden mt-3">
              <div className="flex items-center justify-between text-xs text-muted-foreground mb-1.5">
                <span>
                  Q{Math.min(questionsAnswered + 1, TOTAL_QUESTIONS)} of{" "}
                  {TOTAL_QUESTIONS}
                </span>
                <span className="font-mono">
                  {formatTime(elapsedSeconds)}
                </span>
              </div>

              <div className="h-1.5 bg-border rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-primary to-accent rounded-full transition-all duration-700"
                  style={{
                    width: `${
                      (questionsAnswered / TOTAL_QUESTIONS) * 100
                    }%`,
                  }}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="flex-1 max-w-4xl w-full mx-auto flex flex-col">
        {isInterviewComplete ? (
          <div className="flex-1 flex items-center justify-center p-4 md:p-8">
            <div className="w-full max-w-lg space-y-5">
              <Card className="p-8 border border-border/60 text-center">
                <div className="text-3xl mb-3"></div>

                <h2 className="text-2xl font-black text-foreground mb-1">
                  Interview Complete!
                </h2>

                <p className="text-sm text-muted-foreground mb-8">
                  Here's how you performed
                </p>

                <ScoreRing score={score} />

                <p className={`text-sm font-semibold mt-6 ${scoreLabel.color}`}>
                  {scoreLabel.text}
                </p>

                {progressReport && (
  <div className="mt-6 text-left space-y-4">
    <h3 className="text-lg font-bold text-foreground">
      Interview Progress Report
    </h3>

    <div className="grid grid-cols-2 gap-3">
      <div className="rounded-lg bg-muted p-3">
        <p className="text-xs text-muted-foreground">Answered</p>
        <p className="text-xl font-bold">
          {progressReport.answeredQuestions}
        </p>
      </div>

      <div className="rounded-lg bg-muted p-3">
        <p className="text-xs text-muted-foreground">Skipped</p>
        <p className="text-xl font-bold">
          {progressReport.skippedQuestions}
        </p>
      </div>

      <div className="rounded-lg bg-muted p-3">
        <p className="text-xs text-muted-foreground">Repeated Answers</p>
        <p className="text-xl font-bold">
          {progressReport.repeatedAnswers}
        </p>
      </div>

      <div className="rounded-lg bg-muted p-3">
        <p className="text-xs text-muted-foreground">Difficulty</p>
        <p className="text-xl font-bold">
          {progressReport.currentDifficulty}
        </p>
      </div>
    </div>

    <div>
      <h4 className="font-semibold mb-2">Strengths</h4>
      {progressReport.strengths.length > 0 ? (
        progressReport.strengths.map((item, index) => (
          <p key={index} className="text-sm text-green-600">
            ✓ {item}
          </p>
        ))
      ) : (
        <p className="text-sm text-muted-foreground">
          Keep practicing to identify your strengths.
        </p>
      )}
    </div>

    <div>
      <h4 className="font-semibold mb-2">Areas to Improve</h4>
      {progressReport.weakTopics.length > 0 ? (
        progressReport.weakTopics.map((item, index) => (
          <p key={index} className="text-sm text-orange-600">
            • {item}
          </p>
        ))
      ) : (
        <p className="text-sm text-muted-foreground">
          No weak topics recorded.
        </p>
      )}
    </div>

    <div>

      <div>
  <h4 className="font-semibold mb-2">
    Difficulty Progression
  </h4>

  { progressReport.difficultyProgression &&
    progressReport.difficultyProgression.length > 0 ? (
    <div className="space-y-3">
      {progressReport.difficultyProgression.map((item, index) => (
        <div
          key={index}
          className="border border-border rounded-lg p-3"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-semibold">
              Question {item.questionNumber}
            </p>

            <span className="text-xs rounded-full bg-primary/10 text-primary px-2 py-1">
              {item.skipped ? "Skipped" : `Score: ${item.score}/100`}
            </span>
          </div>

          <p className="text-sm text-muted-foreground mt-2">
            {item.question}
          </p>

          <div className="flex items-center gap-2 mt-3 text-sm flex-wrap">
            <span className="rounded-md bg-muted px-2 py-1">
              {item.previousDifficulty}
            </span>

            <span>→</span>

            <span className="rounded-md bg-primary/10 text-primary px-2 py-1">
              {item.nextDifficulty}
            </span>
          </div>

          {item.reason && (
            <p className="text-xs text-muted-foreground mt-2">
              Reason: {item.reason}
            </p>
          )}
        </div>
      ))}
    </div>
  ) : (
    <p className="text-sm text-muted-foreground">
      Difficulty progression will appear after the interview.
    </p>
  )}
</div>
      <h4 className="font-semibold mb-2">Question-wise Feedback</h4>
      {progressReport.evaluations.map((item, index) => (
        <div key={index} className="border border-border rounded-lg p-3 mb-2">
          <p className="text-sm font-medium">
            Question {index + 1}: {item.question}
          </p>
          <p className="text-sm mt-1">
            Score: {item.score}/100
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            {item.skipped
              ? "Skipped"
              : item.feedback || "No feedback available"}
          </p>
          {item.answerRepeated && (
            <p className="text-xs text-orange-600 mt-1">
              Repeated answer detected
            </p>
          )}
        </div>
      ))}
    </div>
  </div>
)}
              </Card>

              <div className="grid grid-cols-3 gap-3">
                {[
                  {
                    label: "Questions",
                    value: questionsAnswered,
                    icon: "",
                  },
                  {
                    label: "Domain",
                    value: domain.split("/")[0],
                    icon: domainEmoji[domain] || "",
                  },
                  {
                    label: "Duration",
                    value: formatTime(elapsedSeconds),
                    icon: "",
                  },
                ].map((stat, index) => (
                  <Card
                    key={index}
                    className="p-4 text-center border border-border/50"
                  >
                    <div className="text-lg mb-1">{stat.icon}</div>
                    <p className="text-base font-bold text-foreground">
                      {stat.value}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {stat.label}
                    </p>
                  </Card>
                ))}
              </div>

              <Card className="p-6 border border-border/50">
                <p className="text-sm font-semibold text-foreground mb-4">
                  Performance Breakdown
                </p>

                
{progressReport && (
  <div className="space-y-3">
    <p className="text-sm font-semibold text-foreground">
      AI Evaluation Summary
    </p>

    <div className="grid grid-cols-2 gap-3">
      <div className="rounded-lg bg-muted p-3">
        <p className="text-xs text-muted-foreground">
          Average Answer Score
        </p>
        <p className="text-xl font-bold">
          {progressReport.averageScore}/100
        </p>
      </div>

      <div className="rounded-lg bg-muted p-3">
        <p className="text-xs text-muted-foreground">
          Questions Evaluated
        </p>
        <p className="text-xl font-bold">
          {progressReport.answeredQuestions}
        </p>
      </div>
    </div>

    <p className="text-xs text-muted-foreground">
      Scores are based on the AI evaluation of your submitted answers.
      Communication and problem-solving are included in the overall
      feedback, not measured as separate percentages.
    </p>
  </div>
)}

              </Card>

              <div className="grid grid-cols-2 gap-3">
                <Button
                  variant="outline"
                  onClick={() => {
                    setIsInterviewComplete(false);
                    setInterviewScore(null);
                    setQuestionsAnswered(0);
                    setMessages([]);
                    setElapsedSeconds(0);
                    startInterview();
                  }}
                  className="rounded-full border-border/60"
                >
                   Try Again
                </Button>

                <Button
                  onClick={handleEndInterview}
                  className="rounded-full bg-gradient-to-r from-primary to-accent hover:opacity-90 text-white font-semibold"
                >
                  Dashboard 
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <>
            <ChatContainer messages={messages} isLoading={isLoading} />

            <div className="border-t border-border/50 bg-background">
              <div className="max-w-4xl mx-auto px-4 pt-2">
                <p className="text-xs text-muted-foreground text-center">
                   Tip: Be specific and use examples from your experience for
                  stronger answers
                </p>
              </div>

              <InputBox
                     onSend={handleSendMessage}
                     onSkip={handleSkipQuestion}
                     disabled={isLoading || !sessionId}
                  />
            </div>
          </>
        )}
      </div>
    </div>
  );
};

function ScoreRing({ score }: { score: number }) {
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  const color =
    score >= 80 ? "#22c55e" : score >= 60 ? "#3b82f6" : "#f97316";

  return (
    <div className="relative w-40 h-40 mx-auto">
      <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="8"
          className="text-border"
        />

        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{
            transition: "stroke-dashoffset 1.2s cubic-bezier(0.4,0,0.2,1)",
          }}
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-4xl font-black text-foreground">{score}</span>
        <span className="text-xs text-muted-foreground font-semibold uppercase tracking-widest">
          Score
        </span>
      </div>
    </div>
  );
}

function ProgressDots({
  current,
  total,
}: {
  current: number;
  total: number;
}) {
  return (
    <div className="flex items-center gap-2">
      {Array.from({ length: total }).map((_, index) => (
        <div
          key={index}
          className={`h-2 rounded-full transition-all duration-500 ${
            index < current
              ? "bg-gradient-to-r from-primary to-accent w-6"
              : index === current
              ? "bg-primary/40 w-4 animate-pulse"
              : "bg-border w-2"
          }`}
        />
      ))}
    </div>
  );
}

export default InterviewContent;


