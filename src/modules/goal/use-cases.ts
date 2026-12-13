import { GoalProgressService } from "@/domain/services/goal-progress-service";
import type { GoalMilestoneRepository, GoalRepository } from "./repository";
import type {
    CreateGoalInput,
    CreateMilestoneInput,
    Goal,
    GoalAttachedTask,
    GoalMilestone,
    GoalWithProgress,
    ListGoalsInput,
    UpdateGoalInput,
    UpdateMilestoneInput,
} from "./types";

/** Meta inexistente ou de outro usuário. */
export class GoalNotFoundError extends Error {
    constructor(id: string) {
        super(`Meta ${id} não encontrada`);
        this.name = "GoalNotFoundError";
    }
}

/** Etapa inexistente, de outro usuário ou de outra meta. */
export class GoalMilestoneNotFoundError extends Error {
    constructor(id: string) {
        super(`Etapa ${id} não encontrada`);
        this.name = "GoalMilestoneNotFoundError";
    }
}

/** Só metas em andamento podem ser encerradas. */
export class GoalAlreadyFinishedError extends Error {
    constructor() {
        super("A meta já foi encerrada");
        this.name = "GoalAlreadyFinishedError";
    }
}

/** A nova ordem precisa conter exatamente as etapas da meta. */
export class InvalidMilestoneOrderError extends Error {
    constructor() {
        super("A nova ordem deve conter exatamente as etapas da meta");
        this.name = "InvalidMilestoneOrderError";
    }
}

export async function listGoals(
    repo: GoalRepository,
    input: ListGoalsInput,
): Promise<Goal[]> {
    if (input.status) return repo.findByStatus(input.status);
    if (input.priority) return repo.findByPriority(input.priority);
    if (input.tags && input.tags.length > 0) return repo.findByTags(input.tags);
    if (input.includeDueSoon) return repo.findDueSoon(input.dueSoonDays ?? 7);
    return repo.findByUserId(input.userId);
}

/** Acrescenta a cada meta suas etapas e o progresso calculado (uma consulta para todas as etapas). */
export async function withProgress(
    milestoneRepo: GoalMilestoneRepository,
    goals: Goal[],
    now: Date = new Date(),
): Promise<GoalWithProgress[]> {
    const milestones = await milestoneRepo.findByGoalIds(goals.map((g) => g.id));
    const byGoal = new Map<string, GoalMilestone[]>();
    for (const milestone of milestones) {
        const list = byGoal.get(milestone.goalId) ?? [];
        list.push(milestone);
        byGoal.set(milestone.goalId, list);
    }

    return goals.map((goal) => {
        const goalMilestones = byGoal.get(goal.id) ?? [];
        return {
            ...goal,
            milestones: goalMilestones,
            progress: GoalProgressService.calculate({
                status: goal.status,
                createdAt: goal.createdAt,
                targetDate: goal.targetDate,
                milestones: goalMilestones,
                now,
            }),
        };
    });
}

export async function listGoalsWithProgress(
    repo: GoalRepository,
    milestoneRepo: GoalMilestoneRepository,
    input: ListGoalsInput,
    now: Date = new Date(),
): Promise<GoalWithProgress[]> {
    return withProgress(milestoneRepo, await listGoals(repo, input), now);
}

export async function createGoal(
    repo: GoalRepository,
    input: CreateGoalInput,
    milestoneRepo?: GoalMilestoneRepository,
): Promise<Goal> {
    const goal = await repo.create({
        title: input.title,
        description: input.description ?? "",
        targetDate: input.targetDate,
        status: "IN_PROGRESS",
        priority: input.priority ?? "MEDIUM",
        tags: input.tags ?? [],
        obstacle: input.obstacle?.trim() ?? "",
        actionPlan: input.actionPlan?.trim() ?? "",
        userId: input.userId,
    });

    if (input.attachedTasks && input.attachedTasks.length > 0) {
        await repo.updateAttachedTasks(goal.id, input.attachedTasks);
    }

    if (milestoneRepo && input.milestones) {
        const initial = input.milestones.filter((m) => m.title.trim().length > 0);
        for (const [order, milestone] of initial.entries()) {
            await milestoneRepo.create({
                goalId: goal.id,
                title: milestone.title.trim(),
                targetDate: milestone.targetDate ?? goal.targetDate,
                order,
            });
        }
    }

    return goal;
}

