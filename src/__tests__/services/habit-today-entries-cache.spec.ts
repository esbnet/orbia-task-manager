import { describe, expect, it } from "vitest";

import type { Habit } from "@/domain/entities/habit";
import {
	type AvailableHabitsResponse,
	withHabitTodayEntries,
} from "@/hooks/use-habits";

function response(habits: Array<Partial<Habit>>): AvailableHabitsResponse {
	return {
		availableHabits: habits as Habit[],
		completedInCurrentPeriod: [],
		totalHabits: habits.length,
	};
}

describe("withHabitTodayEntries", () => {
	it("altera só o hábito registrado", () => {
		const data = response([
			{ id: "h1", todayEntries: 0 },
			{ id: "h2", todayEntries: 2 },
		]);

		const updated = withHabitTodayEntries(data, "h1", (count) => count + 1);

		expect(updated?.availableHabits.map((h) => h.todayEntries)).toEqual([1, 2]);
		// Não muta o cache original.
		expect(data.availableHabits[0].todayEntries).toBe(0);
	});

	it("aceita o valor do servidor", () => {
		const data = response([{ id: "h1", todayEntries: 5 }]);
		const updated = withHabitTodayEntries(data, "h1", () => 3);
		expect(updated?.availableHabits[0].todayEntries).toBe(3);
	});

	it("não faz nada sem cache", () => {
		expect(withHabitTodayEntries(undefined, "h1", () => 1)).toBeUndefined();
	});
});
