import { auth } from "@/auth";
import { PageHeader } from "@/components/layout/page-header";
import { MetricsDashboard } from "@/components/metrics/metrics-dashboard";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

// Força renderização dinâmica devido ao uso de funcionalidades dinâmicas
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
    title: "Métricas",
    description: "Métricas e insights sobre seu progresso"
};

export default async function MetricsPage() {
    const session = await auth();

    if (!session) {
        redirect("/");
    }

    return (
        <div className="flex flex-col gap-6 mx-auto p-4 md:p-6 max-w-7xl">
            <PageHeader
                title="Métricas & Insights"
                description="Métricas e insights sobre seu progresso"
            />
            <MetricsDashboard />
        </div>
    );
}
