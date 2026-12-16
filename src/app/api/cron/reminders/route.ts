import { timingSafeEqual } from "node:crypto";
import {
	NotificationModule,
	PushNotConfiguredError,
} from "@/modules/notification";
import type { NextRequest } from "next/server";
import { z } from "zod";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** morning e evening: resumo do dia; upcoming: aviso antes do horário das tarefas. */
const slotSchema = z.enum(["morning", "evening", "upcoming"]);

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
 *     summary: Envia os lembretes push (uso exclusivo dos agendadores)
 *     description: |
 *       morning e evening: chamados pelos crons da Vercel às 8h e às 18h de São Paulo.
 *       upcoming: chamado a cada 5 min pelo GitHub Actions (.github/workflows/task-reminders.yml);
 *       avisa as tarefas com horário de 10 min antes até 10 min depois, uma vez por dia e horário.
 *       Exige o cabeçalho Authorization com o CRON_SECRET; não usa a sessão do usuário.
 *     parameters:
 *       - in: query
 *         name: slot
 *         required: true
 *         schema:
 *           type: string
 *           enum: [morning, evening, upcoming]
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
		const result =
			slot === "upcoming"
				? await NotificationModule.sendTaskReminders()
				: await NotificationModule.sendDailyReminders(slot);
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
