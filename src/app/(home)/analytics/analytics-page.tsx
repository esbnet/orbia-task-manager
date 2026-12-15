"use client";

import { AnalyticsView } from "@/components/analytics/analytics-view";
import { useSearchParams } from "next/navigation";

export default function AnalyticsPage() {
	const searchParams = useSearchParams();
	return <AnalyticsView initialTab={searchParams.get("tab") ?? "overview"} />;
}
