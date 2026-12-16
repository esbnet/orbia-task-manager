"use client";

import {
	AlertTriangle,
	CalendarClock,
	CheckCircle2,
	Circle,
	Clock,
	Flag,
	Sparkles,
	Star,
	Target,
	TrendingUp,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Bar, BarChart, Cell, XAxis } from "recharts";

import {
	type ChartConfig,
	ChartContainer,
	ChartTooltip,
} from "@/components/ui/chart";
import {
	diffDaysBetweenIsoDates,
	getTodayDateInSaoPaulo,
} from "@/lib/date-utils";
import {
	type DayPlan,
	describeDueDate,
	formatMinutes,
	loadDisplay,
} from "@/lib/day-plan-display";
import { formatTimeBlock } from "@/lib/todo-schedule";
import { paceDisplay } from "@/lib/goal-progress-display";
import type { Overview, OverviewDay } from "@/lib/overview-stats";
import { cn } from "@/lib/utils";

/* ---------- Peças básicas ---------- */

export function Panel({
	title,
	icon,
	action,
	className,
	children,
}: {
	title: string;
	icon: ReactNode;
	action?: ReactNode;
	className?: string;
	children: ReactNode;
}) {
	return (
		<section
			className={cn(
				"flex flex-col gap-3 bg-card/50 backdrop-blur-[2px] p-4 border rounded-2xl min-h-0 overflow-hidden",
				className,
			)}
		>
			<header className="flex justify-between items-center gap-2 shrink-0">
				<h2 className="flex items-center gap-2 font-semibold text-sm">
					<span className="flex justify-center items-center bg-muted rounded-lg size-7 text-muted-foreground">
						{icon}
					</span>
					{title}
				</h2>
				{action}
			</header>
			{children}
		</section>
	);
}

/** Lista que ocupa o espaço que sobrar; o excesso some sob um degradê, sem rolagem. */
function ClippedList({ children }: { children: ReactNode }) {
	return (
		<ul className="flex flex-col flex-1 gap-1.5 min-h-0 overflow-hidden [mask-image:linear-gradient(to_bottom,black_80%,transparent)]">
			{children}
		</ul>
	);
}

function EmptyState({ icon, text }: { icon: ReactNode; text: string }) {
	return (
		<div className="flex flex-col flex-1 justify-center items-center gap-2 min-h-0 text-muted-foreground text-sm text-center">
			<span className="text-primary">{icon}</span>
			{text}
		</div>
	);
}

export function PanelSkeleton({ className }: { className?: string }) {
	return (
		<div
			className={cn(
				"bg-muted/50 border rounded-2xl min-h-0 animate-pulse",
				className,
			)}
		/>
	);
}

function PanelError() {
	return (
		<EmptyState
			icon={<AlertTriangle className="size-5" />}
			text="Não foi possível carregar estes dados agora."
		/>
	);
}

/* ---------- Anel de progresso ---------- */

export function ProgressRing({
	percent,
	size = 64,
	stroke = 7,
	children,
}: {
	percent: number;
	size?: number;
	stroke?: number;
	children?: ReactNode;
}) {
	const radius = (size - stroke) / 2;
	const circumference = 2 * Math.PI * radius;
	const offset = circumference * (1 - Math.min(100, percent) / 100);

	return (
		<div
			className="relative shrink-0"
			style={{ width: size, height: size }}
		>
			<svg
				width={size}
				height={size}
				className="-rotate-90"
				role="img"
				aria-label={`${percent}% concluído`}
			>
				<circle
					cx={size / 2}
					cy={size / 2}
					r={radius}
					fill="none"
					strokeWidth={stroke}
					className="stroke-muted"
				/>
				<circle
					cx={size / 2}
					cy={size / 2}
					r={radius}
					fill="none"
					strokeWidth={stroke}
					strokeLinecap="round"
					strokeDasharray={circumference}
					strokeDashoffset={offset}
					className="stroke-primary transition-[stroke-dashoffset] duration-1000 ease-out"
				/>
			</svg>
			<div className="absolute inset-0 flex justify-center items-center">
				{children}
			</div>
		</div>
	);
}

/* ---------- Foco do dia ---------- */

