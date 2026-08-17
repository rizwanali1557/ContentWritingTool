"use client";

import { useEffect, useState } from "react";
import { TopBar } from "@/components/dashboard/TopBar";
import { StatsCard } from "@/components/dashboard/StatsCard";
import { ContentCard } from "@/components/dashboard/ContentCard";
import { Loader } from "@/components/ui/Loader";
import toast from "react-hot-toast";
import { FileText, Bot, Search, Save } from "lucide-react";
import type { ContentItem, DashboardStats } from "@/types";

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recent, setRecent] = useState<ContentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadDashboard = () => {
    fetch("/api/dashboard/stats")
      .then((res) => res.json())
      .then((data) => {
        setStats(data.stats);
        setRecent(data.recent ?? []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this content from history?")) return;
    setDeletingId(id);
    try {
      const res = await fetch(`/api/content/delete?id=${id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Delete failed");
      setRecent((prev) => prev.filter((c) => c._id !== id));
      if (stats) {
        setStats({ ...stats, contentSaved: Math.max(0, stats.contentSaved - 1) });
      }
      toast.success("Deleted from history");
    } catch {
      toast.error("Failed to delete");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <>
      <TopBar title="Dashboard" />
      <div className="p-4 md:p-6 space-y-6">
        {loading ? (
          <Loader text="Loading dashboard..." />
        ) : (
          <>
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
                title="Content Saved"
                value={stats?.contentSaved ?? 0}
                icon={Save}
              />
            </div>

            <div>
              <h2 className="font-heading text-lg text-text-primary mb-4">
                Recent Activity
              </h2>
              {recent.length > 0 ? (
                <div className="space-y-3">
                  {recent.map((item) => (
                    <ContentCard
                      key={item._id}
                      id={item._id}
                      title={item.title}
                      status={item.status}
                      wordCount={item.wordCount}
                      createdAt={item.createdAt}
                      onDelete={handleDelete}
                      deleting={deletingId === item._id}
                    />
                  ))}
                </div>
              ) : (
                <p className="text-text-muted text-sm">
                  No content yet. Start by generating your first article!
                </p>
              )}
            </div>
          </>
        )}
      </div>
    </>
  );
}
