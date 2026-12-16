import { isActiveHabitStatus } from "@/domain/entities/habit";
import { getDateInSaoPaulo } from "@/lib/date-utils";
import type {
	PushSubscriptionRepository,
	ReminderDataRepository,
} from "@/modules/notification/repository";
import type {
	PushSubscriptionInput,
	ReminderDeadline,
	ReminderHabit,
	ReminderTodo,
	StoredPushSubscription,
} from "@/modules/notification/types";
import { prisma } from "./prisma-client";

const subscriptionSelect = {
	id: true,
	endpoint: true,
	p256dh: true,
	auth: true,
} as const;

/** Inscrições de push. Leituras e remoções do usuário filtram pelo dono. */
export class PrismaPushSubscriptionRepository
	implements PushSubscriptionRepository
{
	async save(
		userId: string,
		input: PushSubscriptionInput,
	): Promise<StoredPushSubscription> {
		const data = {
			userId,
			p256dh: input.keys.p256dh,
			auth: input.keys.auth,
			userAgent: input.userAgent ?? "",
		};
		return prisma.pushSubscription.upsert({
			where: { endpoint: input.endpoint },
			create: { ...data, endpoint: input.endpoint },
			update: data,
			select: subscriptionSelect,
		});
	}

	async remove(userId: string, endpoint: string): Promise<boolean> {
		const { count } = await prisma.pushSubscription.deleteMany({
			where: { userId, endpoint },
		});
		return count > 0;
	}

	async removeExpired(id: string): Promise<void> {
		await prisma.pushSubscription.deleteMany({ where: { id } });
	}

	async markSent(ids: string[], at: Date): Promise<void> {
		if (ids.length === 0) return;
		await prisma.pushSubscription.updateMany({
			where: { id: { in: ids } },
			data: { lastSentAt: at },
		});
	}

	async listByUser(userId: string): Promise<StoredPushSubscription[]> {
		return prisma.pushSubscription.findMany({
			where: { userId },
			select: subscriptionSelect,
		});
	}

	async subscribedUserIds(): Promise<string[]> {
		const rows = await prisma.pushSubscription.findMany({
			distinct: ["userId"],
			select: { userId: true },
		});
		return rows.map((row) => row.userId);
	}
}

/** Dados para montar o lembrete de um usuário. Toda consulta filtra pelo dono. */
export class PrismaReminderDataRepository implements ReminderDataRepository {
	async todos(userId: string): Promise<ReminderTodo[]> {
		const todos = await prisma.todo.findMany({
			where: { userId, endedAt: null },
			orderBy: { order: "asc" },
			select: {
				id: true,
				title: true,
				recurrence: true,
				recurrenceInterval: true,
				startDate: true,
				lastCompletedDate: true,
				dueDate: true,
				endedAt: true,
				focusDate: true,
				scheduledTime: true,
				estimatedMinutes: true,
				reminderSentFor: true,
			},
		});
		return todos.map((todo) => ({
			...todo,
			recurrence: todo.recurrence as ReminderTodo["recurrence"],
		}));
	}

	async habits(userId: string, startOfToday: Date): Promise<ReminderHabit[]> {
		const habits = await prisma.habit.findMany({
			where: { userId },
			select: {
				id: true,
				title: true,
				direction: true,
				status: true,
				HabitEntry: {
					where: { timestamp: { gte: startOfToday } },
					select: { id: true },
					take: 1,
				},
			},
		});
		return habits.map((habit) => ({
			id: habit.id,
			title: habit.title,
			direction:
				habit.direction === "abandonar" ? "abandonar" : "adquirir",
			active: isActiveHabitStatus(habit.status),
			loggedToday: habit.HabitEntry.length > 0,
		}));
	}

	async deadlines(userId: string): Promise<ReminderDeadline[]> {
		const goals = await prisma.goal.findMany({
			where: { userId, status: "IN_PROGRESS" },
			select: {
				id: true,
				title: true,
				targetDate: true,
				milestones: {
					where: { completed: false },
					select: { id: true, title: true, targetDate: true },
				},
			},
		});
		return goals.flatMap((goal) => [
			{
				id: goal.id,
				kind: "goal" as const,
				title: goal.title,
				targetDate: getDateInSaoPaulo(goal.targetDate),
			},
			...goal.milestones.map((milestone) => ({
				id: milestone.id,
				kind: "milestone" as const,
				title: milestone.title,
				targetDate: getDateInSaoPaulo(milestone.targetDate),
			})),
		]);
	}

	async claimTaskReminder(
		userId: string,
		todoId: string,
		key: string,
	): Promise<boolean> {
		// Condicional: duas execuções ao mesmo tempo não enviam o mesmo aviso.
		const { count } = await prisma.todo.updateMany({
			where: {
				id: todoId,
				userId,
				OR: [
					{ reminderSentFor: null },
					{ reminderSentFor: { not: key } },
				],
			},
			data: { reminderSentFor: key },
		});
		return count === 1;
	}
}
