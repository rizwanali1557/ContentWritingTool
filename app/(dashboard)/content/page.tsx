"use client";

import { Suspense } from "react";
import { TopBar } from "@/components/dashboard/TopBar";
import { ContentEditor } from "@/components/content/ContentEditor";
import { Loader } from "@/components/ui/Loader";

function ContentEditorWrapper() {
  return <ContentEditor />;
}

export default function ContentPage() {
  return (
    <>
      <TopBar title="Single Content Generator" />
      <div className="p-4 md:p-6 flex-1">
        <Suspense fallback={<Loader text="Loading editor..." />}>
          <ContentEditorWrapper />
        </Suspense>
      </div>
    </>
  );
}
