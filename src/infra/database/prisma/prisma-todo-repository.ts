import type { Todo } from "@/domain/entities/todo";
import type { TodoRepository } from "@/domain/repositories/all-repository";
import { TodoTypeValueObject } from "@/domain/value-objects/todo-type";
import { getCurrentUserId } from "@/hooks/use-current-user";
import { getTodayDateInSaoPaulo } from "@/lib/date-utils";
import { prisma } from "@/infra/database/prisma/prisma-client";

/** Interrupções encerradas, da mais antiga para a mais recente. */
const PAUSES_INCLUDE = {
	select: { pausedAt: true, resumedAt: true },
	orderBy: { pausedAt: "asc" },
} as const;

export class PrismaTodoRepository implements TodoRepository {
	async findByUserId(userId: string): Promise<Todo[]> {
		const todos = await prisma.todo.findMany({
			where: { userId, endedAt: null },
			include: {
				subtasks: {
					orderBy: { order: "asc" },
				},
				pauses: PAUSES_INCLUDE,
			},
			orderBy: { order: "asc" },
		});
		return todos.map(this.toDomain);
	}
	/** Tarefas com recorrência interrompida, da mais recente para a mais antiga. */
	async listEnded(): Promise<Todo[]> {
		const userId = await getCurrentUserId();
		if (!userId) return [];

		const todos = await prisma.todo.findMany({
			where: { userId, endedAt: { not: null } },
			include: {
				subtasks: {
					orderBy: { order: "asc" },
				},
				pauses: PAUSES_INCLUDE,
			},
			orderBy: { endedAt: "desc" },
		});
		return todos.map(this.toDomain);
	}
	async deleteByUserId(userId: string): Promise<void> {
		await prisma.todo.deleteMany({ where: { userId } });
	}
	async findById(id: string): Promise<Todo | null> {
		const userId = await getCurrentUserId();
		if (!userId) return null;

		const todo = await prisma.todo.findUnique({
			where: { id, userId },
			include: {
				subtasks: {
					orderBy: { order: "asc" },
				},
				pauses: PAUSES_INCLUDE,
			},
		});

		return todo ? this.toDomain(todo) : null;
	}
	async markComplete(id: string): Promise<Todo> {
		return this.toggleComplete(id);
	}
	async markIncomplete(id: string): Promise<Todo> {
		const userId = await getCurrentUserId();
		if (!userId) throw new Error("User not authenticated");

		const updated = await prisma.todo.update({
			where: { id, userId },
			data: {
				lastCompletedDate: null,
				lastCompletedAt: null,
			},
		});
		return this.toDomain(updated);
	}
	async reorder(ids: string[]): Promise<void> {
		const userId = await getCurrentUserId();
		if (!userId) throw new Error("User not authenticated");

		await Promise.all(
			ids.map((id, index) =>
				prisma.todo.update({
					where: { id, userId },
					data: { order: index },
				})
			)
		);
	}
	async moveToPosition(id: string, position: number): Promise<Todo> {
		const userId = await getCurrentUserId();
		if (!userId) throw new Error("User not authenticated");

		const updated = await prisma.todo.update({
			where: { id, userId },
			data: { order: position },
		});
		return this.toDomain(updated);
	}
	async findByTags(tags: string[]): Promise<Todo[]> {
		const userId = await getCurrentUserId();
		if (!userId) return [];

		const todos = await prisma.todo.findMany({
			where: {
				userId,
				endedAt: null,
				tags: {
					hasSome: tags,
				},
			},
			orderBy: { order: "asc" },
			include: {
				subtasks: {
					orderBy: { order: "asc" },
				},
				pauses: PAUSES_INCLUDE,
			},
		});
		return todos.map(this.toDomain);
	}
	findByTag(tag: string): Promise<Todo[]> {
		return this.findByTags([tag]);
	}

	async getTagStats(): Promise<Array<{ tag: string; count: number }>> {
		const userId = await getCurrentUserId();
		if (!userId) return [];

		const result = await prisma.$queryRaw<Array<{ tag: string; count: bigint }>>`
			SELECT
				UNNEST(tags) as tag,
				COUNT(*) as count
			FROM todos
			WHERE "userId" = ${userId}
			GROUP BY UNNEST(tags)
			ORDER BY count DESC
		`;

		return result.map(row => ({
			tag: row.tag,
			count: Number(row.count)
		}));
	}
	async list(): Promise<Todo[]> {
		const userId = await getCurrentUserId();
		if (!userId) {
			return [];
		}

		const todos = await prisma.todo.findMany({
			where: { userId, endedAt: null },
			include: {
				subtasks: {
					orderBy: { order: "asc" },
				},
				pauses: PAUSES_INCLUDE,
			},
			orderBy: { order: "asc" },
		});
		return todos.map(this.toDomain);
	}

	async create(
		data: Omit<Todo, "id" | "createdAt" | "subtasks" | "pauses">,
	): Promise<Todo> {
		const userId = await getCurrentUserId();
		if (!userId) throw new Error("User not authenticated");

		// Verificar se o usuário existe, se não, criar
		await prisma.user.upsert({
			where: { id: userId },
			update: {},
			create: { id: userId },
		});

		const todo = await prisma.todo.create({
			data: {
				...data,
				todoType: data.todoType.getValue(),
				order: data.order ?? 0,
				userId,
			},
		});
		return this.toDomain(todo);
	}

