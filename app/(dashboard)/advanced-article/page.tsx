"use client";

import { TopBar } from "@/components/dashboard/TopBar";
import { AdvancedArticleEditor } from "@/components/advanced-article/AdvancedArticleEditor";

export default function AdvancedArticlePage() {
  return (
    <>
      <TopBar title="Advanced Article" />
      <div className="p-4 md:p-6">
        <AdvancedArticleEditor />
      </div>
    </>
  );
}
