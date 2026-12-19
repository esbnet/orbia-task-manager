import type {
	AnalyticsGoal,
	AnalyticsHabit,
	AnalyticsInput,
	AnalyticsTodo,
} from "@/modules/analytics/types";
import {
	buildSuggestions,
	computeAnalytics,
	computeSchedule,
	currentStreak,
	expectedOccurrences,
	longestStreak,
} from "@/modules/analytics/use-cases";
import { describe, expect, it } from "vitest";

// Quarta-feira, 16/12/2026, 15h em São Paulo.
const NOW = new Date("2026-12-16T15:00:00-03:00");
const at = (date: string, time = "10:00") =>
	new Date(`${date}T${time}:00-03:00`);

function todo(overrides: Partial<AnalyticsTodo> = {}): AnalyticsTodo {
	return {
		id: "t1",
		title: "Tarefa",
		recurrence: "none",
		startDate: at("2026-12-01"),
		createdAt: at("2026-12-01"),
		difficulty: "Fácil",
		tags: [],
		...overrides,
	};
}

function habit(overrides: Partial<AnalyticsHabit> = {}): AnalyticsHabit {
	return {
		id: "h1",
		title: "Ler",
		direction: "adquirir",
		active: true,
		difficulty: "Fácil",
		tags: [],
		createdAt: at("2026-11-01"),
		...overrides,
	};
}

function goal(overrides: Partial<AnalyticsGoal> = {}): AnalyticsGoal {
	return {
		id: "g1",
		title: "Meta",
		status: "IN_PROGRESS",
		targetDate: at("2027-03-01"),
		updatedAt: at("2026-12-01"),
		progress: {
			percent: 50,
			pace: "no-ritmo",
			totalMilestones: 2,
			overdueMilestones: 0,
			readyToComplete: false,
		},
		...overrides,
	};
}

function input(overrides: Partial<AnalyticsInput> = {}): AnalyticsInput {
	return {
		range: "week",
		now: NOW,
		todos: [],
		todoLogs: [],
		habits: [],
		habitEntries: [],
		goals: [],
		...overrides,
	};
}

const log = (todoId: string, completedAt: Date, tags: string[] = []) => ({
	todoId,
	title: "Tarefa",
	completedAt,
	tags,
});

