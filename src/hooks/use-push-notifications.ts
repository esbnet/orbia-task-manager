"use client";

import { playAppSound } from "@/lib/sounds";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

/**
 * Situação das notificações neste aparelho:
 * - unsupported: o navegador não tem Web Push (no iPhone, só com o app instalado na tela inicial);
 * - blocked: o usuário bloqueou as notificações do site;
 * - enabled / disabled: inscrito ou não neste aparelho.
 */
export type PushStatus =
	| "checking"
	| "unsupported"
	| "blocked"
	| "enabled"
	| "disabled";

const ENDPOINT = "/api/push/subscription";

function isPushSupported(): boolean {
	return (
		// O service worker só é registrado em produção (veja src/app/pwa-register.tsx);
		// sem ele, navigator.serviceWorker.ready nunca resolve.
		process.env.NODE_ENV === "production" &&
		typeof window !== "undefined" &&
		"serviceWorker" in navigator &&
		"PushManager" in window &&
		"Notification" in window
	);
}

/** A chave VAPID vem em base64url; o navegador pede os bytes. */
function base64UrlToBytes(value: string): Uint8Array<ArrayBuffer> {
	const padding = "=".repeat((4 - (value.length % 4)) % 4);
	const base64 = (value + padding).replace(/-/g, "+").replace(/_/g, "/");
	const raw = atob(base64);
	const bytes = new Uint8Array(new ArrayBuffer(raw.length));
	for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
	return bytes;
}

async function currentSubscription(): Promise<PushSubscription | null> {
	const registration = await navigator.serviceWorker.ready;
	return registration.pushManager.getSubscription();
}

/** Ativa e desativa as notificações push deste aparelho. */
export function usePushNotifications() {
	const [status, setStatus] = useState<PushStatus>("checking");
	const [busy, setBusy] = useState(false);

	const refresh = useCallback(async () => {
		if (!isPushSupported()) {
			setStatus("unsupported");
			return;
		}
		if (Notification.permission === "denied") {
			setStatus("blocked");
			return;
		}
		try {
			const subscription = await currentSubscription();
			setStatus(subscription ? "enabled" : "disabled");
		} catch {
			setStatus("disabled");
		}
	}, []);

	useEffect(() => {
		void refresh();
	}, [refresh]);

	const enable = useCallback(async () => {
		if (!isPushSupported()) {
			toast.error(
				"Este navegador não recebe notificações. No iPhone, instale o Orbia na tela inicial primeiro.",
			);
			return;
		}
		setBusy(true);
		try {
			const permission = await Notification.requestPermission();
			if (permission !== "granted") {
				setStatus(permission === "denied" ? "blocked" : "disabled");
				toast.error(
					"Permissão negada. Libere as notificações do site nas configurações do navegador.",
				);
				return;
			}

			const keyResponse = await fetch(ENDPOINT);
			if (!keyResponse.ok) throw new Error("Falha ao obter a chave");
			const { publicKey } = (await keyResponse.json()) as {
				publicKey: string | null;
			};
			if (!publicKey) {
				toast.error(
					"As notificações ainda não estão disponíveis no servidor.",
				);
				return;
			}

			const registration = await navigator.serviceWorker.ready;
			const subscription =
				(await registration.pushManager.getSubscription()) ??
				(await registration.pushManager.subscribe({
					userVisibleOnly: true,
					applicationServerKey: base64UrlToBytes(publicKey),
				}));

			const response = await fetch(ENDPOINT, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify(subscription.toJSON()),
			});
			if (!response.ok) {
				await subscription.unsubscribe();
				throw new Error("Falha ao gravar a inscrição");
			}

			setStatus("enabled");
			playAppSound("update");
			toast.success("Notificações ativadas neste aparelho.");
		} catch (error) {
			console.error("Falha ao ativar as notificações:", error);
			toast.error("Não foi possível ativar as notificações.");
			await refresh();
		} finally {
			setBusy(false);
		}
	}, [refresh]);

	const disable = useCallback(async () => {
		setBusy(true);
		try {
			const subscription = await currentSubscription();
			if (subscription) {
				// 404: o servidor já não tinha a inscrição; basta cancelar no navegador.
				const response = await fetch(ENDPOINT, {
					method: "DELETE",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({ endpoint: subscription.endpoint }),
				});
				if (!response.ok && response.status !== 404) {
					throw new Error("Falha ao remover a inscrição");
				}
				await subscription.unsubscribe();
			}
			setStatus("disabled");
			playAppSound("cancel");
			toast.success("Notificações desativadas neste aparelho.");
		} catch (error) {
			console.error("Falha ao desativar as notificações:", error);
			toast.error("Não foi possível desativar as notificações.");
			await refresh();
		} finally {
			setBusy(false);
		}
	}, [refresh]);

	const toggle = useCallback(
		() => (status === "enabled" ? disable() : enable()),
		[status, enable, disable],
	);

	return { status, busy, enable, disable, toggle };
}
