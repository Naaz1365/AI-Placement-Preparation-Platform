
"use client";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useAuth } from "@/hooks/useAuth";
import { useRouter } from "next/navigation";

const INTERVIEW_DOMAINS = [
  {
    label: "JavaScript/Node.js",
    desc: "ES6+, async, Node runtime",
    icon: "JS",
  },
  {
    label: "React",
    desc: "Hooks, state, lifecycle",
    icon: "⚛️",
  },
  {
    label: "Python",
    desc: "OOP, data structures, stdlib",
    icon: "🐍",
  },
  {
    label: "Data Science",
    desc: "ML, pandas, statistics",
    icon: "📊",
  },
  {
    label: "DevOps",
    desc: "CI/CD, Docker, Kubernetes",
    icon: "⚙️",
  },
  {
    label: "System Design",
    desc: "Scalability, architecture",
    icon: "🏗️",
  },
  {
    label: "Database Design",
    desc: "SQL, NoSQL, indexing",
    icon: "🗄️",
  },
  {
    label: "General",
    desc: "Behavioural & fundamentals",
    icon: "💬",
  },
];

export default function PracticePage() {
  const router = useRouter();
  const { isLoggedIn, isLoading } = useAuth();

  const handlePractice = (domain: string) => {
    router.push(`/interview?domain=${encodeURIComponent(domain)}`);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        Loading...
      </div>
    );
  }

  if (!isLoggedIn) {
    router.push("/login");
    return null;
  }

  return (
    <main className="min-h-screen bg-background px-5 py-10">
      <div className="max-w-6xl mx-auto">
        <div className="mb-10">
          <Button
            variant="outline"
            onClick={() => router.push("/dashboard")}
            className="mb-6"
          >
            ← Back to Dashboard
          </Button>

          <h1 className="text-3xl md:text-4xl font-bold mb-3">
            Practice Interviews
          </h1>

          <p className="text-muted-foreground">
            Select your preferred domain and start an AI-powered mock interview.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {INTERVIEW_DOMAINS.map((domain) => (
            <Card
              key={domain.label}
              className="p-6 flex flex-col justify-between gap-5 border border-border/60 hover:border-primary transition-all hover:shadow-lg"
            >
              <div>
                <div className="text-3xl mb-4">{domain.icon}</div>

                <h2 className="text-lg font-semibold mb-2">
                  {domain.label}
                </h2>

                <p className="text-sm text-muted-foreground">
                  {domain.desc}
                </p>
              </div>

              <Button
                className="w-full"
                onClick={() => handlePractice(domain.label)}
              >
                Start Practice →
              </Button>
            </Card>
          ))}
        </div>
      </div>
    </main>
  );
}
