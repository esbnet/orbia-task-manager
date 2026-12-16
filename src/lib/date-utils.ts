const SAO_PAULO_TIMEZONE = "America/Sao_Paulo";

export function getTodayDateInSaoPaulo(): string {
    return getDateInSaoPaulo(new Date());
}

/** Data (AAAA-MM-DD) que um instante representa no calendário de São Paulo. */
export function getDateInSaoPaulo(date: Date): string {
    return new Intl.DateTimeFormat("en-CA", {
        timeZone: SAO_PAULO_TIMEZONE,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).format(date);
}

export function diffDaysBetweenIsoDates(fromIsoDate: string, toIsoDate: string): number {
    const [fromYear, fromMonth, fromDay] = fromIsoDate.split("-").map(Number);
    const [toYear, toMonth, toDay] = toIsoDate.split("-").map(Number);

    const fromUtc = Date.UTC(fromYear, fromMonth - 1, fromDay);
    const toUtc = Date.UTC(toYear, toMonth - 1, toDay);

    return Math.floor((toUtc - fromUtc) / (1000 * 60 * 60 * 24));
}

/**
 * Instante em que começa o dia atual em São Paulo (meia-noite local).
 * O Brasil não tem horário de verão desde 2019, então o deslocamento é fixo em -03:00.
 */
export function getStartOfTodayInSaoPaulo(now: Date = new Date()): Date {
    return new Date(`${getDateInSaoPaulo(now)}T00:00:00-03:00`);
}

/** Minutos desde a meia-noite em São Paulo (0 a 1439): 14:30 → 870. */
export function getNowMinutesInSaoPaulo(now: Date = new Date()): number {
    const [hours, minutes] = new Intl.DateTimeFormat("en-GB", {
        timeZone: SAO_PAULO_TIMEZONE,
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
    })
        .format(now)
        .split(":")
        .map(Number);
    return hours * 60 + minutes;
}
