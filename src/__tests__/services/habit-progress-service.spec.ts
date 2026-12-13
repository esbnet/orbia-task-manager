import {
	HabitProgressService,
	getTrendWindowDays,
} from "@/domain/services/habit-progress-service";
import { describe, expect, it } from "vitest";

// 15/06/2026 12:00 em São Paulo.
const NOW = new Date("2026-06-15T12:00:00-03:00");
const CREATED_LONG_AGO = new Date("2026-01-01T12:00:00-03:00");

/** Registros ao meio-dia de São Paulo, N dias antes de NOW (repetidos conforme a lista). */
function daysAgo(...days: number[]): Date[] {
	return days.map((d) => new Date(NOW.getTime() - d * 24 * 60 * 60 * 1000));
}

describe("HabitProgressService", () => {
	it("usa janelas de 7, 28 e 90 dias conforme a frequência", () => {
		expect(getTrendWindowDays("Sempre disponível")).toBe(7);
		expect(getTrendWindowDays("Diariamente")).toBe(7);
		expect(getTrendWindowDays("Semanalmente")).toBe(28);
		expect(getTrendWindowDays("Mensalmente")).toBe(90);
	});

	it("adquirir com frequência em alta está se aproximando do êxito", () => {
		const result = HabitProgressService.calculate({
			direction: "adquirir",
			reset: "Diariamente",
			createdAt: CREATED_LONG_AGO,
			entryTimestamps: daysAgo(0, 1, 2, 3, 4, 8, 9),
			now: NOW,
		});

		expect(result.currentCount).toBe(5);
		expect(result.previousCount).toBe(2);
		expect(result.changePercent).toBe(150);
		expect(result.trend).toBe("aproximando");
		expect(result.cleanDays).toBeUndefined();
	});

	it("abandonar com frequência em alta está se afastando do êxito", () => {
		const result = HabitProgressService.calculate({
			direction: "abandonar",
			reset: "Diariamente",
			createdAt: CREATED_LONG_AGO,
			entryTimestamps: daysAgo(0, 1, 2, 3, 4, 8, 9),
			now: NOW,
		});

		expect(result.trend).toBe("afastando");
	});

	it("abandonar com frequência em queda está se aproximando do êxito", () => {
		const result = HabitProgressService.calculate({
			direction: "abandonar",
			reset: "Diariamente",
			createdAt: CREATED_LONG_AGO,
			entryTimestamps: daysAgo(5, 7, 8, 9, 10, 11),
			now: NOW,
		});

		expect(result.currentCount).toBe(1);
		expect(result.previousCount).toBe(5);
		expect(result.trend).toBe("aproximando");
	});

	it("adquirir com frequência em queda está se afastando do êxito", () => {
		const result = HabitProgressService.calculate({
			direction: "adquirir",
			reset: "Diariamente",
			createdAt: CREATED_LONG_AGO,
			entryTimestamps: daysAgo(5, 7, 8, 9, 10, 11),
			now: NOW,
		});

		expect(result.trend).toBe("afastando");
	});

	it("variação abaixo de 10% é estável", () => {
		// 11 registros contra 12: queda de 8%.
		const current = daysAgo(0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5);
		const previous = daysAgo(7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12);

		const result = HabitProgressService.calculate({
			direction: "adquirir",
			reset: "Diariamente",
			createdAt: CREATED_LONG_AGO,
			entryTimestamps: [...current, ...previous],
			now: NOW,
		});

		expect(result.changePercent).toBe(-8);
		expect(result.trend).toBe("estavel");
	});

	it("mesma quantidade nas duas janelas é estável", () => {
		const result = HabitProgressService.calculate({
			direction: "abandonar",
			reset: "Diariamente",
			createdAt: CREATED_LONG_AGO,
			entryTimestamps: daysAgo(1, 8),
			now: NOW,
		});

		expect(result.trend).toBe("estavel");
	});

	it("sem registros nas duas janelas não há dados", () => {
		const result = HabitProgressService.calculate({
			direction: "adquirir",
			reset: "Diariamente",
			createdAt: CREATED_LONG_AGO,
			entryTimestamps: daysAgo(30),
			now: NOW,
		});

		expect(result.trend).toBe("sem-dados");
	});

	it("hábito mais novo que a janela de comparação não tem dados", () => {
		const result = HabitProgressService.calculate({
			direction: "adquirir",
			reset: "Diariamente",
			createdAt: daysAgo(3)[0],
			entryTimestamps: daysAgo(0, 1, 2),
			now: NOW,
		});

		expect(result.trend).toBe("sem-dados");
	});

	it("primeira ocorrência após janela anterior vazia conta como mudança", () => {
		const result = HabitProgressService.calculate({
			direction: "abandonar",
			reset: "Diariamente",
			createdAt: CREATED_LONG_AGO,
			entryTimestamps: daysAgo(2),
			now: NOW,
		});

		expect(result.changePercent).toBeNull();
		expect(result.trend).toBe("afastando");
	});

	it("hábito semanal compara 4 semanas com as 4 anteriores", () => {
		const result = HabitProgressService.calculate({
			direction: "adquirir",
			reset: "Semanalmente",
			createdAt: CREATED_LONG_AGO,
			entryTimestamps: daysAgo(3, 10, 17, 24, 40),
			now: NOW,
		});

		expect(result.windowDays).toBe(28);
		expect(result.currentCount).toBe(4);
		expect(result.previousCount).toBe(1);
		expect(result.trend).toBe("aproximando");
	});

	it("conta o dia pelo calendário de São Paulo", () => {
		// 23:30 do dia 07/06 em São Paulo já é 08/06 em UTC: deve cair 8 dias atrás (janela anterior).
		const lateNight = new Date("2026-06-07T23:30:00-03:00");

		const result = HabitProgressService.calculate({
			direction: "adquirir",
			reset: "Diariamente",
			createdAt: CREATED_LONG_AGO,
			entryTimestamps: [lateNight],
			now: NOW,
		});

		expect(result.currentCount).toBe(0);
		expect(result.previousCount).toBe(1);
	});

	describe("dias sem ocorrência (abandonar)", () => {
		it("conta desde o último registro e guarda o maior intervalo", () => {
			const result = HabitProgressService.calculate({
				direction: "abandonar",
				reset: "Diariamente",
				createdAt: daysAgo(20)[0],
				entryTimestamps: daysAgo(3, 12),
				now: NOW,
			});

			// Último registro há 3 dias; entre 12 e 3 dias atrás, 8 dias limpos; antes, 20 - 12 = 8.
			expect(result.cleanDays).toEqual({ current: 3, longest: 8 });
		});

		it("registro hoje zera a contagem atual", () => {
			const result = HabitProgressService.calculate({
				direction: "abandonar",
				reset: "Diariamente",
				createdAt: daysAgo(10)[0],
				entryTimestamps: daysAgo(0, 0),
				now: NOW,
			});

			expect(result.cleanDays).toEqual({ current: 0, longest: 10 });
		});

		it("sem nenhum registro conta desde a criação", () => {
			const result = HabitProgressService.calculate({
				direction: "abandonar",
				reset: "Diariamente",
				createdAt: daysAgo(15)[0],
				entryTimestamps: [],
				now: NOW,
			});

			expect(result.cleanDays).toEqual({ current: 15, longest: 15 });
		});
	});
});
