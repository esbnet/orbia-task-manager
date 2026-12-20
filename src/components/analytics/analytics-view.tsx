"use client";

import {
	AlertTriangle,
	ArrowDownRight,
	ArrowRight,
	ArrowUpRight,
	CalendarCheck,
	CheckCircle2,
	Clock,
	Flame,
	Lightbulb,
	Repeat,
	Tag,
	Target,
	TrendingUp,
} from "lucide-react";
import Link from "next/link";
import { type ReactNode, useState } from "react";
import {
	Bar,
	BarChart,
	CartesianGrid,
	ResponsiveContainer,
	Tooltip,
	XAxis,
	YAxis,
} from "recharts";

import { PageHeader } from "@/components/layout/page-header";
import { Panel, PanelSkeleton } from "@/components/overview/overview-widgets";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAnalytics } from "@/hooks/use-analytics";
import { formatDelay, formatMinutes } from "@/lib/day-plan-display";
import { paceDisplay } from "@/lib/goal-progress-display";
import { cn } from "@/lib/utils";
import type {
	AnalyticsRange,
	AnalyticsSnapshot,
	GoalItem,
	Suggestion,
} from "@/modules/analytics/types";
import { SCHEDULE_TOLERANCE_MINUTES } from "@/modules/analytics/types";

const RANGES: Array<{
	value: AnalyticsRange;
	label: string;
	description: string;
}> = [
	{ value: "week", label: "7 dias", description: "últimos 7 dias" },
	{ value: "month", label: "30 dias", description: "últimos 30 dias" },
	{ value: "quarter", label: "90 dias", description: "últimos 90 dias" },
];

const TODO_COLOR = "var(--primary)";
const HABIT_COLOR = "var(--chart-2)";

function formatDate(iso: string): string {
	const [, month, day] = iso.split("-");
	return `${day}/${month}`;
}

// ---------- Blocos visuais ----------

function Kpi({
	icon,
	label,
	value,
	suffix,
	hint,
	footer,
}: {
	icon: ReactNode;
	label: string;
	value: ReactNode;
	suffix?: string;
	hint: string;
	footer?: ReactNode;
}) {
	return (
		<div
			className="flex flex-col gap-1 glass shadow-glass p-4 border rounded-2xl"
			title={hint}
		>
			<p className="flex items-center gap-1.5 text-muted-foreground text-xs">
				{icon}
				{label}
			</p>
			<p className="flex items-baseline gap-1 font-bold text-2xl md:text-3xl tracking-tight">
				{value}
				{suffix && (
					<span className="font-medium text-muted-foreground text-sm">
						{suffix}
					</span>
				)}
			</p>
			<p className="text-muted-foreground text-xs leading-snug">{hint}</p>
			{footer}
		</div>
	);
}

function Trend({ percent }: { percent: number | null }) {
	if (percent === null) {
		return (
			<span className="text-muted-foreground text-xs">
				Sem período anterior para comparar
			</span>
		);
	}
	const up = percent >= 0;
	const Icon = up ? ArrowUpRight : ArrowDownRight;
	return (
		<span
			className={cn(
				"flex items-center gap-0.5 font-medium text-xs",
				up
					? "text-emerald-600 dark:text-emerald-400"
					: "text-red-600 dark:text-red-400",
			)}
		>
			<Icon className="size-3.5" />
			{up ? "+" : ""}
			{percent}% contra o período anterior
		</span>
	);
}

/** Barra horizontal 0–100 com a cor indicando o nível. */
function RateBar({ value }: { value: number }) {
	const color =
		value >= 75
			? "bg-emerald-500"
			: value >= 50
				? "bg-amber-500"
				: "bg-red-500";
	return (
		<div className="bg-muted rounded-full w-full h-1.5 overflow-hidden">
			<div
				className={cn("rounded-full h-full", color)}
				style={{ width: `${value}%` }}
			/>
		</div>
	);
}

function Empty({ children }: { children: ReactNode }) {
	return (
		<p className="py-6 text-muted-foreground text-sm text-center">
			{children}
		</p>
	);
}

