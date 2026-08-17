"use client";

import { useEffect, useState } from "react";
import { TopBar } from "@/components/dashboard/TopBar";
import { ContentCard } from "@/components/dashboard/ContentCard";
import { Loader } from "@/components/ui/Loader";
import toast from "react-hot-toast";
import type { ContentItem } from "@/types";

export default function HistoryPage() {
  const [contents, setContents] = useState<ContentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadContents = () => {
    return fetch("/api/content/save")
      .then((res) => res.json())
      .then((data) => setContents(data.contents ?? []))
      .catch(() => {});
  };

  useEffect(() => {
    loadContents().finally(() => setLoading(false));
  }, []);

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this content from history?")) return;
    setDeletingId(id);
    try {
      const res = await fetch(`/api/content/delete?id=${id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Delete failed");
      setContents((prev) => prev.filter((c) => c._id !== id));
      toast.success("Deleted from history");
    } catch {
      toast.error("Failed to delete");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <>
      <TopBar title="Content History" />
      <div className="p-4 md:p-6">
        {loading ? (
          <Loader text="Loading history..." />
        ) : contents.length > 0 ? (
          <div className="space-y-3">
            {contents.map((item) => (
              <ContentCard
                key={item._id}
                id={item._id}
                title={item.title}
                status={item.status}
                wordCount={item.wordCount}
                createdAt={item.createdAt}
                source={item.source}
                onDelete={handleDelete}
                deleting={deletingId === item._id}
              />
            ))}
          </div>
        ) : (
          <div className="text-center py-16 text-text-muted">
            <p className="text-lg mb-2">No saved content yet</p>
            <p className="text-sm">
              Generate content and save it to see it here
            </p>
          </div>
        )}
      </div>
    </>
  );
}
