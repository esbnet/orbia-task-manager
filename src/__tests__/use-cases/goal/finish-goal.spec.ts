import { GoalProgressService } from "@/domain/services/goal-progress-service";
import { finishGoalSchema, updateGoalSchema } from "@/infra/validation/schemas";
import type { GoalRepository } from "@/modules/goal/repository";
import type { Goal } from "@/modules/goal/types";
import {
	GoalAlreadyFinishedError,
	GoalNotFoundError,
	finishGoal,
	updateGoal,
} from "@/modules/goal/use-cases";
import { describe, expect, it } from "vitest";

const NOW = new Date("2026-12-14T15:00:00-03:00");

function makeGoal(overrides: Partial<Goal> = {}): Goal {
	return {
		id: "goal-1",
		title: "Ler 12 livros",
		description: "",
		targetDate: new Date("2026-12-31T12:00:00-03:00"),
		status: "IN_PROGRESS",
		priority: "MEDIUM",
		tags: [],
		userId: "user-1",
		createdAt: new Date("2026-01-01T12:00:00-03:00"),
		updatedAt: new Date("2026-06-01T12:00:00-03:00"),
		...overrides,
	};
}

/** findById só enxerga as metas do usuário da sessão, como o repositório Prisma. */
function setup(goal: Goal | null = makeGoal()) {
	const saved: Goal[] = [];
	const repo = {
		findById: async (id: string) => (goal && goal.id === id ? goal : null),
		update: async (data: Goal) => {
			saved.push(data);
			return data;
		},
		updateAttachedTasks: async () => undefined,
	} as unknown as GoalRepository;
	return { repo, saved };
}

describe("finishGoal", () => {
	it("alcançada: conclui, grava a data e o comentário sem espaços nas pontas", async () => {
		const { repo } = setup();

		const goal = await finishGoal(
			repo,
			{
				id: "goal-1",
				achieved: true,
				note: "  Ler 20 min por dia funcionou. ",
			},
			NOW,
		);

		expect(goal).toMatchObject({
			status: "COMPLETED",
			finishedAt: NOW,
			closingNote: "Ler 20 min por dia funcionou.",
		});
	});

	it("não alcançada: encerra como NOT_ACHIEVED, separada de cancelada", async () => {
		const { repo } = setup();

		const goal = await finishGoal(
			repo,
			{ id: "goal-1", achieved: false },
			NOW,
		);

		expect(goal).toMatchObject({
			status: "NOT_ACHIEVED",
			finishedAt: NOW,
			closingNote: "",
		});
	});

	it("recusa meta já encerrada", async () => {
		for (const status of [
			"COMPLETED",
			"NOT_ACHIEVED",
			"CANCELLED",
		] as const) {
			const { repo, saved } = setup(makeGoal({ status }));
			await expect(
				finishGoal(repo, { id: "goal-1", achieved: true }, NOW),
			).rejects.toBeInstanceOf(GoalAlreadyFinishedError);
			expect(saved).toHaveLength(0);
		}
	});

	it("recusa meta inexistente ou de outro usuário", async () => {
		const { repo } = setup(null);
		await expect(
			finishGoal(repo, { id: "goal-1", achieved: true }, NOW),
		).rejects.toBeInstanceOf(GoalNotFoundError);
	});
});

describe("data de encerramento ao mudar o status pela edição", () => {
	it("cancelar grava a data de encerramento", async () => {
		const { repo } = setup();

		const goal = await updateGoal(
			repo,
			{ id: "goal-1", status: "CANCELLED" },
			NOW,
		);

		expect(goal).toMatchObject({ status: "CANCELLED", finishedAt: NOW });
	});

	it("reabrir limpa a data e o comentário", async () => {
		const finished = makeGoal({
			status: "NOT_ACHIEVED",
			finishedAt: NOW,
			closingNote: "Faltou tempo",
		});
		const { repo } = setup(finished);

		const goal = await updateGoal(
			repo,
			{ id: "goal-1", status: "IN_PROGRESS" },
			NOW,
		);

		expect(goal.finishedAt).toBeUndefined();
		expect(goal.closingNote).toBe("");
	});

	it("editar outros campos não mexe no encerramento", async () => {
		const finishedAt = new Date("2026-12-01T12:00:00-03:00");
		const { repo } = setup(
			makeGoal({ status: "COMPLETED", finishedAt, closingNote: "Ok" }),
		);

		const goal = await updateGoal(
			repo,
			{ id: "goal-1", title: "Ler 12 livros em 2026" },
			NOW,
		);

		expect(goal).toMatchObject({
			finishedAt,
			closingNote: "Ok",
			status: "COMPLETED",
		});
	});
});

describe("status não alcançada", () => {
	it("tem ritmo próprio e não sugere concluir", () => {
		const progress = GoalProgressService.calculate({
			status: "NOT_ACHIEVED",
			createdAt: new Date("2026-01-01T12:00:00-03:00"),
			targetDate: new Date("2026-12-31T12:00:00-03:00"),
			milestones: [
				{
					targetDate: new Date("2026-06-01T12:00:00-03:00"),
					completed: true,
				},
			],
			now: NOW,
		});

		expect(progress).toMatchObject({
			pace: "nao-alcancada",
			readyToComplete: false,
			percent: 100,
		});
	});

	it("valida o corpo do encerramento e aceita NOT_ACHIEVED na edição", () => {
		expect(
			finishGoalSchema.parse({ achieved: false, note: " Faltou foco " }),
		).toEqual({
			achieved: false,
			note: "Faltou foco",
		});
		expect(
			finishGoalSchema.safeParse({ note: "sem resultado" }).success,
		).toBe(false);
		expect(
			finishGoalSchema.safeParse({
				achieved: true,
				note: "a".repeat(1001),
			}).success,
		).toBe(false);
		expect(updateGoalSchema.parse({ status: "NOT_ACHIEVED" })).toEqual({
			status: "NOT_ACHIEVED",
		});
	});
});
