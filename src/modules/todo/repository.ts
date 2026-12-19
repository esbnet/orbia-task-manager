import type { Todo, TodoPause } from "./types";

export interface TodoLogCreateData {
    todoId: string;
    todoTitle: string;
    difficulty: string;
    tags: string[];
    completedAt: Date;
    /** Dia planejado do que foi concluído (AAAA-MM-DD). */
    scheduledDate?: string;
    /** Horário planejado no momento da conclusão (HH:MM). */
    scheduledTime?: string;
    /** Duração estimada no momento da conclusão. */
    estimatedMinutes?: number;
}

export interface TodoLog {
    id: string;
    todoId: string;
    todoTitle: string;
    difficulty: string;
    tags: string[];
    completedAt: Date;
}

export interface TodoRepository {
    list(): Promise<Todo[]>;
    /** Tarefas com recorrência interrompida (`endedAt` preenchido). */
    listEnded(): Promise<Todo[]>;
    findById(id: string): Promise<Todo | null>;
    findByUserId(userId: string): Promise<Todo[]>;
    create(data: Omit<Todo, "id" | "createdAt" | "subtasks">): Promise<Todo>;
    update(todo: Todo): Promise<Todo>;
    delete(id: string): Promise<void>;
    toggleComplete(id: string): Promise<Todo>;
    markComplete(id: string): Promise<Todo>;
    markIncomplete(id: string): Promise<Todo>;
    reorder(ids: string[]): Promise<void>;
    /** Grava a interrupção encerrada e limpa `endedAt`, juntos. */
    resumeRecurrence(id: string, pause: TodoPause): Promise<Todo>;
}

export interface TodoLogRepository {
    create(data: TodoLogCreateData): Promise<TodoLog>;
    /** Conclusões das tarefas do usuário, a partir de `since` (todas, sem `since`), mais recentes primeiro. */
    findByUser(userId: string, since?: Date): Promise<TodoLog[]>;
}
