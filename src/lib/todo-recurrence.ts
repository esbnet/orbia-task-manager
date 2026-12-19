import { getTodayDateInSaoPaulo } from "@/lib/date-utils";

type TodoTypeLike = "pontual" | "recorrente" | { isPontual?: () => boolean; isRecorrente?: () => boolean };

export interface TodoRecurrenceLike {
    recurrence: "none" | "daily" | "weekly" | "monthly" | "custom";
    recurrenceInterval?: number;
    lastCompletedDate?: string;
    startDate?: Date | string;
    /** Prazo (AAAA-MM-DD) das tarefas pontuais. */
    dueDate?: string | null;
    todoType?: TodoTypeLike;
    /** Interrupções já encerradas da recorrência; os dias pausados não contam como atraso. */
    pauses?: TodoPauseLike[];
}

/** Interrupção encerrada de uma tarefa recorrente: de `pausedAt` até a retomada. */
export interface TodoPauseLike {
    pausedAt: Date | string;
    resumedAt: Date | string;
}

function diffDays(olderIso: string, newerIso: string): number {
    const older = new Date(`${olderIso}T00:00:00`);
    const newer = new Date(`${newerIso}T00:00:00`);
    return Math.floor((newer.getTime() - older.getTime()) / (1000 * 60 * 60 * 24));
}

