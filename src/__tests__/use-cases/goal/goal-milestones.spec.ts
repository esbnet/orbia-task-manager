import type {
	GoalMilestoneRepository,
	GoalRepository,
} from "@/modules/goal/repository";
import type { Goal, GoalMilestone } from "@/modules/goal/types";
import {
	GoalMilestoneNotFoundError,
	GoalNotFoundError,
	InvalidMilestoneOrderError,
	createGoal,
	createMilestone,
	deleteMilestone,
	listGoalsWithProgress,
	reorderMilestones,
	updateMilestone,
} from "@/modules/goal/use-cases";
import { describe, expect, it } from "vitest";

const NOW = new Date("2026-06-15T12:00:00-03:00");
const TARGET = new Date("2026-07-01T12:00:00-03:00");

function makeGoal(overrides: Partial<Goal> = {}): Goal {
	return {
		id: "goal-1",
		title: "Correr uma meia maratona",
		description: "",
		targetDate: TARGET,
		status: "IN_PROGRESS",
		priority: "MEDIUM",
		tags: [],
		userId: "user-1",
		createdAt: new Date("2026-06-01T12:00:00-03:00"),
		updatedAt: new Date("2026-06-01T12:00:00-03:00"),
		...overrides,
	};
}

/** Repositórios em memória; findById só enxerga as metas do "usuário da sessão". */
function setup(goals: Goal[] = [makeGoal()]) {
	const milestones: GoalMilestone[] = [];
	let nextId = 1;

	const goalRepo = {
		findById: async (id: string) => goals.find((g) => g.id === id) ?? null,
		findByUserId: async () => goals,
		create: async (data: Omit<Goal, "id" | "createdAt" | "updatedAt">) => {
			const goal = {
				...data,
				id: `goal-${goals.length + 1}`,
				createdAt: NOW,
				updatedAt: NOW,
			};
			goals.push(goal);
			return goal;
		},
		updateAttachedTasks: async () => undefined,
	} as unknown as GoalRepository;

	const milestoneRepo: GoalMilestoneRepository = {
		findByGoalIds: async (ids) =>
			milestones
				.filter((m) => ids.includes(m.goalId))
				.sort((a, b) => a.order - b.order),
		findById: async (id) => milestones.find((m) => m.id === id) ?? null,
		create: async (data) => {
			const milestone: GoalMilestone = {
				id: `m-${nextId++}`,
				description: "",
				completed: false,
				createdAt: NOW,
				updatedAt: NOW,
				...data,
			};
			milestones.push(milestone);
			return milestone;
		},
		update: async (id, data) => {
			const milestone = milestones.find((m) => m.id === id);
			if (!milestone) throw new Error("Milestone not found");
			Object.assign(milestone, data, {
				completedAt:
					data.completedAt === null
						? undefined
						: (data.completedAt ?? milestone.completedAt),
			});
			return milestone;
		},
		delete: async (id) => {
			const index = milestones.findIndex((m) => m.id === id);
			if (index >= 0) milestones.splice(index, 1);
		},
		reorder: async (_goalId, ids) => {
			ids.forEach((id, order) => {
				const milestone = milestones.find((m) => m.id === id);
				if (milestone) milestone.order = order;
			});
		},
	};

	return { goalRepo, milestoneRepo, milestones };
}