export function FocusPanel({
	plan,
	overview,
	isError,
	className,
}: {
	plan: DayPlan | undefined;
	overview: Overview;
	isError: boolean;
	className?: string;
}) {
	const hasFocus = (plan?.focus.length ?? 0) > 0;
	const focusDone = plan?.focus.filter((item) => item.completed).length ?? 0;
	const focusIds = new Set(plan?.focus.map((item) => item.id));
	const otherPending = overview.pendingTodos.filter(
		(todo) => !focusIds.has(todo.id),
	);
	const load = plan?.load;
	const loadStyle = load ? loadDisplay[load.status] : null;

	return (
		<Panel
			title={hasFocus ? "Foco do dia" : "Pendentes hoje"}
			icon={<Star className="size-4" />}
			className={className}
			action={
				hasFocus && plan ? (
					<span className="tabular-nums text-muted-foreground text-xs">
						{focusDone}/{plan.focus.length} feitas
					</span>
				) : (
					<span className="tabular-nums text-muted-foreground text-xs">
						{overview.pendingTodos.length} tarefa
						{overview.pendingTodos.length === 1 ? "" : "s"}
					</span>
				)
			}
		>
			{isError ? (
				<PanelError />
			) : hasFocus && plan ? (
				<ClippedList>
					{plan.focus.map((item) => (
						<li
							key={item.id}
							className="flex items-center gap-2.5 bg-muted/40 px-3 py-2 rounded-xl"
						>
							{item.completed ? (
								<CheckCircle2 className="size-4 text-emerald-500 shrink-0" />
							) : (
								<Circle className="size-4 text-primary shrink-0" />
							)}
							<span
								className={cn(
									"flex-1 text-sm truncate",
									item.completed &&
										"text-muted-foreground line-through",
								)}
							>
								{item.title}
							</span>
							{item.scheduledTime ? (
								<span className="tabular-nums text-muted-foreground text-xs">
									{formatTimeBlock(
										item.scheduledTime,
										item.estimatedMinutes,
									)}
								</span>
							) : item.estimatedMinutes ? (
								<span className="tabular-nums text-muted-foreground text-xs">
									{formatMinutes(item.estimatedMinutes)}
								</span>
							) : null}
						</li>
					))}
					{otherPending.length > 0 && (
						<li className="pt-2 pb-0.5 font-medium text-[11px] text-muted-foreground uppercase tracking-wider">
							Também para hoje
						</li>
					)}
					{otherPending.map((todo) => (
						<li
							key={todo.id}
							className="flex items-center gap-2.5 px-3 py-1.5 text-muted-foreground"
						>
							<Circle className="size-3.5 shrink-0" />
							<span className="flex-1 text-sm truncate">
								{todo.title}
							</span>
						</li>
					))}
				</ClippedList>
			) : overview.pendingTodos.length > 0 ? (
				<ClippedList>
					{overview.pendingTodos.map((todo) => (
						<li
							key={todo.id}
							className="flex items-center gap-2.5 bg-muted/40 px-3 py-2 rounded-xl"
						>
							<Circle className="size-4 text-primary shrink-0" />
							<span className="flex-1 text-sm truncate">
								{todo.title}
							</span>
						</li>
					))}
				</ClippedList>
			) : (
				<EmptyState
					icon={<Sparkles className="size-5" />}
					text="Nada pendente por hoje. Aproveite!"
				/>
			)}

			{load && loadStyle && load.availableMinutes > 0 && (
				<div className="space-y-1.5 pt-1 shrink-0">
					<div className="flex justify-between items-center text-xs">
						<span className="flex items-center gap-1.5 text-muted-foreground">
							<Clock className="size-3.5" />
							{formatMinutes(load.plannedMinutes)} de{" "}
							{formatMinutes(load.availableMinutes)} planejados
						</span>
						<span
							className={cn(
								"font-medium",
								loadStyle.textClassName,
							)}
						>
							{loadStyle.label}
						</span>
					</div>
					<div className="bg-muted rounded-full h-1.5 overflow-hidden">
						<div
							className={cn(
								"rounded-full h-full transition-[width] duration-700",
								loadStyle.barClassName,
							)}
							style={{ width: `${Math.min(100, load.percent)}%` }}
						/>
					</div>
				</div>
			)}
		</Panel>
	);
}

/* ---------- Atividade da semana ---------- */

const activityConfig = {
	todos: { label: "Tarefas", color: "var(--primary)" },
	habits: { label: "Hábitos", color: "var(--chart-2)" },
} satisfies ChartConfig;

