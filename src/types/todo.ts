export type TodoDifficulty = "Trivial" | "Fácil" | "Média" | "Difícil";
export type TodoRecurrence = "none" | "daily" | "weekly" | "monthly" | "custom";
export type TodoType = "pontual" | "recorrente";

export interface Todo {
	id: string;
	userId: string;
	title: string;
	observations: string;
	tasks: string[];
	difficulty: TodoDifficulty;
	startDate: Date;
	tags: string[];
	createdAt: Date;
	order?: number;
	lastCompletedDate?: string;
	lastCompletedAt?: Date;
	recurrence: TodoRecurrence;
	recurrenceInterval?: number; // Para recorrência customizada (ex: a cada 3 dias)
	todoType: TodoType;
	/** Prazo (AAAA-MM-DD), só em tarefas pontuais. null limpa na edição. */
	dueDate?: string | null;
	/** Duração estimada, em minutos. null limpa na edição. */
	estimatedMinutes?: number | null;
	/** Horário planejado (HH:MM, São Paulo). null limpa na edição. */
	scheduledTime?: string | null;
	/** Dia (AAAA-MM-DD) em que a tarefa é foco. */
	focusDate?: string;
	/** Interrupções já encerradas: os dias pausados não contam como atraso nem como ocorrência prevista. */
	pauses?: Array<{ pausedAt: Date | string; resumedAt: Date | string }>;
	subtasks?: TodoSubtask[];
}

export interface TodoSubtask {
	id: string;
	title: string;
	completed: boolean;
	todoId: string;
	order: number;
	createdAt: Date;
}
