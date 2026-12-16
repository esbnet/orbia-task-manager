import { DayPlanService } from "@/domain/services/day-plan-service";
import { diffDaysBetweenIsoDates } from "@/lib/date-utils";
import { formatTimeBlock, scheduledTimeToMinutes } from "@/lib/todo-schedule";
import { isTodoPendingForToday } from "@/lib/todo-recurrence";
import type {
	ReminderDeadline,
	ReminderInput,
	ReminderPayload,
	ReminderTodo,
	TaskReminderInput,
	TaskReminderItem,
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

/** Tarefa com horário, ativa e pendente para hoje pela regra do plano do dia. */
function isInTodayAgenda(todo: ReminderTodo, today: string): boolean {
	return (
		Boolean(todo.scheduledTime) &&
		!todo.endedAt &&
		DayPlanService.isDueToday(
			{
				id: todo.id,
				title: todo.title,
				recurrence: todo.recurrence,
				recurrenceInterval: todo.recurrenceInterval ?? undefined,
				lastCompletedDate: todo.lastCompletedDate ?? undefined,
				startDate: todo.startDate,
				dueDate: todo.dueDate ?? undefined,
				focusDate: todo.focusDate ?? undefined,
			},
			today,
		)
	);
}

const byScheduledTime = (a: ReminderTodo, b: ReminderTodo) =>
	(a.scheduledTime as string).localeCompare(b.scheduledTime as string);

/** Tarefas com horário que fazem parte de hoje, na ordem do relógio. */
function agendaForToday(todos: ReminderTodo[], today: string): ReminderTodo[] {
	return todos
		.filter((todo) => isInTodayAgenda(todo, today))
		.sort(byScheduledTime);
}

// ---- Lembrete antes do horário ----

/** Antecedência do aviso. */
export const TASK_REMINDER_LEAD_MINUTES = 10;
/**
 * Atraso tolerado do disparo: o agendador pode atrasar ou pular uma execução.
 * Até este limite depois do horário o aviso ainda sai ("começou há N min").
 */
export const TASK_REMINDER_LATE_MINUTES = 10;

/** Chave do aviso: muda com o dia e com o horário, então mudar o horário gera aviso novo. */
export function taskReminderKey(today: string, scheduledTime: string): string {
	return `${today}T${scheduledTime}`;
}

/**
 * Tarefas que devem receber o aviso agora: pendentes hoje, com horário entre
 * 10 min à frente e 10 min atrás, e ainda sem aviso para este dia e horário.
 * Pontuais atrasadas só entram se estiverem no foco de hoje: o aviso é para o que
 * foi marcado para hoje, não um lembrete diário de atraso.
 */
export function selectTaskReminders(
	input: TaskReminderInput,
): TaskReminderItem[] {
	const { today, nowMinutes } = input;

	return input.todos
		.filter((todo) => {
			if (!isInTodayAgenda(todo, today)) return false;
			const isOverduePontual =
				todo.recurrence === "none" &&
				todo.dueDate !== null &&
				todo.dueDate < today &&
				todo.focusDate !== today;
			if (isOverduePontual) return false;

			const time = todo.scheduledTime as string;
			if (todo.reminderSentFor === taskReminderKey(today, time))
				return false;
			const minutesUntil = scheduledTimeToMinutes(time) - nowMinutes;
			return (
				minutesUntil <= TASK_REMINDER_LEAD_MINUTES &&
				minutesUntil >= -TASK_REMINDER_LATE_MINUTES
			);
		})
		.sort(byScheduledTime)
		.map((todo) => ({
			id: todo.id,
			title: todo.title,
			scheduledTime: todo.scheduledTime as string,
			estimatedMinutes: todo.estimatedMinutes,
			key: taskReminderKey(today, todo.scheduledTime as string),
		}));
}

function describeStart(minutesUntil: number): string {
	if (minutesUntil > 0) return `em ${minutesUntil} min`;
	if (minutesUntil === 0) return "agora";
	return `começou há ${-minutesUntil} min`;
}

/** Notificação das tarefas que começam: uma tarefa vira o título; várias, uma linha cada. */
export function buildTaskReminder(
	items: TaskReminderItem[],
	nowMinutes: number,
	today: string,
): ReminderPayload | null {
	if (items.length === 0) return null;
	const until = (item: TaskReminderItem) =>
		scheduledTimeToMinutes(item.scheduledTime) - nowMinutes;
	const tag = `orbia-task-${today}-${items[0].scheduledTime}`;
	const url = "/tasks";

	if (items.length === 1) {
		const [item] = items;
		return {
			title: item.title,
			body: `🕑 ${formatTimeBlock(item.scheduledTime, item.estimatedMinutes)} · ${describeStart(until(item))}`,
			url,
			tag,
		};
	}

	return {
		title: `🕑 ${items.length} tarefas começando`,
		body: items
			.map(
				(item) =>
					`${item.scheduledTime} ${item.title} · ${describeStart(until(item))}`,
			)
			.join("\n"),
		url,
		tag,
	};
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
 * Manhã: agenda (tarefas com horário), atrasadas, o que vence hoje e recorrentes do dia
 * sem horário, metas e marcos próximos.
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
		// Quem tem horário aparece na agenda e não se repete nas linhas de hoje.
		const agenda = agendaForToday(input.todos, today);
		const inAgenda = new Set(agenda.map((todo) => todo.id));
		const outsideAgenda = (todo: ReminderTodo) => !inAgenda.has(todo.id);
		const dueTodayRest = dueToday.filter(outsideAgenda);
		const recurringRest = recurring.filter(outsideAgenda);

		if (agenda.length > 0) {
			lines.push(
				`🕑 Agenda: ${listTitles(
					agenda.map((t) => `${t.scheduledTime} ${t.title}`),
				)}`,
			);
		}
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
		if (dueTodayRest.length > 0) {
			lines.push(
				`📅 ${line(
					dueTodayRest.length,
					"vence hoje",
					"vencem hoje",
					dueTodayRest.map((t) => t.title),
				)}`,
			);
		}
		if (recurringRest.length > 0) {
			lines.push(
				`🔁 ${line(
					recurringRest.length,
					"recorrente para hoje",
					"recorrentes para hoje",
					recurringRest.map((t) => t.title),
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
