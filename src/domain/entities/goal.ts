export interface Goal {
	id: string;
	title: string;
	description: string;
	targetDate: Date;
	status: GoalStatus;
	priority: GoalPriority;
	tags: string[];
	/** Obstáculo provável (WOOP). Vazio quando não definido. */
	obstacle?: string;
	/** Reação planejada: "Quando [obstáculo], eu vou [ação]". Vazio quando não definido. */
	actionPlan?: string;
	userId: string;
	createdAt: Date;
	updatedAt: Date;
}

export type GoalStatus = "IN_PROGRESS" | "COMPLETED" | "CANCELLED";
export type GoalPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";
export type GoalCategory = "PERSONAL" | "WORK" | "HEALTH" | "LEARNING";

export interface GoalAttachedTask {
	id: string;
	taskId: string;
	taskType: "habit" | "todo";
	taskTitle: string;
	taskDifficulty: string;
}
