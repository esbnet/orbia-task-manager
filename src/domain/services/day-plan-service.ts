import { diffDaysBetweenIsoDates } from "@/lib/date-utils";
import { compareTodosBySchedule } from "@/lib/todo-schedule";
import {
	type TodoRecurrenceLike,
	isTodoPendingForToday,
} from "@/lib/todo-recurrence";

/** Máximo de tarefas de foco por dia: o limite obriga a escolher. */
export const DAY_FOCUS_LIMIT = 3;

/** Limites do tempo livre por dia, em minutos. */
export const MIN_DAILY_AVAILABLE_MINUTES = 30;
export const MAX_DAILY_AVAILABLE_MINUTES = 960;
export const DEFAULT_DAILY_AVAILABLE_MINUTES = 240;

/** Até 80% do tempo livre é folgado; até 100%, cheio; acima, sobrecarregado. */
const FULL_THRESHOLD = 0.8;

export type DayLoadStatus = "folgado" | "cheio" | "sobrecarregado";

export interface DayPlanTodo extends TodoRecurrenceLike {
	id: string;
	title: string;
	dueDate?: string;
	estimatedMinutes?: number;
	/** Horário planejado (HH:MM). */
	scheduledTime?: string;
	focusDate?: string;
	endedAt?: Date | string;
}

export interface DayPlanItem {
	id: string;
	title: string;
	estimatedMinutes?: number;
	scheduledTime?: string;
	dueDate?: string;
}

export interface DayPlan {
	date: string;
	focusLimit: number;
	/**
	 * Tarefas de foco do dia: primeiro as com horário, em ordem cronológica; depois as demais,
	 * na ordem da lista. `completed` quando já feitas hoje.
	 */
	focus: Array<DayPlanItem & { completed: boolean }>;
	slotsLeft: number;
	load: {
		/** Soma das estimativas do que ainda precisa acontecer hoje. */
		plannedMinutes: number;
		availableMinutes: number;
		/** Tarefas de hoje sem estimativa: não entram na soma (nada é inventado). */
		unestimatedCount: number;
		/** Tarefas que compõem a carga de hoje. */
		taskCount: number;
		percent: number;
		status: DayLoadStatus;
	};
	/** Pontuais pendentes com prazo vencido, da mais atrasada para a menos. */
	overdue: Array<DayPlanItem & { dueDate: string; daysLate: number }>;
	/** Pontuais pendentes que vencem hoje (0) ou amanhã (1). */
	dueSoon: Array<DayPlanItem & { dueDate: string; daysLeft: 0 | 1 }>;
	/** Foco de um dia anterior que continua pendente: mover para hoje ou tirar do foco. */
	carryOver: Array<DayPlanItem & { focusDate: string }>;
}

export interface DayPlanInput {
	todos: DayPlanTodo[];
	/** Dia do plano, AAAA-MM-DD (São Paulo). */
	today: string;
	availableMinutes: number;
}

const toItem = (todo: DayPlanTodo): DayPlanItem => ({
	id: todo.id,
	title: todo.title,
	estimatedMinutes: todo.estimatedMinutes,
	scheduledTime: todo.scheduledTime,
	dueDate: todo.dueDate,
});

function isPontual(todo: DayPlanTodo): boolean {
	return todo.recurrence === "none";
}

/** Pontual em aberto: ainda não concluída. */
function isOpenPontual(todo: DayPlanTodo): boolean {
	return isPontual(todo) && !todo.lastCompletedDate;
}

/**
 * O que precisa acontecer hoje:
 * - tarefas de foco de hoje ainda pendentes;
 * - recorrentes que vencem hoje (regra de `isTodoPendingForToday`);
 * - pontuais com prazo até hoje.
 * Pontuais sem prazo e fora do foco são lista de espera: não pesam no dia.
 */
function isDueToday(todo: DayPlanTodo, today: string): boolean {
	if (!isTodoPendingForToday(todo, today)) return false;
	if (todo.focusDate === today) return true;
	if (!isPontual(todo)) return true;
	return todo.dueDate !== undefined && todo.dueDate <= today;
}

function loadStatus(planned: number, available: number): DayLoadStatus {
	if (planned > available) return "sobrecarregado";
	if (planned > available * FULL_THRESHOLD) return "cheio";
	return "folgado";
}

function calculate({ todos, today, availableMinutes }: DayPlanInput): DayPlan {
	const active = todos.filter((todo) => !todo.endedAt);

	const focus = active
		.filter((todo) => todo.focusDate === today)
		.sort(compareTodosBySchedule)
		.map((todo) => ({
			...toItem(todo),
			completed: !isTodoPendingForToday(todo, today),
		}));

	const dueToday = active.filter((todo) => isDueToday(todo, today));
	const plannedMinutes = dueToday.reduce(
		(sum, todo) => sum + (todo.estimatedMinutes ?? 0),
		0,
	);
	const unestimatedCount = dueToday.filter(
		(todo) => !todo.estimatedMinutes,
	).length;

	const overdue = active
		.filter(
			(todo) =>
				isOpenPontual(todo) &&
				todo.dueDate !== undefined &&
				todo.dueDate < today,
		)
		.map((todo) => ({
			...toItem(todo),
			dueDate: todo.dueDate as string,
			daysLate: diffDaysBetweenIsoDates(todo.dueDate as string, today),
		}))
		.sort((a, b) => b.daysLate - a.daysLate);

	const dueSoon = active.flatMap((todo) => {
		if (!isOpenPontual(todo) || todo.dueDate === undefined) return [];
		const daysLeft = diffDaysBetweenIsoDates(today, todo.dueDate);
		if (daysLeft !== 0 && daysLeft !== 1) return [];
		return [
			{
				...toItem(todo),
				dueDate: todo.dueDate,
				daysLeft: daysLeft as 0 | 1,
			},
		];
	});

	const carryOver = active
		.filter(
			(todo) =>
				todo.focusDate !== undefined &&
				todo.focusDate < today &&
				isTodoPendingForToday(todo, today),
		)
		.map((todo) => ({
			...toItem(todo),
			focusDate: todo.focusDate as string,
		}));

	return {
		date: today,
		focusLimit: DAY_FOCUS_LIMIT,
		focus,
		slotsLeft: Math.max(0, DAY_FOCUS_LIMIT - focus.length),
		load: {
			plannedMinutes,
			availableMinutes,
			unestimatedCount,
			taskCount: dueToday.length,
			percent:
				availableMinutes > 0
					? Math.round((plannedMinutes / availableMinutes) * 100)
					: 0,
			status: loadStatus(plannedMinutes, availableMinutes),
		},
		overdue,
		dueSoon,
		carryOver,
	};
}

/** Uma tarefa pode ser foco do dia se estiver ativa e pendente naquele dia. */
function canBeFocus(todo: DayPlanTodo, today: string): boolean {
	return !todo.endedAt && isTodoPendingForToday(todo, today);
}

export const DayPlanService = { calculate, canBeFocus };