describe("computeAnalytics", () => {
	it("conta conclusões do período, compara com o anterior e mede consistência", () => {
		const result = computeAnalytics(
			input({
				todos: [todo()],
				todoLogs: [
					log("t1", at("2026-12-16")),
					log("t1", at("2026-12-15")),
					log("t1", at("2026-12-10")),
					// Período anterior (03 a 09/12)
					log("t1", at("2026-12-05")),
				],
				habits: [habit()],
				habitEntries: [{ habitId: "h1", timestamp: at("2026-12-14") }],
			}),
		);

		expect(result.period).toEqual({
			start: "2026-12-10",
			end: "2026-12-16",
			days: 7,
		});
		expect(result.summary).toMatchObject({
			completions: 4,
			todosDone: 3,
			habitEntries: 1,
			previousCompletions: 1,
			trendPercent: 300,
			completedToday: 1,
			activeDays: 4,
			consistency: 57,
			currentStreak: 3,
		});
		expect(result.daily).toHaveLength(7);
		expect(result.daily.at(-1)).toMatchObject({
			date: "2026-12-16",
			label: "Qua",
			todos: 1,
		});
	});

	it("usa o dia e a hora de São Paulo, não os do servidor", () => {
		// 01:30 UTC do dia 16 = 22:30 do dia 15 em São Paulo.
		const result = computeAnalytics(
			input({
				todos: [todo()],
				todoLogs: [log("t1", new Date("2026-12-16T01:30:00Z"))],
			}),
		);

		expect(
			result.daily.find((day) => day.date === "2026-12-15")?.todos,
		).toBe(1);
		expect(result.patterns.bestHour).toBe(22);
		expect(result.patterns.bestWeekday).toBe("terça-feira");
	});

	it("não conta registros de hábitos a abandonar como conclusão", () => {
		const result = computeAnalytics(
			input({
				habits: [
					habit({
						id: "fumar",
						title: "Fumar",
						direction: "abandonar",
					}),
				],
				habitEntries: [
					{ habitId: "fumar", timestamp: at("2026-12-16") },
				],
			}),
		);

		expect(result.summary.completions).toBe(0);
		expect(result.habits.items[0]).toMatchObject({
			direction: "abandonar",
			daysWithEntry: 1,
			score: 86,
		});
	});

	it("mede recorrentes por ocorrências feitas ÷ previstas, sem contar hoje se ainda não foi feita", () => {
		const daily = todo({
			id: "r1",
			title: "Alongar",
			recurrence: "daily",
			startDate: at("2026-12-01"),
		});
		const result = computeAnalytics(
			input({
				todos: [daily],
				todoLogs: [
					"2026-12-10",
					"2026-12-11",
					"2026-12-12",
					"2026-12-13",
				].map((date) => log("r1", at(date))),
			}),
		);

		expect(result.recurring).toMatchObject({
			expected: 6,
			done: 4,
			rate: 67,
		});
		expect(result.recurring.items[0]).toMatchObject({
			title: "Alongar",
			expected: 6,
			done: 4,
		});
	});

	it("separa tarefas entregues no prazo das atrasadas e lista as vencidas", () => {
		const result = computeAnalytics(
			input({
				todos: [
					todo({
						id: "a",
						dueDate: "2026-12-14",
						lastCompletedDate: "2026-12-13",
					}),
					todo({
						id: "b",
						dueDate: "2026-12-12",
						lastCompletedDate: "2026-12-15",
					}),
					todo({
						id: "c",
						title: "Relatório",
						dueDate: "2026-12-11",
					}),
				],
			}),
		);

		expect(result.punctuality).toMatchObject({
			completedWithDueDate: 2,
			onTime: 1,
			rate: 50,
		});
		expect(result.punctuality.overdue).toEqual([
			{ id: "c", title: "Relatório", dueDate: "2026-12-11", daysLate: 5 },
		]);
		expect(result.suggestions[0]).toMatchObject({
			id: "overdue-todos",
			level: "alta",
		});
	});

	it("resume metas: êxito histórico, risco, sem etapas e prontas para concluir", () => {
		const result = computeAnalytics(
			input({
				goals: [
					goal({ id: "ok" }),
					goal({
						id: "late",
						title: "Maratona",
						progress: {
							...goal().progress,
							pace: "atrasada",
							overdueMilestones: 1,
						},
					}),
					goal({
						id: "empty",
						title: "Viajar",
						progress: {
							...goal().progress,
							percent: null,
							pace: "sem-medida",
							totalMilestones: 0,
						},
					}),
					goal({
						id: "done",
						status: "COMPLETED",
						finishedAt: at("2026-12-12"),
					}),
					goal({
						id: "miss",
						status: "NOT_ACHIEVED",
						finishedAt: at("2026-10-01"),
					}),
				],
			}),
		);

		expect(result.goals).toMatchObject({
			active: 3,
			closedInPeriod: 1,
			completedInPeriod: 1,
			successRate: 50,
			averageProgress: 50,
		});
		expect(result.goals.atRisk.map((g) => g.id)).toEqual(["late"]);
		expect(result.goals.withoutMilestones.map((g) => g.id)).toEqual([
			"empty",
		]);
		expect(result.suggestions.map((s) => s.id)).toEqual(
			expect.arrayContaining([
				"goals-at-risk",
				"goals-without-milestones",
			]),
		);
	});

	it("usa o tempo estimado informado e, sem ele, a estimativa pela dificuldade", () => {
		const result = computeAnalytics(
			input({
				todos: [
					todo({ id: "com", estimatedMinutes: 50 }),
					todo({ id: "sem", difficulty: "Difícil" }),
				],
				todoLogs: [
					log("com", at("2026-12-16")),
					log("sem", at("2026-12-16")),
				],
			}),
		);

		expect(result.time).toMatchObject({
			todoMinutes: 95,
			withEstimatePercent: 50,
			perActiveDay: 95,
		});
	});

	it("alerta quando a sequência está em jogo e nada foi feito hoje", () => {
		const result = computeAnalytics(
			input({
				todos: [todo()],
				todoLogs: ["2026-12-13", "2026-12-14", "2026-12-15"].map(
					(date) => log("t1", at(date)),
				),
			}),
		);

		expect(result.summary.currentStreak).toBe(3);
		expect(result.suggestions.map((s) => s.id)).toContain("streak-at-risk");
	});
});

describe("sequências e ocorrências", () => {
	it("calcula a sequência atual e a mais longa", () => {
		const dates = new Set([
			"2026-12-01",
			"2026-12-02",
			"2026-12-03",
			"2026-12-15",
			"2026-12-16",
		]);
		expect(currentStreak(dates, "2026-12-16")).toBe(2);
		expect(currentStreak(dates, "2026-12-17")).toBe(2);
		expect(currentStreak(dates, "2026-12-18")).toBe(0);
		expect(longestStreak(dates)).toBe(3);
	});

	it("conta ocorrências semanais só nos dias da recorrência e até a interrupção", () => {
		const weekly = todo({
			recurrence: "weekly",
			startDate: at("2026-11-04"),
		});
		expect(
			expectedOccurrences(weekly, "2026-11-01", "2026-12-16", false),
		).toBe(6);
		expect(
			expectedOccurrences(
				{ ...weekly, endedAt: at("2026-11-20") },
				"2026-11-01",
				"2026-12-16",
				false,
			),
		).toBe(3);
	});

	it("não conta como prevista a ocorrência que caiu numa interrupção já encerrada", () => {
		const daily = todo({
			recurrence: "daily",
			startDate: at("2026-12-01"),
		});
		expect(
			expectedOccurrences(daily, "2026-12-01", "2026-12-16", false),
		).toBe(15);
		// Pausada no dia 03 e retomada no 10: os dias 04 a 09 ficam de fora.
		expect(
			expectedOccurrences(
				{
					...daily,
					pauses: [
						{
							pausedAt: at("2026-12-03"),
							resumedAt: at("2026-12-10"),
						},
					],
				},
				"2026-12-01",
				"2026-12-16",
				false,
			),
		).toBe(9);
	});
});

