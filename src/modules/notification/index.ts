import {
	PrismaPushSubscriptionRepository,
	PrismaReminderDataRepository,
} from "@/infra/database/prisma/prisma-push-subscription-repository";
import { WebPushSender } from "@/infra/push/web-push-sender";
import {
	getDateInSaoPaulo,
	getNowMinutesInSaoPaulo,
	getStartOfTodayInSaoPaulo,
} from "@/lib/date-utils";
import type {
	PushSender,
	PushSubscriptionRepository,
	ReminderDataRepository,
} from "./repository";
import type {
	PushSubscriptionInput,
	ReminderPayload,
	ReminderRunResult,
	ReminderSlot,
	StoredPushSubscription,
} from "./types";
import {
	buildReminder,
	buildTaskReminder,
	selectTaskReminders,
} from "./use-cases";

export type * from "./types";

const subscriptions: PushSubscriptionRepository =
	new PrismaPushSubscriptionRepository();
const reminderData: ReminderDataRepository = new PrismaReminderDataRepository();
const sender: PushSender = new WebPushSender();

/** Erro de configuração: faltam as chaves VAPID no ambiente. */
export class PushNotConfiguredError extends Error {
	constructor() {
		super("Notificações push não configuradas");
		this.name = "PushNotConfiguredError";
	}
}

interface DeliveryResult {
	sent: number;
	removed: number;
	failed: number;
}

async function deliver(
	targets: StoredPushSubscription[],
	payload: ReminderPayload,
): Promise<DeliveryResult> {
	const body = JSON.stringify(payload);
	const result: DeliveryResult = { sent: 0, removed: 0, failed: 0 };
	const sentIds: string[] = [];

	await Promise.all(
		targets.map(async (subscription) => {
			try {
				const status = await sender.send(subscription, body);
				if (status === "gone") {
					await subscriptions.removeExpired(subscription.id);
					result.removed += 1;
					return;
				}
				sentIds.push(subscription.id);
				result.sent += 1;
			} catch (error) {
				console.error("Falha ao enviar notificação push:", error);
				result.failed += 1;
			}
		}),
	);

	await subscriptions.markSent(sentIds, new Date());
	return result;
}

export const NotificationModule = {
	/** Chave pública VAPID usada pelo navegador para se inscrever. */
	publicKey(): string | null {
		return sender.isConfigured() ? sender.publicKey() : null;
	},

	/** Inscreve o aparelho e envia uma notificação de confirmação. */
	async subscribe(
		userId: string,
		input: PushSubscriptionInput,
	): Promise<void> {
		if (!sender.isConfigured()) throw new PushNotConfiguredError();
		const saved = await subscriptions.save(userId, input);
		await deliver([saved], {
			title: "Notificações ativadas",
			body: "Você vai receber às 8h e às 18h o que está atrasado, o que vence e o que falta no dia, e um aviso perto do horário das tarefas com hora marcada.",
			url: "/tasks",
			tag: "orbia-welcome",
		});
	},

	/** Cancela a inscrição do aparelho. Devolve false se ela não for do usuário. */
	async unsubscribe(userId: string, endpoint: string): Promise<boolean> {
		return subscriptions.remove(userId, endpoint);
	},

	/** Monta e envia o lembrete do momento do dia para todos os usuários inscritos. */
	async sendDailyReminders(
		slot: ReminderSlot,
		now: Date = new Date(),
	): Promise<ReminderRunResult> {
		if (!sender.isConfigured()) throw new PushNotConfiguredError();

		const today = getDateInSaoPaulo(now);
		const startOfToday = getStartOfTodayInSaoPaulo(now);
		const userIds = await subscriptions.subscribedUserIds();
		const result: ReminderRunResult = {
			users: userIds.length,
			notified: 0,
			sent: 0,
			removed: 0,
			failed: 0,
		};

		for (const userId of userIds) {
			try {
				const [todos, habits, deadlines, targets] = await Promise.all([
					reminderData.todos(userId),
					reminderData.habits(userId, startOfToday),
					reminderData.deadlines(userId),
					subscriptions.listByUser(userId),
				]);
				const payload = buildReminder({
					slot,
					today,
					todos,
					habits,
					deadlines,
				});
				if (!payload || targets.length === 0) continue;

				const delivery = await deliver(targets, payload);
				if (delivery.sent > 0) result.notified += 1;
				result.sent += delivery.sent;
				result.removed += delivery.removed;
				result.failed += delivery.failed;
			} catch (error) {
				console.error(
					"Falha ao montar o lembrete de um usuário:",
					error,
				);
				result.failed += 1;
			}
		}

		return result;
	},

	/**
	 * Avisa as tarefas com horário que começam nos próximos minutos.
	 * Cada aviso é reservado antes do envio, então sai no máximo uma vez por dia e horário,
	 * mesmo com execuções atrasadas ou sobrepostas.
	 */
	async sendTaskReminders(now: Date = new Date()): Promise<ReminderRunResult> {
		if (!sender.isConfigured()) throw new PushNotConfiguredError();

		const today = getDateInSaoPaulo(now);
		const nowMinutes = getNowMinutesInSaoPaulo(now);
		const userIds = await subscriptions.subscribedUserIds();
		const result: ReminderRunResult = {
			users: userIds.length,
			notified: 0,
			sent: 0,
			removed: 0,
			failed: 0,
		};

		for (const userId of userIds) {
			try {
				const todos = await reminderData.todos(userId);
				const candidates = selectTaskReminders({
					today,
					nowMinutes,
					todos,
				});
				if (candidates.length === 0) continue;

				const targets = await subscriptions.listByUser(userId);
				if (targets.length === 0) continue;

				const claimed = [];
				for (const item of candidates) {
					if (
						await reminderData.claimTaskReminder(
							userId,
							item.id,
							item.key,
						)
					)
						claimed.push(item);
				}
				const payload = buildTaskReminder(claimed, nowMinutes, today);
				if (!payload) continue;

				const delivery = await deliver(targets, payload);
				if (delivery.sent > 0) result.notified += 1;
				result.sent += delivery.sent;
				result.removed += delivery.removed;
				result.failed += delivery.failed;
			} catch (error) {
				console.error(
					"Falha ao montar o aviso de horário de um usuário:",
					error,
				);
				result.failed += 1;
			}
		}

		return result;
	},
};
