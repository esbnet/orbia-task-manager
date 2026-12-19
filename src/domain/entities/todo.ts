import { TodoTypeValueObject } from "../value-objects/todo-type";

type TodoDifficulty = "Trivial" | "Fácil" | "Média" | "Difícil";
type TodoRecurrence = "none" | "daily" | "weekly" | "monthly" | "custom";

export interface Todo {
	id: string;
	title: string;
	observations: string;
	tasks: string[];
	difficulty: TodoDifficulty;
	startDate: Date;
	tags: string[];
	createdAt: Date;
	order?: number;
	userId: string;
	lastCompletedDate?: string;
	lastCompletedAt?: Date;
	recurrence: TodoRecurrence;
	recurrenceInterval?: number;
	todoType: TodoTypeValueObject;
	/** Quando a recorrência foi interrompida. Tarefas encerradas saem das listas; os logs ficam. */
	endedAt?: Date;
	/** Interrupções já encerradas: os dias pausados não contam como atraso nem como ocorrência prevista. */
	pauses?: TodoPause[];
	/** Prazo (AAAA-MM-DD). Só em tarefas pontuais. */
	dueDate?: string;
	/** Duração estimada, em minutos. */
	estimatedMinutes?: number;
	/** Horário planejado (HH:MM, São Paulo). Vale para cada dia em que a tarefa acontece. */
	scheduledTime?: string;
	/** Dia (AAAA-MM-DD) em que a tarefa é foco. Vale só para aquele dia. */
	focusDate?: string;
	subtasks?: TodoSubtask[];
}

/** Interrupção encerrada da recorrência: de `pausedAt` (o antigo `endedAt`) até a retomada. */
export interface TodoPause {
	pausedAt: Date;
	resumedAt: Date;
}

export interface TodoSubtask {
	id: string;
	title: string;
	completed: boolean;
	todoId: string;
	order: number;
	createdAt: Date;
}