	async update(todo: Todo): Promise<Todo> {
		const userId = await getCurrentUserId();
		if (!userId) throw new Error("User not authenticated");

		const updated = await prisma.todo.update({
			where: { id: todo.id, userId },
			data: {
				title: todo.title,
				observations: todo.observations,
				tasks: todo.tasks,
				difficulty: todo.difficulty,
				startDate: todo.startDate,
				tags: todo.tags,
				order: todo.order,
				lastCompletedDate: todo.lastCompletedDate,
				lastCompletedAt: todo.lastCompletedAt,
				recurrence: todo.recurrence,
				recurrenceInterval: todo.recurrenceInterval,
				todoType: todo.todoType.getValue(),
				endedAt: todo.endedAt ?? null,
				dueDate: todo.dueDate ?? null,
				estimatedMinutes: todo.estimatedMinutes ?? null,
				scheduledTime: todo.scheduledTime ?? null,
				focusDate: todo.focusDate ?? null,
			},
		});
		return this.toDomain(updated);
	}

	async toggleComplete(id: string): Promise<Todo> {
		const userId = await getCurrentUserId();
		if (!userId) throw new Error("User not authenticated");

		const todo = await prisma.todo.findUnique({ where: { id, userId } });
		if (!todo) throw new Error("Todo not found");

		const updated = await prisma.todo.update({
			where: { id, userId },
			data: {
				lastCompletedDate: getTodayDateInSaoPaulo(),
				lastCompletedAt: new Date(),
			},
		});
		return this.toDomain(updated);
	}

	async delete(id: string): Promise<void> {
		const userId = await getCurrentUserId();
		if (!userId) throw new Error("User not authenticated");

		await prisma.todo.delete({ where: { id, userId } });
	}

	/** Grava a interrupção encerrada e devolve a tarefa às listas, numa única transação. */
	async resumeRecurrence(
		id: string,
		pause: { pausedAt: Date; resumedAt: Date },
	): Promise<Todo> {
		const userId = await getCurrentUserId();
		if (!userId) throw new Error("User not authenticated");

		const updated = await prisma.$transaction(async (tx) => {
			await tx.todo.findUniqueOrThrow({
				where: { id, userId },
				select: { id: true },
			});
			await tx.todoPause.create({
				data: {
					todoId: id,
					pausedAt: pause.pausedAt,
					resumedAt: pause.resumedAt,
				},
			});
			return tx.todo.update({
				where: { id, userId },
				data: { endedAt: null },
				include: {
					subtasks: { orderBy: { order: "asc" } },
					pauses: PAUSES_INCLUDE,
				},
			});
		});
		return this.toDomain(updated);
	}

	private toDomain(todo: {
		id: string;
		userId: string;
		title: string;
		observations: string;
		tasks: string[];
		difficulty: string;
		startDate: Date;
		tags: string[];
		order: number;
		lastCompletedDate: string | null;
		lastCompletedAt: Date | null;
		createdAt: Date;
		recurrence: string;
		recurrenceInterval: number | null;
		todoType?: string;
		endedAt?: Date | null;
		dueDate?: string | null;
		estimatedMinutes?: number | null;
		scheduledTime?: string | null;
		focusDate?: string | null;
		pauses?: Array<{ pausedAt: Date; resumedAt: Date }>;
		subtasks?: Array<{
			id: string;
			title: string;
			completed: boolean;
			todoId: string;
			order: number;
			createdAt: Date;
		}>;
	}): Todo {
		return {
			id: todo.id,
			userId: todo.userId,
			title: todo.title,
			observations: todo.observations,
			tasks: todo.tasks,
			difficulty: todo.difficulty as Todo["difficulty"],
			startDate: todo.startDate,
			tags: todo.tags,
			order: todo.order,
			lastCompletedDate: todo.lastCompletedDate || undefined,
			lastCompletedAt: todo.lastCompletedAt || undefined,
			createdAt: todo.createdAt,
			recurrence: todo.recurrence as Todo["recurrence"],
			recurrenceInterval: todo.recurrenceInterval || undefined,
			todoType: TodoTypeValueObject.create(((todo.todoType as string) || "pontual") as "pontual" | "recorrente"),
			endedAt: todo.endedAt || undefined,
			dueDate: todo.dueDate ?? undefined,
			estimatedMinutes: todo.estimatedMinutes ?? undefined,
			scheduledTime: todo.scheduledTime ?? undefined,
			focusDate: todo.focusDate ?? undefined,
			pauses: todo.pauses?.map((pause) => ({
				pausedAt: pause.pausedAt,
				resumedAt: pause.resumedAt,
			})),
			subtasks:
				todo.subtasks?.map((s) => ({
					id: s.id,
					title: s.title,
					completed: s.completed,
					todoId: s.todoId,
					order: s.order,
					createdAt: s.createdAt,
				})) || [],
		};
	}
}
