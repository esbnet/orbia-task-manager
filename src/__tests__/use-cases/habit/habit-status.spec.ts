import { isActiveHabitStatus } from "@/domain/entities/habit";
import type { HabitRepository } from "@/modules/habit/repository";
import type { Habit } from "@/modules/habit/types";
import { getAvailableHabits } from "@/modules/habit/use-cases";
import { describe, expect, it } from "vitest";

function makeHabit(id: string, status: Habit["status"]): Habit {
	return {
		id,
		userId: "user-1",
		title: id,
		observations: "",
		difficulty: "Média",
		status,
		priority: "Média",
		tags: [],
		reset: "Sempre disponível",
		direction: "adquirir",
		createdAt: new Date(),
		updatedAt: new Date(),
		currentPeriod: null,
		todayEntries: 0,
	};
}

describe("status ativo de hábitos", () => {
	it('considera "Em Andamento" e "active" como ativos', () => {
		expect(isActiveHabitStatus("Em Andamento")).toBe(true);
		expect(isActiveHabitStatus("active")).toBe(true);
		expect(isActiveHabitStatus("archived")).toBe(false);
		expect(isActiveHabitStatus("Completo")).toBe(false);
		expect(isActiveHabitStatus("Cancelado")).toBe(false);
		expect(isActiveHabitStatus(undefined)).toBe(false);
	});

	it("lista como disponíveis os hábitos gravados com qualquer um dos dois valores", async () => {
		const habits = [
			makeHabit("novo", "Em Andamento"),
			makeHabit("antigo", "active"),
			makeHabit("arquivado", "archived"),
		];
		const repo = {
			findByUserId: async () => habits,
		} as unknown as HabitRepository;

		const result = await getAvailableHabits(repo, "user-1");

		expect(result.availableHabits.map((h) => h.id)).toEqual([
			"novo",
			"antigo",
		]);
		expect(result.totalHabits).toBe(2);
	});
});
