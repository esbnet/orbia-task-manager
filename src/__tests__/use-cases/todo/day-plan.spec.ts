import { createTodoSchema } from "@/infra/validation/schemas";
import type { TodoRepository } from "@/modules/todo/repository";
import type { Todo, UpdateTodoInput } from "@/modules/todo/types";
import {
	DayFocusFullError,
	TodoNotFoundError,
	TodoNotPendingError,
	clearTodoFocus,
	createTodo,
	setTodoFocus,
	updateTodo,
} from "@/modules/todo/use-cases";
import { describe, expect, it } from "vitest";

const TODAY = "2026-12-14";

let nextId = 1;
function makeTodo(overrides: Partial<Todo> = {}): Todo {
	return {
		id: `todo-${nextId++}`,
		userId: "user-1",
		title: "Tarefa",
		observations: "",
		tasks: [],
		difficulty: "Fácil",
		startDate: new Date("2026-12-01T12:00:00-03:00"),
		tags: [],
		createdAt: new Date("2026-12-01T12:00:00-03:00"),
		recurrence: "none",
		todoType: "pontual",
		...overrides,
	};
}

/** Repositório em memória: list/findById só enxergam as tarefas ativas do usuário da sessão. */
function setup(todos: Todo[]) {
	const updates: Todo[] = [];
	const repo = {
		list: async () => todos.filter((t) => !t.endedAt),
		findById: async (id: string) => todos.find((t) => t.id === id) ?? null,
		create: async (data: Omit<Todo, "id" | "createdAt">) => ({
			...data,
			id: "novo",
			createdAt: new Date(),
		}),
		update: async (data: Todo) => {
			updates.push(data);
			const index = todos.findIndex((t) => t.id === data.id);
			if (index >= 0) todos[index] = data;
			return data;
		},
	} as unknown as TodoRepository;
	return { repo, updates };
}

describe("foco do dia", () => {
	it("põe a tarefa no foco de hoje", async () => {
		const todo = makeTodo();
		const { repo } = setup([todo]);

		const result = await setTodoFocus(repo, todo.id, TODAY);

		expect(result.focusDate).toBe(TODAY);
	});

	it("repetir numa tarefa já em foco não grava de novo", async () => {
		const todo = makeTodo({ focusDate: TODAY });
		const { repo, updates } = setup([todo]);

		await setTodoFocus(repo, todo.id, TODAY);

		expect(updates).toHaveLength(0);
	});

	it("recusa a quarta tarefa do dia", async () => {
		const focused = [1, 2, 3].map(() => makeTodo({ focusDate: TODAY }));
		const extra = makeTodo();
		const { repo } = setup([...focused, extra]);

		await expect(
			setTodoFocus(repo, extra.id, TODAY),
		).rejects.toBeInstanceOf(DayFocusFullError);
	});

	it("o foco de dias anteriores não ocupa vaga de hoje e pode ser movido para hoje", async () => {
		const yesterday = [1, 2, 3].map(() =>
			makeTodo({ focusDate: "2026-12-13" }),
		);
		const { repo } = setup(yesterday);

		const moved = await setTodoFocus(repo, yesterday[0].id, TODAY);

		expect(moved.focusDate).toBe(TODAY);
	});

	it("recusa tarefa concluída, encerrada ou que ainda não começou", async () => {
		const done = makeTodo({ lastCompletedDate: "2026-12-10" });
		const ended = makeTodo({
			recurrence: "daily",
			todoType: "recorrente",
			endedAt: new Date(),
		});
		const future = makeTodo({
			startDate: new Date("2026-12-20T12:00:00-03:00"),
		});
		const { repo } = setup([done, ended, future]);

		for (const todo of [done, ended, future]) {
			await expect(
				setTodoFocus(repo, todo.id, TODAY),
			).rejects.toBeInstanceOf(TodoNotPendingError);
		}
	});

	it("recusa tarefa inexistente ou de outro usuário", async () => {
		const { repo } = setup([]);

		await expect(setTodoFocus(repo, "outra", TODAY)).rejects.toBeInstanceOf(
			TodoNotFoundError,
		);
		await expect(clearTodoFocus(repo, "outra")).rejects.toBeInstanceOf(
			TodoNotFoundError,
		);
	});

	it("tira do foco", async () => {
		const todo = makeTodo({ focusDate: TODAY });
		const { repo } = setup([todo]);

		const result = await clearTodoFocus(repo, todo.id);

		expect(result.focusDate).toBeUndefined();
	});
});

