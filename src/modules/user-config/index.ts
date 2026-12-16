import { PrismaUserConfigRepository } from "@/infra/database/prisma/prisma-user-config-repository";
import type { UserConfigRepository } from "./repository";
import type { UserConfig } from "./types";
import { getUserConfig, updateUserConfig } from "./use-cases";

export type * from "./types";
export { InvalidUserConfigError } from "./use-cases";

const repo: UserConfigRepository = new PrismaUserConfigRepository();

export const UserConfigModule = {
	/** Configuração do usuário; null se ele ainda não salvou nenhuma. */
	get(userId: string): Promise<UserConfig | null> {
		return getUserConfig(repo, userId);
	},

	/**
	 * Valida o corpo recebido e grava só os campos válidos.
	 * Lança `InvalidUserConfigError` com a mensagem para o usuário.
	 */
	update(
		userId: string,
		body: Parameters<typeof updateUserConfig>[2],
	): Promise<UserConfig> {
		return updateUserConfig(repo, userId, body);
	},
};
