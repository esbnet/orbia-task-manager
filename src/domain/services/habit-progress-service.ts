import { diffDaysBetweenIsoDates, getDateInSaoPaulo } from "@/lib/date-utils";
import type { HabitDirection, HabitReset } from "../entities/habit";

/**
 * Tendência de um hábito em relação ao êxito.
 * - aproximando: adquirir com frequência em alta, ou abandonar com frequência em queda.
 * - afastando: o contrário.
 * - estavel: variação pequena demais para indicar mudança.
 * - sem-dados: nenhum registro nas duas janelas ou hábito mais novo que a janela de comparação.
 */
export type HabitTrend = "aproximando" | "afastando" | "estavel" | "sem-dados";

export interface HabitProgress {
	direction: HabitDirection;
	trend: HabitTrend;
	/** Tamanho, em dias, de cada janela comparada. */
	windowDays: number;
	currentCount: number;
	previousCount: number;
	/** Variação da frequência entre as janelas, em %. Null quando não há base de comparação. */
	changePercent: number | null;
	/** Só para hábitos a abandonar: dias sem ocorrência até hoje e o maior intervalo já registrado. */
	cleanDays?: { current: number; longest: number };
}

export interface HabitProgressInput {
	direction: HabitDirection;
	reset: HabitReset;
	createdAt: Date;
	/** Instantes em que o hábito foi registrado. */
	entryTimestamps: Date[];
	now?: Date;
}

/** Variação mínima, em %, para que a frequência seja considerada em alta ou em queda. */
export const HABIT_TREND_THRESHOLD_PERCENT = 10;

/** Janela de comparação por frequência do hábito: 7 dias, 4 semanas ou ~3 meses. */
export function getTrendWindowDays(reset: HabitReset): number {
	switch (reset) {
		case "Semanalmente":
			return 28;
		case "Mensalmente":
			return 90;
		default:
			return 7;
	}
}

function calculate(input: HabitProgressInput): HabitProgress {
	const now = input.now ?? new Date();
	const today = getDateInSaoPaulo(now);
	const windowDays = getTrendWindowDays(input.reset);

	// Dias atrás (0 = hoje) de cada registro, no calendário de São Paulo.
	const daysAgo = input.entryTimestamps
		.map((timestamp) =>
			diffDaysBetweenIsoDates(getDateInSaoPaulo(timestamp), today),
		)
		.filter((days) => days >= 0);

	const currentCount = daysAgo.filter((days) => days < windowDays).length;
	const previousCount = daysAgo.filter(
		(days) => days >= windowDays && days < windowDays * 2,
	).length;

	const habitAgeDays = diffDaysBetweenIsoDates(
		getDateInSaoPaulo(input.createdAt),
		today,
	);
	const changePercent =
		previousCount > 0
			? Math.round(((currentCount - previousCount) / previousCount) * 100)
			: null;

	const progress: HabitProgress = {
		direction: input.direction,
		trend: classify({
			direction: input.direction,
			currentCount,
			previousCount,
			changePercent,
			hasHistory: habitAgeDays >= windowDays,
		}),
		windowDays,
		currentCount,
		previousCount,
		changePercent,
	};

	if (input.direction === "abandonar") {
		progress.cleanDays = cleanDays(daysAgo, habitAgeDays);
	}

	return progress;
}

function classify(params: {
	direction: HabitDirection;
	currentCount: number;
	previousCount: number;
	changePercent: number | null;
	hasHistory: boolean;
}): HabitTrend {
	const {
		direction,
		currentCount,
		previousCount,
		changePercent,
		hasHistory,
	} = params;

	if (!hasHistory || (currentCount === 0 && previousCount === 0))
		return "sem-dados";

	const difference = currentCount - previousCount;
	const isSmallChange =
		Math.abs(difference) < 1 ||
		(changePercent !== null &&
			Math.abs(changePercent) < HABIT_TREND_THRESHOLD_PERCENT);
	if (isSmallChange) return "estavel";

	const frequencyRose = difference > 0;
	const wantsMore = direction === "adquirir";
	return frequencyRose === wantsMore ? "aproximando" : "afastando";
}

/**
 * Dias sem ocorrência: desde o último registro até hoje (ou desde a criação, se nunca houve),
 * e o maior intervalo sem registros ao longo da vida do hábito.
 */
function cleanDays(daysAgo: number[], habitAgeDays: number) {
	const occurrenceDays = [...new Set(daysAgo)].sort((a, b) => b - a);
	const age = Math.max(habitAgeDays, 0);

	if (occurrenceDays.length === 0) {
		return { current: age, longest: age };
	}

	const current = occurrenceDays[occurrenceDays.length - 1];
	let longest = Math.max(age - occurrenceDays[0], current);
	for (let i = 1; i < occurrenceDays.length; i++) {
		const gap = occurrenceDays[i - 1] - occurrenceDays[i] - 1;
		longest = Math.max(longest, gap);
	}

	return { current, longest };
}

export const HabitProgressService = { calculate };
