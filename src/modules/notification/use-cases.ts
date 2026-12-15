import { diffDaysBetweenIsoDates } from "@/lib/date-utils";
import { isTodoPendingForToday } from "@/lib/todo-recurrence";
import type {
	ReminderDeadline,
	ReminderInput,
	ReminderPayload,
	ReminderTodo,
} from "./types";

/** Metas e marcos a esta distância (em dias) ou menos entram no lembrete da manhã. */
export const DEADLINE_WINDOW_DAYS = 3;

/** Quantos títulos aparecem por linha antes de "e mais N". */
const MAX_TITLES = 2;

function addDays(isoDate: string, days: number): string {
	const [year, month, day] = isoDate.split("-").map(Number);
	const date = new Date(Date.UTC(year, month - 1, day + days));
	return date.toISOString().slice(0, 10);
}

function plural(count: number, singular: string, pluralForm: string): string {
	return `${count} ${count === 1 ? singular : pluralForm}`;
}

function listTitles(titles: string[]): string {
	const shown = titles.slice(0, MAX_TITLES).join(", ");
	const rest = titles.length - MAX_TITLES;
	return rest > 0 ? `${shown} e mais ${rest}` : shown;
}

function line(
	count: number,
	singular: string,
	pluralForm: string,
	titles: string[],
): string {
	return `${plural(count, singular, pluralForm)}: ${listTitles(titles)}`;
}

function isOpenPontual(todo: ReminderTodo): boolean {
	return (
		todo.recurrence === "none" && !todo.endedAt && !todo.lastCompletedDate
	);
}

function isRecurringPending(todo: ReminderTodo, today: string): boolean {
	if (todo.recurrence === "none" || todo.endedAt) return false;
	return isTodoPendingForToday(
		{
			recurrence: todo.recurrence,
			recurrenceInterval: todo.recurrenceInterval ?? undefined,
			lastCompletedDate: todo.lastCompletedDate ?? undefined,
			startDate: todo.startDate,
		},
		today,
	);
}

function describeDeadline(deadline: ReminderDeadline, today: string): string {
	const days = diffDaysBetweenIsoDates(today, deadline.targetDate);
	const label = deadline.kind === "goal" ? "meta" : "marco";
	if (days < 0) return `${label} ${deadline.title} venceu`;
	if (days === 0) return `${label} ${deadline.title} vence hoje`;
	if (days === 1) return `${label} ${deadline.title} vence amanhã`;
	return `${label} ${deadline.title} vence em ${days} dias`;
}

/**
 * Monta o lembrete do usuário para o momento do dia.
 * Manhã: atrasadas, o que vence hoje, recorrentes do dia, metas e marcos próximos.
 * Fim de tarde: o que ainda falta hoje, o que vence amanhã, hábitos sem registro e atrasadas.
 * Devolve null quando não há nada a avisar.
 */
export function buildReminder(input: ReminderInput): ReminderPayload | null {
	const { today, slot } = input;
	const tomorrow = addDays(today, 1);

	const open = input.todos.filter(isOpenPontual);
	const overdue = open
		.filter((todo) => todo.dueDate && todo.dueDate < today)
		.sort((a, b) =>
			(a.dueDate as string).localeCompare(b.dueDate as string),
		);
	const dueToday = open.filter((todo) => todo.dueDate === today);
	const dueTomorrow = open.filter((todo) => todo.dueDate === tomorrow);
	const recurring = input.todos.filter((todo) =>
		isRecurringPending(todo, today),
	);

	const lines: string[] = [];
	// A página de tarefas mostra as três colunas: tarefas, hábitos e metas.
	const url = "/tasks";

	if (slot === "morning") {
		if (overdue.length > 0) {
			lines.push(
				`⚠️ ${line(
					overdue.length,
					"tarefa atrasada",
					"tarefas atrasadas",
					overdue.map((t) => t.title),
				)}`,
			);
		}
		if (dueToday.length > 0) {
			lines.push(
				`📅 ${line(
					dueToday.length,
					"vence hoje",
					"vencem hoje",
					dueToday.map((t) => t.title),
				)}`,
			);
		}
		if (recurring.length > 0) {
			lines.push(
				`🔁 ${line(
					recurring.length,
					"recorrente para hoje",
					"recorrentes para hoje",
					recurring.map((t) => t.title),
				)}`,
			);
		}

		const limit = addDays(today, DEADLINE_WINDOW_DAYS);
		const deadlines = input.deadlines
			.filter((deadline) => deadline.targetDate <= limit)
			.sort((a, b) => a.targetDate.localeCompare(b.targetDate));
		if (deadlines.length > 0) {
			const described = deadlines.map((d) => describeDeadline(d, today));
			lines.push(`🎯 ${listTitles(described)}`);
		}

		if (lines.length === 0) return null;
		return {
			title: "Bom dia! Seu dia no Orbia",
			body: lines.join("\n"),
			url,
			tag: `orbia-morning-${today}`,
		};
	}

	const pendingToday = [...dueToday, ...recurring];
	if (pendingToday.length > 0) {
		lines.push(
			`⏳ ${line(
				pendingToday.length,
				"pendente para hoje",
				"pendentes para hoje",
				pendingToday.map((t) => t.title),
			)}`,
		);
	}
	if (dueTomorrow.length > 0) {
		lines.push(
			`📅 ${line(
				dueTomorrow.length,
				"vence amanhã",
				"vencem amanhã",
				dueTomorrow.map((t) => t.title),
			)}`,
		);
	}

	const habits = input.habits.filter(
		(habit) =>
			habit.active &&
			habit.direction === "adquirir" &&
			!habit.loggedToday,
	);
	if (habits.length > 0) {
		lines.push(
			`🌱 ${line(
				habits.length,
				"hábito sem registro hoje",
				"hábitos sem registro hoje",
				habits.map((h) => h.title),
			)}`,
		);
	}

	if (overdue.length > 0) {
		lines.push(
			`⚠️ ${plural(overdue.length, "tarefa continua atrasada", "tarefas continuam atrasadas")}`,
		);
	}

	if (lines.length === 0) return null;
	return {
		title: "Fim de tarde: o que falta hoje",
		body: lines.join("\n"),
		url,
		tag: `orbia-evening-${today}`,
	};
}
