import { getNowMinutesInSaoPaulo } from "@/lib/date-utils";
import { formatDelay } from "@/lib/day-plan-display";
import {
	compareTodosBySchedule,
	formatTimeBlock,
	scheduledTimeToMinutes,
} from "@/lib/todo-schedule";
import { describe, expect, it } from "vitest";

describe("horário das tarefas", () => {
	it("converte HH:MM em minutos do dia", () => {
		expect(scheduledTimeToMinutes("00:00")).toBe(0);
		expect(scheduledTimeToMinutes("14:30")).toBe(870);
		expect(scheduledTimeToMinutes("23:59")).toBe(1439);
	});

	describe("compareTodosBySchedule", () => {
		it("põe as com horário primeiro, em ordem cronológica, e mantém a ordem manual nas demais", () => {
			const todos = [
				{ id: "sem-2", order: 2 },
				{ id: "tarde", scheduledTime: "14:00", order: 0 },
				{ id: "sem-1", order: 1, scheduledTime: null },
				{ id: "manha", scheduledTime: "08:30", order: 5 },
			];

			expect(
				[...todos].sort(compareTodosBySchedule).map((t) => t.id),
			).toEqual(["manha", "tarde", "sem-1", "sem-2"]);
		});

		it("no mesmo horário, desempata pela ordem manual", () => {
			const todos = [
				{ id: "b", scheduledTime: "10:00", order: 2 },
				{ id: "a", scheduledTime: "10:00", order: 1 },
			];

			expect(
				[...todos].sort(compareTodosBySchedule).map((t) => t.id),
			).toEqual(["a", "b"]);
		});
	});

	describe("formatTimeBlock", () => {
		it("mostra só o horário quando não há duração", () => {
			expect(formatTimeBlock("14:00")).toBe("14:00");
			expect(formatTimeBlock("14:00", null)).toBe("14:00");
		});

		it("mostra início e fim com a duração", () => {
			expect(formatTimeBlock("14:00", 90)).toBe("14:00–15:30");
			expect(formatTimeBlock("09:45", 15)).toBe("09:45–10:00");
		});

		it("marca (+1) quando o bloco passa da meia-noite", () => {
			expect(formatTimeBlock("23:30", 90)).toBe("23:30–01:00 (+1)");
			expect(formatTimeBlock("23:00", 60)).toBe("23:00–00:00 (+1)");
			expect(formatTimeBlock("22:00", 120)).toBe("22:00–00:00 (+1)");
			expect(formatTimeBlock("21:00", 60)).toBe("21:00–22:00");
		});
	});
});

describe("getNowMinutesInSaoPaulo", () => {
	it("converte o instante para minutos do dia em São Paulo", () => {
		expect(getNowMinutesInSaoPaulo(new Date("2026-12-15T17:30:00Z"))).toBe(
			14 * 60 + 30,
		);
		expect(getNowMinutesInSaoPaulo(new Date("2026-12-16T02:59:00Z"))).toBe(
			23 * 60 + 59,
		);
		expect(getNowMinutesInSaoPaulo(new Date("2026-12-16T03:00:00Z"))).toBe(
			0,
		);
	});
});

describe("formatDelay", () => {
	it("usa horas e minutos até um dia e dias a partir dele", () => {
		expect(formatDelay(45)).toBe("45 min");
		expect(formatDelay(90)).toBe("1 h 30");
		expect(formatDelay(1440)).toBe("1 dia");
		expect(formatDelay(1440 + 150)).toBe("1 dia e 2 h");
		expect(formatDelay(3 * 1440 + 59)).toBe("3 dias");
	});
});
