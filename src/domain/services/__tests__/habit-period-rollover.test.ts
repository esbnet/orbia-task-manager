import { vi } from "vitest";
import type { HabitPeriod } from "../../entities/habit-period";
import type { HabitPeriodRepository } from "../../repositories/habit-period-repository";
import { HabitPeriodManager } from "../habit-period-manager";
import { isHabitPeriodExpired } from "../habit-period-rollover";

// Instantes em UTC; os comentários dão a hora local de São Paulo (UTC-3).
const at = (iso: string) => new Date(iso);

describe("isHabitPeriodExpired", () => {
	describe("Diariamente", () => {
		it("não vira às 21h de São Paulo, quando já é outro dia em UTC", () => {
			// Início 13/12 20:00, agora 13/12 22:00 (já 14/12 em UTC)
			const period = {
				periodType: "Diariamente",
				startDate: at("2026-12-13T23:00:00Z"),
			};

			expect(
				isHabitPeriodExpired(period, at("2026-12-14T01:00:00Z")),
			).toBe(false);
		});

		it("vira à meia-noite de São Paulo, mesmo sendo o mesmo dia em UTC", () => {
			// Início 13/12 23:30 (14/12 em UTC), agora 14/12 00:10
			const period = {
				periodType: "Diariamente",
				startDate: at("2026-12-14T02:30:00Z"),
			};

			expect(
				isHabitPeriodExpired(period, at("2026-12-14T03:10:00Z")),
			).toBe(true);
		});

		it("continua aberto durante o mesmo dia", () => {
			// Início 13/12 06:00, agora 13/12 23:59
			const period = {
				periodType: "Diariamente",
				startDate: at("2026-12-13T09:00:00Z"),
			};

			expect(
				isHabitPeriodExpired(period, at("2026-12-14T02:59:00Z")),
			).toBe(false);
		});

		it("aceita startDate em texto, como vem da API", () => {
			const period = {
				periodType: "Diariamente",
				startDate: "2026-12-12T15:00:00.000Z",
			};

			expect(
				isHabitPeriodExpired(period, at("2026-12-13T15:00:00Z")),
			).toBe(true);
		});
	});

	describe("Semanalmente", () => {
		// Início segunda 07/12 22:00 (terça 08/12 em UTC)
		const period = {
			periodType: "Semanalmente",
			startDate: at("2026-12-08T01:00:00Z"),
		};

		it("continua aberto até o fim do sexto dia", () => {
			// Domingo 13/12 23:59
			expect(
				isHabitPeriodExpired(period, at("2026-12-14T02:59:00Z")),
			).toBe(false);
		});

		it("termina no sétimo dia de calendário de São Paulo", () => {
			// Segunda 14/12 00:05
			expect(
				isHabitPeriodExpired(period, at("2026-12-14T03:05:00Z")),
			).toBe(true);
		});
	});

	describe("Mensalmente", () => {
		it("vira na virada do mês (e do ano) em São Paulo", () => {
			// Início 31/12/2026 22:00 (já 01/01/2027 em UTC), agora 01/01/2027 00:30
			const period = {
				periodType: "Mensalmente",
				startDate: at("2027-01-01T01:00:00Z"),
			};

			expect(
				isHabitPeriodExpired(period, at("2027-01-01T02:59:00Z")),
			).toBe(false);
			expect(
				isHabitPeriodExpired(period, at("2027-01-01T03:30:00Z")),
			).toBe(true);
		});

		it("não fecha um mês de 31 dias antes do fim", () => {
			// Início 01/01 00:30, agora 31/01 23:00 (mais de 30 dias depois)
			const period = {
				periodType: "Mensalmente",
				startDate: at("2026-01-01T03:30:00Z"),
			};

			expect(
				isHabitPeriodExpired(period, at("2026-02-01T02:00:00Z")),
			).toBe(false);
		});
	});

	it("tipo desconhecido nunca expira", () => {
		const period = {
			periodType: "Outro",
			startDate: at("2020-01-01T00:00:00Z"),
		};

		expect(isHabitPeriodExpired(period, at("2026-12-13T12:00:00Z"))).toBe(
			false,
		);
	});
});

describe("HabitPeriodManager.finalizeExpiredPeriods", () => {
	afterEach(() => {
		vi.useRealTimers();
	});

	it("só finaliza os candidatos que já viraram no calendário de São Paulo", async () => {
		// Agora: 31/01/2026 23:00 em São Paulo
		vi.useFakeTimers();
		vi.setSystemTime(at("2026-02-01T02:00:00Z"));

		const candidates = [
			// Mensal de janeiro: passou de 30 dias, mas o mês ainda não virou
			{
				id: "mensal-jan",
				periodType: "Mensalmente",
				startDate: at("2026-01-01T03:30:00Z"),
			},
			// Diário de 29/01: já virou
			{
				id: "diario-29",
				periodType: "Diariamente",
				startDate: at("2026-01-29T12:00:00Z"),
			},
		] as unknown as HabitPeriod[];

		const finalized: string[] = [];
		const repo = {
			findPeriodsToFinalize: async () => candidates,
			finalizePeriod: async (id: string) => {
				finalized.push(id);
				return candidates.find((p) => p.id === id) as HabitPeriod;
			},
		} as unknown as HabitPeriodRepository;

		await new HabitPeriodManager(repo).finalizeExpiredPeriods();

		expect(finalized).toEqual(["diario-29"]);
	});
});
