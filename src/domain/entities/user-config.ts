export type Theme = "light" | "dark" | "system";
export type Language = "pt-BR" | "en-US" | "es-ES";
export type HomeLayout = "default" | "openclaw";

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