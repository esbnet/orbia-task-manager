import type {
	AnalyticsHabit,
	AnalyticsHabitEntry,
	AnalyticsTodo,
	AnalyticsTodoLog,
} from "./types";

/** Leituras do histórico do usuário. Só consulta: o cálculo fica em use-cases.ts. */
export interface AnalyticsRepository {
	/** Todas as tarefas, inclusive as de recorrência interrompida. */
	todos(userId: string): Promise<AnalyticsTodo[]>;
	todoLogs(userId: string, since: Date): Promise<AnalyticsTodoLog[]>;
	/** Todos os hábitos, inclusive arquivados (marcados como inativos). */
	habits(userId: string): Promise<AnalyticsHabit[]>;
	habitEntries(userId: string, since: Date): Promise<AnalyticsHabitEntry[]>;
}
