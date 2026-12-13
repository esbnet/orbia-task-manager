"use client";

import { Badge } from "@/components/ui/badge";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import {
	type HabitProgressItemView,
	type HabitTrend,
	type HabitsProgressSummaryView,
	describeFrequency,
	directionLabels,
	trendDisplay,
} from "@/lib/habit-progress-display";
import { Ban, ShieldCheck, Sprout } from "lucide-react";

// Primeiro o que precisa de atenção, depois o que vai bem.
const trendOrder: Record<HabitTrend, number> = {
	afastando: 0,
	aproximando: 1,
	estavel: 2,
	"sem-dados": 3,
};

interface HabitProgressPanelProps {
	progress?: HabitsProgressSummaryView;
	/** Mostra só os hábitos que se afastam do êxito (útil em relatórios curtos). */
	onlyAttention?: boolean;
	title?: string;
}

/**
 * Evolução de cada hábito rumo ao êxito: hábitos a adquirir progridem com mais registros,
 * hábitos a abandonar com menos.
 */
export function HabitProgressPanel({
	progress,
	onlyAttention = false,
	title = "Evolução rumo ao êxito",
}: HabitProgressPanelProps) {
	if (!progress || progress.habits.length === 0) return null;

	const items = [...progress.habits]
		.filter((item) => !onlyAttention || item.trend === "afastando")
		.sort((a, b) => trendOrder[a.trend] - trendOrder[b.trend]);

	const { totals } = progress;

	return (
		<Card>
			<CardHeader>
				<CardTitle>{title}</CardTitle>
				<CardDescription>
					Compara a frequência recente com a do período anterior. Em
					hábitos a adquirir, mais registros aproximam do êxito; em
					hábitos a abandonar, menos.
				</CardDescription>
			</CardHeader>
			<CardContent className="space-y-4">
				<div className="gap-3 grid grid-cols-2 sm:grid-cols-4">
					<SummaryTile
						trend="aproximando"
						value={totals.aproximando}
					/>
					<SummaryTile trend="afastando" value={totals.afastando} />
					<SummaryTile trend="estavel" value={totals.estavel} />
					<SummaryTile trend="sem-dados" value={totals.semDados} />
				</div>
				<p className="text-muted-foreground text-xs">
					{totals.adquirir}{" "}
					{totals.adquirir === 1 ? "hábito" : "hábitos"} a adquirir ·{" "}
					{totals.abandonar} a abandonar
				</p>

				{items.length > 0 ? (
					<ul className="divide-y">
						{items.map((item) => (
							<ProgressRow key={item.habitId} item={item} />
						))}
					</ul>
				) : (
					onlyAttention && (
						<p className="text-muted-foreground text-sm">
							Nenhum hábito se afastando do êxito neste período.
						</p>
					)
				)}
			</CardContent>
		</Card>
	);
}

function SummaryTile({ trend, value }: { trend: HabitTrend; value: number }) {
	const display = trendDisplay[trend];
	const Icon = display.icon;
	return (
		<div className={`p-3 border rounded-lg ${display.className}`}>
			<div className="flex items-center gap-1 text-xs">
				<Icon className="w-3.5 h-3.5" aria-hidden="true" />
				{display.label}
			</div>
			<div className="mt-1 font-bold text-2xl tabular-nums">{value}</div>
		</div>
	);
}

function ProgressRow({ item }: { item: HabitProgressItemView }) {
	const display = trendDisplay[item.trend];
	const TrendIcon = display.icon;
	const DirectionIcon = item.direction === "abandonar" ? Ban : Sprout;

	return (
		<li className="flex sm:flex-row flex-col sm:justify-between sm:items-center gap-2 py-3">
			<div className="min-w-0">
				<div className="flex items-center gap-2">
					<span className="font-medium truncate">
						{item.habitTitle}
					</span>
					<Badge
						variant="outline"
						className="flex items-center gap-1 text-muted-foreground text-xs"
					>
						<DirectionIcon className="w-3 h-3" aria-hidden="true" />
						{directionLabels[item.direction]}
					</Badge>
				</div>
				<p className="text-muted-foreground text-xs">
					{describeFrequency(item)}
					{item.cleanDays && (
						<span className="inline-flex items-center gap-1 ml-2">
							<ShieldCheck
								className="w-3 h-3"
								aria-hidden="true"
							/>
							{item.cleanDays.current} dias sem ocorrência
							(recorde {item.cleanDays.longest})
						</span>
					)}
				</p>
			</div>
			<Badge
				variant="outline"
				className={`flex items-center gap-1 shrink-0 ${display.className}`}
			>
				<TrendIcon className="w-3 h-3" aria-hidden="true" />
				{display.label}
			</Badge>
		</li>
	);
}
