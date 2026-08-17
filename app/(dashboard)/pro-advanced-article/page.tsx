"use client";

import { TopBar } from "@/components/dashboard/TopBar";
import { ProAdvancedArticleWizard } from "@/components/advanced-article/ProAdvancedArticleWizard";

export default function ProAdvancedArticleRoutePage() {
  return (
    <>
      <TopBar title="Pro Advanced Article" />
      <div className="p-4 md:p-6">
        <ProAdvancedArticleWizard />
      </div>
    </>
  );
}
