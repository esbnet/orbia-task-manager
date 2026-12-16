import { getTodoPlannedDateIso } from "@/lib/todo-recurrence";
import { describe, expect, it } from "vitest";

// Quarta-feira.
const TODAY = "2026-12-16";
const start = (iso: string) => new Date(`${iso}T12:00:00-03:00`);

describe("getTodoPlannedDateIso", () => {
	it("pontual: o dia de foco vence o prazo; sem os dois, não há dia planejado", () => {
		expect(
			getTodoPlannedDateIso(
				{
					recurrence: "none",
					focusDate: "2026-12-14",
					dueDate: "2026-12-20",
				},
				TODAY,
			),
		).toBe("2026-12-14");
		expect(
			getTodoPlannedDateIso(
				{ recurrence: "none", dueDate: "2026-12-20" },
				TODAY,
			),
		).toBe("2026-12-20");
		expect(
			getTodoPlannedDateIso(
				{ recurrence: "none", focusDate: null, dueDate: null },
				TODAY,
			),
		).toBeNull();
	});

	it("recorrente: o próprio dia quando a recorrência cai nele", () => {
		expect(
			getTodoPlannedDateIso(
				{ recurrence: "daily", startDate: start("2026-12-01") },
				TODAY,
			),
		).toBe(TODAY);
	});

	it("recorrente: a última ocorrência prevista antes de hoje", () => {
		// Semanal a partir de segunda, 14/12.
		expect(
			getTodoPlannedDateIso(
				{ recurrence: "weekly", startDate: start("2026-12-14") },
				TODAY,
			),
		).toBe("2026-12-14");
		// A cada 3 dias a partir de 10/12: 10, 13, 16.
		expect(
			getTodoPlannedDateIso(
				{
					recurrence: "custom",
					recurrenceInterval: 3,
					startDate: start("2026-12-10"),
				},
				"2026-12-15",
			),
		).toBe("2026-12-13");
		// Mensal no dia 31: em meses mais curtos cai no último dia.
		expect(
			getTodoPlannedDateIso(
				{ recurrence: "monthly", startDate: start("2026-10-31") },
				"2026-12-05",
			),
		).toBe("2026-11-30");
	});

	it("recorrente que ainda não começou não tem dia planejado", () => {
		expect(
			getTodoPlannedDateIso(
				{ recurrence: "daily", startDate: start("2026-12-20") },
				TODAY,
			),
		).toBeNull();
	});
});
