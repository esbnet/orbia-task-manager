/**
 * Resumo semanal calculado a partir das conclusões reais do usuário
 * (logs de hábitos e de tarefas). Dias são contados no fuso America/Sao_Paulo.
 */

const TIME_ZONE = "America/Sao_Paulo";
const DAY_MS = 24 * 60 * 60 * 1000;

export interface CompletionEvent {
	completedAt: Date;
	category: string;
	/** Tempo estimado da conclusão, em minutos. */
	minutes: number;
}

export interface WeeklyReport {
	/** Intervalo da semana, ex.: "07/12 – 13/12". */
	week: string;
	completedTasks: number;
	/** Soma do tempo estimado das conclusões, em minutos. */
	totalTime: number;
	/** Conclusões por dia, com uma casa decimal. */
	averageDaily: number;
	/** Dia da semana com mais conclusões; null se não houve nenhuma. */
	bestDay: string | null;
	/** Dia da semana com menos conclusões; null se não houve nenhuma. */
	worstDay: string | null;
	/** Categorias ordenadas por número de conclusões. */
	topCategories: string[];
}

const dateKeyFormat = new Intl.DateTimeFormat("en-CA", {
	timeZone: TIME_ZONE,
	year: "numeric",
	month: "2-digit",
	day: "2-digit",
});

const labelFormat = new Intl.DateTimeFormat("pt-BR", {
	timeZone: TIME_ZONE,
	day: "2-digit",
	month: "2-digit",
});

const weekdayFormat = new Intl.DateTimeFormat("pt-BR", {
	timeZone: TIME_ZONE,
	weekday: "long",
});

function weekdayName(date: Date): string {
	const name = weekdayFormat.format(date).split("-")[0];
	return name.charAt(0).toUpperCase() + name.slice(1);
}

/**
 * Monta `weeks` semanas de 7 dias terminando em `now`, da mais recente para a mais antiga.
 */
export function buildWeeklyReports(
	events: CompletionEvent[],
	weeks: number,
	now: Date = new Date(),
): WeeklyReport[] {
	return Array.from({ length: weeks }, (_, weekIndex) => {
		const lastDay = new Date(now.getTime() - weekIndex * 7 * DAY_MS);
		const days = Array.from(
			{ length: 7 },
			(_, i) => new Date(lastDay.getTime() - (6 - i) * DAY_MS),
		);
		const dayCounts = new Map(
			days.map((day) => [dateKeyFormat.format(day), 0]),
		);

		const weekEvents = events.filter((event) =>
			dayCounts.has(dateKeyFormat.format(event.completedAt)),
		);

		const categoryCounts = new Map<string, number>();
		let totalTime = 0;
		for (const event of weekEvents) {
			const key = dateKeyFormat.format(event.completedAt);
			dayCounts.set(key, (dayCounts.get(key) ?? 0) + 1);
			categoryCounts.set(
				event.category,
				(categoryCounts.get(event.category) ?? 0) + 1,
			);
			totalTime += event.minutes;
		}

		let bestDay: string | null = null;
		let worstDay: string | null = null;
		if (weekEvents.length > 0) {
			const counts = days.map((day) => ({
				day,
				count: dayCounts.get(dateKeyFormat.format(day)) ?? 0,
			}));
			const best = counts.reduce((a, b) => (b.count > a.count ? b : a));
			const worst = counts.reduce((a, b) => (b.count < a.count ? b : a));
			bestDay = weekdayName(best.day);
			worstDay = weekdayName(worst.day);
		}

		return {
			week: `${labelFormat.format(days[0])} – ${labelFormat.format(days[6])}`,
			completedTasks: weekEvents.length,
			totalTime,
			averageDaily: Math.round((weekEvents.length / 7) * 10) / 10,
			bestDay,
			worstDay,
			topCategories: [...categoryCounts.entries()]
				.sort(([, a], [, b]) => b - a)
				.map(([category]) => category),
		};
	});
}
