import type { PushSender } from "@/modules/notification/repository";
import type { StoredPushSubscription } from "@/modules/notification/types";
import { WebPushError, sendNotification } from "web-push";

/** Tempo que o serviço de push guarda a notificação se o aparelho estiver offline. */
const TTL_SECONDS = 6 * 60 * 60;

/**
 * Envio por Web Push com chaves VAPID.
 * Variáveis: VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY e VAPID_SUBJECT (URL do site ou mailto:).
 */
export class WebPushSender implements PushSender {
	isConfigured(): boolean {
		return Boolean(
			process.env.VAPID_PUBLIC_KEY &&
				process.env.VAPID_PRIVATE_KEY &&
				process.env.VAPID_SUBJECT,
		);
	}

	publicKey(): string | null {
		return process.env.VAPID_PUBLIC_KEY ?? null;
	}

	async send(
		subscription: StoredPushSubscription,
		payload: string,
	): Promise<"sent" | "gone"> {
		try {
			await sendNotification(
				{
					endpoint: subscription.endpoint,
					keys: {
						p256dh: subscription.p256dh,
						auth: subscription.auth,
					},
				},
				payload,
				{
					TTL: TTL_SECONDS,
					urgency: "normal",
					vapidDetails: {
						subject: process.env.VAPID_SUBJECT as string,
						publicKey: process.env.VAPID_PUBLIC_KEY as string,
						privateKey: process.env.VAPID_PRIVATE_KEY as string,
					},
				},
			);
			return "sent";
		} catch (error) {
			// 404 e 410: a inscrição não existe mais (permissão revogada, app desinstalado).
			if (
				error instanceof WebPushError &&
				(error.statusCode === 404 || error.statusCode === 410)
			) {
				return "gone";
			}
			throw error;
		}
	}
}