/**
 * Data de encerramento conforme a mudança de status: ao sair de "em andamento" grava o momento;
 * ao voltar para "em andamento" limpa. Sem mudança de status, mantém a data atual.
 */
function finishedAtFor(current: Goal, nextStatus: Goal["status"] | undefined, now: Date): Date | undefined {
    if (nextStatus === undefined || nextStatus === current.status) return current.finishedAt;
    if (nextStatus === "IN_PROGRESS") return undefined;
    return current.status === "IN_PROGRESS" ? now : (current.finishedAt ?? now);
}

export async function updateGoal(
    repo: GoalRepository,
    input: UpdateGoalInput,
    now: Date = new Date(),
): Promise<Goal> {
    const current = await repo.findById(input.id);
    if (!current) throw new GoalNotFoundError(input.id);

    const updated = await repo.update({
        ...current,
        ...(input.title !== undefined && { title: input.title }),
        ...(input.description !== undefined && { description: input.description }),
        ...(input.targetDate !== undefined && { targetDate: input.targetDate }),
        ...(input.priority !== undefined && { priority: input.priority }),
        ...(input.status !== undefined && { status: input.status }),
        finishedAt: finishedAtFor(current, input.status, now),
        ...(input.status === "IN_PROGRESS" && current.status !== "IN_PROGRESS" && { closingNote: "" }),
        ...(input.tags !== undefined && { tags: input.tags }),
        ...(input.obstacle !== undefined && { obstacle: input.obstacle.trim() }),
        ...(input.actionPlan !== undefined && { actionPlan: input.actionPlan.trim() }),
        updatedAt: new Date(),
    });

    if (input.attachedTasks !== undefined) {
        await repo.updateAttachedTasks(input.id, input.attachedTasks);
    }

    return updated;
}

/**
 * Encerra a meta: alcançada vira COMPLETED; não alcançada, NOT_ACHIEVED.
 * Grava a data de encerramento e o comentário (opcional). Só vale para metas em andamento.
 */
export async function finishGoal(
    repo: GoalRepository,
    input: { id: string; achieved: boolean; note?: string },
    now: Date = new Date(),
): Promise<Goal> {
    const goal = await repo.findById(input.id);
    if (!goal) throw new GoalNotFoundError(input.id);
    if (goal.status !== "IN_PROGRESS") throw new GoalAlreadyFinishedError();

    return repo.update({
        ...goal,
        status: input.achieved ? "COMPLETED" : "NOT_ACHIEVED",
        finishedAt: now,
        closingNote: input.note?.trim() ?? "",
        updatedAt: now,
    });
}

export async function deleteGoal(
    repo: GoalRepository,
    id: string,
): Promise<void> {
    return repo.delete(id);
}

export async function getGoalById(
    repo: GoalRepository,
    id: string,
): Promise<Goal | null> {
    return repo.findById(id);
}

export async function getAttachedTasks(
    repo: GoalRepository,
    goalId: string,
): Promise<GoalAttachedTask[]> {
    return repo.getAttachedTasks(goalId);
}

export async function attachTask(
    repo: GoalRepository,
    goalId: string,
    taskId: string,
    taskType: "habit" | "todo",
): Promise<void> {
    return repo.attachTask(goalId, taskId, taskType);
}

export async function detachTask(
    repo: GoalRepository,
    goalId: string,
    taskId: string,
    taskType: "habit" | "todo",
): Promise<void> {
    return repo.detachTask(goalId, taskId, taskType);
}

