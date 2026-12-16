import {
	DayPlanService,
	MAX_DAILY_AVAILABLE_MINUTES,
	MIN_DAILY_AVAILABLE_MINUTES,
} from "@/domain/services/day-plan-service";
import type { UserConfigRepository } from "./repository";
import {
	HOME_LAYOUTS,
	type HomeLayout,
	LANGUAGES,
	type Language,
	THEMES,
	type Theme,
	type UserConfig,
	type UserConfigChanges,
} from "./types";

/** Configuração enviada com valor inválido. A mensagem vai para o usuário (400). */
export class InvalidUserConfigError extends Error {
	constructor(message: string) {
		super(message);
		this.name = "InvalidUserConfigError";
	}
}

const includes = <T extends string>(
	list: readonly T[],
	value: unknown,
): value is T => list.includes(value as T);

export async function getUserConfig(
	repo: UserConfigRepository,
	userId: string,
): Promise<UserConfig | null> {
	return repo.findByUserId(userId);
}

/** Campos que o PUT pode trazer; qualquer outro é descartado. */
export interface UserConfigBody {
	theme?: unknown;
	language?: unknown;
	homeLayout?: unknown;
	notifications?: unknown;
	timezone?: unknown;
	dailyAvailableMinutes?: unknown;
	workdayStart?: unknown;
	workdayEnd?: unknown;
}

function isPlainObject(value: unknown): value is UserConfigBody {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Valida o corpo do PUT e devolve só o que deve ser gravado.
 * - o corpo precisa ser um objeto (não null, lista, número, texto ou booleano);
 * - theme, language, homeLayout e timezone vazios ou ausentes são ignorados;
 * - notifications só conta quando é booleano;
 * - dailyAvailableMinutes e a janela do dia são validados quando enviados;
 * - campos desconhecidos (inclusive userId) são descartados.
 * A primeira regra violada, nesta ordem, vira o erro.
 */
export function parseUserConfigChanges(body: unknown): UserConfigChanges {
	if (!isPlainObject(body))
		throw new InvalidUserConfigError(
			"Envie as configurações como um objeto JSON",
		);

	const {
		theme,
		language,
		homeLayout,
		notifications,
		timezone,
		dailyAvailableMinutes,
		workdayStart,
		workdayEnd,
	} = body;

	if (theme && !includes(THEMES, theme))
		throw new InvalidUserConfigError("Tema inválido");
	if (language && !includes(LANGUAGES, language))
		throw new InvalidUserConfigError("Idioma inválido");
	if (homeLayout && !includes(HOME_LAYOUTS, homeLayout))
		throw new InvalidUserConfigError("Layout da home inválido");
	if (
		dailyAvailableMinutes !== undefined &&
		(!Number.isInteger(dailyAvailableMinutes) ||
			(dailyAvailableMinutes as number) < MIN_DAILY_AVAILABLE_MINUTES ||
			(dailyAvailableMinutes as number) > MAX_DAILY_AVAILABLE_MINUTES)
	)
		throw new InvalidUserConfigError(
			`Tempo livre por dia deve ser um número inteiro de minutos entre ${MIN_DAILY_AVAILABLE_MINUTES} e ${MAX_DAILY_AVAILABLE_MINUTES}`,
		);

	const hasWorkday = workdayStart !== undefined || workdayEnd !== undefined;
	if (hasWorkday) {
		const error = DayPlanService.validateWorkday(workdayStart, workdayEnd);
		if (error) throw new InvalidUserConfigError(error);
	}

	return {
		...(theme ? { theme: theme as Theme } : {}),
		...(language ? { language: language as Language } : {}),
		...(homeLayout ? { homeLayout: homeLayout as HomeLayout } : {}),
		...(typeof notifications === "boolean" ? { notifications } : {}),
		...(timezone ? { timezone: String(timezone) } : {}),
		...(dailyAvailableMinutes !== undefined
			? { dailyAvailableMinutes: dailyAvailableMinutes as number }
			: {}),
		...(hasWorkday
			? {
					workdayStart: workdayStart as string | null,
					workdayEnd: workdayEnd as string | null,
				}
			: {}),
	};
}

/** Valida e grava as mudanças do usuário. Lança `InvalidUserConfigError` se algo for inválido. */
export async function updateUserConfig(
	repo: UserConfigRepository,
	userId: string,
	body: unknown,
): Promise<UserConfig> {
	return repo.upsert(userId, parseUserConfigChanges(body));
}