describe("horário planejado contra o real", () => {
	const planned = (
		scheduledTime: string | null,
		completedAt: Date,
		estimatedMinutes: number | null = null,
	) => ({
		todoId: "t1",
		title: "Tarefa",
		completedAt,
		tags: [],
		scheduledTime,
		estimatedMinutes,
	});

	it("conta no horário até 15 min depois do fim do bloco, inclusive antes do início", () => {
		const schedule = computeSchedule([
			planned("14:00", at("2026-12-15", "13:00")),
			planned("14:00", at("2026-12-15", "15:15"), 60),
			planned("14:00", at("2026-12-15", "15:16"), 60),
			planned("14:00", at("2026-12-15", "16:00")),
			planned(null, at("2026-12-15", "23:00")),
		]);

		expect(schedule).toMatchObject({
			withTime: 4,
			onTime: 2,
			rate: 50,
			typicalDelayMinutes: 68,
		});
	});

	it("com o dia planejado, concluir em outro dia soma os dias ao atraso", () => {
		const onDay = (
			scheduledDate: string,
			completedAt: Date,
			scheduledTime = "18:00",
		) => ({ ...planned(scheduledTime, completedAt), scheduledDate });

		const schedule = computeSchedule([
			// Planejada para 18:00 de 14/12, feita às 09:00 do dia seguinte: atraso de 15 h.
			onDay("2026-12-14", at("2026-12-15", "09:00")),
			// Planejada para 16/12, feita na véspera: no horário.
			onDay("2026-12-16", at("2026-12-15", "20:00")),
			// Planejada para 14/12 às 08:00, feita dois dias depois às 10:00: 2 dias e 2 h.
			onDay("2026-12-14", at("2026-12-16", "10:00"), "08:00"),
		]);

		expect(schedule).toMatchObject({
			withTime: 3,
			onTime: 1,
			typicalDelayMinutes: Math.round((15 * 60 + (2 * 1440 + 120)) / 2),
		});
	});

	it("separa por período do horário planejado", () => {
		const schedule = computeSchedule([
			planned("08:00", at("2026-12-15", "08:10")),
			planned("11:59", at("2026-12-15", "12:00")),
			planned("12:00", at("2026-12-15", "13:00")),
			planned("19:00", at("2026-12-15", "19:05")),
		]);

		expect(schedule.byPeriod).toEqual([
			{ period: "manhã", planned: 2, onTime: 2, rate: 100 },
			{ period: "tarde", planned: 1, onTime: 0, rate: 0 },
			{ period: "noite", planned: 1, onTime: 1, rate: 100 },
		]);
		expect(computeSchedule([]).rate).toBeNull();
		expect(computeSchedule([]).typicalDelayMinutes).toBeNull();
	});

	it("entra no retrato só com conclusões do período e sugere folga quando atrasa muito", () => {
		const morningOnTime = ["2026-12-14", "2026-12-15", "2026-12-16"].map(
			(date) => planned("08:00", at(date, "08:05")),
		);
		const afternoonLate = ["2026-12-14", "2026-12-15", "2026-12-16"].map(
			(date) => planned("14:00", at(date, "15:00"), 30),
		);
		const lateMore = ["2026-12-13", "2026-12-12"].map((date) =>
			planned("15:00", at(date, "16:00")),
		);
		const outOfRange = planned("14:00", at("2026-11-01", "20:00"));

		const snapshot = computeAnalytics(
			input({
				todos: [todo()],
				todoLogs: [
					...morningOnTime,
					...afternoonLate,
					...lateMore,
					outOfRange,
				],
			}),
		);

		expect(snapshot.schedule).toMatchObject({
			withTime: 8,
			onTime: 3,
			rate: 38,
		});
		const suggestion = buildSuggestions(snapshot).find(
			(s) => s.id === "schedule-slipping",
		);
		expect(suggestion?.title).toBe(
			"Só 38% das tarefas com horário saíram no horário",
		);
		expect(suggestion?.detail).toContain(
			"As marcadas à tarde atrasam mais (0% no horário, contra 100% de manhã).",
		);
	});
});
