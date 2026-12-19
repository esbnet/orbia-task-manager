/**
 * Use cases do módulo Todo — consolidados em um único arquivo.
 *
 * Antes: 8 diretórios × 2 arquivos = 16 arquivos para navegar.
 * Agora: 1 arquivo com todas as operações do módulo.
 */

import {
    DAY_FOCUS_LIMIT,
    type DayPlan,
    DayPlanService,
    type Workday,
} from "@/domain/services/day-plan-service";
import { getTodayDateInSaoPaulo } from "@/lib/date-utils";
import {
    getTodoPlannedDateIso,
    isCompletedInCurrentRecurrencePeriod,
    shouldReopenForNextRecurrencePeriod,
} from "@/lib/todo-recurrence";
import type {
    TodoLog,
    TodoLogCreateData,
    TodoLogRepository,
    TodoRepository,
} from "./repository";
import type { CreateTodoInput, Todo, UpdateTodoInput } from "./types";

/** Tarefa inexistente ou de outro usuário. */
export class TodoNotFoundError extends Error {
    constructor(id: string) {
        super(`Tarefa ${id} não encontrada`);
        this.name = "TodoNotFoundError";
    }
}

/** Operação que só vale para tarefas recorrentes. */
export class TodoNotRecurringError extends Error {
    constructor() {
        super("A tarefa não é recorrente");
        this.name = "TodoNotRecurringError";
    }
}

/** Só tarefas ativas e pendentes no dia podem ser foco. */
export class TodoNotPendingError extends Error {
    constructor() {
        super("A tarefa não está pendente hoje");
        this.name = "TodoNotPendingError";
    }
}

/** O foco do dia já tem o máximo de tarefas. */
export class DayFocusFullError extends Error {
    constructor() {
        super(`O foco do dia já tem ${DAY_FOCUS_LIMIT} tarefas. Conclua ou tire uma antes de escolher outra.`);
        this.name = "DayFocusFullError";
    }
}

/** Recorrente de fato: o cálculo de períodos (todo-recurrence) prioriza `recurrence` sobre `todoType`. */
export function isRecurringTodo(todo: Pick<Todo, "recurrence">): boolean {
    return todo.recurrence !== "none";
}

function resolveTodoType(
    recurrence: CreateTodoInput["recurrence"] | UpdateTodoInput["recurrence"],
    todoType?: CreateTodoInput["todoType"] | UpdateTodoInput["todoType"],
): "pontual" | "recorrente" {
    // Recorrências diferentes de "none" devem ser recorrentes.
    if (recurrence && recurrence !== "none") return "recorrente";
    return todoType ?? "pontual";
}

/**
 * Dados do log de conclusão. Guarda o dia, o horário e a duração planejados naquele momento,
 * para o analytics comparar com o momento real mesmo se a tarefa mudar depois.
 */
function completionLogData(
    todo: Todo,
    today: string = getTodayDateInSaoPaulo(),
): TodoLogCreateData {
    return {
        todoId: todo.id,
        todoTitle: todo.title,
        difficulty: todo.difficulty,
        tags: todo.tags,
        completedAt: new Date(),
        scheduledDate: getTodoPlannedDateIso(todo, today) ?? undefined,
        scheduledTime: todo.scheduledTime,
        estimatedMinutes: todo.estimatedMinutes,
    };
}

export async function createCompletionLog(
    logRepo: TodoLogRepository,
    todo: Todo,
): Promise<TodoLog> {
    return logRepo.create(completionLogData(todo));
}

/** Conclusões das tarefas do usuário, a partir de `since`. */
export async function listCompletionLogs(
    logRepo: TodoLogRepository,
    userId: string,
    since?: Date,
): Promise<TodoLog[]> {
    return logRepo.findByUser(userId, since);
}

// ---- List ----

