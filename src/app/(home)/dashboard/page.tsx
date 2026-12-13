import { IndicatorsDashboard } from "@/components/dashboard/indicators-dashboard";
import { PageHeader } from "@/components/layout/page-header";
import type { Metadata } from "next";

// Força renderização dinâmica devido ao uso de funcionalidades dinâmicas como headers
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
    title: "Dashboard",
    description: "Visão geral dos seus indicadores e progresso"
};

export default function DashboardPage() {
    return (
        <div className="flex flex-col gap-6 mx-auto p-4 md:p-6 max-w-7xl">
            <PageHeader
                title="Dashboard de Indicadores"
                description="Acompanhe seu progresso e conquistas diárias"
            />
            <IndicatorsDashboard showHeader={false} />
        </div>
    );
}