export async function updateAttachedTasks(
    repo: GoalRepository,
    goalId: string,
    tasks: Array<{ taskId: string; taskType: "habit" | "todo" }>,
): Promise<void> {
    return repo.updateAttachedTasks(goalId, tasks);
}

// ---- Etapas ----

async function requireGoal(repo: GoalRepository, goalId: string): Promise<Goal> {
    // findById já filtra pelo usuário da sessão.
    const goal = await repo.findById(goalId);
    if (!goal) throw new GoalNotFoundError(goalId);
    return goal;
}

async function requireMilestone(
    milestoneRepo: GoalMilestoneRepository,
    goalId: string,
    milestoneId: string,
): Promise<GoalMilestone> {
    const milestone = await milestoneRepo.findById(milestoneId);
    if (!milestone || milestone.goalId !== goalId) {
        throw new GoalMilestoneNotFoundError(milestoneId);
    }
    return milestone;
}

export async function listMilestones(
    repo: GoalRepository,
    milestoneRepo: GoalMilestoneRepository,
    goalId: string,
): Promise<GoalMilestone[]> {
    await requireGoal(repo, goalId);
    return milestoneRepo.findByGoalIds([goalId]);
}

/** Cria a etapa no fim da lista. Sem data, usa a data-alvo da meta. */
export async function createMilestone(
    repo: GoalRepository,
    milestoneRepo: GoalMilestoneRepository,
    input: CreateMilestoneInput,
): Promise<GoalMilestone> {
    const goal = await requireGoal(repo, input.goalId);
    const existing = await milestoneRepo.findByGoalIds([goal.id]);
    const nextOrder = existing.reduce((max, m) => Math.max(max, m.order + 1), 0);

    return milestoneRepo.create({
        goalId: goal.id,
        title: input.title.trim(),
        targetDate: input.targetDate ?? goal.targetDate,
        order: nextOrder,
    });
}

/** Edita título e data, ou marca/desmarca a etapa (preenchendo ou limpando completedAt). */
export async function updateMilestone(
    repo: GoalRepository,
    milestoneRepo: GoalMilestoneRepository,
    input: UpdateMilestoneInput,
    now: Date = new Date(),
): Promise<GoalMilestone> {
    await requireGoal(repo, input.goalId);
    const current = await requireMilestone(milestoneRepo, input.goalId, input.milestoneId);

    const completionChanged =
        input.completed !== undefined && input.completed !== current.completed;

    return milestoneRepo.update(current.id, {
        ...(input.title !== undefined && { title: input.title.trim() }),
        ...(input.targetDate !== undefined && { targetDate: input.targetDate }),
        ...(completionChanged && {
            completed: input.completed,
            completedAt: input.completed ? now : null,
        }),
    });
}

export async function deleteMilestone(
    repo: GoalRepository,
    milestoneRepo: GoalMilestoneRepository,
    goalId: string,
    milestoneId: string,
): Promise<void> {
    await requireGoal(repo, goalId);
    await requireMilestone(milestoneRepo, goalId, milestoneId);
    await milestoneRepo.delete(milestoneId);
}

/** Reordena as etapas; a lista precisa conter exatamente as etapas da meta. */
export async function reorderMilestones(
    repo: GoalRepository,
    milestoneRepo: GoalMilestoneRepository,
    goalId: string,
    ids: string[],
): Promise<void> {
    await requireGoal(repo, goalId);
    const existing = await milestoneRepo.findByGoalIds([goalId]);
    const existingIds = new Set(existing.map((m) => m.id));
    const sameSet =
        ids.length === existing.length &&
        new Set(ids).size === ids.length &&
        ids.every((id) => existingIds.has(id));
    if (!sameSet) throw new InvalidMilestoneOrderError();

    await milestoneRepo.reorder(goalId, ids);
}