const LEVEL_STYLE: Record<
	Suggestion["level"],
	{ label: string; className: string }
> = {
	alta: {
		label: "Prioridade",
		className:
			"bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/30",
	},
	media: {
		label: "Atenção",
		className:
			"bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30",
	},
	baixa: {
		label: "Dica",
		className:
			"bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/30",
	},
};

export function SuggestionCard({ suggestion }: { suggestion: Suggestion }) {
	const level = LEVEL_STYLE[suggestion.level];
	return (
		<li className="flex flex-col gap-1.5 bg-muted/30 p-3 border rounded-xl">
			<div className="flex justify-between items-start gap-2">
				<p className="font-medium text-sm leading-snug">
					{suggestion.title}
				</p>
				<span
					className={cn(
						"px-2 py-0.5 border rounded-full text-[10px] whitespace-nowrap",
						level.className,
					)}
				>
					{level.label}
				</span>
			</div>
			<p className="text-muted-foreground text-xs leading-relaxed">
				{suggestion.detail}
			</p>
			{suggestion.action && (
				<Link
					href={suggestion.action.href}
					className="flex items-center gap-1 w-fit font-medium text-primary text-xs hover:underline"
				>
					{suggestion.action.label}
					<ArrowRight className="size-3" />
				</Link>
			)}
		</li>
	);
}

function GoalList({ goals, empty }: { goals: GoalItem[]; empty: string }) {
	if (goals.length === 0) return <Empty>{empty}</Empty>;
	return (
		<ul className="flex flex-col gap-2">
			{goals.map((goal) => (
				<li
					key={goal.id}
					className="flex flex-col gap-1.5 bg-muted/30 p-3 border rounded-xl"
				>
					<div className="flex justify-between items-center gap-2">
						<p className="font-medium text-sm truncate">
							{goal.title}
						</p>
						<span
							className={cn(
								"px-2 py-0.5 rounded-full text-[10px] whitespace-nowrap",
								paceDisplay[goal.pace].badgeClassName,
							)}
						>
							{paceDisplay[goal.pace].label}
						</span>
					</div>
					<p className="text-muted-foreground text-xs">
						Prazo {formatDate(goal.targetDate)}
						{goal.percent !== null &&
							` · ${goal.percent}% das etapas`}
						{goal.overdueMilestones > 0 &&
							` · ${goal.overdueMilestones} etapa${goal.overdueMilestones > 1 ? "s" : ""} vencida${goal.overdueMilestones > 1 ? "s" : ""}`}
					</p>
				</li>
			))}
		</ul>
	);
}

function DailyChart({ data }: { data: AnalyticsSnapshot["daily"] }) {
	const dense = data.length > 14;
	return (
		<div className="h-56">
			<ResponsiveContainer width="100%" height="100%">
				<BarChart
					data={data}
					margin={{ top: 4, right: 4, left: -24, bottom: 0 }}
				>
					<CartesianGrid
						vertical={false}
						strokeDasharray="3 3"
						className="stroke-border"
					/>
					<XAxis
						dataKey={dense ? "date" : "label"}
						tickFormatter={dense ? formatDate : undefined}
						tickLine={false}
						axisLine={false}
						fontSize={11}
						minTickGap={12}
					/>
					<YAxis
						allowDecimals={false}
						tickLine={false}
						axisLine={false}
						fontSize={11}
					/>
					<Tooltip
						cursor={{ fill: "var(--muted)" }}
						labelFormatter={(_, payload) => {
							const date = payload?.[0]?.payload?.date as
								| string
								| undefined;
							return date ? formatDate(date) : "";
						}}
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
						fill={TODO_COLOR}
					/>
					<Bar
						dataKey="habits"
						name="Hábitos"
						stackId="a"
						fill={HABIT_COLOR}
						radius={[4, 4, 0, 0]}
					/>
				</BarChart>
			</ResponsiveContainer>
		</div>
	);
}

