import type { TodoLog, TodoLogRepository } from "@/modules/todo/repository";
import { listCompletionLogs } from "@/modules/todo/use-cases";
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
