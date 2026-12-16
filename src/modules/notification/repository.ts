import type {
	PushSubscriptionInput,
	ReminderDeadline,
	ReminderHabit,
	ReminderTodo,
	StoredPushSubscription,
} from "./types";

export interface PushSubscriptionRepository {
	/** Grava a inscrição do aparelho; se o endpoint já existia, passa a ser deste usuário. */
	save(
		userId: string,
		input: PushSubscriptionInput,
	): Promise<StoredPushSubscription>;
	/** Remove a inscrição do usuário com este endpoint. Devolve false se não existir. */
	remove(userId: string, endpoint: string): Promise<boolean>;
	/** Remove uma inscrição que o serviço de push informou como expirada. */
	removeExpired(id: string): Promise<void>;
	markSent(ids: string[], at: Date): Promise<void>;
	listByUser(userId: string): Promise<StoredPushSubscription[]>;
	/** Usuários com ao menos um aparelho inscrito. */
	subscribedUserIds(): Promise<string[]>;
}

export interface ReminderDataRepository {
	todos(userId: string): Promise<ReminderTodo[]>;
	/** Hábitos com a marcação de registro desde o início de hoje. */
	habits(userId: string, startOfToday: Date): Promise<ReminderHabit[]>;
	/** Metas em andamento e seus marcos não concluídos. */
	deadlines(userId: string): Promise<ReminderDeadline[]>;
	/**
	 * Reserva o lembrete antes do horário: grava `key` na tarefa do usuário se ela ainda
	 * não tiver essa chave. Devolve false quando outra execução já reservou o mesmo aviso.
	 */
	claimTaskReminder(
		userId: string,
		todoId: string,
		key: string,
	): Promise<boolean>;
}

/** Envio de uma notificação para um aparelho. */
export interface PushSender {
	isConfigured(): boolean;
	publicKey(): string | null;
	/** "gone" quando a inscrição expirou ou foi revogada e deve ser apagada. */
	send(
		subscription: StoredPushSubscription,
		payload: string,
	): Promise<"sent" | "gone">;
}