function CountChart({
	data,
	dataKey,
	height = "h-44",
}: {
	data: Array<Record<string, string | number>>;
	dataKey: string;
	height?: string;
}) {
	return (
		<div className={height}>
			<ResponsiveContainer width="100%" height="100%">
				<BarChart
					data={data}
					margin={{ top: 4, right: 4, left: -24, bottom: 0 }}
				>
					<CartesianGrid
						vertical={false}
						strokeDasharray="3 3"
						className="stroke-border"
					/>
					<XAxis
						dataKey={dataKey}
						tickLine={false}
						axisLine={false}
						fontSize={11}
						minTickGap={4}
					/>
					<YAxis
						allowDecimals={false}
						tickLine={false}
						axisLine={false}
						fontSize={11}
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
						dataKey="count"
						name="Conclusões"
						fill={TODO_COLOR}
						radius={[4, 4, 0, 0]}
					/>
				</BarChart>
			</ResponsiveContainer>
		</div>
	);
}

// ---------- Abas ----------

function OverviewTab({
	data,
	rangeLabel,
}: { data: AnalyticsSnapshot; rangeLabel: string }) {
	const { summary, recurring, punctuality, habits, goals } = data;
	return (
		<div className="flex flex-col gap-4">
			<div className="gap-3 grid grid-cols-2 lg:grid-cols-4">
				<Kpi
					icon={<CheckCircle2 className="size-3.5" />}
					label="Conclusões"
					value={summary.completions}
					hint={`Tarefas concluídas e hábitos registrados nos ${rangeLabel}.`}
					footer={<Trend percent={summary.trendPercent} />}
				/>
				<Kpi
					icon={<CalendarCheck className="size-3.5" />}
					label="Consistência"
					value={summary.consistency}
					suffix="%"
					hint={`${summary.activeDays} de ${data.period.days} dias com pelo menos uma conclusão.`}
				/>
				<Kpi
					icon={<Flame className="size-3.5" />}
					label="Sequência"
					value={summary.currentStreak}
					suffix={summary.currentStreak === 1 ? "dia" : "dias"}
					hint={`Dias seguidos com atividade. Recorde: ${summary.longestStreak} ${summary.longestStreak === 1 ? "dia" : "dias"}.`}
				/>
				<Kpi
					icon={<Clock className="size-3.5" />}
					label="Tempo dedicado"
					value={formatMinutes(summary.estimatedMinutes)}
					hint={`Estimado pelo tempo informado em cada tarefa (ou pela dificuldade). ${formatMinutes(data.time.perActiveDay)} por dia ativo.`}
				/>
			</div>

			<div className="gap-4 grid lg:grid-cols-5">
				<Panel
					title="Sugestões de gestão"
					icon={<Lightbulb className="size-4" />}
					className="lg:col-span-2"
				>
					{data.suggestions.length === 0 ? (
						<Empty>
							Tudo em dia. Nenhum ponto de atenção nos números
							deste período.
						</Empty>
					) : (
						<ul className="flex flex-col gap-2">
							{data.suggestions.map((suggestion) => (
								<SuggestionCard
									key={suggestion.id}
									suggestion={suggestion}
								/>
							))}
						</ul>
					)}
				</Panel>
				<Panel
					title="Conclusões por dia"
					icon={<TrendingUp className="size-4" />}
					className="lg:col-span-3"
					action={
						<span className="flex gap-3 text-muted-foreground text-xs">
							<span className="flex items-center gap-1">
								<span className="bg-primary rounded-sm size-2" />
								Tarefas
							</span>
							<span className="flex items-center gap-1">
								<span className="bg-[var(--chart-2)] rounded-sm size-2" />
								Hábitos
							</span>
						</span>
					}
				>
					<DailyChart data={data.daily} />
				</Panel>
			</div>

			<div className="gap-3 grid grid-cols-2 lg:grid-cols-4">
				<Kpi
					icon={<Repeat className="size-3.5" />}
					label="Recorrentes cumpridas"
					value={recurring.rate ?? "—"}
					suffix={recurring.rate !== null ? "%" : undefined}
					hint={
						recurring.rate !== null
							? `${recurring.done} de ${recurring.expected} ocorrências previstas.`
							: "Nenhuma ocorrência prevista no período."
					}
				/>
				<Kpi
					icon={<AlertTriangle className="size-3.5" />}
					label="No prazo"
					value={punctuality.rate ?? "—"}
					suffix={punctuality.rate !== null ? "%" : undefined}
					hint={
						punctuality.rate !== null
							? `${punctuality.onTime} de ${punctuality.completedWithDueDate} tarefas com prazo. ${punctuality.overdue.length} vencida(s) em aberto.`
							: `Nenhuma tarefa com prazo concluída. ${punctuality.overdue.length} vencida(s) em aberto.`
					}
				/>
				<Kpi
					icon={<CalendarCheck className="size-3.5" />}
					label="Hábitos em dia"
					value={habits.acquireScore ?? "—"}
					suffix={habits.acquireScore !== null ? "%" : undefined}
					hint="Média dos dias com registro nos hábitos a adquirir."
				/>
				<Kpi
					icon={<Target className="size-3.5" />}
					label="Metas alcançadas"
					value={goals.successRate ?? "—"}
					suffix={goals.successRate !== null ? "%" : undefined}
					hint={`Concluídas entre as encerradas (sem contar canceladas). ${goals.active} em andamento.`}
				/>
			</div>
		</div>
	);
}

