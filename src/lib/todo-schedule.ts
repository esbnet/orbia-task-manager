/**
 * Horário planejado das tarefas: texto "HH:MM" (24 h, hora de São Paulo), sem data.
 * Vale para cada dia em que a tarefa acontece: todas as ocorrências de uma recorrente,
 * ou o dia de foco ou de prazo de uma pontual.
 */

const MINUTES_PER_DAY = 24 * 60;

const SCHEDULED_TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

/** "HH:MM" de 00:00 a 23:59. */
export function isValidScheduledTime(value: unknown): value is string {
	return typeof value === "string" && SCHEDULED_TIME_PATTERN.test(value);
}

interface SchedulableTodo {
	scheduledTime?: string | null;
	order?: number;
}

/** "14:30" → 870. */
export function scheduledTimeToMinutes(time: string): number {
	const [hours, minutes] = time.split(":").map(Number);
	return hours * 60 + minutes;
}

/** 870 → "14:30"; acima de 1440 volta ao início do dia: 1500 → "01:00". */
export function minutesToTime(totalMinutes: number): string {
	const minutesOfDay = totalMinutes % MINUTES_PER_DAY;
	const hours = Math.floor(minutesOfDay / 60);
	const minutes = minutesOfDay % 60;
	return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

/**
 * Ordem das tarefas de um dia: primeiro as que têm horário, da mais cedo para a mais tarde;
 * depois as sem horário. O empate fica com a ordem manual (`order`).
 */
export function compareTodosBySchedule(
	a: SchedulableTodo,
	b: SchedulableTodo,
): number {
	if (a.scheduledTime && b.scheduledTime) {
		const byTime = a.scheduledTime.localeCompare(b.scheduledTime);
		if (byTime !== 0) return byTime;
	} else if (a.scheduledTime) {
		return -1;
	} else if (b.scheduledTime) {
		return 1;
	}
	return (a.order ?? 0) - (b.order ?? 0);
}

/**
 * Bloco de tempo para exibir: "14:00"; com duração, "14:00–15:30".
 * Quando o bloco passa da meia-noite, o fim ganha "(+1)": "23:30–01:00 (+1)".
 */
export function formatTimeBlock(
	time: string,
	estimatedMinutes?: number | null,
): string {
	if (!estimatedMinutes) return time;
	const end = scheduledTimeToMinutes(time) + estimatedMinutes;
	const nextDay = end >= MINUTES_PER_DAY ? " (+1)" : "";
	return `${time}–${minutesToTime(end)}${nextDay}`;
}
