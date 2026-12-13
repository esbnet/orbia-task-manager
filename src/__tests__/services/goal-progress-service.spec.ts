import { GoalProgressService } from "@/domain/services/goal-progress-service";
import { describe, expect, it } from "vitest";

// 15/06/2026 12:00 em São Paulo.
const NOW = new Date("2026-06-15T12:00:00-03:00");
const CREATED = new Date("2026-06-01T12:00:00-03:00");
const TARGET = new Date("2026-07-01T12:00:00-03:00");

function day(isoDate: string): Date {
	return new Date(`${isoDate}T12:00:00-03:00`);
}

function calculate(
	milestones: Array<{ targetDate: Date; completed: boolean }>,
	overrides: Partial<
		Parameters<typeof GoalProgressService.calculate>[0]
	> = {},
) {
	return GoalProgressService.calculate({
		status: "IN_PROGRESS",
		createdAt: CREATED,
		targetDate: TARGET,
		milestones,
		now: NOW,
		...overrides,
	});
}

describe("GoalProgressService", () => {
	it("sem etapas não há medida de progresso", () => {
		const result = calculate([]);

		expect(result.percent).toBeNull();
		expect(result.pace).toBe("sem-medida");
		expect(result.readyToComplete).toBe(false);
	});

	it("calcula o percentual pelas etapas concluídas", () => {
		const result = calculate([
			{ targetDate: day("2026-06-10"), completed: true },
			{ targetDate: day("2026-06-20"), completed: false },
			{ targetDate: day("2026-06-25"), completed: false },
			{ targetDate: day("2026-06-30"), completed: false },
		]);

		expect(result.percent).toBe(25);
		expect(result.completedMilestones).toBe(1);
		expect(result.totalMilestones).toBe(4);
	});

	it("no ritmo quando as concluídas igualam as previstas até hoje", () => {
		const result = calculate([
			{ targetDate: day("2026-06-10"), completed: true },
			{ targetDate: day("2026-06-20"), completed: false },
		]);

		expect(result.expectedByToday).toBe(1);
		expect(result.pace).toBe("no-ritmo");
	});

	it("adiantada quando há mais concluídas que as previstas", () => {
		const result = calculate([
			{ targetDate: day("2026-06-10"), completed: true },
			{ targetDate: day("2026-06-20"), completed: true },
		]);

		expect(result.pace).toBe("adiantada");
	});

	it("atrasada quando há menos concluídas que as previstas", () => {
		const result = calculate([
			{ targetDate: day("2026-06-05"), completed: true },
			{ targetDate: day("2026-06-10"), completed: false },
			{ targetDate: day("2026-06-20"), completed: false },
		]);

		expect(result.pace).toBe("atrasada");
		expect(result.overdueMilestones).toBe(1);
	});

	it("etapa com data de hoje conta como prevista, mas ainda não vencida", () => {
		const result = calculate([
			{ targetDate: day("2026-06-15"), completed: false },
		]);

		expect(result.expectedByToday).toBe(1);
		expect(result.overdueMilestones).toBe(0);
		expect(result.pace).toBe("atrasada");
	});

	it("usa o calendário de São Paulo para a data das etapas", () => {
		// 23:30 de 15/06 em São Paulo já é 16/06 em UTC: ainda é "hoje".
		const lateToday = new Date("2026-06-15T23:30:00-03:00");
		const result = calculate([{ targetDate: lateToday, completed: true }]);

		expect(result.expectedByToday).toBe(1);
		expect(result.pace).toBe("no-ritmo");
	});

	it("prazo vencido com etapas pendentes é atrasada", () => {
		const result = calculate(
			[
				{ targetDate: day("2026-06-01"), completed: true },
				{ targetDate: day("2026-06-02"), completed: false },
			],
			{ targetDate: day("2026-06-10") },
		);

		expect(result.pace).toBe("atrasada");
		expect(result.timeElapsedPercent).toBe(100);
	});

	it("todas as etapas concluídas sugere concluir a meta", () => {
		const result = calculate([
			{ targetDate: day("2026-06-10"), completed: true },
			{ targetDate: day("2026-06-30"), completed: true },
		]);

		expect(result.percent).toBe(100);
		expect(result.readyToComplete).toBe(true);
	});

	it("meta concluída vale 100% mesmo com etapas pendentes", () => {
		const result = calculate(
			[{ targetDate: day("2026-06-10"), completed: false }],
			{ status: "COMPLETED" },
		);

		expect(result.percent).toBe(100);
		expect(result.pace).toBe("concluida");
		expect(result.readyToComplete).toBe(false);
	});

	it("meta cancelada tem ritmo cancelada", () => {
		expect(calculate([], { status: "CANCELLED" }).pace).toBe("cancelada");
	});

	it("tempo decorrido vai da criação à data-alvo", () => {
		// 14 de 30 dias.
		expect(calculate([]).timeElapsedPercent).toBe(47);
	});
});
