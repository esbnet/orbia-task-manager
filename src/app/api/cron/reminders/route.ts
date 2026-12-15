import { timingSafeEqual } from "node:crypto";
import {
	NotificationModule,
	PushNotConfiguredError,
} from "@/modules/notification";
import type { NextRequest } from "next/server";
import { z } from "zod";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const slotSchema = z.enum(["morning", "evening"]);

/** A Vercel envia "Authorization: Bearer <CRON_SECRET>" nas chamadas dos crons. */
function isAuthorizedCron(request: NextRequest): boolean {
	const secret = process.env.CRON_SECRET;
	if (!secret) return false;
	const received = Buffer.from(request.headers.get("authorization") ?? "");
	const expected = Buffer.from(`Bearer ${secret}`);
	return (
		received.length === expected.length &&
		timingSafeEqual(received, expected)
	);
}

/**
 * @swagger
 * /api/cron/reminders:
 *   get:
 *     tags: [Notificações]
 *     summary: Envia os lembretes push do momento do dia (uso exclusivo do cron)
 *     description: |
 *       Chamado pelos crons da Vercel às 8h (morning) e às 18h (evening) de São Paulo.
 *       Exige o cabeçalho Authorization com o CRON_SECRET; não usa a sessão do usuário.
 *     parameters:
 *       - in: query
 *         name: slot
 *         required: true
 *         schema:
 *           type: string
 *           enum: [morning, evening]
 *     responses:
 *       200:
 *         description: "{ result }: usuários inscritos, notificados, envios, inscrições removidas e falhas"
 *       400:
 *         description: slot inválido
 *       401:
 *         description: Chamada sem o CRON_SECRET
 *       503:
 *         description: Notificações push não configuradas no servidor
 */
export async function GET(request: NextRequest) {
	if (!isAuthorizedCron(request)) {
		return Response.json({ error: "Não autorizado" }, { status: 401 });
	}

	try {
		const slot = slotSchema.parse(request.nextUrl.searchParams.get("slot"));
		const result = await NotificationModule.sendDailyReminders(slot);
		return Response.json({ result });
	} catch (error) {
		if (error instanceof z.ZodError) {
			return Response.json({ error: error.issues }, { status: 400 });
		}
		if (error instanceof PushNotConfiguredError) {
			return Response.json(
				{ error: "Notificações indisponíveis no servidor" },
				{ status: 503 },
			);
		}
		console.error("Falha ao enviar os lembretes:", error);
		return Response.json(
			{ error: "Falha ao enviar os lembretes" },
			{ status: 500 },
		);
	}
}
