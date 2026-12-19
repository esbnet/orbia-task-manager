/**
 * Tipos canônicos do módulo Todo.
 * Fonte única de verdade — substitui:
 *   - src/domain/entities/todo.ts
 *   - src/types/todo.ts
 */

export type TodoDifficulty = "Trivial" | "Fácil" | "Média" | "Difícil";
export type TodoRecurrence = "none" | "daily" | "weekly" | "monthly" | "custom";
export type TodoType = "pontual" | "recorrente";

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

/**
 * Entidade canônica Todo. Usada em todas as camadas do módulo.
 * `todoType` como string simples — sem Value Object nas fronteiras de módulo.
 */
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
    recurrenceInterval?: number;
    todoType: TodoType;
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

// ---- Inputs de Use Cases ----

export interface CreateTodoInput {
    userId: string;
    title: string;
    observations: string;
    tasks: string[];
    difficulty: TodoDifficulty;
    startDate: Date;
    tags: string[];
    recurrence?: TodoRecurrence;
    todoType?: TodoType;
    recurrenceInterval?: number;
    /** AAAA-MM-DD. Ignorado em tarefas recorrentes. */
    dueDate?: string;
    estimatedMinutes?: number;
    /** HH:MM. */
    scheduledTime?: string;
}

export interface UpdateTodoInput {
    id: string;
    userId: string;
    title: string;
    observations: string;
    tasks: string[];
    difficulty: TodoDifficulty;
    startDate: Date;
    tags: string[];
    createdAt: Date;
    recurrence: TodoRecurrence;
    recurrenceInterval?: number;
    todoType: TodoType;
    /** undefined mantém o valor; null limpa. Ignorado em tarefas recorrentes. */
    dueDate?: string | null;
    /** undefined mantém o valor; null limpa. */
    estimatedMinutes?: number | null;
    /** undefined mantém o valor; null limpa. */
    scheduledTime?: string | null;
}
