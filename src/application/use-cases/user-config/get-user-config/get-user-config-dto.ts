import type { HomeLayout, Language, Theme } from "@/domain/entities/user-config";

export type GetUserConfigInput = {
	userId: string;
};

export type GetUserConfigOutput = {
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
	} | null;
};