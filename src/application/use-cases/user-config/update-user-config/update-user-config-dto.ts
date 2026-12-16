import type { HomeLayout, Language, Theme } from "@/domain/entities/user-config";

export type UpdateUserConfigInput = {
	userId: string;
	theme?: Theme;
	language?: Language;
	homeLayout?: HomeLayout;
	notifications?: boolean;
	timezone?: string;
	dailyAvailableMinutes?: number;
	/** undefined mantém; null tira a janela do dia. */
	workdayStart?: string | null;
	workdayEnd?: string | null;
};

export type UpdateUserConfigOutput = {
	config: {
		id: string;
		userId: string;
		theme: Theme;
		language: Language;
		homeLayout: HomeLayout;
		notifications: boolean;
		timezone: string;
		dailyAvailableMinutes: number;
		workdayStart?: string | null;
		workdayEnd?: string | null;
		createdAt: Date;
		updatedAt: Date;
	};
};