import type { TodoLog, TodoLogRepository } from "@/modules/todo/repository";
import type { Todo } from "@/modules/todo/types";
import {
	completePontual,
	createCompletionLog,
	listCompletionLogs,
} from "@/modules/todo/use-cases";
import { describe, expect, it } from "vitest";

describe("listCompletionLogs", () => {
	it("consulta só as conclusões do usuário, a partir da data pedida", async () => {
		const calls: Array<{ userId: string; since?: Date }> = [];
		const log: TodoLog = {
			id: "log-1",
			todoId: "todo-1",
			todoTitle: "Estudar música",
			difficulty: "Fácil",
			tags: [],
			completedAt: new Date("2026-12-14T15:00:00Z"),
		};
		const repo = {
			findByUser: async (userId: string, since?: Date) => {
				calls.push({ userId, since });
				return [log];
			},
		} as unknown as TodoLogRepository;
		const since = new Date("2026-12-07T00:00:00-03:00");

		const result = await listCompletionLogs(repo, "user-1", since);

		expect(calls).toEqual([{ userId: "user-1", since }]);
		expect(result).toEqual([log]);
	});
});

describe("log de conclusão", () => {
	it("guarda o dia, o horário e a duração planejados no momento da conclusão", async () => {
		const created: unknown[] = [];
		const logRepo = {
			create: async (data: unknown) => {
				created.push(data);
				return data;
			},
		} as unknown as TodoLogRepository;
		const todo: Todo = {
			id: "todo-1",
			userId: "user-1",
			title: "Reunião",
			observations: "",
			tasks: [],
			difficulty: "Fácil",
			startDate: new Date("2026-12-01T12:00:00-03:00"),
			tags: ["trabalho"],
			createdAt: new Date("2026-12-01T12:00:00-03:00"),
			recurrence: "none",
			todoType: "pontual",
			scheduledTime: "14:00",
			estimatedMinutes: 60,
			focusDate: "2026-12-14",
			dueDate: "2026-12-20",
		};
		const repo = {
			findById: async () => todo,
			update: async (data: Todo) => data,
		} as unknown as Parameters<typeof completePontual>[0];

		await createCompletionLog(logRepo, todo);
		await completePontual(repo, logRepo, todo.id);
		await createCompletionLog(logRepo, {
			...todo,
			scheduledTime: undefined,
			estimatedMinutes: undefined,
			focusDate: undefined,
			dueDate: undefined,
		});

		expect(created).toEqual([
			expect.objectContaining({
				todoId: "todo-1",
				todoTitle: "Reunião",
				scheduledDate: "2026-12-14",
				scheduledTime: "14:00",
				estimatedMinutes: 60,
			}),
			expect.objectContaining({
				scheduledDate: "2026-12-14",
				scheduledTime: "14:00",
				estimatedMinutes: 60,
			}),
			expect.objectContaining({
				scheduledDate: undefined,
				scheduledTime: undefined,
				estimatedMinutes: undefined,
			}),
		]);
	});
});