export async function listTodos(repo: TodoRepository): Promise<Todo[]> {
    const todos = await repo.list();
    const today = getTodayDateInSaoPaulo();

    // Redisponibiliza tarefas recorrentes no início do novo período.
    const normalized = await Promise.all(
        todos.map(async (todo) => {
            if (shouldReopenForNextRecurrencePeriod(todo, today)) {
                return repo.markIncomplete(todo.id);
            }
            return todo;
        }),
    );

    return normalized;
}

// ---- Create ----

export async function createTodo(
    repo: TodoRepository,
    input: CreateTodoInput,
): Promise<Todo> {
    const recurrence = input.recurrence ?? "none";

    return repo.create({
        userId: input.userId,
        title: input.title,
        observations: input.observations,
        tasks: input.tasks,
        difficulty: input.difficulty,
        startDate: input.startDate,
        tags: input.tags,
        recurrence,
        recurrenceInterval: input.recurrenceInterval,
        todoType: resolveTodoType(recurrence, input.todoType),
        // Recorrentes vencem pelo ciclo: prazo só em pontuais.
        dueDate: recurrence === "none" ? input.dueDate : undefined,
        estimatedMinutes: input.estimatedMinutes,
        scheduledTime: input.scheduledTime,
    });
}

// ---- Update ----

/**
 * Interrompe a recorrência: a tarefa deixa de se repetir e sai das listas na hora,
 * sem contar como concluída. Nada é apagado: os logs de conclusões anteriores ficam.
 * Repetir a operação numa tarefa já encerrada não muda nada.
 */
export async function endTodoRecurrence(
    repo: TodoRepository,
    id: string,
    now: Date = new Date(),
): Promise<Todo> {
    const todo = await repo.findById(id);
    if (!todo) throw new TodoNotFoundError(id);
    if (todo.endedAt) return todo;
    if (!isRecurringTodo(todo)) throw new TodoNotRecurringError();

    return repo.update({ ...todo, endedAt: now });
}

/**
 * Desfaz a interrupção: a tarefa volta às listas com a mesma recorrência e o mesmo histórico.
 * A interrupção fica registrada (de `endedAt` até agora): as ocorrências que caíram nela não
 * contam como atraso no card nem como previstas no Analytics, porque a tarefa não estava ativa.
 * Retomar uma tarefa que não está encerrada não muda nada.
 */
export async function resumeTodoRecurrence(
    repo: TodoRepository,
    id: string,
    now: Date = new Date(),
): Promise<Todo> {
    const todo = await repo.findById(id);
    if (!todo) throw new TodoNotFoundError(id);
    if (!todo.endedAt) return todo;

    return repo.resumeRecurrence(id, { pausedAt: todo.endedAt, resumedAt: now });
}

export async function listEndedTodos(repo: TodoRepository): Promise<Todo[]> {
    return repo.listEnded();
}

export async function updateTodo(
    repo: TodoRepository,
    input: UpdateTodoInput,
): Promise<Todo> {
    const existing = await repo.findById(input.id);
    if (!existing) throw new Error(`Todo com ID ${input.id} não encontrado`);

    return repo.update({
        ...existing,
        title: input.title,
        observations: input.observations,
        tasks: input.tasks,
        difficulty: input.difficulty,
        startDate: input.startDate,
        tags: input.tags,
        recurrence: input.recurrence,
        recurrenceInterval: input.recurrenceInterval,
        todoType: resolveTodoType(input.recurrence, input.todoType),
        // undefined mantém; null limpa. Recorrentes vencem pelo ciclo: prazo só em pontuais.
        dueDate:
            input.recurrence !== "none"
                ? undefined
                : input.dueDate === undefined
                  ? existing.dueDate
                  : (input.dueDate ?? undefined),
        estimatedMinutes:
            input.estimatedMinutes === undefined
                ? existing.estimatedMinutes
                : (input.estimatedMinutes ?? undefined),
        scheduledTime:
            input.scheduledTime === undefined
                ? existing.scheduledTime
                : (input.scheduledTime ?? undefined),
    });
}

// ---- Plano do dia ----