function TasksTab({ data }: { data: AnalyticsSnapshot }) {
	const { recurring, punctuality, schedule, tags } = data;
	return (
		<div className="gap-4 grid lg:grid-cols-2">
			<Panel
				title="Cumprimento das recorrentes"
				icon={<Repeat className="size-4" />}
			>
				<p className="text-muted-foreground text-xs">
					Ocorrências feitas ÷ previstas pela regra de recorrência. O
					dia de hoje só conta depois de feito.
				</p>
				{recurring.items.length === 0 ? (
					<Empty>
						Nenhuma tarefa recorrente com ocorrência prevista no
						período.
					</Empty>
				) : (
					<ul className="flex flex-col gap-3">
						{recurring.items.map((item) => (
							<li key={item.id} className="flex flex-col gap-1">
								<div className="flex justify-between gap-2 text-sm">
									<span className="truncate">
										{item.title}
									</span>
									<span className="text-muted-foreground tabular-nums">
										{item.done}/{item.expected} ·{" "}
										{item.rate}%
									</span>
								</div>
								<RateBar value={item.rate} />
							</li>
						))}
					</ul>
				)}
			</Panel>

			<div className="flex flex-col gap-4">
				<Panel
					title="Prazos"
					icon={<AlertTriangle className="size-4" />}
				>
					<div className="gap-3 grid grid-cols-2">
						<div>
							<p className="font-bold text-2xl">
								{punctuality.rate ?? "—"}
								{punctuality.rate !== null && "%"}
							</p>
							<p className="text-muted-foreground text-xs">
								entregues no prazo ({punctuality.onTime} de{" "}
								{punctuality.completedWithDueDate})
							</p>
						</div>
						<div>
							<p className="font-bold text-2xl">
								{punctuality.overdue.length}
							</p>
							<p className="text-muted-foreground text-xs">
								com prazo vencido, em aberto
							</p>
						</div>
					</div>
					{punctuality.overdue.length > 0 && (
						<ul className="flex flex-col gap-1.5">
							{punctuality.overdue.map((item) => (
								<li
									key={item.id}
									className="flex justify-between gap-2 text-sm"
								>
									<span className="truncate">
										{item.title}
									</span>
									<span className="text-red-600 dark:text-red-400 text-xs whitespace-nowrap">
										{item.daysLate}{" "}
										{item.daysLate === 1 ? "dia" : "dias"}{" "}
										de atraso
									</span>
								</li>
							))}
						</ul>
					)}
				</Panel>

				<Panel
					title="Horário planejado"
					icon={<Clock className="size-4" />}
				>
					{schedule.rate === null ? (
						<Empty>
							Nenhuma tarefa com horário concluída no período. Dê
							um horário às tarefas para comparar o planejado com
							o real.
						</Empty>
					) : (
						<>
							<div className="gap-3 grid grid-cols-2">
								<div>
									<p className="font-bold text-2xl">
										{schedule.rate}%
									</p>
									<p className="text-muted-foreground text-xs">
										no horário ({schedule.onTime} de{" "}
										{schedule.withTime}), até{" "}
										{SCHEDULE_TOLERANCE_MINUTES} min depois
										do fim do bloco
									</p>
								</div>
								<div>
									<p className="font-bold text-2xl">
										{schedule.typicalDelayMinutes !== null
											? formatDelay(
													schedule.typicalDelayMinutes,
												)
											: "—"}
									</p>
									<p className="text-muted-foreground text-xs">
										atraso típico quando passa do horário
									</p>
								</div>
							</div>
							<ul className="flex flex-col gap-3">
								{schedule.byPeriod
									.filter((item) => item.rate !== null)
									.map((item) => (
										<li
											key={item.period}
											className="flex flex-col gap-1"
										>
											<div className="flex justify-between gap-2 text-sm">
												<span className="capitalize">
													{item.period}
												</span>
												<span className="text-muted-foreground tabular-nums">
													{item.onTime}/{item.planned}{" "}
													· {item.rate}%
												</span>
											</div>
											<RateBar value={item.rate ?? 0} />
										</li>
									))}
							</ul>
						</>
					)}
				</Panel>

				<Panel title="Por tag" icon={<Tag className="size-4" />}>
					{tags.length === 0 ? (
						<Empty>
							Nenhuma tag usada nas tarefas e hábitos deste
							período.
						</Empty>
					) : (
						<table className="w-full text-sm">
							<thead>
								<tr className="text-muted-foreground text-xs text-left">
									<th className="pb-1 font-normal">Tag</th>
									<th className="pb-1 font-normal text-right">
										Concluídas
									</th>
									<th className="pb-1 font-normal text-right">
										Em aberto
									</th>
								</tr>
							</thead>
							<tbody>
								{tags.slice(0, 10).map((tag) => (
									<tr key={tag.tag} className="border-t">
										<td className="py-1.5 truncate">
											{tag.tag}
										</td>
										<td className="py-1.5 text-right tabular-nums">
											{tag.completions}
										</td>
										<td className="py-1.5 text-right tabular-nums">
											{tag.open}
										</td>
									</tr>
								))}
							</tbody>
						</table>
					)}
				</Panel>
			</div>
		</div>
	);
}

