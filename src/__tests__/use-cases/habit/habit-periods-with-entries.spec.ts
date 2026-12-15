import type {
	HabitPeriodRepo,
	HabitPeriodWithEntries,
} from "@/modules/habit/repository";
import { listHabitPeriodsWithEntries } from "@/modules/habit/use-cases";
import { describe, expect, it } from "vitest";

describe("listHabitPeriodsWithEntries", () => {
	it("consulta só os períodos do usuário, a partir da data pedida", async () => {
		const calls: Array<{ userId: string; since?: Date }> = [];
		const period: HabitPeriodWithEntries = {
			id: "p-1",
			habitId: "h-1",
			periodType: "Diariamente",
			startDate: new Date("2026-12-14T03:00:00Z"),
			count: 1,
			isActive: true,
			habit: {
				title: "Beber água",
				difficulty: "Fácil",
				tags: [],
				direction: "adquirir",
			},
			HabitEntry: [{ timestamp: new Date("2026-12-14T12:00:00Z") }],
		};
		const repo = {
			findWithEntriesByUser: async (userId: string, since?: Date) => {
				calls.push({ userId, since });
				return [period];
			},
		} as unknown as HabitPeriodRepo;
		const since = new Date("2026-12-07T00:00:00-03:00");

		const result = await listHabitPeriodsWithEntries(repo, "user-1", since);

		expect(calls).toEqual([{ userId: "user-1", since }]);
		expect(result).toEqual([period]);
	});
});
