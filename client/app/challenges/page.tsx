
"use client";

import { useEffect, useState } from "react";
import axiosInstance from "@/lib/axios";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

interface Challenge {
  _id: string;
  title: string;
  description: string;
  category: string;
  difficulty: "Easy" | "Medium" | "Hard";
  createdBy?: { name: string };
  participants: { userId: string; answer: string }[];
}

interface LeaderboardEntry {
  userId: string;
  name: string;
  totalPoints: number;
  challengesCompleted: number;
  rank: number;
}

export default function ChallengesPage() {
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Python");
  const [difficulty, setDifficulty] = useState("Easy");
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const fetchChallenges = async () => {
    try {
      setLoading(true);
      const response = await axiosInstance.get("/api/challenges");
      setChallenges(response.data.challenges || []);
    } catch (err: any) {
      setError(err.response?.data?.message || "Could not load challenges.");
    } finally {
      setLoading(false);
    }
  };

  const fetchLeaderboard = async () => {
    try {
      const response = await axiosInstance.get("/api/challenges/leaderboard");
      setLeaderboard(response.data.leaderboard || []);
    } catch (err) {
      console.error("Could not load leaderboard:", err);
    }
  };

  useEffect(() => {
    fetchChallenges();
    fetchLeaderboard();
  }, []);

  const createChallenge = async () => {
    if (!title.trim() || !description.trim() || !category.trim()) {
      setError("Please fill all challenge details.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      setMessage("");

      await axiosInstance.post("/api/challenges", {
        title: title.trim(),
        description: description.trim(),
        category,
        difficulty,
      });

      setTitle("");
      setDescription("");
      setMessage("Challenge created successfully!");
      await fetchChallenges();
    } catch (err: any) {
      setError(err.response?.data?.message || "Could not create challenge.");
    } finally {
      setLoading(false);
    }
  };

  const submitAnswer = async (id: string) => {
    if (!answers[id]?.trim()) {
      setError("Please write your answer first.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      setMessage("");

      await axiosInstance.post(`/api/challenges/${id}/submit`, {
        answer: answers[id].trim(),
      });

      setMessage("Your answer has been submitted!");
      setAnswers((previous) => ({ ...previous, [id]: "" }));

      await fetchChallenges();
      await fetchLeaderboard();
    } catch (err: any) {
      setError(err.response?.data?.message || "Could not submit answer.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-background px-4 py-8">
      <div className="mx-auto max-w-5xl space-y-8">

        <div>
          <h1 className="text-3xl font-bold">Peer Challenge Arena</h1>
          <p className="mt-2 text-muted-foreground">
            Create coding challenges, explore problems and submit your solutions.
          </p>
        </div>

        {error && (
          <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-600">
            {error}
          </div>
        )}

        {message && (
          <div className="rounded-lg border border-green-500/40 bg-green-500/10 p-3 text-sm text-green-600">
            {message}
          </div>
        )}

        {/* LEADERBOARD */}
        <Card className="space-y-4 p-6">
          <div>
            <h2 className="text-xl font-semibold">
              🏆 Peer Challenge Leaderboard
            </h2>
            <p className="text-sm text-muted-foreground">
              Top participants ranked by total points.
            </p>
          </div>

          {leaderboard.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No scores available yet. Submit a challenge to appear here!
            </p>
          ) : (
            <div className="space-y-3">
              {leaderboard.map((user) => (
                <div
                  key={user.userId}
                  className="flex items-center justify-between rounded-lg border p-4"
                >
                  <div>
                    <p className="font-semibold">
                      #{user.rank} {user.name}
                    </p>

                    <p className="text-xs text-muted-foreground">
                      Account ID: {user.userId.slice(-4)}
                    </p>

                    <p className="text-xs text-muted-foreground">
                      {user.challengesCompleted} challenges submitted
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-xl font-bold">
                      {user.totalPoints}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Points
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* CREATE CHALLENGE */}
        <Card className="space-y-4 p-6">
          <h2 className="text-xl font-semibold">Create a Challenge</h2>

          <input
            className="w-full rounded-md border bg-background p-3"
            placeholder="Challenge title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />

          <textarea
            className="min-h-28 w-full rounded-md border bg-background p-3"
            placeholder="Describe your challenge..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />

          <div className="grid gap-3 sm:grid-cols-2">
            <select
              className="rounded-md border bg-background p-3"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option>Python</option>
              <option>Java</option>
              <option>JavaScript</option>
              <option>Data Structures</option>
              <option>Machine Learning</option>
              <option>Web Development</option>
            </select>

            <select
              className="rounded-md border bg-background p-3"
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
            >
              <option>Easy</option>
              <option>Medium</option>
              <option>Hard</option>
            </select>
          </div>

          <Button onClick={createChallenge} disabled={loading}>
            {loading ? "Please wait..." : "Create Challenge"}
          </Button>
        </Card>

        {/* AVAILABLE CHALLENGES */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold">Available Challenges</h2>

            <Button
              variant="outline"
              onClick={fetchChallenges}
              disabled={loading}
            >
              Refresh
            </Button>
          </div>

          {loading && challenges.length === 0 && (
            <p className="text-muted-foreground">Loading challenges...</p>
          )}

          {!loading && challenges.length === 0 && (
            <Card className="p-6 text-center text-muted-foreground">
              No challenges yet. Create the first challenge!
            </Card>
          )}

          {challenges.map((challenge) => (
            <Card key={challenge._id} className="space-y-4 p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-lg font-semibold">
                  {challenge.title}
                </h3>

                <span className="rounded-full bg-muted px-3 py-1 text-sm">
                  {challenge.difficulty}
                </span>
              </div>

              <p className="whitespace-pre-wrap text-sm text-muted-foreground">
                {challenge.description}
              </p>

              <div className="flex flex-wrap gap-4 text-sm">
                <span>Category: {challenge.category}</span>

                <span>
                  Participants: {challenge.participants?.length || 0}
                </span>

                {challenge.createdBy?.name && (
                  <span>Created by: {challenge.createdBy.name}</span>
                )}
              </div>

              <textarea
                className="min-h-24 w-full rounded-md border bg-background p-3"
                placeholder="Write your solution here..."
                value={answers[challenge._id] || ""}
                onChange={(e) =>
                  setAnswers((previous) => ({
                    ...previous,
                    [challenge._id]: e.target.value,
                  }))
                }
              />

              <Button
                onClick={() => submitAnswer(challenge._id)}
                disabled={loading}
              >
                Submit Answer
              </Button>
            </Card>
          ))}
        </section>

      </div>
    </main>
  );
}
