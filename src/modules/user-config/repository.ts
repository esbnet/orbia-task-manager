import type { UserConfig, UserConfigChanges } from "./types";

export interface UserConfigRepository {
	findByUserId(userId: string): Promise<UserConfig | null>;
	/** Grava as mudanças; cria a configuração com os padrões se ainda não existir. */
	upsert(userId: string, changes: UserConfigChanges): Promise<UserConfig>;
}
