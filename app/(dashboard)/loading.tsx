import { PageLoader } from "@/components/ui/PageLoader";

export default function DashboardLoading() {
  return (
    <div className="flex-1 flex items-center justify-center min-h-[60vh]">
      <PageLoader text="Loading your dashboard..." size="lg" />
    </div>
  );
}