/**
 * Põe a tarefa no foco do dia. Repetir numa tarefa já em foco não muda nada.
 * Uma tarefa em foco num dia anterior passa para hoje (revisão do dia anterior).
 */
export async function setTodoFocus(
    repo: TodoRepository,
    id: string,
    today: string = getTodayDateInSaoPaulo(),
): Promise<Todo> {
    const todo = await repo.findById(id);
    if (!todo) throw new TodoNotFoundError(id);
    if (todo.focusDate === today) return todo;
    if (!DayPlanService.canBeFocus(todo, today)) throw new TodoNotPendingError();

    const focusedToday = (await repo.list()).filter(
        (other) => other.focusDate === today && other.id !== id,
    );
    if (focusedToday.length >= DAY_FOCUS_LIMIT) throw new DayFocusFullError();

    return repo.update({ ...todo, focusDate: today });
}

/** Tira a tarefa do foco, de hoje ou de um dia anterior. */
export async function clearTodoFocus(repo: TodoRepository, id: string): Promise<Todo> {
    const todo = await repo.findById(id);
    if (!todo) throw new TodoNotFoundError(id);
    if (!todo.focusDate) return todo;

    return repo.update({ ...todo, focusDate: undefined });
}

/** Plano do dia: foco, agenda, carga, prazos e pendências do foco de dias anteriores. */
export async function getDayPlan(
    repo: TodoRepository,
    settings: { availableMinutes: number; workday?: Workday | null },
    today: string = getTodayDateInSaoPaulo(),
): Promise<DayPlan> {
    const todos = await listTodos(repo);
    return DayPlanService.calculate({ todos, today, ...settings });
}

// ---- Delete ----

export async function deleteTodo(
    repo: TodoRepository,
    id: string,
): Promise<void> {
    return repo.delete(id);
}

// ---- Toggle (recorrente: marca/desmarca para hoje) ----

export async function toggleTodo(
    repo: TodoRepository,
    logRepo: TodoLogRepository,
    id: string,
): Promise<Todo> {
    const current = await repo.findById(id);
    if (!current) throw new Error("Todo not found");

    const today = getTodayDateInSaoPaulo();
    const isCompletedInCurrentPeriod = isCompletedInCurrentRecurrencePeriod(current, today);

    // Se já está concluída no período atual, desmarca.
    if (isCompletedInCurrentPeriod) {
        return repo.markIncomplete(id);
    }

    // Conclusão nova no período atual: registra histórico e marca conclusão.
    await logRepo.create(completionLogData(current, today));

    return repo.update({
        ...current,
        lastCompletedDate: today,
        lastCompletedAt: new Date(),
    });
}

// ---- Complete pontual (tarefa única, não reaparece) ----

export async function completePontual(
    repo: TodoRepository,
    logRepo: TodoLogRepository,
    id: string,
): Promise<{ todo: Todo; log: TodoLog }> {
    const current = await repo.findById(id);
    if (!current) throw new Error("Todo not found");

    if (current.todoType !== "pontual") {
        throw new Error("Esta operação é válida apenas para tarefas pontuais");
    }
    if (current.lastCompletedDate) {
        throw new Error("Tarefa já está concluída");
    }

    const log = await logRepo.create(completionLogData(current));

    const updated = await repo.update({
        ...current,
        lastCompletedDate: getTodayDateInSaoPaulo(),
        lastCompletedAt: new Date(),
    });

    return { todo: updated, log };
}

// ---- Complete with log (recorrente: registra log + atualiza data) ----

export async function completeTodoWithLog(
    repo: TodoRepository,
    logRepo: TodoLogRepository,
    todo: Todo,
): Promise<Todo> {
    const today = getTodayDateInSaoPaulo();
    if (isCompletedInCurrentRecurrencePeriod(todo, today)) {
        return todo;
    }

    await logRepo.create(completionLogData(todo, today));

    return repo.update({
        ...todo,
        lastCompletedDate: today,
        lastCompletedAt: new Date(),
    });
}
