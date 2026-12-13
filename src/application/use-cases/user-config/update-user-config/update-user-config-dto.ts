import type { HomeLayout, Language, Theme } from "@/domain/entities/user-config";

export type UpdateUserConfigInput = {
	userId: string;
	theme?: Theme;
	language?: Language;
	homeLayout?: HomeLayout;
	notifications?: boolean;
	timezone?: string;
	dailyAvailableMinutes?: number;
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
		createdAt: Date;
		updatedAt: Date;
	};
};