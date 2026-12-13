export type HabitDifficulty = "Trivial" | "Fácil" | "Média" | "Difícil";
// Hábitos agora ficam sempre disponíveis; mantemos opções antigas para compatibilidade
export type HabitReset = "Sempre disponível" | "Diariamente" | "Semanalmente" | "Mensalmente";
export type HabitStatus =
	| "Em Andamento"
	| "Completo"
	| "Cancelado"
	| "active"
	| "archived";
export type HabitPriority = "Baixa" | "Média" | "Alta" | "Urgente";

/**
 * Hábito em andamento. O valor gravado é "Em Andamento"; "active" é o padrão antigo da coluna,
 * convertido pela migration unify_habit_active_status e aceito aqui por compatibilidade.
 */
export function isActiveHabitStatus(status: HabitStatus | string | undefined): boolean {
	return status === "Em Andamento" || status === "active";
}
/** Adquirir: mais registros aproximam do êxito. Abandonar: cada registro é uma recaída. */
export type HabitDirection = "adquirir" | "abandonar";
export type HabitCategory = "Pessoa" | "Trabalho" | "Saúde" | "Aprendizado";

export interface Habit {
	id: string;
	userId: string;
	title: string;
	observations: string;
	difficulty: HabitDifficulty;
	status: HabitStatus;
	priority: HabitPriority;
	tags: string[];
	reset: HabitReset;
	direction: HabitDirection;
	createdAt: Date;
	updatedAt: Date;
	order?: number;
	lastCompletedDate?: string;
	lastCompletedAt?: Date;
	currentPeriod: any;
	todayEntries: number;
}
