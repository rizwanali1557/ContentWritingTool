"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { TopBar } from "@/components/dashboard/TopBar";
import { HumanizePanel } from "@/components/humanize/HumanizePanel";
import { Loader } from "@/components/ui/Loader";

function HumanizeContent() {
  const searchParams = useSearchParams();
  const contentId = searchParams.get("contentId") ?? undefined;

  return <HumanizePanel contentId={contentId} />;
}

export default function HumanizePage() {
  return (
    <>
      <TopBar title="AI Humanizer" />
      <div className="p-4 md:p-6">
        <Suspense fallback={<Loader text="Loading..." />}>
          <HumanizeContent />
        </Suspense>
      </div>
    </>
  );
}
