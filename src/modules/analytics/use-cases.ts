import { diffDaysBetweenIsoDates, getDateInSaoPaulo } from "@/lib/date-utils";
import { estimateTodoMinutes } from "@/lib/todo-estimate";
import { isTodoScheduledOn } from "@/lib/todo-recurrence";
import type {
	AnalyticsGoal,
	AnalyticsInput,
	AnalyticsSnapshot,
	AnalyticsTodo,
	GoalItem,
	HabitItem,
	RecurringItem,
	Suggestion,
} from "./types";
import { RANGE_DAYS } from "./types";

const WEEKDAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const WEEKDAYS_LONG = [
	"domingo",
	"segunda-feira",
	"terça-feira",
	"quarta-feira",
	"quinta-feira",
	"sexta-feira",
	"sábado",
];

// ---------- Datas (calendário de São Paulo) ----------

export function addDays(isoDate: string, days: number): string {
	const [year, month, day] = isoDate.split("-").map(Number);
	return new Date(Date.UTC(year, month - 1, day + days))
		.toISOString()
		.slice(0, 10);
}

function weekdayOf(isoDate: string): number {
	const [year, month, day] = isoDate.split("-").map(Number);
	return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

const hourFormatter = new Intl.DateTimeFormat("en-US", {
	timeZone: "America/Sao_Paulo",
	hour: "numeric",
	hourCycle: "h23",
});

function hourInSaoPaulo(date: Date): number {
	return Number(hourFormatter.format(date)) % 24;
}

function datesBetween(start: string, end: string): string[] {
	const dates: string[] = [];
	for (let date = start; date <= end; date = addDays(date, 1))
		dates.push(date);
	return dates;
}

function percent(part: number, total: number): number {
	return total > 0 ? Math.round((part / total) * 100) : 0;
}

function countBy<T>(items: T[], key: (item: T) => string): Map<string, number> {
	const counts = new Map<string, number>();
	for (const item of items) {
		const k = key(item);
		counts.set(k, (counts.get(k) ?? 0) + 1);
	}
	return counts;
}

function pluralize(count: number, singular: string, plural: string): string {
	return `${count} ${count === 1 ? singular : plural}`;
}

function titles(items: Array<{ title: string }>, max = 3): string {
	const names = items.slice(0, max).map((item) => `"${item.title}"`);
	const rest = items.length - max;
	return rest > 0 ? `${names.join(", ")} e mais ${rest}` : names.join(", ");
}

// ---------- Sequência de dias ativos ----------

/** Dias seguidos com atividade terminando hoje; se hoje ainda está vazio, terminando ontem. */
export function currentStreak(activeDates: Set<string>, today: string): number {
	let cursor = activeDates.has(today) ? today : addDays(today, -1);
	let streak = 0;
	while (activeDates.has(cursor)) {
		streak++;
		cursor = addDays(cursor, -1);
	}
	return streak;
}

export function longestStreak(activeDates: Set<string>): number {
	const sorted = [...activeDates].sort();
	let best = 0;
	let run = 0;
	let previous: string | null = null;
	for (const date of sorted) {
		run = previous && addDays(previous, 1) === date ? run + 1 : 1;
		best = Math.max(best, run);
		previous = date;
	}
	return best;
}

// ---------- Recorrentes: ocorrências previstas x feitas ----------

/**
 * Ocorrências previstas de uma tarefa recorrente entre `start` e `today`, pela regra
 * de recorrência. Hoje só conta se já foi feita hoje: o dia ainda não terminou.
 */
export function expectedOccurrences(
	todo: AnalyticsTodo,
	start: string,
	today: string,
	doneToday: boolean,
): number {
	const startIso = getDateInSaoPaulo(todo.startDate);
	const endedIso = todo.endedAt ? getDateInSaoPaulo(todo.endedAt) : null;
	const from = startIso > start ? startIso : start;
	const lastDay = doneToday ? today : addDays(today, -1);
	const to = endedIso && endedIso < lastDay ? endedIso : lastDay;
	if (from > to) return 0;
	const rule = {
		recurrence: todo.recurrence,
		recurrenceInterval: todo.recurrenceInterval ?? undefined,
		startDate: todo.startDate,
	};
	return datesBetween(from, to).filter((date) =>
		isTodoScheduledOn(rule, date),
	).length;
}

// ---------- Cálculo principal ----------

export function computeAnalytics(input: AnalyticsInput): AnalyticsSnapshot {
	const days = RANGE_DAYS[input.range];
	const today = getDateInSaoPaulo(input.now);
	const start = addDays(today, -(days - 1));
	const previousStart = addDays(start, -days);
	const previousEnd = addDays(start, -1);
	const inRange = (date: string) => date >= start && date <= today;
	const inPrevious = (date: string) =>
		date >= previousStart && date <= previousEnd;

	const todoById = new Map(input.todos.map((todo) => [todo.id, todo]));
	const habitById = new Map(input.habits.map((habit) => [habit.id, habit]));

	// Conclusões de tarefas, com dia e minutos estimados.
	const todoEvents = input.todoLogs.map((log) => {
		const todo = todoById.get(log.todoId);
		return {
			todoId: log.todoId,
			date: getDateInSaoPaulo(log.completedAt),
			hour: hourInSaoPaulo(log.completedAt),
			minutes:
				todo?.estimatedMinutes ?? estimateTodoMinutes(todo?.difficulty),
			hasEstimate: todo?.estimatedMinutes != null,
			tags: log.tags,
		};
	});
	// Registros de hábitos. Só os a adquirir contam como conclusão; nos a abandonar
	// cada registro é uma recaída.
	const habitEvents = input.habitEntries.flatMap((entry) => {
		const habit = habitById.get(entry.habitId);
		if (!habit) return [];
		return [
			{
				habitId: entry.habitId,
				acquire: habit.direction === "adquirir",
				date: getDateInSaoPaulo(entry.timestamp),
				hour: hourInSaoPaulo(entry.timestamp),
				minutes: estimateTodoMinutes(habit.difficulty),
				tags: habit.tags,
			},
		];
	});
	const acquireEvents = habitEvents.filter((event) => event.acquire);

	const todosNow = todoEvents.filter((event) => inRange(event.date));
	const habitsNow = acquireEvents.filter((event) => inRange(event.date));
	const allNow = [...todosNow, ...habitsNow];
	const previousCompletions =
		todoEvents.filter((event) => inPrevious(event.date)).length +
		acquireEvents.filter((event) => inPrevious(event.date)).length;

	// Série diária.
	const todosPerDay = countBy(todosNow, (event) => event.date);
	const habitsPerDay = countBy(habitsNow, (event) => event.date);
	const minutesPerDay = new Map<string, number>();
	for (const event of allNow) {
		minutesPerDay.set(
			event.date,
			(minutesPerDay.get(event.date) ?? 0) + event.minutes,
		);
	}
	const daily = datesBetween(start, today).map((date) => ({
		date,
		label: WEEKDAYS[weekdayOf(date)],
		todos: todosPerDay.get(date) ?? 0,
		habits: habitsPerDay.get(date) ?? 0,
		minutes: minutesPerDay.get(date) ?? 0,
	}));

	// Consistência e sequência (a sequência usa todo o histórico carregado).
	const activeDatesAll = new Set(
		[...todoEvents, ...acquireEvents].map((event) => event.date),
	);
	const activeDays = daily.filter((day) => day.todos + day.habits > 0).length;
	const completions = allNow.length;

	// Recorrentes.
	const logsByTodo = new Map<string, string[]>();
	for (const event of todosNow) {
		const list = logsByTodo.get(event.todoId) ?? [];
		list.push(event.date);
		logsByTodo.set(event.todoId, list);
	}
	const recurringItems: RecurringItem[] = input.todos
		.filter((todo) => todo.recurrence !== "none")
		.map((todo) => {
			const dates = logsByTodo.get(todo.id) ?? [];
			const expected = expectedOccurrences(
				todo,
				start,
				today,
				dates.includes(today),
			);
			const done = Math.min(dates.length, expected);
			return {
				id: todo.id,
				title: todo.title,
				expected,
				done,
				rate: percent(done, expected),
			};
		})
		.filter((item) => item.expected > 0)
		.sort((a, b) => a.rate - b.rate || b.expected - a.expected);
	const recurringExpected = recurringItems.reduce(
		(sum, item) => sum + item.expected,
		0,
	);
	const recurringDone = recurringItems.reduce(
		(sum, item) => sum + item.done,
		0,
	);

	// Pontualidade das tarefas com prazo.
	const completedWithDue = input.todos.filter(
		(todo) =>
			todo.recurrence === "none" &&
			todo.dueDate &&
			todo.lastCompletedDate &&
			inRange(todo.lastCompletedDate),
	);
	const onTime = completedWithDue.filter(
		(todo) =>
			(todo.lastCompletedDate as string) <= (todo.dueDate as string),
	).length;
	const overdue = input.todos
		.filter(
			(todo) =>
				todo.recurrence === "none" &&
				!todo.endedAt &&
				!todo.lastCompletedDate &&
				todo.dueDate &&
				todo.dueDate < today,
		)
		.map((todo) => ({
			id: todo.id,
			title: todo.title,
			dueDate: todo.dueDate as string,
			daysLate: diffDaysBetweenIsoDates(todo.dueDate as string, today),
		}))
		.sort((a, b) => b.daysLate - a.daysLate);

	// Hábitos: dias com registro (adquirir) ou sem recaída (abandonar).
	const habitDates = new Map<string, Set<string>>();
	for (const event of habitEvents) {
		const set = habitDates.get(event.habitId) ?? new Set<string>();
		set.add(event.date);
		habitDates.set(event.habitId, set);
	}
	const habitScore = (
		direction: "adquirir" | "abandonar",
		dates: Set<string>,
		from: string,
		to: string,
	) => {
		if (from > to) return null;
		const window = datesBetween(from, to);
		const withEntry = window.filter((date) => dates.has(date)).length;
		const score =
			direction === "adquirir"
				? percent(withEntry, window.length)
				: percent(window.length - withEntry, window.length);
		return { days: window.length, withEntry, score };
	};
	const habitItems: HabitItem[] = input.habits
		.filter((habit) => habit.active)
		.flatMap((habit) => {
			const created = getDateInSaoPaulo(habit.createdAt);
			const dates = habitDates.get(habit.id) ?? new Set<string>();
			const current = habitScore(
				habit.direction,
				dates,
				created > start ? created : start,
				today,
			);
			if (!current) return [];
			const previous = habitScore(
				habit.direction,
				dates,
				created > previousStart ? created : previousStart,
				previousEnd,
			);
			return [
				{
					id: habit.id,
					title: habit.title,
					direction: habit.direction,
					days: current.days,
					daysWithEntry: current.withEntry,
					score: current.score,
					previousScore: previous?.score ?? null,
				},
			];
		})
		.sort((a, b) => a.score - b.score);
	const average = (values: number[]) =>
		values.length
			? Math.round(values.reduce((a, b) => a + b, 0) / values.length)
			: null;

	// Metas.
	const toGoalItem = (goal: AnalyticsGoal): GoalItem => ({
		id: goal.id,
		title: goal.title,
		targetDate: getDateInSaoPaulo(goal.targetDate),
		pace: goal.progress.pace,
		percent: goal.progress.percent,
		overdueMilestones: goal.progress.overdueMilestones,
	});
	const activeGoals = input.goals.filter(
		(goal) => goal.status === "IN_PROGRESS",
	);
	const closedInPeriod = input.goals.filter((goal) => {
		if (goal.status === "IN_PROGRESS") return false;
		return inRange(getDateInSaoPaulo(goal.finishedAt ?? goal.updatedAt));
	});
	const completedEver = input.goals.filter(
		(goal) => goal.status === "COMPLETED",
	).length;
	const notAchievedEver = input.goals.filter(
		(goal) => goal.status === "NOT_ACHIEVED",
	).length;
	const atRisk = activeGoals
		.filter(
			(goal) =>
				goal.progress.pace === "atrasada" ||
				getDateInSaoPaulo(goal.targetDate) < today,
		)
		.map(toGoalItem);

	// Tempo estimado.
	const todoMinutes = todosNow.reduce((sum, event) => sum + event.minutes, 0);
	const habitMinutes = habitsNow.reduce(
		(sum, event) => sum + event.minutes,
		0,
	);

	// Padrões: dia da semana e hora (São Paulo).
	const weekdayCounts = WEEKDAYS.map(() => 0);
	const hourCounts = Array.from({ length: 24 }, () => 0);
	for (const event of allNow) {
		weekdayCounts[weekdayOf(event.date)]++;
		hourCounts[event.hour]++;
	}
	const bestIndex = (counts: number[]) => {
		const max = Math.max(...counts);
		return max > 0 ? counts.indexOf(max) : null;
	};
	const bestWeekdayIndex = bestIndex(weekdayCounts);
	const bestHour = bestIndex(hourCounts);

	// Tags: conclusões no período e tarefas pontuais em aberto.
	const tagStats = new Map<string, { completions: number; open: number }>();
	const tagEntry = (tag: string) => {
		const entry = tagStats.get(tag) ?? { completions: 0, open: 0 };
		tagStats.set(tag, entry);
		return entry;
	};
	for (const event of allNow)
		for (const tag of event.tags) tagEntry(tag).completions++;
	for (const todo of input.todos) {
		if (
			todo.recurrence === "none" &&
			!todo.lastCompletedDate &&
			!todo.endedAt
		) {
			for (const tag of todo.tags) tagEntry(tag).open++;
		}
	}

	const snapshot: AnalyticsSnapshot = {
		range: input.range,
		period: { start, end: today, days },
		summary: {
			completions,
			previousCompletions,
			trendPercent:
				previousCompletions > 0
					? Math.round(
							((completions - previousCompletions) /
								previousCompletions) *
								100,
						)
					: null,
			todosDone: todosNow.length,
			habitEntries: habitsNow.length,
			completedToday: allNow.filter((event) => event.date === today)
				.length,
			activeDays,
			consistency: percent(activeDays, days),
			currentStreak: currentStreak(activeDatesAll, today),
			longestStreak: longestStreak(activeDatesAll),
			estimatedMinutes: todoMinutes + habitMinutes,
		},
		daily,
		recurring: {
			expected: recurringExpected,
			done: recurringDone,
			rate:
				recurringExpected > 0
					? percent(recurringDone, recurringExpected)
					: null,
			items: recurringItems,
		},
		punctuality: {
			completedWithDueDate: completedWithDue.length,
			onTime,
			rate:
				completedWithDue.length > 0
					? percent(onTime, completedWithDue.length)
					: null,
			overdue,
		},
		habits: {
			acquireScore: average(
				habitItems
					.filter((h) => h.direction === "adquirir")
					.map((h) => h.score),
			),
			quitScore: average(
				habitItems
					.filter((h) => h.direction === "abandonar")
					.map((h) => h.score),
			),
			items: habitItems,
		},
		goals: {
			active: activeGoals.length,
			closedInPeriod: closedInPeriod.length,
			completedInPeriod: closedInPeriod.filter(
				(goal) => goal.status === "COMPLETED",
			).length,
			successRate:
				completedEver + notAchievedEver > 0
					? percent(completedEver, completedEver + notAchievedEver)
					: null,
			averageProgress: average(
				activeGoals
					.map((goal) => goal.progress.percent)
					.filter((value): value is number => value !== null),
			),
			atRisk,
			withoutMilestones: activeGoals
				.filter((goal) => goal.progress.totalMilestones === 0)
				.map(toGoalItem),
			readyToComplete: activeGoals
				.filter((goal) => goal.progress.readyToComplete)
				.map(toGoalItem),
		},
		time: {
			estimatedMinutes: todoMinutes + habitMinutes,
			todoMinutes,
			habitMinutes,
			perActiveDay:
				activeDays > 0
					? Math.round((todoMinutes + habitMinutes) / activeDays)
					: 0,
			withEstimatePercent:
				todosNow.length > 0
					? percent(
							todosNow.filter((event) => event.hasEstimate)
								.length,
							todosNow.length,
						)
					: null,
		},
		patterns: {
			byWeekday: WEEKDAYS.map((label, index) => ({
				label,
				count: weekdayCounts[index],
			})),
			byHour: hourCounts.map((count, hour) => ({ hour, count })),
			bestWeekday:
				bestWeekdayIndex === null
					? null
					: WEEKDAYS_LONG[bestWeekdayIndex],
			bestHour,
		},
		tags: [...tagStats.entries()]
			.map(([tag, stats]) => ({ tag, ...stats }))
			.sort((a, b) => b.completions - a.completions || b.open - a.open),
		suggestions: [],
	};
	snapshot.suggestions = buildSuggestions(snapshot);
	return snapshot;
}

// ---------- Sugestões de gestão ----------

const LEVEL_ORDER = { alta: 0, media: 1, baixa: 2 } as const;

/**
 * Sugestões concretas tiradas dos números, da mais urgente para a menos.
 * Cada regra só dispara com dados suficientes para não sugerir no escuro.
 */
export function buildSuggestions(snapshot: AnalyticsSnapshot): Suggestion[] {
	const { summary, recurring, punctuality, habits, goals, time, patterns } =
		snapshot;
	const suggestions: Suggestion[] = [];
	const board = { label: "Abrir quadro", href: "/tasks" };

	if (punctuality.overdue.length > 0) {
		suggestions.push({
			id: "overdue-todos",
			level: "alta",
			title: `${pluralize(punctuality.overdue.length, "tarefa com prazo vencido", "tarefas com prazo vencido")}`,
			detail: `${titles(punctuality.overdue)}. Faça hoje, defina um novo prazo realista ou divida em partes menores.`,
			action: board,
		});
	}

	if (goals.atRisk.length > 0) {
		suggestions.push({
			id: "goals-at-risk",
			level: "alta",
			title: `${pluralize(goals.atRisk.length, "meta atrasada", "metas atrasadas")}`,
			detail: `${titles(goals.atRisk)}. Revise as etapas vencidas: replaneje as datas ou reduza o escopo para voltar ao ritmo.`,
			action: board,
		});
	}

	const relapsing = habits.items.filter(
		(h) =>
			h.direction === "abandonar" &&
			h.previousScore !== null &&
			h.score < h.previousScore - 10,
	);
	if (relapsing.length > 0) {
		suggestions.push({
			id: "habits-relapsing",
			level: "alta",
			title: `Mais recaídas em ${pluralize(relapsing.length, "hábito", "hábitos")} a abandonar`,
			detail: `${titles(relapsing)}. Anote o que aconteceu antes de cada recaída para identificar o gatilho e evitá-lo.`,
			action: board,
		});
	}

	if (goals.readyToComplete.length > 0) {
		suggestions.push({
			id: "goals-ready",
			level: "media",
			title: `${pluralize(goals.readyToComplete.length, "meta pronta", "metas prontas")} para concluir`,
			detail: `${titles(goals.readyToComplete)}: todas as etapas estão feitas. Conclua para registrar a conquista.`,
			action: board,
		});
	}

	if (summary.currentStreak >= 3 && summary.completedToday === 0) {
		suggestions.push({
			id: "streak-at-risk",
			level: "media",
			title: `Sequência de ${summary.currentStreak} dias em jogo`,
			detail: "Você ainda não concluiu nada hoje. Uma tarefa curta ou um hábito mantém a sequência.",
			action: board,
		});
	}

	const strugglingRecurring = recurring.items.filter(
		(item) => item.expected >= 3 && item.rate < 50,
	);
	if (strugglingRecurring.length > 0) {
		suggestions.push({
			id: "recurring-struggling",
			level: "media",
			title: `${pluralize(strugglingRecurring.length, "recorrente cumprida", "recorrentes cumpridas")} menos da metade das vezes`,
			detail: `${titles(strugglingRecurring)}. Diminua a frequência para algo sustentável ou interrompa o que deixou de fazer sentido.`,
			action: board,
		});
	}

	const fadingHabits = habits.items.filter(
		(h) => h.direction === "adquirir" && h.days >= 7 && h.score < 40,
	);
	if (fadingHabits.length > 0) {
		suggestions.push({
			id: "habits-fading",
			level: "media",
			title: `${pluralize(fadingHabits.length, "hábito registrado", "hábitos registrados")} em menos de 40% dos dias`,
			detail: `${titles(fadingHabits)}. Associe cada um a algo que você já faz todo dia (ex.: depois do café) e comece com uma versão menor.`,
			action: board,
		});
	}

	if (
		summary.trendPercent !== null &&
		summary.previousCompletions >= 5 &&
		summary.trendPercent <= -30
	) {
		suggestions.push({
			id: "trend-down",
			level: "media",
			title: `Ritmo ${Math.abs(summary.trendPercent)}% menor que no período anterior`,
			detail: "Veja se entrou tarefa demais ou se algo travou. Escolha até 3 prioridades por dia no plano do dia.",
		});
	}

	if (goals.withoutMilestones.length > 0) {
		suggestions.push({
			id: "goals-without-milestones",
			level: "media",
			title: `${pluralize(goals.withoutMilestones.length, "meta sem etapas", "metas sem etapas")}`,
			detail: `${titles(goals.withoutMilestones)}. Sem etapas não dá para medir o ritmo: divida em 3 a 5 passos com data.`,
			action: board,
		});
	}

	if (
		punctuality.rate !== null &&
		punctuality.completedWithDueDate >= 3 &&
		punctuality.rate < 60
	) {
		suggestions.push({
			id: "punctuality-low",
			level: "media",
			title: `Só ${punctuality.rate}% das tarefas com prazo saíram no prazo`,
			detail: "Defina prazos com folga e informe o tempo estimado: o plano do dia avisa quando o dia fica cheio.",
		});
	}

	if (
		summary.completions >= 10 &&
		patterns.bestHour !== null &&
		patterns.bestWeekday
	) {
		suggestions.push({
			id: "best-time",
			level: "baixa",
			title: `Você rende mais às ${patterns.bestHour}h e na ${patterns.bestWeekday}`,
			detail: "Reserve esse horário para as tarefas difíceis e deixe as rotineiras para os horários de menor energia.",
		});
	}

	if (
		time.withEstimatePercent !== null &&
		summary.todosDone >= 5 &&
		time.withEstimatePercent < 50
	) {
		suggestions.push({
			id: "missing-estimates",
			level: "baixa",
			title: "Poucas tarefas com tempo estimado",
			detail: `Só ${time.withEstimatePercent}% das tarefas concluídas tinham tempo estimado. Com ele, o tempo e a carga do plano do dia ficam reais, não aproximados pela dificuldade.`,
		});
	}

	return suggestions.sort(
		(a, b) => LEVEL_ORDER[a.level] - LEVEL_ORDER[b.level],
	);
}
