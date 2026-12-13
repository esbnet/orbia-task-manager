import { getCurrentUserId } from "@/hooks/use-current-user";
import { prisma } from "@/infra/database/prisma/prisma-client";
import type { GoalMilestone } from "@/modules/goal/types";

/**
 * Etapas de metas. Toda consulta filtra pelo dono da meta (usuário da sessão),
 * além da verificação de posse feita no módulo.
 */
export class PrismaGoalMilestoneRepository {
	private async requireUserId(): Promise<string> {
		const userId = await getCurrentUserId();
		if (!userId) throw new Error("User not authenticated");
		return userId;
	}

	async findByGoalIds(goalIds: string[]): Promise<GoalMilestone[]> {
		if (goalIds.length === 0) return [];
		const userId = await this.requireUserId();
		const milestones = await prisma.goalMilestone.findMany({
			where: { goalId: { in: goalIds }, goal: { userId } },
			orderBy: [{ order: "asc" }, { createdAt: "asc" }],
		});
		return milestones.map(toModule);
	}

	async findById(id: string): Promise<GoalMilestone | null> {
		const userId = await this.requireUserId();
		const milestone = await prisma.goalMilestone.findFirst({
			where: { id, goal: { userId } },
		});
		return milestone ? toModule(milestone) : null;
	}

	async create(data: {
		goalId: string;
		title: string;
		targetDate: Date;
		order: number;
	}): Promise<GoalMilestone> {
		const milestone = await prisma.goalMilestone.create({ data });
		return toModule(milestone);
	}

	async update(
		id: string,
		data: Partial<
			Pick<GoalMilestone, "title" | "targetDate" | "completed" | "order">
		> & {
			completedAt?: Date | null;
		},
	): Promise<GoalMilestone> {
		const userId = await this.requireUserId();
		// updateMany aceita filtro pela relação; garante que a etapa é do usuário.
		const result = await prisma.goalMilestone.updateMany({
			where: { id, goal: { userId } },
			data,
		});
		if (result.count === 0) throw new Error("Milestone not found");
		const updated = await prisma.goalMilestone.findUniqueOrThrow({
			where: { id },
		});
		return toModule(updated);
	}

	async delete(id: string): Promise<void> {
		const userId = await this.requireUserId();
		await prisma.goalMilestone.deleteMany({
			where: { id, goal: { userId } },
		});
	}

	async reorder(goalId: string, ids: string[]): Promise<void> {
		const userId = await this.requireUserId();
		await prisma.$transaction(
			ids.map((id, index) =>
				prisma.goalMilestone.updateMany({
					where: { id, goalId, goal: { userId } },
					data: { order: index },
				}),
			),
		);
	}
}

function toModule(m: {
	id: string;
	title: string;
	description: string;
	targetDate: Date;
	completed: boolean;
	completedAt: Date | null;
	order: number;
	goalId: string;
	createdAt: Date;
	updatedAt: Date;
}): GoalMilestone {
	return {
		id: m.id,
		goalId: m.goalId,
		title: m.title,
		description: m.description,
		targetDate: m.targetDate,
		completed: m.completed,
		completedAt: m.completedAt ?? undefined,
		order: m.order,
		createdAt: m.createdAt,
		updatedAt: m.updatedAt,
	};
}
