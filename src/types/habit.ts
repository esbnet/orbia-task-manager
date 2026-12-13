export type HabitDifficulty = "Trivial" | "Fácil" | "Média" | "Difícil";

// Hábitos não têm mais frequência fixa; mantemos string para compatibilidade
export type HabitReset = "Sempre disponível" | "Diariamente" | "Semanalmente" | "Mensalmente";

export type HabitStatus =
	| "Em Andamento"
	| "Completo"
	| "Cancelado"
	| "active"
	| "archived";

export type HabitPriority = "Baixa" | "Média" | "Alta" | "Urgente";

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
}

export interface HabitFormData {
	id?: string;
	userId: string;
	title: string;
	observations: string;
	difficulty: HabitDifficulty;
	priority: HabitPriority;
	tags: string[];
	reset: HabitReset;
	direction: HabitDirection;
}