describe("prazo e estimativa", () => {
	const baseInput = {
		userId: "user-1",
		title: "Tarefa",
		observations: "",
		tasks: [],
		difficulty: "Fácil" as const,
		startDate: new Date("2026-12-01T12:00:00-03:00"),
		tags: [],
	};

	it("grava prazo e estimativa na pontual e descarta o prazo na recorrente", async () => {
		const { repo } = setup([]);

		const pontual = await createTodo(repo, {
			...baseInput,
			dueDate: "2026-12-20",
			estimatedMinutes: 30,
		});
		const recorrente = await createTodo(repo, {
			...baseInput,
			recurrence: "daily",
			dueDate: "2026-12-20",
			estimatedMinutes: 15,
		});

		expect(pontual).toMatchObject({
			dueDate: "2026-12-20",
			estimatedMinutes: 30,
		});
		expect(recorrente.dueDate).toBeUndefined();
		expect(recorrente.estimatedMinutes).toBe(15);
	});

	it("na edição, ausente mantém e null limpa", async () => {
		const todo = makeTodo({ dueDate: "2026-12-20", estimatedMinutes: 30 });
		const { repo } = setup([todo]);
		const input: UpdateTodoInput = {
			...todo,
			dueDate: undefined,
			estimatedMinutes: undefined,
		};

		const kept = await updateTodo(repo, input);
		expect(kept).toMatchObject({
			dueDate: "2026-12-20",
			estimatedMinutes: 30,
		});

		const cleared = await updateTodo(repo, {
			...input,
			dueDate: null,
			estimatedMinutes: null,
		});
		expect(cleared.dueDate).toBeUndefined();
		expect(cleared.estimatedMinutes).toBeUndefined();
	});

	it("virar recorrente remove o prazo", async () => {
		const todo = makeTodo({ dueDate: "2026-12-20" });
		const { repo } = setup([todo]);

		const result = await updateTodo(repo, {
			...todo,
			recurrence: "weekly",
			todoType: "recorrente",
		});

		expect(result.dueDate).toBeUndefined();
	});
});

describe("validação de prazo e estimativa", () => {
	it("aceita AAAA-MM-DD real e null; recusa datas impossíveis e durações fora do limite", () => {
		const schema = createTodoSchema.partial();

		expect(
			schema.parse({ dueDate: "2026-12-20", estimatedMinutes: 30 }),
		).toMatchObject({
			dueDate: "2026-12-20",
			estimatedMinutes: 30,
		});
		expect(
			schema.parse({ dueDate: null, estimatedMinutes: null }),
		).toMatchObject({
			dueDate: null,
			estimatedMinutes: null,
		});
		expect(schema.safeParse({ dueDate: "2026-02-30" }).success).toBe(false);
		expect(schema.safeParse({ dueDate: "20/12/2026" }).success).toBe(false);
		expect(schema.safeParse({ estimatedMinutes: 2 }).success).toBe(false);
		expect(schema.safeParse({ estimatedMinutes: 1441 }).success).toBe(
			false,
		);
		expect(schema.safeParse({ estimatedMinutes: 12.5 }).success).toBe(
			false,
		);
	});
});

describe("horário planejado", () => {
	const baseInput = {
		userId: "user-1",
		title: "Tarefa",
		observations: "",
		tasks: [],
		difficulty: "Fácil" as const,
		startDate: new Date("2026-12-01T12:00:00-03:00"),
		tags: [],
	};

	it("grava o horário em pontuais e recorrentes", async () => {
		const { repo } = setup([]);

		const pontual = await createTodo(repo, {
			...baseInput,
			scheduledTime: "14:00",
		});
		const recorrente = await createTodo(repo, {
			...baseInput,
			recurrence: "daily",
			scheduledTime: "07:30",
		});

		expect(pontual.scheduledTime).toBe("14:00");
		expect(recorrente.scheduledTime).toBe("07:30");
	});

	it("na edição, ausente mantém, valor troca e null limpa", async () => {
		const todo = makeTodo({ scheduledTime: "14:00" });
		const { repo } = setup([todo]);
		const input: UpdateTodoInput = { ...todo, scheduledTime: undefined };

		expect((await updateTodo(repo, input)).scheduledTime).toBe("14:00");
		expect(
			(await updateTodo(repo, { ...input, scheduledTime: "09:15" }))
				.scheduledTime,
		).toBe("09:15");
		expect(
			(await updateTodo(repo, { ...input, scheduledTime: null }))
				.scheduledTime,
		).toBeUndefined();
	});

	it("aceita HH:MM de 00:00 a 23:59 e null; recusa outros formatos", () => {
		const schema = createTodoSchema.partial();

		expect(schema.parse({ scheduledTime: "00:00" }).scheduledTime).toBe(
			"00:00",
		);
		expect(schema.parse({ scheduledTime: "23:59" }).scheduledTime).toBe(
			"23:59",
		);
		expect(schema.parse({ scheduledTime: null }).scheduledTime).toBeNull();
		for (const invalid of [
			"9:30",
			"24:00",
			"12:60",
			"12:00:00",
			"",
			"meio-dia",
		]) {
			expect(schema.safeParse({ scheduledTime: invalid }).success).toBe(
				false,
			);
		}
	});
});
