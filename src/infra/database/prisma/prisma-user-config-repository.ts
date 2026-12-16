import { prisma } from "@/infra/database/prisma/prisma-client";
import type { UserConfigRepository } from "@/modules/user-config/repository";
import type {
	UserConfig,
	UserConfigChanges,
} from "@/modules/user-config/types";

export class PrismaUserConfigRepository implements UserConfigRepository {
	async findByUserId(userId: string): Promise<UserConfig | null> {
		const config = await prisma.userConfig.findUnique({
			where: { userId },
		});
		return config ? this.toDomain(config) : null;
	}

	async upsert(
		userId: string,
		changes: UserConfigChanges,
	): Promise<UserConfig> {
		const config = await prisma.userConfig.upsert({
			where: { userId },
			update: {
				theme: changes.theme,
				language: changes.language,
				homeLayout: changes.homeLayout,
				notifications: changes.notifications,
				timezone: changes.timezone,
				dailyAvailableMinutes: changes.dailyAvailableMinutes,
				// undefined mantém; null limpa.
				workdayStart: changes.workdayStart,
				workdayEnd: changes.workdayEnd,
			},
			create: {
				userId,
				theme: changes.theme || "light",
				language: changes.language || "pt-BR",
				homeLayout: changes.homeLayout || "default",
				notifications: changes.notifications ?? true,
				timezone: changes.timezone || "America/Sao_Paulo",
				dailyAvailableMinutes: changes.dailyAvailableMinutes,
				workdayStart: changes.workdayStart ?? null,
				workdayEnd: changes.workdayEnd ?? null,
			},
		});
		return this.toDomain(config);
	}

	private toDomain(config: {
		id: string;
		userId: string;
		theme: string;
		language: string;
		homeLayout: string;
		notifications: boolean;
		timezone: string;
		dailyAvailableMinutes: number;
		workdayStart?: string | null;
		workdayEnd?: string | null;
		createdAt: Date;
		updatedAt: Date;
	}): UserConfig {
		return {
			id: config.id,
			userId: config.userId,
			theme: config.theme as UserConfig["theme"],
			language: config.language as UserConfig["language"],
			homeLayout: config.homeLayout as UserConfig["homeLayout"],
			notifications: config.notifications,
			timezone: config.timezone,
			dailyAvailableMinutes: config.dailyAvailableMinutes,
			workdayStart: config.workdayStart ?? null,
			workdayEnd: config.workdayEnd ?? null,
			createdAt: config.createdAt,
			updatedAt: config.updatedAt,
		};
	}
}
