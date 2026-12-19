import { diffDaysBetweenIsoDates, getDateInSaoPaulo } from "@/lib/date-utils";
import {
	type TodoRecurrenceLike,
	isTodoPendingForToday,
} from "@/lib/todo-recurrence";
import type { GoalWithProgress } from "@/types/goal";

/**
 * Indicadores do painel inicial, calculados a partir dos dados que a interface
 * já carrega (tarefas, hábitos, metas e registros dos últimos 7 dias).
 * Todas as datas seguem o calendário de São Paulo.
 */

export const OVERVIEW_DAYS = 7;
const WEEKDAY_LABELS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

export type OverviewTodo = TodoRecurrenceLike & {
	id: string;
	title: string;
};

export interface OverviewHabit {
	/** Registros feitos hoje (São Paulo). */
	todayEntries: number;
	direction?: string;
}

export interface OverviewInput {
	/** Hoje, AAAA-MM-DD (São Paulo). */
	today: string;
	todos: OverviewTodo[];
	/** Hábitos em andamento, com os registros feitos hoje. */
	habits: OverviewHabit[];
	todoLogs: Array<{ completedAt: string | Date }>;
	/** Registros de hábitos; um hábito conta no máximo uma vez por dia. */
	habitEntries: Array<{ habitId: string; timestamp: string | Date }>;
	goals: GoalWithProgress[];
}

export interface OverviewDay {
	date: string;
	label: string;
	todos: number;
	habits: number;
	total: number;
	isToday: boolean;
}

export interface OverviewGoal {
	id: string;
	title: string;
	targetDate: string;
	daysLeft: number;
	percent: number | null;
	pace: string | undefined;
}

export interface Overview {
	today: {
		todosDone: number;
		todosTotal: number;
		habitsDone: number;
		habitsTotal: number;
		done: number;
		total: number;
		/** 0–100; 0 quando não há nada para hoje. */
		percent: number;
	};
	pendingTodos: OverviewTodo[];
	week: {
		days: OverviewDay[];
		total: number;
		average: number;
		activeDays: number;
		best: OverviewDay | null;
	};
	goals: {
		active: number;
		overdue: number;
		/** Média do progresso das metas ativas que têm etapas; null se nenhuma tiver. */
		averagePercent: number | null;
		completedThisWeek: number;
		/** Metas ativas, do prazo mais próximo para o mais distante. */
		upcoming: OverviewGoal[];
	};
}

function toIsoDate(value: string | Date): string {
	return getDateInSaoPaulo(new Date(value));
}

/** Soma dias a uma data AAAA-MM-DD sem depender do fuso da máquina. */
export function addDaysToIsoDate(isoDate: string, days: number): string {
	const [year, month, day] = isoDate.split("-").map(Number);
	return new Date(Date.UTC(year, month - 1, day + days))
		.toISOString()
		.slice(0, 10);
}

function weekdayLabel(isoDate: string): string {
	const [year, month, day] = isoDate.split("-").map(Number);
	return WEEKDAY_LABELS[new Date(Date.UTC(year, month - 1, day)).getUTCDay()];
}

function countByDate(dates: string[]): Map<string, number> {
	const counts = new Map<string, number>();
	for (const date of dates) counts.set(date, (counts.get(date) ?? 0) + 1);
	return counts;
}

export function computeOverview(input: OverviewInput): Overview {
	const { today } = input;

	// Hoje: tarefas que vencem hoje (pendentes) mais as já feitas hoje.
	const pendingTodos = input.todos.filter((todo) =>
		isTodoPendingForToday(todo, today),
	);
	const todosDone = input.todos.filter(
		(todo) => todo.lastCompletedDate === today,
	).length;
	const todosTotal = pendingTodos.length + todosDone;
	// Hábito a adquirir conta como feito quando tem registro hoje. Hábito a abandonar
	// fica de fora: nele cada registro é uma recaída, não algo a cumprir.
	const habitsToDo = input.habits.filter(
		(habit) => habit.direction !== "abandonar",
	);
	const habitsDone = habitsToDo.filter(
		(habit) => habit.todayEntries > 0,
	).length;
	const habitsTotal = habitsToDo.length;
	const done = todosDone + habitsDone;
	const total = todosTotal + habitsTotal;

	// Últimos 7 dias, terminando hoje.
	const firstDay = addDaysToIsoDate(today, -(OVERVIEW_DAYS - 1));
	const todoCounts = countByDate(
		input.todoLogs.map((log) => toIsoDate(log.completedAt)),
	);
	// Hábito registrado várias vezes no mesmo dia conta uma vez, como em "Hábitos hoje".
	const habitDays = new Set(
		input.habitEntries.map(
			(entry) => `${toIsoDate(entry.timestamp)}|${entry.habitId}`,
		),
	);
	const habitCounts = countByDate(
		[...habitDays].map((key) => key.split("|")[0]),
	);
	const days: OverviewDay[] = Array.from(
		{ length: OVERVIEW_DAYS },
		(_, i) => {
			const date = addDaysToIsoDate(firstDay, i);
			const todos = todoCounts.get(date) ?? 0;
			const habits = habitCounts.get(date) ?? 0;
			return {
				date,
				label: weekdayLabel(date),
				todos,
				habits,
				total: todos + habits,
				isToday: date === today,
			};
		},
	);
	const weekTotal = days.reduce((sum, day) => sum + day.total, 0);
	const best = days.reduce<OverviewDay | null>(
		(top, day) =>
			day.total > 0 && day.total > (top?.total ?? 0) ? day : top,
		null,
	);

	// Metas.
	const activeGoals = input.goals.filter(
		(goal) => goal.status === "IN_PROGRESS",
	);
	const upcoming = activeGoals
		.map((goal): OverviewGoal => {
			const targetDate = toIsoDate(goal.targetDate);
			return {
				id: goal.id,
				title: goal.title,
				targetDate,
				daysLeft: diffDaysBetweenIsoDates(today, targetDate),
				percent: goal.progress?.percent ?? null,
				pace: goal.progress?.pace,
			};
		})
		.sort((a, b) => a.daysLeft - b.daysLeft);
	const measured = upcoming.filter((goal) => goal.percent !== null);
	const completedThisWeek = input.goals.filter((goal) => {
		if (goal.status !== "COMPLETED") return false;
		const finishedAt = goal.finishedAt ?? goal.updatedAt;
		return finishedAt ? toIsoDate(finishedAt) >= firstDay : false;
	}).length;

	return {
		today: {
			todosDone,
			todosTotal,
			habitsDone,
			habitsTotal,
			done,
			total,
			percent: total === 0 ? 0 : Math.round((done / total) * 100),
		},
		pendingTodos,
		week: {
			days,
			total: weekTotal,
			average: Math.round((weekTotal / OVERVIEW_DAYS) * 10) / 10,
			activeDays: days.filter((day) => day.total > 0).length,
			best,
		},
		goals: {
			active: activeGoals.length,
			overdue: upcoming.filter((goal) => goal.daysLeft < 0).length,
			averagePercent:
				measured.length === 0
					? null
					: Math.round(
							measured.reduce(
								(sum, goal) => sum + (goal.percent ?? 0),
								0,
							) / measured.length,
						),
			completedThisWeek,
			upcoming,
		},
	};
}
