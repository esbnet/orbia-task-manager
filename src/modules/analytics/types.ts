import type { GoalPace } from "@/domain/services/goal-progress-service";

/**
 * Analytics calculado a partir do histórico real: cada conclusão de tarefa
 * (TodoLog), cada registro de hábito (HabitEntry) e o estado das metas.
 * Todas as datas são dias do calendário de São Paulo (AAAA-MM-DD).
 */

export type AnalyticsRange = "week" | "month" | "quarter";

/** Folga depois do fim do bloco planejado para a conclusão ainda contar como no horário. */
export const SCHEDULE_TOLERANCE_MINUTES = 15;

export const RANGE_DAYS: Record<AnalyticsRange, number> = {
	week: 7,
	month: 30,
	quarter: 90,
};

// ---------- Entrada ----------

export interface AnalyticsTodo {
	id: string;
	title: string;
	recurrence: "none" | "daily" | "weekly" | "monthly" | "custom";
	recurrenceInterval?: number | null;
	startDate: Date;
	createdAt: Date;
	lastCompletedDate?: string | null;
	/** Prazo (AAAA-MM-DD), só em tarefas pontuais. */
	dueDate?: string | null;
	estimatedMinutes?: number | null;
	difficulty: string;
	tags: string[];
	/** Recorrência interrompida: a tarefa saiu das listas. */
	endedAt?: Date | null;
	/** Interrupções já encerradas: os dias pausados não contam como ocorrência prevista. */
	pauses?: Array<{ pausedAt: Date; resumedAt: Date }>;
}

export interface AnalyticsTodoLog {
	todoId: string;
	title: string;
	completedAt: Date;
	tags: string[];
	/** Dia planejado do que foi concluído (AAAA-MM-DD); ausente em conclusões antigas. */
	scheduledDate?: string | null;
	/** Horário planejado no momento da conclusão (HH:MM); ausente em conclusões antigas. */
	scheduledTime?: string | null;
	/** Duração estimada no momento da conclusão. */
	estimatedMinutes?: number | null;
}

export interface AnalyticsHabit {
	id: string;
	title: string;
	direction: "adquirir" | "abandonar";
	/** Só hábitos em andamento entram na análise. */
	active: boolean;
	difficulty: string;
	tags: string[];
	createdAt: Date;
}

export interface AnalyticsHabitEntry {
	habitId: string;
	timestamp: Date;
}

export interface AnalyticsGoal {
	id: string;
	title: string;
	status: "IN_PROGRESS" | "COMPLETED" | "NOT_ACHIEVED" | "CANCELLED";
	targetDate: Date;
	finishedAt?: Date | null;
	updatedAt: Date;
	progress: {
		percent: number | null;
		pace: GoalPace;
		totalMilestones: number;
		overdueMilestones: number;
		readyToComplete: boolean;
	};
}

export interface AnalyticsInput {
	range: AnalyticsRange;
	now: Date;
	todos: AnalyticsTodo[];
	/** Conclusões desde, no mínimo, o início do período anterior. */
	todoLogs: AnalyticsTodoLog[];
	habits: AnalyticsHabit[];
	habitEntries: AnalyticsHabitEntry[];
	goals: AnalyticsGoal[];
}

// ---------- Saída ----------

export interface AnalyticsDay {
	date: string;
	/** "Seg", "Ter"... */
	label: string;
	todos: number;
	habits: number;
	/** Minutos estimados do que foi concluído no dia. */
	minutes: number;
}

export interface RecurringItem {
	id: string;
	title: string;
	expected: number;
	done: number;
	/** 0–100. */
	rate: number;
}

export interface HabitItem {
	id: string;
	title: string;
	direction: "adquirir" | "abandonar";
	/** Dias do período desde a criação do hábito. */
	days: number;
	/** Dias com pelo menos um registro. */
	daysWithEntry: number;
	/**
	 * 0–100. Adquirir: dias com registro. Abandonar: dias sem recaída.
	 * Maior é sempre melhor.
	 */
	score: number;
	/** Mesmo score no período anterior; null se o hábito não existia. */
	previousScore: number | null;
}

