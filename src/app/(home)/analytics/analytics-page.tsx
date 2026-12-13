"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { AdvancedInsights } from "@/components/analytics/advanced-insights";
import { GoalProgressTracker } from "@/components/analytics/goal-progress-tracker";
import { PerformanceAnalytics } from "@/components/analytics/performance-analytics";
import { TimeTrackingDashboard } from "@/components/analytics/time-tracking-dashboard";
import { WeeklyReportGenerator } from "@/components/analytics/weekly-report-generator";
import { IndicatorsDashboard } from "@/components/dashboard/indicators-dashboard";
import { PageHeader } from "@/components/layout/page-header";
import { useSearchParams } from "next/navigation";

export default function AnalyticsPage() {
  const searchParams = useSearchParams();
  const defaultTab = searchParams.get("tab") || "overview";

  return (
    <div className="flex flex-col gap-6 mx-auto p-4 md:p-6 max-w-7xl">
      <PageHeader
        title="Analytics & Insights"
        description="Análise detalhada do seu desempenho e progresso"
      />

      <Tabs defaultValue={defaultTab} className="space-y-6">
        <TabsList className="justify-start max-w-full overflow-x-auto">
          <TabsTrigger value="overview" className="text-xs sm:text-sm whitespace-nowrap">Visão Geral</TabsTrigger>
          <TabsTrigger value="performance" className="text-xs sm:text-sm whitespace-nowrap">Desempenho</TabsTrigger>
          <TabsTrigger value="insights" className="text-xs sm:text-sm whitespace-nowrap">Insights</TabsTrigger>
          <TabsTrigger value="time" className="text-xs sm:text-sm whitespace-nowrap">Tempo</TabsTrigger>
          <TabsTrigger value="reports" className="text-xs sm:text-sm whitespace-nowrap">Relatórios</TabsTrigger>
          {/* <TabsTrigger value="goals" className="text-xs sm:text-sm whitespace-nowrap">Metas</TabsTrigger> */}
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <IndicatorsDashboard showHeader={false} />
        </TabsContent>

        <TabsContent value="performance" className="space-y-6">
          <PerformanceAnalytics />
        </TabsContent>

        <TabsContent value="insights" className="space-y-6">
          <AdvancedInsights />
        </TabsContent>

        <TabsContent value="time" className="space-y-6">
          <TimeTrackingDashboard />
        </TabsContent>

        <TabsContent value="reports" className="space-y-6">
          <WeeklyReportGenerator />
        </TabsContent>

        <TabsContent value="goals" className="space-y-6">
          <GoalProgressTracker />
        </TabsContent>
      </Tabs>
    </div>
  );
}