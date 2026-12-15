"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import {
	Bar,
	BarChart,
	CartesianGrid,
	ResponsiveContainer,
	Tooltip,
	XAxis,
	YAxis,
} from "recharts";

import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { useAnalytics } from "@/hooks/use-analytics";

/**
 * Conclusões dos últimos 7 dias (tarefas e hábitos a adquirir), do histórico
 * real de conclusões. Mesmos números da aba Visão geral de Analytics.
 */
export function WeeklyEvolutionChart() {
	const { data, isLoading, isError } = useAnalytics("week");

	return (
		<Card>
			<CardHeader className="flex flex-row justify-between items-start gap-4">
				<div className="space-y-1.5">
					<CardTitle>Evolução semanal</CardTitle>
					<CardDescription>
						{data
							? `${data.summary.completions} conclusões em ${data.summary.activeDays} de 7 dias`
							: "Tarefas concluídas e hábitos registrados nos últimos 7 dias"}
					</CardDescription>
				</div>
				<Link
					href="/analytics"
					className="flex items-center gap-1 font-medium text-primary text-sm hover:underline whitespace-nowrap"
				>
					Ver análise
					<ArrowRight className="size-3.5" />
				</Link>
			</CardHeader>
			<CardContent>
				{isError ? (
					<p className="py-10 text-muted-foreground text-sm text-center">
						Não foi possível carregar a evolução da semana.
					</p>
				) : isLoading || !data ? (
					<div className="bg-muted rounded-lg h-56 animate-pulse" />
				) : (
					<div className="h-56">
						<ResponsiveContainer width="100%" height="100%">
							<BarChart
								data={data.daily}
								margin={{
									top: 4,
									right: 4,
									left: -24,
									bottom: 0,
								}}
							>
								<CartesianGrid
									vertical={false}
									strokeDasharray="3 3"
									className="stroke-border"
								/>
								<XAxis
									dataKey="label"
									tickLine={false}
									axisLine={false}
									fontSize={12}
								/>
								<YAxis
									allowDecimals={false}
									tickLine={false}
									axisLine={false}
									fontSize={12}
								/>
								<Tooltip
									cursor={{ fill: "var(--muted)" }}
									contentStyle={{
										background: "var(--popover)",
										border: "1px solid var(--border)",
										borderRadius: 8,
										fontSize: 12,
									}}
								/>
								<Bar
									dataKey="todos"
									name="Tarefas"
									stackId="a"
									fill="var(--primary)"
								/>
								<Bar
									dataKey="habits"
									name="Hábitos"
									stackId="a"
									fill="var(--chart-2)"
									radius={[4, 4, 0, 0]}
								/>
							</BarChart>
						</ResponsiveContainer>
					</div>
				)}
			</CardContent>
		</Card>
	);
}