describe("etapas de metas", () => {
	it("cria etapa no fim da lista, com a data da meta quando não há data", async () => {
		const { goalRepo, milestoneRepo } = setup();

		const first = await createMilestone(goalRepo, milestoneRepo, {
			goalId: "goal-1",
			title: "  Correr 5 km  ",
			targetDate: new Date("2026-06-10T12:00:00-03:00"),
		});
		const second = await createMilestone(goalRepo, milestoneRepo, {
			goalId: "goal-1",
			title: "Correr 10 km",
		});

		expect(first).toMatchObject({ title: "Correr 5 km", order: 0 });
		expect(second.order).toBe(1);
		expect(second.targetDate).toEqual(TARGET);
	});

	it("recusa meta inexistente ou de outro usuário", async () => {
		const { goalRepo, milestoneRepo } = setup();

		await expect(
			createMilestone(goalRepo, milestoneRepo, {
				goalId: "outra",
				title: "x",
			}),
		).rejects.toBeInstanceOf(GoalNotFoundError);
	});

	it("recusa etapa de outra meta", async () => {
		const { goalRepo, milestoneRepo } = setup([
			makeGoal(),
			makeGoal({ id: "goal-2" }),
		]);
		const milestone = await createMilestone(goalRepo, milestoneRepo, {
			goalId: "goal-2",
			title: "Etapa da outra meta",
		});

		await expect(
			updateMilestone(goalRepo, milestoneRepo, {
				goalId: "goal-1",
				milestoneId: milestone.id,
				completed: true,
			}),
		).rejects.toBeInstanceOf(GoalMilestoneNotFoundError);
		await expect(
			deleteMilestone(goalRepo, milestoneRepo, "goal-1", milestone.id),
		).rejects.toBeInstanceOf(GoalMilestoneNotFoundError);
	});

	it("marcar preenche completedAt e desmarcar limpa", async () => {
		const { goalRepo, milestoneRepo } = setup();
		const milestone = await createMilestone(goalRepo, milestoneRepo, {
			goalId: "goal-1",
			title: "Correr 5 km",
		});

		const done = await updateMilestone(
			goalRepo,
			milestoneRepo,
			{ goalId: "goal-1", milestoneId: milestone.id, completed: true },
			NOW,
		);
		expect(done).toMatchObject({ completed: true, completedAt: NOW });

		const undone = await updateMilestone(goalRepo, milestoneRepo, {
			goalId: "goal-1",
			milestoneId: milestone.id,
			completed: false,
		});
		expect(undone.completed).toBe(false);
		expect(undone.completedAt).toBeUndefined();
	});

	it("reordena só com exatamente as etapas da meta", async () => {
		const { goalRepo, milestoneRepo, milestones } = setup();
		const a = await createMilestone(goalRepo, milestoneRepo, {
			goalId: "goal-1",
			title: "A",
		});
		const b = await createMilestone(goalRepo, milestoneRepo, {
			goalId: "goal-1",
			title: "B",
		});

		await reorderMilestones(goalRepo, milestoneRepo, "goal-1", [
			b.id,
			a.id,
		]);
		expect(milestones.find((m) => m.id === b.id)?.order).toBe(0);

		await expect(
			reorderMilestones(goalRepo, milestoneRepo, "goal-1", [a.id]),
		).rejects.toBeInstanceOf(InvalidMilestoneOrderError);
		await expect(
			reorderMilestones(goalRepo, milestoneRepo, "goal-1", [a.id, a.id]),
		).rejects.toBeInstanceOf(InvalidMilestoneOrderError);
	});

	it("cria a meta com as etapas iniciais em ordem, ignorando títulos vazios", async () => {
		const { goalRepo, milestoneRepo, milestones } = setup([]);

		const goal = await createGoal(
			goalRepo,
			{
				title: "Aprender espanhol",
				targetDate: TARGET,
				userId: "user-1",
				milestones: [
					{ title: "Curso básico" },
					{ title: "  " },
					{ title: "Conversação" },
				],
			},
			milestoneRepo,
		);

		expect(milestones.map((m) => [m.goalId, m.title, m.order])).toEqual([
			[goal.id, "Curso básico", 0],
			[goal.id, "Conversação", 1],
		]);
	});

	it("lista as metas com etapas e progresso", async () => {
		const { goalRepo, milestoneRepo } = setup();
		await createMilestone(goalRepo, milestoneRepo, {
			goalId: "goal-1",
			title: "Correr 5 km",
			targetDate: new Date("2026-06-10T12:00:00-03:00"),
		});
		const late = await createMilestone(goalRepo, milestoneRepo, {
			goalId: "goal-1",
			title: "Correr 10 km",
			targetDate: new Date("2026-06-12T12:00:00-03:00"),
		});
		await updateMilestone(goalRepo, milestoneRepo, {
			goalId: "goal-1",
			milestoneId: late.id,
			completed: true,
		});

		const [goal] = await listGoalsWithProgress(
			goalRepo,
			milestoneRepo,
			{ userId: "user-1" },
			NOW,
		);

		expect(goal.milestones).toHaveLength(2);
		expect(goal.progress).toMatchObject({
			percent: 50,
			expectedByToday: 2,
			overdueMilestones: 1,
			pace: "atrasada",
		});
	});
});
