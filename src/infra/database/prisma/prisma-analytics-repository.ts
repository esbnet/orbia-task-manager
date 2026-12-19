import { isActiveHabitStatus } from "@/domain/entities/habit";
import type { AnalyticsRepository } from "@/modules/analytics/repository";
import type {
	AnalyticsHabit,
	AnalyticsHabitEntry,
	AnalyticsTodo,
	AnalyticsTodoLog,
} from "@/modules/analytics/types";
import { prisma } from "./prisma-client";

/** Leituras para o analytics. Toda consulta filtra pelo dono dos dados. */
export class PrismaAnalyticsRepository implements AnalyticsRepository {
	async todos(userId: string): Promise<AnalyticsTodo[]> {
		const todos = await prisma.todo.findMany({
			where: { userId },
			select: {
				id: true,
				title: true,
				recurrence: true,
				recurrenceInterval: true,
				startDate: true,
				createdAt: true,
				lastCompletedDate: true,
				dueDate: true,
				estimatedMinutes: true,
				difficulty: true,
				tags: true,
				endedAt: true,
				pauses: { select: { pausedAt: true, resumedAt: true } },
			},
		});
		return todos.map((todo) => ({
			...todo,
			recurrence: todo.recurrence as AnalyticsTodo["recurrence"],
		}));
	}

	async todoLogs(userId: string, since: Date): Promise<AnalyticsTodoLog[]> {
		const logs = await prisma.todoLog.findMany({
			where: { todo: { userId }, completedAt: { gte: since } },
			select: {
				todoId: true,
				todoTitle: true,
				completedAt: true,
				tags: true,
				scheduledDate: true,
				scheduledTime: true,
				estimatedMinutes: true,
			},
		});
		return logs.map((log) => ({
			todoId: log.todoId,
			title: log.todoTitle,
			completedAt: log.completedAt,
			tags: log.tags,
			scheduledDate: log.scheduledDate,
			scheduledTime: log.scheduledTime,
			estimatedMinutes: log.estimatedMinutes,
		}));
	}

	async habits(userId: string): Promise<AnalyticsHabit[]> {
		const habits = await prisma.habit.findMany({
			where: { userId },
			select: {
				id: true,
				title: true,
				direction: true,
				status: true,
				difficulty: true,
				tags: true,
				createdAt: true,
			},
		});
		return habits.map((habit) => ({
			id: habit.id,
			title: habit.title,
			direction:
				habit.direction === "abandonar" ? "abandonar" : "adquirir",
			active: isActiveHabitStatus(habit.status),
			difficulty: habit.difficulty,
			tags: habit.tags,
			createdAt: habit.createdAt,
		}));
	}

	async habitEntries(
		userId: string,
		since: Date,
	): Promise<AnalyticsHabitEntry[]> {
		return prisma.habitEntry.findMany({
			where: { habit: { userId }, timestamp: { gte: since } },
			select: { habitId: true, timestamp: true },
		});
	}
}
