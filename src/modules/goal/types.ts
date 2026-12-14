import type { GoalProgress } from "@/domain/services/goal-progress-service";

/** NOT_ACHIEVED: encerrada sem ser alcançada (diferente de CANCELLED, desistência). */
export type GoalStatus = "IN_PROGRESS" | "COMPLETED" | "NOT_ACHIEVED" | "CANCELLED";
export type GoalPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";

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

/** Etapa de uma meta. O progresso da meta é medido pelas etapas concluídas. */
export interface GoalMilestone {
    id: string;
    goalId: string;
    title: string;
    description: string;
    /** Quando a etapa deveria estar concluída: base do cálculo de ritmo. */
    targetDate: Date;
    completed: boolean;
    completedAt?: Date;
    order: number;
    createdAt: Date;
    updatedAt: Date;
}

/** Meta com etapas e progresso calculado, como devolvida na listagem. */
export interface GoalWithProgress extends Goal {
    milestones: GoalMilestone[];
    progress: GoalProgress;
}

export interface CreateMilestoneInput {
    goalId: string;
    title: string;
    /** Sem data, a etapa recebe a data-alvo da meta. */
    targetDate?: Date;
}

export interface UpdateMilestoneInput {
    goalId: string;
    milestoneId: string;
    title?: string;
    targetDate?: Date;
    completed?: boolean;
}

export interface GoalAttachedTask {
    id: string;
    taskId: string;
    taskType: "habit" | "todo";
    taskTitle: string;
    taskDifficulty: string;
}

export interface CreateGoalInput {
    title: string;
    description?: string;
    targetDate: Date;
    priority?: GoalPriority;
    tags?: string[];
    obstacle?: string;
    actionPlan?: string;
    userId: string;
    attachedTasks?: Array<{ taskId: string; taskType: "habit" | "todo" }>;
    /** Etapas iniciais, na ordem informada. */
    milestones?: Array<{ title: string; targetDate?: Date }>;
}

export interface UpdateGoalInput {
    id: string;
    title?: string;
    description?: string;
    targetDate?: Date;
    priority?: GoalPriority;
    status?: GoalStatus;
    tags?: string[];
    obstacle?: string;
    actionPlan?: string;
    attachedTasks?: Array<{ taskId: string; taskType: "habit" | "todo" }>;
}

export interface ListGoalsInput {
    userId: string;
    status?: GoalStatus;
    priority?: GoalPriority;
    tags?: string[];
    includeOverdue?: boolean;
    includeDueSoon?: boolean;
    dueSoonDays?: number;
}
