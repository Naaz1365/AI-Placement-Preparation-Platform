"use client";

import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import axiosInstance from "@/lib/axios";
import { useRouter } from "next/navigation";

interface Interview {
  id: string;
  _id?: string;
  date: string;
  score: number;
  duration: number;
  topic: string;
}

export default function HistoryPage() {
  const router = useRouter();
  const { isLoggedIn, isLoading } = useAuth();
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isLoading && !isLoggedIn) router.push("/login");
  }, [isLoading, isLoggedIn, router]);

  useEffect(() => {
    if (!isLoggedIn) return;

    const fetchHistory = async () => {
      try {
        const { data } = await axiosInstance.get("/api/interviews");
        setInterviews(data.interviews || []);
      } catch (error) {
        console.error("Failed to load interview history:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchHistory();
  }, [isLoggedIn]);

  if (isLoading || loading) {
    return <div className="p-10 text-center">Loading sessions...</div>;
  }

  if (!isLoggedIn) return null;

  return (
    <main className="min-h-screen bg-background px-4 py-10">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold">My Sessions</h1>
            <p className="text-sm text-muted-foreground mt-2">
              View your completed interview practice sessions.
            </p>
          </div>
          <Button onClick={() => router.push("/dashboard")}>
            Dashboard
          </Button>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Card className="p-5">
            <p className="text-sm text-muted-foreground">Total Sessions</p>
            <p className="text-3xl font-bold mt-2">{interviews.length}</p>
          </Card>
          <Card className="p-5">
            <p className="text-sm text-muted-foreground">Average Score</p>
            <p className="text-3xl font-bold mt-2">
              {interviews.length
                ? Math.round(
                    interviews.reduce((sum, item) => sum + item.score, 0) /
                      interviews.length
                  ) + "%"
                : "N/A"}
            </p>
          </Card>
        </div>

        {interviews.length === 0 ? (
          <Card className="p-10 text-center">
            No interview sessions found.
          </Card>
        ) : (
          [...interviews].reverse().map((item) => (
            <Card key={item.id || item._id} className="p-5">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <h2 className="font-bold">{item.topic}</h2>
                  <p className="text-sm text-muted-foreground mt-1">
                    {new Date(item.date).toLocaleDateString("en-IN")} ·{" "}
                    {item.duration} min
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-bold text-primary">{item.score}%</span>
                  <Button
                    size="sm"
                    onClick={() =>
                      router.push(
                        `/interview?domain=${encodeURIComponent(item.topic)}`
                      )
                    }
                  >
                    Retake
                  </Button>
                </div>
              </div>
            </Card>
          ))
        )}
      </div>
    </main>
  );
}
