import { diffDaysBetweenIsoDates, getDateInSaoPaulo } from "@/lib/date-utils";

/**
 * Diz se o período de um hábito já terminou e o próximo registro deve abrir um novo.
 * As fronteiras seguem o calendário de São Paulo, não o fuso do servidor:
 * - Diariamente: muda à meia-noite de São Paulo.
 * - Semanalmente: termina 7 dias de calendário após o início.
 * - Mensalmente: muda na virada do mês em São Paulo.
 */
export function isHabitPeriodExpired(
	period: { periodType: string; startDate: Date | string },
	now: Date = new Date(),
): boolean {
	const startDay = getDateInSaoPaulo(new Date(period.startDate));
	const today = getDateInSaoPaulo(now);

	switch (period.periodType) {
		case "Diariamente":
			return diffDaysBetweenIsoDates(startDay, today) >= 1;
		case "Semanalmente":
			return diffDaysBetweenIsoDates(startDay, today) >= 7;
		case "Mensalmente":
			return today.slice(0, 7) > startDay.slice(0, 7);
		default:
			return false;
	}
}
