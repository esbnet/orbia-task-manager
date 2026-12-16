export const THEMES = ["light", "dark", "system"] as const;
/** Idiomas com tradução no sistema de i18n. */
export const LANGUAGES = ["pt-BR", "en-US", "es-ES"] as const;
export const HOME_LAYOUTS = ["default", "openclaw"] as const;

export type Theme = (typeof THEMES)[number];
export type Language = (typeof LANGUAGES)[number];
export type HomeLayout = (typeof HOME_LAYOUTS)[number];

export interface UserConfig {
	id: string;
	userId: string;
	theme: Theme;
	language: Language;
	homeLayout: HomeLayout;
	notifications: boolean;
	timezone: string;
	/** Tempo livre por dia para tarefas, em minutos (plano do dia). */
	dailyAvailableMinutes: number;
	/** Início da janela do dia (HH:MM, São Paulo); null sem janela. */
	workdayStart?: string | null;
	/** Fim da janela do dia (HH:MM, São Paulo); null sem janela. */
	workdayEnd?: string | null;
	createdAt: Date;
	updatedAt: Date;
}

/** Campos a gravar. Ausente mantém o valor; na janela do dia, null a remove. */
export type UserConfigChanges = Partial<
	Omit<UserConfig, "id" | "userId" | "createdAt" | "updatedAt">
>;
