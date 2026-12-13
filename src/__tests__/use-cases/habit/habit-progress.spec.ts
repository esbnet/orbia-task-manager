import type { HabitEntry } from "@/domain/entities/habit-entry";
import type {
	HabitEntryRepo,
	HabitPeriodRepo,
	HabitRepository,
} from "@/modules/habit/repository";
import type { Habit } from "@/modules/habit/types";
import {
	getHabitStats,
	getHabitsProgressSummary,
} from "@/modules/habit/use-cases";
import { describe, expect, it } from "vitest";

const NOW = new Date("2026-06-15T12:00:00-03:00");
const DAY = 24 * 60 * 60 * 1000;

function makeHabit(overrides: Partial<Habit>): Habit {
	return {
		id: "habit",
		userId: "user-1",
		title: "Hábito",
		observations: "",
		difficulty: "Média",
		status: "active",
		priority: "Média",
		tags: [],
		reset: "Diariamente",
		direction: "adquirir",
		createdAt: new Date("2026-01-01T12:00:00-03:00"),
		updatedAt: new Date("2026-01-01T12:00:00-03:00"),
		currentPeriod: null,
		todayEntries: 0,
		...overrides,
	};
}

function entriesAt(
	habitId: string,
	daysAgo: number[],
	base: Date = NOW,
): HabitEntry[] {
	return daysAgo.map((d, index) => ({
		id: `${habitId}-entry-${index}`,
		habitId,
		periodId: "period-1",
		timestamp: new Date(base.getTime() - d * DAY),
		createdAt: new Date(base.getTime() - d * DAY),
	})) as HabitEntry[];
}

function setup(habits: Habit[], entries: HabitEntry[]) {
	const habitRepo = {
		list: async () => habits,
		findById: async (id: string) => habits.find((h) => h.id === id) ?? null,
	} as unknown as HabitRepository;

	const entryRepo = {
		findByHabitId: async (habitId: string) =>
			entries.filter((e) => e.habitId === habitId),
		findTodayByHabitId: async () => [],
		findByHabitIdAndPeriod: async () => [],
	} as unknown as HabitEntryRepo;

	const periodRepo = {
		findByHabitId: async () => [],
	} as unknown as HabitPeriodRepo;

	return { habitRepo, entryRepo, periodRepo };
}

describe("progresso dos hábitos rumo ao êxito", () => {
	// Mesma subida de frequência (2 → 5 registros) para os dois hábitos.
	const exercise = makeHabit({
		id: "exercicio",
		title: "Exercício",
		direction: "adquirir",
	});
	const smoking = makeHabit({
		id: "fumar",
		title: "Fumar",
		direction: "abandonar",
	});
	const entries = [
		...entriesAt("exercicio", [0, 1, 2, 3, 4, 8, 9]),
		...entriesAt("fumar", [0, 1, 2, 3, 4, 8, 9]),
	];

	it("resume a tendência de cada hábito considerando a direção", async () => {
		const { habitRepo, entryRepo } = setup([exercise, smoking], entries);

		const summary = await getHabitsProgressSummary(
			habitRepo,
			entryRepo,
			NOW,
		);

		const byId = Object.fromEntries(
			summary.habits.map((h) => [h.habitId, h]),
		);
		expect(byId.exercicio.trend).toBe("aproximando");
		expect(byId.fumar.trend).toBe("afastando");
		expect(byId.fumar.cleanDays).toEqual({
			current: 0,
			longest: expect.any(Number),
		});
		expect(summary.totals).toEqual({
			adquirir: 1,
			abandonar: 1,
			aproximando: 1,
			afastando: 1,
			estavel: 0,
			semDados: 0,
		});
	});

	it("inclui a tendência nas estatísticas de um hábito", async () => {
		// getHabitStats usa a data atual: os registros partem de agora.
		const recent = entriesAt("fumar", [0, 1, 2, 3, 4, 8, 9], new Date());
		const { habitRepo, entryRepo, periodRepo } = setup([smoking], recent);

		const stats = await getHabitStats(
			habitRepo,
			periodRepo,
			entryRepo,
			"fumar",
		);

		expect(stats.progress.direction).toBe("abandonar");
		expect(stats.progress.trend).toBe("afastando");
	});
});
