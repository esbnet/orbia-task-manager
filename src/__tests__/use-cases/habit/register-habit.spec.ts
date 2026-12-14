import type { HabitEntry } from "@/domain/entities/habit-entry";
import type { HabitPeriod } from "@/domain/entities/habit-period";
import { createHabitSchema } from "@/infra/validation/schemas";
import type {
	HabitEntryRepo,
	HabitLogRepo,
	HabitPeriodRepo,
	HabitRepository,
} from "@/modules/habit/repository";
import type { Habit } from "@/modules/habit/types";
import { registerHabitWithLog } from "@/modules/habit/use-cases";

function makeHabit(overrides: Partial<Habit> = {}): Habit {
	return {
		id: "habit-1",
		userId: "user-1",
		title: "Beber água",
		observations: "",
		difficulty: "Média",
		status: "Em Andamento",
		priority: "Média",
		tags: ["saúde"],
		reset: "Diariamente",
		direction: "adquirir",
		createdAt: new Date(),
		updatedAt: new Date(),
		currentPeriod: null,
		todayEntries: 0,
		...overrides,
	};
}

function setup(habit: Habit | null) {
	const periods: HabitPeriod[] = [];
	const entries: HabitEntry[] = [];
	const logs: Parameters<HabitLogRepo["create"]>[0][] = [];

	const habitRepo = {
		findById: async (id: string) =>
			habit && habit.id === id ? habit : null,
	} as unknown as HabitRepository;

	const periodRepo = {
		findActiveByHabitId: async (habitId: string) =>
			periods.find((p) => p.habitId === habitId && p.isActive) ?? null,
		create: async (data: {
			habitId: string;
			periodType: string;
			startDate: Date;
		}) => {
			const period = {
				id: `period-${periods.length + 1}`,
				count: 0,
				isActive: true,
				createdAt: new Date(),
				updatedAt: new Date(),
				...data,
			} as unknown as HabitPeriod;
			periods.push(period);
			return period;
		},
		finalizePeriod: async (id: string) => {
			const period = periods.find((p) => p.id === id) as HabitPeriod;
			period.isActive = false;
			return period;
		},
		incrementCount: async (id: string) => {
			const period = periods.find((p) => p.id === id) as HabitPeriod;
			period.count += 1;
			return period;
		},
	} as unknown as HabitPeriodRepo;

	const entryRepo = {
		create: async (data: {
			habitId: string;
			periodId: string;
			note?: string;
		}) => {
			const entry = {
				id: `entry-${entries.length + 1}`,
				timestamp: new Date(),
				createdAt: new Date(),
				...data,
			} as HabitEntry;
			entries.push(entry);
			return entry;
		},
		findTodayByHabitId: async (habitId: string) =>
			entries.filter((e) => e.habitId === habitId),
	} as unknown as HabitEntryRepo;

	const logRepo: HabitLogRepo = {
		create: async (data) => {
			logs.push(data);
		},
	};

	const register = (input: {
		userId: string;
		habitId: string;
		note?: string;
	}) =>
		registerHabitWithLog(habitRepo, periodRepo, entryRepo, logRepo, input);

	return { register, periods, entries, logs };
}

describe("registerHabitWithLog", () => {
	it("cria a entrada e também o log usado pelos analytics", async () => {
		const { register, entries, logs } = setup(makeHabit());

		const result = await register({
			userId: "user-1",
			habitId: "habit-1",
			note: "manhã",
		});

		expect(result).toMatchObject({
			currentCount: 1,
			todayCount: 1,
			periodType: "Diariamente",
		});
		expect(entries).toHaveLength(1);
		expect(entries[0].note).toBe("manhã");
		expect(logs).toEqual([
			expect.objectContaining({
				habitId: "habit-1",
				habitTitle: "Beber água",
				difficulty: "Média",
				tags: ["saúde"],
			}),
		]);
	});

	it("soma as execuções no mesmo período", async () => {
		const { register, periods, logs } = setup(makeHabit());

		await register({ userId: "user-1", habitId: "habit-1" });
		const second = await register({ userId: "user-1", habitId: "habit-1" });

		expect(second?.currentCount).toBe(2);
		expect(second?.todayCount).toBe(2);
		expect(periods).toHaveLength(1);
		expect(logs).toHaveLength(2);
	});

	it("retorna null e não grava nada para hábito de outro usuário", async () => {
		const { register, entries, logs, periods } = setup(
			makeHabit({ userId: "outro-usuario" }),
		);

		const result = await register({ userId: "user-1", habitId: "habit-1" });

		expect(result).toBeNull();
		expect(entries).toHaveLength(0);
		expect(logs).toHaveLength(0);
		expect(periods).toHaveLength(0);
	});

	it("retorna null para hábito inexistente", async () => {
		const { register } = setup(null);

		expect(
			await register({ userId: "user-1", habitId: "nao-existe" }),
		).toBeNull();
	});
});

describe("createHabitSchema", () => {
	it("mantém observações, prioridade e disponibilidade enviadas pelo formulário", () => {
		const parsed = createHabitSchema.parse({
			userId: "",
			title: "Beber água",
			observations: "8 copos",
			difficulty: "Média",
			priority: "Alta",
			tags: ["saúde"],
			reset: "Diariamente",
		});

		expect(parsed).toMatchObject({
			observations: "8 copos",
			priority: "Alta",
			reset: "Diariamente",
		});
	});

	it("usa os padrões quando os campos não são enviados", () => {
		const parsed = createHabitSchema.parse({ title: "Ler" });

		expect(parsed).toMatchObject({
			difficulty: "Fácil",
			priority: "Média",
			reset: "Sempre disponível",
			tags: [],
		});
	});

	it("rejeita disponibilidade inválida", () => {
		expect(() =>
			createHabitSchema.parse({ title: "Ler", reset: "Anualmente" }),
		).toThrow();
	});
});
