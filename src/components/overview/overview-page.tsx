"use client";

import {
	AlertTriangle,
	ArrowRight,
	CheckCircle2,
	Lightbulb,
	ListTodo,
	Repeat,
	Target,
	Trophy,
} from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import type { ReactNode } from "react";

import { OrbitBackground } from "@/components/layout/orbit-background";
import { RollingNumber } from "@/components/motion/rolling-number";
import { Button } from "@/components/ui/button";
import { useAnalytics } from "@/hooks/use-analytics";
import { useOverview } from "@/hooks/use-overview";
import { cn } from "@/lib/utils";
import {
	ActivityPanel,
	AttentionPanel,
	FocusPanel,
	GoalsPanel,
	PanelSkeleton,
	ProgressRing,
} from "./overview-widgets";

const TIME_ZONE = "America/Sao_Paulo";

function greeting(now: Date): string {
	const hour = Number(
		new Intl.DateTimeFormat("pt-BR", {
			hour: "numeric",
			hour12: false,
			timeZone: TIME_ZONE,
		}).format(now),
	);
	if (hour < 5) return "Boa noite";
	if (hour < 12) return "Bom dia";
	if (hour < 18) return "Boa tarde";
	return "Boa noite";
}

function todayLabel(now: Date): string {
	return new Intl.DateTimeFormat("pt-BR", {
		weekday: "long",
		day: "numeric",
		month: "long",
		timeZone: TIME_ZONE,
	}).format(now);
}

const appear = (delay: number) => ({
	initial: { opacity: 0, y: 12 },
	animate: { opacity: 1, y: 0 },
	transition: { delay, duration: 0.4, ease: "easeOut" as const },
});

function StatCard({
	icon,
	label,
	value,
	suffix,
	detail,
	accent,
	children,
	delay,
}: {
	icon: ReactNode;
	label: string;
	value: number;
	suffix?: string;
	detail?: ReactNode;
	accent: string;
	children?: ReactNode;
	delay: number;
}) {
	return (
		<motion.div
			{...appear(delay)}
			className="relative flex items-center gap-3 bg-card/50 backdrop-blur-[2px] p-3 md:p-4 [@media(max-height:700px)]:py-2 border rounded-2xl overflow-hidden"
		>
			<div
				aria-hidden
				className={cn(
					"-top-8 -right-8 absolute opacity-20 blur-2xl rounded-full size-24",
					accent,
				)}
			/>
			{children}
			<div className="min-w-0">
				<p className="flex items-center gap-1.5 text-muted-foreground text-xs">
					{icon}
					<span className="truncate">{label}</span>
				</p>
				<p className="flex items-baseline gap-1 mt-1 font-bold text-2xl md:text-3xl tracking-tight">
					<RollingNumber value={value} />
					{suffix && (
						<span className="font-medium text-muted-foreground text-sm">
							{suffix}
						</span>
					)}
				</p>
				{detail && (
					<div className="[@media(max-height:700px)]:hidden mt-0.5 text-muted-foreground text-xs truncate">
						{detail}
					</div>
				)}
			</div>
		</motion.div>
	);
}

/**
 * Painel inicial: um resumo do dia que cabe na tela, sem rolagem.
 * O trabalho com as tarefas acontece no quadro (/tasks).
 */
/** Faixa com a sugestão mais urgente dos últimos 7 dias; some quando não há nenhuma. */
function TopSuggestion() {
	const { data } = useAnalytics("week");
	const suggestion = data?.suggestions[0];
	if (!suggestion) return null;
	const urgent = suggestion.level === "alta";

	return (
		<motion.div {...appear(0.2)} className="shrink-0">
			<Link
				href="/analytics"
				className={cn(
					"flex items-center gap-3 bg-card/50 backdrop-blur-[2px] px-3 md:px-4 py-2.5 border rounded-2xl transition-colors hover:bg-card/80",
					urgent && "border-red-500/40",
				)}
			>
				<span
					className={cn(
						"flex justify-center items-center rounded-lg size-7 shrink-0",
						urgent
							? "bg-red-500/10 text-red-600 dark:text-red-400"
							: "bg-primary/10 text-primary",
					)}
				>
					<Lightbulb className="size-4" />
				</span>
				<span className="flex-1 min-w-0">
					<span className="block font-medium text-sm truncate">
						{suggestion.title}
					</span>
					<span className="hidden md:block text-muted-foreground text-xs truncate">
						{suggestion.detail}
					</span>
				</span>
				<span className="flex items-center gap-1 text-muted-foreground text-xs whitespace-nowrap">
					{data.suggestions.length > 1
						? `+${data.suggestions.length - 1} sugestões`
						: "Ver análise"}
					<ArrowRight className="size-3.5" />
				</span>
			</Link>
		</motion.div>
	);
}

