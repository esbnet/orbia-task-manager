import { updateGoalSchema } from "@/infra/validation/schemas";
import type { GoalRepository } from "@/modules/goal/repository";
import type { Goal } from "@/modules/goal/types";
import { GoalNotFoundError, updateGoal } from "@/modules/goal/use-cases";
import { describe, expect, it } from "vitest";

function makeGoal(overrides: Partial<Goal> = {}): Goal {
	return {
		id: "goal-1",
		title: "Correr uma meia maratona",
		description: "",
		targetDate: new Date("2026-07-01T12:00:00-03:00"),
		status: "IN_PROGRESS",
		priority: "MEDIUM",
		tags: [],
		userId: "user-1",
		createdAt: new Date("2026-06-01T12:00:00-03:00"),
		updatedAt: new Date("2026-06-01T12:00:00-03:00"),
		...overrides,
	};
}

/** findById só enxerga as metas do usuário da sessão, como o repositório Prisma. */
function setup(goals: Goal[] = [makeGoal()]) {
	const saved: Goal[] = [];
	const repo = {
		findById: async (id: string) => goals.find((g) => g.id === id) ?? null,
		update: async (goal: Goal) => {
			saved.push(goal);
			return goal;
		},
		updateAttachedTasks: async () => undefined,
	} as unknown as GoalRepository;
	return { repo, saved };
}

describe("atualização de metas", () => {
	it("grava a mudança de status (concluir e cancelar)", async () => {
		const { repo, saved } = setup();

		const completed = await updateGoal(repo, {
			id: "goal-1",
			status: "COMPLETED",
		});
		expect(completed.status).toBe("COMPLETED");
		expect(saved[0].status).toBe("COMPLETED");

		await updateGoal(repo, { id: "goal-1", status: "CANCELLED" });
		expect(saved[1].status).toBe("CANCELLED");
	});

	it("mantém os campos não enviados", async () => {
		const { repo } = setup();

		const updated = await updateGoal(repo, {
			id: "goal-1",
			title: "Correr 21 km",
		});

		expect(updated).toMatchObject({
			title: "Correr 21 km",
			status: "IN_PROGRESS",
			priority: "MEDIUM",
		});
	});

	it("recusa meta inexistente ou de outro usuário", async () => {
		const { repo } = setup();

		await expect(
			updateGoal(repo, { id: "outra", status: "COMPLETED" }),
		).rejects.toBeInstanceOf(GoalNotFoundError);
	});
});

describe("validação do PUT de metas", () => {
	it("aceita status e data como o cliente envia, e descarta campos desconhecidos", () => {
		const data = updateGoalSchema.parse({
			status: "COMPLETED",
			targetDate: "2026-07-01T03:00:00.000Z",
			userId: "outro-usuario",
			id: "outra-meta",
		});

		expect(data).toEqual({
			status: "COMPLETED",
			targetDate: new Date("2026-07-01T03:00:00.000Z"),
		});
	});

	it("lê data de calendário no dia de São Paulo", () => {
		const data = updateGoalSchema.parse({ targetDate: "2026-07-01" });
		expect(data.targetDate).toEqual(new Date("2026-07-01T12:00:00-03:00"));
	});

	it("recusa status, prioridade, título e data inválidos", () => {
		expect(updateGoalSchema.safeParse({ status: "DONE" }).success).toBe(
			false,
		);
		expect(updateGoalSchema.safeParse({ priority: "max" }).success).toBe(
			false,
		);
		expect(updateGoalSchema.safeParse({ title: "   " }).success).toBe(
			false,
		);
		expect(
			updateGoalSchema.safeParse({ targetDate: "amanhã" }).success,
		).toBe(false);
	});
});
