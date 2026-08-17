"use client";

import { useEffect, useState } from "react";
import { TopBar } from "@/components/dashboard/TopBar";
import { StatsCard } from "@/components/dashboard/StatsCard";
import { Card } from "@/components/ui/Card";
import { Loader } from "@/components/ui/Loader";
import { FileText, Bot, Search, Save, TrendingUp } from "lucide-react";
import type { DashboardStats } from "@/types";

export default function AnalyticsPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/dashboard/stats")
      .then((res) => res.json())
      .then((data) => setStats(data.stats))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      <TopBar title="Analytics" />
      <div className="p-4 md:p-6 space-y-6">
        {loading ? (
          <Loader text="Loading analytics..." />
        ) : (
          <>
            <Card elevated>
              <div className="flex items-center gap-3 mb-2">
                <TrendingUp className="w-5 h-5 text-primary" />
                <h2 className="font-heading text-lg text-text-primary">
                  Performance Overview
                </h2>
              </div>
              <p className="text-sm text-text-secondary">
                Track your content creation activity.
              </p>
            </Card>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatsCard
                title="Content Generated"
                value={stats?.totalContent ?? 0}
                icon={FileText}
                trend="This month"
              />
              <StatsCard
                title="Humanized"
                value={stats?.humanizedCount ?? 0}
                icon={Bot}
                color="text-accent"
              />
              <StatsCard
                title="Keywords Researched"
                value={stats?.keywordsResearched ?? 0}
                icon={Search}
                color="text-warning"
              />
              <StatsCard
                title="Total Saved"
                value={stats?.contentSaved ?? 0}
                icon={Save}
              />
            </div>
          </>
        )}
      </div>
    </>
  );
}
