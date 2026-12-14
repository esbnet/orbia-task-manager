import type { GoalPace, GoalProgress } from "@/domain/services/goal-progress-service";

export type { GoalPace, GoalProgress };

export interface Goal {
	id: string;
	userId: string;
	title: string;
	description: string;
	targetDate: Date;
	status: GoalStatus;
	priority: GoalPriority;
	category: GoalCategory;
	tags: string[];
	/** Obstáculo provável (WOOP). Vazio quando não definido. */
	obstacle?: string;
	/** Reação planejada: "Quando [obstáculo], eu vou [ação]". Vazio quando não definido. */
	actionPlan?: string;
	/** Quando a meta foi encerrada (concluída, não alcançada ou cancelada). */
	finishedAt?: Date;
	/** Comentário de encerramento: o que aprendi / o que faltou. */
	closingNote?: string;
	createdAt: Date;
	updatedAt: Date;
}

/** NOT_ACHIEVED: encerrada sem ser alcançada (diferente de CANCELLED, desistência). */
export type GoalStatus = "IN_PROGRESS" | "COMPLETED" | "NOT_ACHIEVED" | "CANCELLED";
export type GoalPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";
export type GoalCategory = "PERSONAL" | "WORK" | "HEALTH" | "LEARNING";

export interface GoalFormData {
	title: string;
	description: string;
	targetDate: Date;
	priority: GoalPriority;
	category: GoalCategory;
	tags: string[];
}

export interface GoalMilestone {
	id: string;
	title: string;
	description: string;
	targetDate: Date;
	completed: boolean;
	completedAt?: Date;
	order: number;
	goalId: string;
	createdAt: Date;
	updatedAt: Date;
}

/** Campos que a listagem de metas acrescenta: etapas e progresso calculado no servidor. */
export interface GoalProgressFields {
	milestones?: GoalMilestone[];
	progress?: GoalProgress;
}

export type GoalWithProgress = Goal & GoalProgressFields;
