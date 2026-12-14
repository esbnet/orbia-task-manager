import { getTodoNextOccurrenceIso } from "@/lib/todo-recurrence";

const today = "2026-12-13";

describe("getTodoNextOccurrenceIso", () => {
	it("devolve a data de início de tarefa pontual agendada para o futuro", () => {
		expect(
			getTodoNextOccurrenceIso(
				{ recurrence: "none", startDate: "2026-12-14T12:00:00.000Z" },
				today,
			),
		).toBe("2026-12-14");
	});

	it("devolve null para tarefa pontual já concluída", () => {
		expect(
			getTodoNextOccurrenceIso(
				{
					recurrence: "none",
					startDate: "2026-12-10T12:00:00.000Z",
					lastCompletedDate: "2026-12-11",
				},
				today,
			),
		).toBeNull();
	});

	it("devolve amanhã para tarefa diária concluída hoje", () => {
		expect(
			getTodoNextOccurrenceIso(
				{
					recurrence: "daily",
					startDate: "2026-12-01T12:00:00.000Z",
					lastCompletedDate: today,
				},
				today,
			),
		).toBe("2026-12-14");
	});

	it("devolve o próximo dia agendado de tarefa semanal", () => {
		expect(
			getTodoNextOccurrenceIso(
				{ recurrence: "weekly", startDate: "2026-12-10T12:00:00.000Z" },
				today,
			),
		).toBe("2026-12-17");
	});
});
