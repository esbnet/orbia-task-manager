export type HabitDifficulty = "Trivial" | "Fácil" | "Média" | "Difícil";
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

export interface CreateHabitInput {
    userId: string;
    title: string;
    observations: string;
    difficulty: HabitDifficulty;
    priority: HabitPriority;
    tags: string[];
    reset: HabitReset;
    direction?: HabitDirection;
}

export type UpdateHabitInput = {
    id: string;
} & Partial<Omit<Habit, "id">>;