function ActivityTooltip({
	active,
	payload,
}: {
	active?: boolean;
	payload?: Array<{ payload: OverviewDay }>;
}) {
	const day = active ? payload?.[0]?.payload : undefined;
	if (!day) return null;
	const [year, month, date] = day.date.split("-");
	return (
		<div className="bg-popover shadow-lg px-3 py-2 border rounded-lg text-xs">
			<p className="mb-1 font-semibold">
				{day.label}, {date}/{month}/{year.slice(2)}
			</p>
			<p className="flex items-center gap-1.5">
				<span className="bg-primary rounded-sm size-2" /> Tarefas:{" "}
				<b>{day.todos}</b>
			</p>
			<p className="flex items-center gap-1.5">
				<span className="bg-[var(--chart-2)] rounded-sm size-2" />{" "}
				Hábitos: <b>{day.habits}</b>
			</p>
		</div>
	);
}

export function ActivityPanel({
	overview,
	isError,
	className,
}: {
	overview: Overview;
	isError: boolean;
	className?: string;
}) {
	const { week } = overview;

	return (
		<Panel
			title="Últimos 7 dias"
			icon={<TrendingUp className="size-4" />}
			className={className}
			action={
				<div className="flex items-center gap-3 text-muted-foreground text-xs">
					<span className="flex items-center gap-1.5">
						<span className="bg-primary rounded-sm size-2" />{" "}
						Tarefas
					</span>
					<span className="flex items-center gap-1.5">
						<span className="bg-[var(--chart-2)] rounded-sm size-2" />{" "}
						Hábitos
					</span>
				</div>
			}
		>
			{isError ? (
				<PanelError />
			) : (
				<>
					<div className="hidden gap-2 md:grid grid-cols-3 shrink-0">
						<MiniStat
							label="Concluídas"
							value={String(week.total)}
						/>
						<MiniStat
							label="Média/dia"
							value={week.average.toLocaleString("pt-BR")}
						/>
						<MiniStat
							label="Dias ativos"
							value={`${week.activeDays}/7`}
						/>
					</div>
					<ChartContainer
						config={activityConfig}
						className="flex-1 w-full min-h-0 aspect-auto"
					>
						<BarChart
							data={week.days}
							margin={{ top: 4, right: 0, bottom: 0, left: 0 }}
						>
							<XAxis
								dataKey="label"
								tickLine={false}
								axisLine={false}
								tickMargin={6}
								fontSize={11}
							/>
							<ChartTooltip
								cursor={{
									fill: "var(--muted)",
									opacity: 0.5,
									radius: 8,
								}}
								content={<ActivityTooltip />}
							/>
							<Bar
								dataKey="habits"
								stackId="a"
								fill="var(--chart-2)"
								radius={[0, 0, 4, 4]}
							/>
							<Bar
								dataKey="todos"
								stackId="a"
								fill="var(--primary)"
								radius={[4, 4, 0, 0]}
							>
								{week.days.map((day) => (
									<Cell
										key={day.date}
										fillOpacity={day.isToday ? 1 : 0.75}
									/>
								))}
							</Bar>
						</BarChart>
					</ChartContainer>
					{week.best && (
						<p className="max-md:[@media(max-height:700px)]:hidden text-muted-foreground text-xs shrink-0">
							Melhor dia:{" "}
							<b className="text-foreground">{week.best.label}</b>{" "}
							com {week.best.total} conclus
							{week.best.total === 1 ? "ão" : "ões"}
						</p>
					)}
				</>
			)}
		</Panel>
	);
}

function MiniStat({ label, value }: { label: string; value: string }) {
	return (
		<div className="bg-muted/40 px-3 py-2 rounded-xl">
			<p className="font-bold tabular-nums text-lg leading-tight">
				{value}
			</p>
			<p className="text-[11px] text-muted-foreground">{label}</p>
		</div>
	);
}

/* ---------- Atenção: prazos ---------- */

interface AttentionItem {
	id: string;
	title: string;
	label: string;
	tone: "late" | "soon";
	kind: "todo" | "goal";
}

