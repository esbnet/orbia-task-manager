import type { HabitPeriod } from "../entities/habit-period";
import type { HabitPeriodRepository } from "../repositories/habit-period-repository";
import { isHabitPeriodExpired } from "./habit-period-rollover";

export class HabitPeriodManager {
	constructor(private habitPeriodRepository: HabitPeriodRepository) {}

	/**
	 * Finaliza períodos expirados e cria novos períodos ativos
	 */
	async finalizeExpiredPeriods(): Promise<void> {
		// A consulta usa durações fixas como pré-filtro; a regra de calendário de
		// São Paulo decide, para não fechar um período antes da virada.
		const candidates = await this.habitPeriodRepository.findPeriodsToFinalize();
		const expiredPeriods = candidates.filter((period) => isHabitPeriodExpired(period));

		for (const period of expiredPeriods) {
			await this.habitPeriodRepository.finalizePeriod(period.id);
		}
	}

	/**
	 * Verifica se um período deve ser finalizado baseado no tipo e data de início
	 */
	shouldFinalizePeriod(period: HabitPeriod): boolean {
		return isHabitPeriodExpired(period);
	}

	/**
	 * Calcula a próxima data de disponibilidade para um hábito
	 */
	getNextAvailableDate(period: HabitPeriod): Date {
		const startDate = new Date(period.startDate);
		
		switch (period.periodType) {
			case "Diariamente":
				return new Date(startDate.getTime() + 24 * 60 * 60 * 1000);
			
			case "Semanalmente":
				return new Date(startDate.getTime() + 7 * 24 * 60 * 60 * 1000);
			
			case "Mensalmente":
				return new Date(startDate.getTime() + 30 * 24 * 60 * 60 * 1000);
			
			default:
				return new Date();
		}
	}
}