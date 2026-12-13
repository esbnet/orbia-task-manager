import { PrismaGoalMilestoneRepository } from "@/infra/database/prisma/prisma-goal-milestone-repository";
import { PrismaGoalRepository } from "@/infra/database/prisma/prisma-goal-repository";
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
import {
    attachTask,
    createGoal,
    createMilestone,
    deleteGoal,
    deleteMilestone,
    detachTask,
    finishGoal,
    getAttachedTasks,
    getGoalById,
    listGoalsWithProgress,
    listMilestones,
    reorderMilestones,
    updateAttachedTasks,
    updateGoal,
    updateMilestone,
} from "./use-cases";

const _repo = new PrismaGoalRepository();
const milestoneRepo: GoalMilestoneRepository = new PrismaGoalMilestoneRepository();

const goalRepo: GoalRepository = {
    findById(id) { return _repo.findById(id); },
    findByUserId(userId) { return _repo.findByUserId(userId); },
    findByStatus(status) { return _repo.findByStatus(status); },
    findByPriority(priority) { return _repo.findByPriority(priority); },
    findByTags(tags) { return _repo.findByTags(tags); },
    findDueSoon(days) { return _repo.findDueSoon(days); },
    create(data) { return _repo.create(data); },
    update(goal) { return _repo.update(goal); },
    delete(id) { return _repo.delete(id); },
    attachTask(goalId, taskId, taskType) { return _repo.attachTask(goalId, taskId, taskType); },
    detachTask(goalId, taskId, taskType) { return _repo.detachTask(goalId, taskId, taskType); },
    getAttachedTasks(goalId) { return _repo.getAttachedTasks(goalId); },
    updateAttachedTasks(goalId, tasks) { return _repo.updateAttachedTasks(goalId, tasks); },
};

export const GoalModule = {
    /** Metas com etapas e progresso calculado. */
    list(input: ListGoalsInput): Promise<GoalWithProgress[]> {
        return listGoalsWithProgress(goalRepo, milestoneRepo, input);
    },
    create(input: CreateGoalInput): Promise<Goal> {
        return createGoal(goalRepo, input, milestoneRepo);
    },
    listMilestones(goalId: string): Promise<GoalMilestone[]> {
        return listMilestones(goalRepo, milestoneRepo, goalId);
    },
    createMilestone(input: CreateMilestoneInput): Promise<GoalMilestone> {
        return createMilestone(goalRepo, milestoneRepo, input);
    },
    updateMilestone(input: UpdateMilestoneInput): Promise<GoalMilestone> {
        return updateMilestone(goalRepo, milestoneRepo, input);
    },
    deleteMilestone(goalId: string, milestoneId: string): Promise<void> {
        return deleteMilestone(goalRepo, milestoneRepo, goalId, milestoneId);
    },
    reorderMilestones(goalId: string, ids: string[]): Promise<void> {
        return reorderMilestones(goalRepo, milestoneRepo, goalId, ids);
    },
    update(input: UpdateGoalInput): Promise<Goal> {
        return updateGoal(goalRepo, input);
    },
    delete(id: string): Promise<void> {
        return deleteGoal(goalRepo, id);
    },
    /** Encerra a meta (alcançada ou não), com data e comentário de encerramento. */
    finish(input: { id: string; achieved: boolean; note?: string }): Promise<Goal> {
        return finishGoal(goalRepo, input);
    },
    findById(id: string): Promise<Goal | null> {
        return getGoalById(goalRepo, id);
    },
    getAttachedTasks(goalId: string): Promise<GoalAttachedTask[]> {
        return getAttachedTasks(goalRepo, goalId);
    },
    attachTask(goalId: string, taskId: string, taskType: "habit" | "todo"): Promise<void> {
        return attachTask(goalRepo, goalId, taskId, taskType);
    },
    detachTask(goalId: string, taskId: string, taskType: "habit" | "todo"): Promise<void> {
        return detachTask(goalRepo, goalId, taskId, taskType);
    },
    updateAttachedTasks(
        goalId: string,
        tasks: Array<{ taskId: string; taskType: "habit" | "todo" }>,
    ): Promise<void> {
        return updateAttachedTasks(goalRepo, goalId, tasks);
    },
};

export type { GoalRepository } from "./repository";
export type {
    CreateGoalInput,
    Goal,
    GoalAttachedTask,
    GoalPriority,
    GoalStatus,
    ListGoalsInput,
    UpdateGoalInput
} from "./types";


export {
    GoalAlreadyFinishedError,
    GoalMilestoneNotFoundError,
    GoalNotFoundError,
    InvalidMilestoneOrderError,
} from "./use-cases";
export type { GoalMilestone, GoalWithProgress } from "./types";