function attentionItems(
	plan: DayPlan | undefined,
	overview: Overview,
): AttentionItem[] {
	const today = getTodayDateInSaoPaulo();
	const items: AttentionItem[] = [];

	for (const todo of [...(plan?.overdue ?? []), ...(plan?.dueSoon ?? [])]) {
		const due = describeDueDate(
			todo.dueDate,
			today,
			diffDaysBetweenIsoDates,
		);
		if (!due) continue;
		items.push({
			id: `todo-${todo.id}`,
			title: todo.title,
			label: due.label,
			tone: due.tone === "late" ? "late" : "soon",
			kind: "todo",
		});
	}

	for (const goal of overview.goals.upcoming) {
		if (goal.daysLeft > 7) break;
		const late = goal.daysLeft < 0;
		items.push({
			id: `goal-${goal.id}`,
			title: goal.title,
			label: late
				? `Meta vencida há ${-goal.daysLeft} dia${goal.daysLeft === -1 ? "" : "s"}`
				: goal.daysLeft === 0
					? "Meta vence hoje"
					: `Meta vence em ${goal.daysLeft} dia${goal.daysLeft === 1 ? "" : "s"}`,
			tone: late ? "late" : "soon",
			kind: "goal",
		});
	}

	return items.sort((a, b) =>
		a.tone === b.tone ? 0 : a.tone === "late" ? -1 : 1,
	);
}

export function AttentionPanel({
	plan,
	overview,
	className,
}: {
	plan: DayPlan | undefined;
	overview: Overview;
	className?: string;
}) {
	const items = attentionItems(plan, overview);

	return (
		<Panel
			title="Prazos"
			icon={<CalendarClock className="size-4" />}
			className={className}
			action={
				items.length > 0 ? (
					<span className="bg-red-500/10 px-2 py-0.5 rounded-full font-medium text-red-600 dark:text-red-400 text-xs">
						{items.length}
					</span>
				) : null
			}
		>
			{items.length === 0 ? (
				<EmptyState
					icon={<CheckCircle2 className="size-5" />}
					text="Nenhum prazo apertado."
				/>
			) : (
				<ClippedList>
					{items.map((item) => (
						<li
							key={item.id}
							className="flex items-start gap-2.5 py-1"
						>
							<span
								className={cn(
									"flex justify-center items-center mt-0.5 rounded-md size-6 shrink-0",
									item.tone === "late"
										? "bg-red-500/10 text-red-600 dark:text-red-400"
										: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
								)}
							>
								{item.kind === "goal" ? (
									<Flag className="size-3.5" />
								) : (
									<AlertTriangle className="size-3.5" />
								)}
							</span>
							<div className="min-w-0">
								<p className="text-sm truncate">{item.title}</p>
								<p
									className={cn(
										"text-xs",
										item.tone === "late"
											? "text-red-600 dark:text-red-400"
											: "text-muted-foreground",
									)}
								>
									{item.label}
								</p>
							</div>
						</li>
					))}
				</ClippedList>
			)}
		</Panel>
	);
}

/* ---------- Metas ---------- */

export function GoalsPanel({
	overview,
	className,
}: {
	overview: Overview;
	className?: string;
}) {
	const { goals } = overview;

	return (
		<Panel
			title="Metas em andamento"
			icon={<Target className="size-4" />}
			className={className}
			action={
				<Link
					href="/tasks"
					className="text-muted-foreground hover:text-foreground text-xs transition-colors"
				>
					Ver todas
				</Link>
			}
		>
			{goals.upcoming.length === 0 ? (
				<EmptyState
					icon={<Target className="size-5" />}
					text="Nenhuma meta ativa."
				/>
			) : (
				<ClippedList>
					{goals.upcoming.map((goal) => {
						const pace = goal.pace
							? paceDisplay[goal.pace as keyof typeof paceDisplay]
							: undefined;
						return (
							<li key={goal.id} className="space-y-1.5 py-1">
								<div className="flex justify-between items-center gap-2">
									<p className="text-sm truncate">
										{goal.title}
									</p>
									<span className="tabular-nums text-muted-foreground text-xs shrink-0">
										{goal.percent === null
											? "—"
											: `${goal.percent}%`}
									</span>
								</div>
								<div className="bg-muted rounded-full h-1.5 overflow-hidden">
									<div
										className={cn(
											"rounded-full h-full",
											pace?.barClassName ?? "bg-primary",
										)}
										style={{
											width: `${goal.percent ?? 0}%`,
										}}
									/>
								</div>
							</li>
						);
					})}
				</ClippedList>
			)}
		</Panel>
	);
}