function HabitsTab({ data }: { data: AnalyticsSnapshot }) {
	const { habits } = data;
	return (
		<Panel
			title="Hábitos em andamento"
			icon={<CalendarCheck className="size-4" />}
		>
			<p className="text-muted-foreground text-xs">
				A adquirir: % dos dias com registro. A abandonar: % dos dias sem
				recaída. Em ambos, maior é melhor. A seta compara com o período
				anterior.
			</p>
			{habits.items.length === 0 ? (
				<Empty>Nenhum hábito em andamento.</Empty>
			) : (
				<ul className="gap-x-8 gap-y-3 grid md:grid-cols-2">
					{habits.items.map((habit) => {
						const delta =
							habit.previousScore === null
								? null
								: habit.score - habit.previousScore;
						return (
							<li key={habit.id} className="flex flex-col gap-1">
								<div className="flex justify-between items-center gap-2 text-sm">
									<span className="truncate">
										{habit.title}
										<span className="ml-1.5 text-muted-foreground text-xs">
											{habit.direction === "adquirir"
												? "a adquirir"
												: "a abandonar"}
										</span>
									</span>
									<span className="flex items-center gap-1 tabular-nums whitespace-nowrap">
										{habit.score}%
										{delta !== null && delta !== 0 && (
											<span
												className={cn(
													"text-xs",
													delta > 0
														? "text-emerald-600 dark:text-emerald-400"
														: "text-red-600 dark:text-red-400",
												)}
											>
												{delta > 0 ? "▲" : "▼"}
												{Math.abs(delta)}
											</span>
										)}
									</span>
								</div>
								<RateBar value={habit.score} />
								<p className="text-muted-foreground text-xs">
									{habit.direction === "adquirir"
										? `${habit.daysWithEntry} de ${habit.days} dias com registro`
										: `${habit.days - habit.daysWithEntry} de ${habit.days} dias sem recaída`}
								</p>
							</li>
						);
					})}
				</ul>
			)}
		</Panel>
	);
}