export function OverviewPage({ firstName }: { firstName?: string }) {
	const {
		overview,
		dayPlan,
		isLoading,
		isDayPlanLoading,
		isWeekError,
		isDayPlanError,
	} = useOverview();
	const now = new Date();
	const { today, goals } = overview;
	const overdueTodos = dayPlan?.overdue.length ?? 0;

	return (
		// data-scroll-lock: o painel ocupa exatamente a tela, então a página não rola
		// (no celular, 100vh passa da área visível e o conteúdo deslizava sob o menu).
		<div
			data-scroll-lock
			className="relative flex flex-col gap-3 md:gap-4 mx-auto px-4 md:px-6 py-3 md:py-5 w-full max-w-7xl h-[calc(100dvh-4rem-1px)] overflow-hidden isolate"
		>
			<OrbitBackground className="opacity-70" />

			{/* Saudação e acesso ao quadro */}
			<motion.header
				{...appear(0)}
				className="flex justify-between items-center gap-3 shrink-0"
			>
				<div className="min-w-0">
					<p className="text-muted-foreground text-xs md:text-sm first-letter:uppercase">
						{todayLabel(now)}
					</p>
					<h1 className="font-bold text-xl md:text-3xl truncate tracking-tight">
						{greeting(now)}
						{firstName ? `, ${firstName}` : ""}
					</h1>
				</div>
				<Button
					asChild
					size="lg"
					className="shadow-lg shadow-primary/20 rounded-full shrink-0"
				>
					<Link href="/tasks">
						<span className="hidden sm:inline">
							Abrir quadro de tarefas
						</span>
						<span className="sm:hidden">Tarefas</span>
						<ArrowRight className="size-4" />
					</Link>
				</Button>
			</motion.header>

			{/* Indicadores */}
			{isLoading ? (
				<div className="gap-3 grid grid-cols-2 lg:grid-cols-4 shrink-0">
					{[0, 1, 2, 3].map((i) => (
						<PanelSkeleton key={i} className="h-20 md:h-24" />
					))}
				</div>
			) : (
				<div className="gap-3 grid grid-cols-2 lg:grid-cols-4 shrink-0">
					<StatCard
						delay={0.05}
						icon={<Trophy className="size-3.5" />}
						label="Progresso de hoje"
						value={today.percent}
						suffix="%"
						accent="bg-primary"
						detail={`${today.done} de ${today.total} concluídas`}
					>
						<div className="hidden md:block">
							<ProgressRing
								percent={today.percent}
								size={56}
								stroke={6}
							>
								<CheckCircle2 className="size-5 text-primary" />
							</ProgressRing>
						</div>
					</StatCard>
					<StatCard
						delay={0.1}
						icon={<ListTodo className="size-3.5" />}
						label="Tarefas pendentes"
						value={today.todosTotal - today.todosDone}
						accent="bg-sky-500"
						detail={
							overdueTodos > 0 ? (
								<span className="flex items-center gap-1 text-red-600 dark:text-red-400">
									<AlertTriangle className="size-3" />
									{overdueTodos} atrasada
									{overdueTodos === 1 ? "" : "s"}
								</span>
							) : (
								`${today.todosDone} feita${today.todosDone === 1 ? "" : "s"} hoje`
							)
						}
					/>
					<StatCard
						delay={0.15}
						icon={<Repeat className="size-3.5" />}
						label="Hábitos hoje"
						value={today.habitsDone}
						suffix={`/ ${today.habitsTotal}`}
						accent="bg-emerald-500"
						detail={
							today.habitsTotal === 0
								? "Nenhum hábito para hoje"
								: today.habitsDone === today.habitsTotal
									? "Todos em dia"
									: `${today.habitsTotal - today.habitsDone} por fazer`
						}
					/>
					<StatCard
						delay={0.2}
						icon={<Target className="size-3.5" />}
						label="Metas ativas"
						value={goals.active}
						accent="bg-violet-500"
						detail={
							goals.overdue > 0 ? (
								<span className="text-red-600 dark:text-red-400">
									{goals.overdue} com prazo vencido
								</span>
							) : goals.averagePercent !== null ? (
								`${goals.averagePercent}% de progresso médio`
							) : goals.completedThisWeek > 0 ? (
								`${goals.completedThisWeek} concluída(s) na semana`
							) : (
								"Sem prazos vencidos"
							)
						}
					/>
				</div>
			)}

			{/* Sugestão de gestão mais importante, calculada pelo Analytics. */}
			<TopSuggestion />

			{/* Painéis: no celular, foco + gráfico; no tablet e desktop, tudo. */}
			<motion.div
				{...appear(0.25)}
				className="flex-1 gap-3 md:gap-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 grid-rows-[minmax(0,1fr)_minmax(0,12rem)] [@media(max-height:700px)]:grid-rows-[minmax(0,1fr)_minmax(0,8.5rem)] md:grid-rows-2 lg:grid-rows-1 min-h-0"
			>
				{isLoading || isDayPlanLoading ? (
					<>
						<PanelSkeleton className="lg:col-span-4 md:row-span-2 lg:row-span-1" />
						<PanelSkeleton className="lg:col-span-5" />
						<PanelSkeleton className="hidden md:block lg:col-span-3" />
					</>
				) : (
					<>
						<FocusPanel
							plan={dayPlan}
							overview={overview}
							isError={isDayPlanError}
							className="lg:col-span-4 md:row-span-2 lg:row-span-1"
						/>
						<ActivityPanel
							overview={overview}
							isError={isWeekError}
							className="lg:col-span-5"
						/>
						<div className="hidden md:flex flex-col gap-3 md:gap-4 lg:col-span-3 min-h-0">
							<AttentionPanel
								plan={dayPlan}
								overview={overview}
								className="flex-1"
							/>
							<GoalsPanel
								overview={overview}
								className="hidden lg:flex flex-1"
							/>
						</div>
					</>
				)}
			</motion.div>
		</div>
	);
}
