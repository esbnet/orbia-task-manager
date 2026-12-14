import type { TodoRepository } from "@/modules/todo/repository";
import type { Todo } from "@/modules/todo/types";
import {
	TodoNotFoundError,
	TodoNotRecurringError,
	endTodoRecurrence,
	listEndedTodos,
	resumeTodoRecurrence,
} from "@/modules/todo/use-cases";
import { describe, expect, it } from "vitest";

const NOW = new Date("2026-06-15T12:00:00-03:00");

function makeTodo(overrides: Partial<Todo> = {}): Todo {
	return {
		id: "todo-1",
		userId: "user-1",
		title: "Regar plantas",
		observations: "",
		tasks: [],
		difficulty: "Fácil",
		startDate: new Date("2026-01-01T12:00:00-03:00"),
		tags: [],
		createdAt: new Date("2026-01-01T12:00:00-03:00"),
		recurrence: "daily",
		todoType: "recorrente",
		lastCompletedDate: "2026-06-14",
		...overrides,
	};
}

function setup(todo: Todo | null) {
	const updates: Todo[] = [];
	const repo = {
		findById: async (id: string) => (todo && todo.id === id ? todo : null),
		update: async (data: Todo) => {
			updates.push(data);
			return data;
		},
	} as unknown as TodoRepository;
	return { repo, updates };
}

describe("endTodoRecurrence", () => {
	it("encerra a tarefa recorrente sem marcá-la como concluída", async () => {
		const { repo, updates } = setup(makeTodo());

		const result = await endTodoRecurrence(repo, "todo-1", NOW);

		expect(result.endedAt).toEqual(NOW);
		expect(updates).toHaveLength(1);
		// Recorrência, tipo e última conclusão ficam como estavam: só o encerramento muda.
		expect(updates[0]).toMatchObject({
			recurrence: "daily",
			todoType: "recorrente",
			lastCompletedDate: "2026-06-14",
		});
	});

	it("não altera uma tarefa já encerrada", async () => {
		const endedAt = new Date("2026-06-01T12:00:00-03:00");
		const { repo, updates } = setup(makeTodo({ endedAt }));

		const result = await endTodoRecurrence(repo, "todo-1", NOW);

		expect(result.endedAt).toEqual(endedAt);
		expect(updates).toHaveLength(0);
	});

	it("recusa tarefa sem recorrência", async () => {
		const { repo, updates } = setup(
			makeTodo({ recurrence: "none", todoType: "pontual" }),
		);

		await expect(
			endTodoRecurrence(repo, "todo-1", NOW),
		).rejects.toBeInstanceOf(TodoNotRecurringError);
		expect(updates).toHaveLength(0);
	});

	it("recusa tarefa inexistente ou de outro usuário", async () => {
		const { repo } = setup(null);

		await expect(
			endTodoRecurrence(repo, "todo-1", NOW),
		).rejects.toBeInstanceOf(TodoNotFoundError);
	});
});

describe("resumeTodoRecurrence", () => {
	it("devolve a tarefa encerrada às listas mantendo recorrência e histórico", async () => {
		const { repo, updates } = setup(
			makeTodo({ endedAt: new Date("2026-06-01T12:00:00-03:00") }),
		);

		const result = await resumeTodoRecurrence(repo, "todo-1");

		expect(result.endedAt).toBeUndefined();
		expect(updates).toHaveLength(1);
		expect(updates[0]).toMatchObject({
			recurrence: "daily",
			todoType: "recorrente",
			lastCompletedDate: "2026-06-14",
		});
	});

	it("não altera uma tarefa que não está encerrada", async () => {
		const { repo, updates } = setup(makeTodo());

		await resumeTodoRecurrence(repo, "todo-1");

		expect(updates).toHaveLength(0);
	});

	it("recusa tarefa inexistente ou de outro usuário", async () => {
		const { repo } = setup(null);

		await expect(
			resumeTodoRecurrence(repo, "todo-1"),
		).rejects.toBeInstanceOf(TodoNotFoundError);
	});

	it("interromper e retomar volta ao estado original", async () => {
		const original = makeTodo();
		let stored: Todo = original;
		const repo = {
			findById: async () => stored,
			update: async (data: Todo) => {
				stored = data;
				return data;
			},
		} as unknown as TodoRepository;

		await endTodoRecurrence(repo, "todo-1", NOW);
		await resumeTodoRecurrence(repo, "todo-1");

		expect(stored).toEqual({ ...original, endedAt: undefined });
	});
});

describe("listEndedTodos", () => {
	it("delega ao repositório a lista de tarefas encerradas", async () => {
		const ended = [makeTodo({ endedAt: NOW })];
		const repo = {
			listEnded: async () => ended,
		} as unknown as TodoRepository;

		expect(await listEndedTodos(repo)).toBe(ended);
	});
});