function GoalsTab({ data }: { data: AnalyticsSnapshot }) {
	const { goals } = data;
	return (
		<div className="flex flex-col gap-4">
			<div className="gap-3 grid grid-cols-2 lg:grid-cols-4">
				<Kpi
					icon={<Target className="size-3.5" />}
					label="Em andamento"
					value={goals.active}
					hint="Metas ativas agora."
				/>
				<Kpi
					icon={<CheckCircle2 className="size-3.5" />}
					label="Encerradas no período"
					value={goals.closedInPeriod}
					hint={`${goals.completedInPeriod} concluída(s) com sucesso.`}
				/>
				<Kpi
					icon={<TrendingUp className="size-3.5" />}
					label="Taxa de êxito"
					value={goals.successRate ?? "—"}
					suffix={goals.successRate !== null ? "%" : undefined}
					hint="Concluídas ÷ (concluídas + não alcançadas), em todo o histórico."
				/>
				<Kpi
					icon={<Target className="size-3.5" />}
					label="Progresso médio"
					value={goals.averageProgress ?? "—"}
					suffix={goals.averageProgress !== null ? "%" : undefined}
					hint="Média das etapas concluídas nas metas ativas que têm etapas."
				/>
			</div>
			<div className="gap-4 grid lg:grid-cols-3">
				<Panel
					title="Atrasadas"
					icon={<AlertTriangle className="size-4" />}
				>
					<GoalList
						goals={goals.atRisk}
						empty="Nenhuma meta atrasada."
					/>
				</Panel>
				<Panel
					title="Prontas para concluir"
					icon={<CheckCircle2 className="size-4" />}
				>
					<GoalList
						goals={goals.readyToComplete}
						empty="Nenhuma meta com todas as etapas feitas."
					/>
				</Panel>
				<Panel
					title="Sem etapas"
					icon={<Lightbulb className="size-4" />}
				>
					<GoalList
						goals={goals.withoutMilestones}
						empty="Todas as metas ativas têm etapas."
					/>
				</Panel>
			</div>
		</div>
	);
}

function PatternsTab({ data }: { data: AnalyticsSnapshot }) {
	const { patterns, time } = data;
	const hours = patterns.byHour
		.filter((item) => item.hour >= 5)
		.map((item) => ({ hora: `${item.hour}h`, count: item.count }));
	return (
		<div className="gap-4 grid lg:grid-cols-2">
			<Panel
				title="Por dia da semana"
				icon={<CalendarCheck className="size-4" />}
			>
				<p className="text-muted-foreground text-xs">
					{patterns.bestWeekday
						? `Seu dia mais produtivo é ${patterns.bestWeekday}.`
						: "Sem conclusões no período."}
				</p>
				<CountChart data={patterns.byWeekday} dataKey="label" />
			</Panel>
			<Panel title="Por horário" icon={<Clock className="size-4" />}>
				<p className="text-muted-foreground text-xs">
					{patterns.bestHour !== null
						? `Você conclui mais por volta das ${patterns.bestHour}h (horário de Brasília).`
						: "Sem conclusões no período."}
				</p>
				<CountChart data={hours} dataKey="hora" />
			</Panel>
			<Panel
				title="Tempo dedicado"
				icon={<Clock className="size-4" />}
				className="lg:col-span-2"
			>
				<div className="gap-3 grid grid-cols-2 md:grid-cols-4">
					<div>
						<p className="font-bold text-xl">
							{formatMinutes(time.estimatedMinutes)}
						</p>
						<p className="text-muted-foreground text-xs">
							no período
						</p>
					</div>
					<div>
						<p className="font-bold text-xl">
							{formatMinutes(time.todoMinutes)}
						</p>
						<p className="text-muted-foreground text-xs">
							em tarefas
						</p>
					</div>
					<div>
						<p className="font-bold text-xl">
							{formatMinutes(time.habitMinutes)}
						</p>
						<p className="text-muted-foreground text-xs">
							em hábitos
						</p>
					</div>
					<div>
						<p className="font-bold text-xl">
							{time.withEstimatePercent ?? "—"}
							{time.withEstimatePercent !== null && "%"}
						</p>
						<p className="text-muted-foreground text-xs">
							das tarefas com tempo estimado informado
						</p>
					</div>
				</div>
				<p className="text-muted-foreground text-xs">
					Soma do tempo estimado de cada tarefa concluída. Sem
					estimativa informada, usa a dificuldade (Trivial 10 min,
					Fácil 15, Média 25, Difícil 45); hábitos usam sempre a
					dificuldade.
				</p>
			</Panel>
		</div>
	);
}