export interface GoalItem {
	id: string;
	title: string;
	targetDate: string;
	pace: GoalPace;
	percent: number | null;
	overdueMilestones: number;
}

export type DayPeriod = "manhã" | "tarde" | "noite";

export interface SchedulePeriodItem {
	/** Período do horário planejado: manhã (até 12h), tarde (12h–18h), noite (18h em diante). */
	period: DayPeriod;
	planned: number;
	onTime: number;
	/** 0–100; null sem conclusões no período. */
	rate: number | null;
}

export type SuggestionLevel = "alta" | "media" | "baixa";

export interface Suggestion {
	id: string;
	level: SuggestionLevel;
	title: string;
	detail: string;
	action?: { label: string; href: string };
}

export interface AnalyticsSnapshot {
	range: AnalyticsRange;
	period: { start: string; end: string; days: number };
	summary: {
		/** Tarefas concluídas + registros de hábitos a adquirir. */
		completions: number;
		previousCompletions: number;
		/** Variação % contra o período anterior; null sem base de comparação. */
		trendPercent: number | null;
		todosDone: number;
		habitEntries: number;
		completedToday: number;
		activeDays: number;
		/** Dias ativos ÷ dias do período, 0–100. */
		consistency: number;
		/** Dias seguidos com atividade, terminando hoje (ou ontem, se hoje ainda está vazio). */
		currentStreak: number;
		longestStreak: number;
		/** Minutos estimados do que foi concluído. */
		estimatedMinutes: number;
	};
	daily: AnalyticsDay[];
	recurring: {
		expected: number;
		done: number;
		/** Ocorrências feitas ÷ previstas, 0–100; null sem ocorrências previstas. */
		rate: number | null;
		items: RecurringItem[];
	};
	punctuality: {
		/** Tarefas com prazo concluídas no período. */
		completedWithDueDate: number;
		onTime: number;
		/** 0–100; null sem tarefas com prazo concluídas. */
		rate: number | null;
		overdue: Array<{
			id: string;
			title: string;
			dueDate: string;
			daysLate: number;
		}>;
	};
	/** Horário planejado contra o horário real da conclusão. */
	schedule: {
		/** Conclusões do período que tinham horário planejado. */
		withTime: number;
		/** Concluídas até o fim do bloco planejado, com a folga de `SCHEDULE_TOLERANCE_MINUTES`. */
		onTime: number;
		/** 0–100; null sem conclusões com horário. */
		rate: number | null;
		/** Mediana dos atrasos além da folga, em minutos; null sem atrasos. */
		typicalDelayMinutes: number | null;
		byPeriod: SchedulePeriodItem[];
	};
	habits: {
		/** Média do score dos hábitos a adquirir, 0–100; null sem hábitos. */
		acquireScore: number | null;
		/** Média do score dos hábitos a abandonar, 0–100; null sem hábitos. */
		quitScore: number | null;
		items: HabitItem[];
	};
	goals: {
		active: number;
		/** Encerradas no período. */
		closedInPeriod: number;
		completedInPeriod: number;
		/** Concluídas ÷ (concluídas + não alcançadas), em todo o histórico, 0–100. */
		successRate: number | null;
		/** Média do % de etapas das metas ativas que têm etapas. */
		averageProgress: number | null;
		atRisk: GoalItem[];
		withoutMilestones: GoalItem[];
		readyToComplete: GoalItem[];
	};
	time: {
		estimatedMinutes: number;
		todoMinutes: number;
		habitMinutes: number;
		/** Média por dia ativo. */
		perActiveDay: number;
		/** % das tarefas concluídas que tinham tempo estimado informado. */
		withEstimatePercent: number | null;
	};
	patterns: {
		byWeekday: Array<{ label: string; count: number }>;
		byHour: Array<{ hour: number; count: number }>;
		bestWeekday: string | null;
		bestHour: number | null;
	};
	tags: Array<{ tag: string; completions: number; open: number }>;
	suggestions: Suggestion[];
}
