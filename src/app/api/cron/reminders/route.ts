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

/**
 * Remove espaços, quebras de linha e aspas em volta do segredo: valores colados
 * no painel da Vercel costumam trazê-los. Vale para os dois lados, porque o cron
 * da Vercel envia o valor bruto da variável.
 */
function normalizeSecret(value: string): string {
	return value
		.trim()
		.replace(/^(["'])([\s\S]*)\1$/, "$2")
		.trim();
}

/** A Vercel envia "Authorization: Bearer <CRON_SECRET>" nas chamadas dos crons. */
function isAuthorizedCron(request: NextRequest): boolean {
	const secret = normalizeSecret(process.env.CRON_SECRET ?? "");
	if (!secret) {
		console.warn("Cron recusado: CRON_SECRET ausente no ambiente");
		return false;
	}
	const header = request.headers.get("authorization") ?? "";
	const token = header.startsWith("Bearer ")
		? normalizeSecret(header.slice("Bearer ".length))
		: "";
	const received = Buffer.from(token);
	const expected = Buffer.from(secret);
	const authorized =
		received.length === expected.length &&
		timingSafeEqual(received, expected);
	if (!authorized) {
		// Só tamanhos: o valor do segredo nunca vai para o log.
		console.warn(
			`Cron recusado: segredo recebido com ${received.length} caracteres, esperado ${expected.length}`,
		);
	}
	return authorized;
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
