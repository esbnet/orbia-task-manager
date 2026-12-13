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
	/** Quando a meta foi encerrada (concluída, não alcançada ou cancelada). */
	finishedAt?: Date;
	/** Comentário de encerramento: o que aprendi / o que faltou. */
	closingNote?: string;
	userId: string;
	createdAt: Date;
	updatedAt: Date;
}

/** NOT_ACHIEVED: encerrada sem ser alcançada (diferente de CANCELLED, desistência). */
export type GoalStatus =
	| "IN_PROGRESS"
	| "COMPLETED"
	| "NOT_ACHIEVED"
	| "CANCELLED";
export type GoalPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";
export type GoalCategory = "PERSONAL" | "WORK" | "HEALTH" | "LEARNING";

export interface GoalAttachedTask {
	id: string;
	taskId: string;
	taskType: "habit" | "todo";
	taskTitle: string;
	taskDifficulty: string;
}