// ---------- Página ----------

export function AnalyticsView({
	initialTab = "overview",
}: { initialTab?: string }) {
	const [range, setRange] = useState<AnalyticsRange>("week");
	const { data, isLoading, isError, refetch } = useAnalytics(range);
	const rangeInfo = RANGES.find((item) => item.value === range) ?? RANGES[0];

	return (
		<div className="flex flex-col gap-6 mx-auto p-4 md:p-6 max-w-7xl">
			<PageHeader
				title="Analytics"
				description="Seus números reais, calculados do histórico de conclusões, com sugestões para gerir a rotina."
				actions={
					<fieldset
						className="flex bg-muted p-1 rounded-full"
						aria-label="Período"
					>
						{RANGES.map((item) => (
							<button
								key={item.value}
								type="button"
								onClick={() => setRange(item.value)}
								aria-pressed={range === item.value}
								className={cn(
									"px-3 py-1 rounded-full font-medium text-xs transition-colors",
									range === item.value
										? "bg-background shadow-sm"
										: "text-muted-foreground hover:text-foreground",
								)}
							>
								{item.label}
							</button>
						))}
					</fieldset>
				}
			/>

			{isError ? (
				<div className="flex flex-col items-center gap-3 py-12 text-center">
					<p className="text-muted-foreground">
						Não foi possível carregar a análise.
					</p>
					<Button variant="outline" onClick={() => refetch()}>
						Tentar de novo
					</Button>
				</div>
			) : isLoading || !data ? (
				<div className="gap-3 grid grid-cols-2 lg:grid-cols-4">
					{Array.from({ length: 8 }, (_, i) => (
						// biome-ignore lint/suspicious/noArrayIndexKey: esqueleto fixo, sem identidade.
						<PanelSkeleton key={i} className="h-28" />
					))}
				</div>
			) : (
				<Tabs defaultValue={initialTab} className="gap-4">
					<TabsList className="justify-start max-w-full overflow-x-auto">
						<TabsTrigger value="overview">Visão geral</TabsTrigger>
						<TabsTrigger value="tasks">Tarefas</TabsTrigger>
						<TabsTrigger value="habits">Hábitos</TabsTrigger>
						<TabsTrigger value="goals">Metas</TabsTrigger>
						<TabsTrigger value="patterns">Padrões</TabsTrigger>
					</TabsList>
					<TabsContent value="overview">
						<OverviewTab
							data={data}
							rangeLabel={rangeInfo.description}
						/>
					</TabsContent>
					<TabsContent value="tasks">
						<TasksTab data={data} />
					</TabsContent>
					<TabsContent value="habits">
						<HabitsTab data={data} />
					</TabsContent>
					<TabsContent value="goals">
						<GoalsTab data={data} />
					</TabsContent>
					<TabsContent value="patterns">
						<PatternsTab data={data} />
					</TabsContent>
				</Tabs>
			)}
		</div>
	);
}
