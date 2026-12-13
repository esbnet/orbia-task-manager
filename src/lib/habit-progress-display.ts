import type { HabitDirection } from "@/domain/entities/habit";
import type {
	HabitProgress,
	HabitTrend,
} from "@/domain/services/habit-progress-service";
import {
	ArrowDownRight,
	ArrowUpRight,
	HelpCircle,
	type LucideIcon,
	Minus,
} from "lucide-react";

export type { HabitDirection, HabitProgress, HabitTrend };

/** Item de progresso por hábito, como devolvido por /api/analytics/habits. */
export interface HabitProgressItemView extends HabitProgress {
	habitId: string;
	habitTitle: string;
}

export interface HabitsProgressSummaryView {
	habits: HabitProgressItemView[];
	totals: {
		adquirir: number;
		abandonar: number;
		aproximando: number;
		afastando: number;
		estavel: number;
		semDados: number;
	};
}

export const directionLabels: Record<HabitDirection, string> = {
	adquirir: "Adquirir",
	abandonar: "Abandonar",
};

interface TrendDisplay {
	label: string;
	icon: LucideIcon;
	/** Classes de texto e fundo; verde = rumo ao êxito, vermelho = se afastando. */
	className: string;
}

export const trendDisplay: Record<HabitTrend, TrendDisplay> = {
	aproximando: {
		label: "Aproximando do êxito",
		icon: ArrowUpRight,
		className:
			"bg-green-50 text-green-700 border-green-200 dark:bg-green-900/30 dark:text-green-300 dark:border-green-700",
	},
	afastando: {
		label: "Afastando do êxito",
		icon: ArrowDownRight,
		className:
			"bg-red-50 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-700",
	},
	estavel: {
		label: "Estável",
		icon: Minus,
		className:
			"bg-slate-50 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-600",
	},
	"sem-dados": {
		label: "Sem dados suficientes",
		icon: HelpCircle,
		className:
			"bg-slate-50 text-slate-500 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-600",
	},
};

/** Descreve a janela comparada: "7 dias", "4 semanas" ou "3 meses". */
export function describeWindow(windowDays: number): string {
	if (windowDays === 28) return "4 semanas";
	if (windowDays === 90) return "3 meses";
	return `${windowDays} dias`;
}

/** Ex.: "5 registros nos últimos 7 dias (antes: 2, +150%)". */
export function describeFrequency(progress: HabitProgress): string {
	const noun = progress.direction === "abandonar" ? "ocorrência" : "registro";
	const plural = progress.currentCount === 1 ? noun : `${noun}s`;
	const change =
		progress.changePercent === null
			? ""
			: `, ${progress.changePercent > 0 ? "+" : ""}${progress.changePercent}%`;
	return `${progress.currentCount} ${plural} nos últimos ${describeWindow(progress.windowDays)} (antes: ${progress.previousCount}${change})`;
}