function toIsoDateInSaoPaulo(date: Date | string): string {
    return new Intl.DateTimeFormat("en-CA", {
        timeZone: "America/Sao_Paulo",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).format(new Date(date));
}

function addDaysToIsoDate(isoDate: string, days: number): string {
    const [year, month, day] = isoDate.split("-").map(Number);
    const base = new Date(Date.UTC(year, month - 1, day));
    base.setUTCDate(base.getUTCDate() + days);
    return base.toISOString().slice(0, 10);
}

function addMonthsToIsoDate(isoDate: string, months: number): string {
    const [year, month, day] = isoDate.split("-").map(Number);
    const base = new Date(Date.UTC(year, month - 1, day));
    base.setUTCMonth(base.getUTCMonth() + months);
    return base.toISOString().slice(0, 10);
}

function getStartDateIso(todo: TodoRecurrenceLike): string {
    if (todo.startDate) return toIsoDateInSaoPaulo(todo.startDate);
    if (todo.lastCompletedDate) return todo.lastCompletedDate;
    return getTodayDateInSaoPaulo();
}

function getIntervalInDays(todo: TodoRecurrenceLike): number {
    switch (todo.recurrence) {
        case "daily":
            return 1;
        case "weekly":
            return 7;
        case "custom":
            return Math.max(1, todo.recurrenceInterval ?? 1);
        default:
            return 1;
    }
}

function isTodayScheduled(todo: TodoRecurrenceLike, todayIso: string): boolean {
    const startIso = getStartDateIso(todo);
    const daysFromStart = diffDays(startIso, todayIso);

    if (daysFromStart < 0) return false;

    switch (todo.recurrence) {
        case "none":
            return true;
        case "daily":
            return true;
        case "weekly":
            return daysFromStart % 7 === 0;
        case "custom": {
            const interval = Math.max(1, todo.recurrenceInterval ?? 1);
            return daysFromStart % interval === 0;
        }
        case "monthly": {
            const [startYear, startMonth, startDay] = startIso.split("-").map(Number);
            const [todayYear, todayMonth, todayDay] = todayIso.split("-").map(Number);

            const monthsFromStart = (todayYear - startYear) * 12 + (todayMonth - startMonth);
            if (monthsFromStart < 0) return false;

            const daysInCurrentMonth = new Date(Date.UTC(todayYear, todayMonth, 0)).getUTCDate();
            const expectedDay = Math.min(startDay, daysInCurrentMonth);
            return todayDay === expectedDay;
        }
        default:
            return false;
    }
}

function getNextDueDateIso(todo: TodoRecurrenceLike): string | null {
    const startIso = getStartDateIso(todo);

    if (todo.recurrence === "none") {
        return todo.lastCompletedDate ? null : startIso;
    }

    if (!todo.lastCompletedDate) return startIso;

    switch (todo.recurrence) {
        case "daily":
            return addDaysToIsoDate(todo.lastCompletedDate, 1);
        case "weekly":
            return addDaysToIsoDate(todo.lastCompletedDate, 7);
        case "monthly":
            return addMonthsToIsoDate(todo.lastCompletedDate, 1);
        case "custom":
            return addDaysToIsoDate(todo.lastCompletedDate, Math.max(1, todo.recurrenceInterval ?? 1));
        default:
            return startIso;
    }
}

/**
 * Indica se o dia (AAAA-MM-DD, São Paulo) caiu numa interrupção da tarefa.
 * Contam só os dias entre a pausa e a retomada: no dia da pausa a tarefa ainda estava
 * ativa e no dia da retomada ela já voltou às listas.
 */
export function isTodoPausedOn(
    pauses: TodoPauseLike[] | undefined,
    isoDate: string,
): boolean {
    if (!pauses?.length) return false;
    return pauses.some(
        (pause) =>
            toIsoDateInSaoPaulo(pause.pausedAt) < isoDate &&
            isoDate < toIsoDateInSaoPaulo(pause.resumedAt),
    );
}

/** Ocorrências mensais a partir de `startIso`, antes de `endIso`. */
function monthlyOccurrencesBefore(startIso: string, endIso: string): string[] {
    const dates: string[] = [];
    let cursor = startIso;

    while (cursor < endIso) {
        dates.push(cursor);
        cursor = addMonthsToIsoDate(cursor, 1);
    }

    return dates;
}

export function getTodoOverdueOccurrences(
    todo: TodoRecurrenceLike,
    todayIso: string = getTodayDateInSaoPaulo(),
): number {
    // Pontual atrasa pelo prazo, como no plano do dia: sem prazo, nunca atrasa.
    if (todo.recurrence === "none") {
        if (todo.lastCompletedDate || !todo.dueDate) return 0;
        return todo.dueDate < todayIso ? 1 : 0;
    }

    const nextDueIso = getNextDueDateIso(todo);
    if (!nextDueIso || todayIso <= nextDueIso) return 0;

    // Tarefas recorrentes sem lastCompletedDate não possuem histórico de conclusão:
    // podem ser novas ou ter sido reabertas pelo início de um novo período.
    // Sem histórico confirmado de período perdido, não exibimos atraso.
    if (!todo.lastCompletedDate) return 0;

    // Ocorrências vencidas, a partir da próxima prevista; as que caíram numa
    // interrupção não contam, porque a tarefa não estava ativa.
    let missed: string[];
    if (todo.recurrence === "monthly") {
        missed = monthlyOccurrencesBefore(nextDueIso, todayIso);
    } else {
        const interval = getIntervalInDays(todo);
        const count = Math.floor(diffDays(nextDueIso, todayIso) / interval);
        missed = Array.from({ length: count }, (_, i) =>
            addDaysToIsoDate(nextDueIso, i * interval),
        );
    }

    return missed.filter((date) => !isTodoPausedOn(todo.pauses, date)).length;
}

export function isCompletedInCurrentRecurrencePeriod(
    todo: TodoRecurrenceLike,
    todayIso: string = getTodayDateInSaoPaulo(),
): boolean {
    if (!todo.lastCompletedDate) return false;

    // Tarefas sem recorrência permanecem concluídas após execução.
    // Para evitar travar diárias em dados antigos inconsistentes,
    // priorizamos a recorrência sobre o todoType.
    if (todo.recurrence === "none") {
        return true;
    }

    if (!isTodayScheduled(todo, todayIso)) return false;

    return todo.lastCompletedDate === todayIso;
}

export function shouldReopenForNextRecurrencePeriod(
    todo: TodoRecurrenceLike,
    todayIso: string = getTodayDateInSaoPaulo(),
): boolean {
    if (!todo.lastCompletedDate) return false;
    if (todo.recurrence === "none") return false;

    const nextDueIso = getNextDueDateIso(todo);
    if (!nextDueIso) return false;

    return nextDueIso <= todayIso;
}

export function isTodoPendingForToday(
    todo: TodoRecurrenceLike,
    todayIso: string = getTodayDateInSaoPaulo(),
): boolean {
    if (todo.recurrence === "none") {
        const startIso = getStartDateIso(todo);
        return !todo.lastCompletedDate && todayIso >= startIso;
    }

    if (!isTodayScheduled(todo, todayIso)) return false;

    const nextDueIso = getNextDueDateIso(todo);
    if (!nextDueIso) return false;

    return todayIso >= nextDueIso;
}

/** Indica se a recorrência da tarefa cai no dia dado (YYYY-MM-DD), a partir da data de início. */
export function isTodoScheduledOn(todo: TodoRecurrenceLike, isoDate: string): boolean {
    return isTodayScheduled(todo, isoDate);
}

/** Até quantos dias para trás procurar a última ocorrência prevista de uma recorrente. */
const PLANNED_DATE_LOOKBACK_DAYS = 366;

/**
 * Dia planejado (YYYY-MM-DD) do que é concluído em `todayIso`:
 * - recorrente: a última ocorrência prevista até hoje (o próprio dia, se a recorrência cai nele);
 * - pontual: o dia de foco, se houver; senão o prazo.
 * null quando não há dia planejado (pontual sem foco nem prazo, recorrente que ainda não começou).
 */
export function getTodoPlannedDateIso(
    todo: TodoRecurrenceLike & { focusDate?: string | null; dueDate?: string | null },
    todayIso: string = getTodayDateInSaoPaulo(),
): string | null {
    if (todo.recurrence === "none") {
        return todo.focusDate || todo.dueDate || null;
    }

    for (let days = 0; days <= PLANNED_DATE_LOOKBACK_DAYS; days++) {
        const candidate = addDaysToIsoDate(todayIso, -days);
        if (isTodayScheduled(todo, candidate)) return candidate;
    }
    return null;
}

/**
 * Próxima data (YYYY-MM-DD, depois de hoje) em que a tarefa volta a ficar pendente.
 * Devolve null para tarefa pontual já concluída ou sem ocorrência no próximo ano.
 */
export function getTodoNextOccurrenceIso(
    todo: TodoRecurrenceLike,
    todayIso: string = getTodayDateInSaoPaulo(),
): string | null {
    if (todo.recurrence === "none") {
        if (todo.lastCompletedDate) return null;
        const startIso = getStartDateIso(todo);
        return startIso > todayIso ? startIso : null;
    }

    for (let days = 1; days <= 366; days++) {
        const candidate = addDaysToIsoDate(todayIso, days);
        if (isTodoPendingForToday(todo, candidate)) return candidate;
    }
    return null;
}

/** Rótulo da recorrência para a interface: "Diária", "Semanal", "Mensal" ou "A cada N dias". */
export function describeTodoRecurrence(
    recurrence: string,
    recurrenceInterval?: number | null,
): string {
    switch (recurrence) {
        case "daily":
            return "Diária";
        case "weekly":
            return "Semanal";
        case "monthly":
            return "Mensal";
        case "custom":
            return `A cada ${recurrenceInterval} dia${recurrenceInterval !== 1 ? "s" : ""}`;
        default:
            return recurrence;
    }
}
