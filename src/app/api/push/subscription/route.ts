import { auth } from "@/auth";
import {
	NotificationModule,
	PushNotConfiguredError,
} from "@/modules/notification";
import { z } from "zod";

export const dynamic = "force-dynamic";

const endpointSchema = z.string().url().max(2048).startsWith("https://");

const subscribeSchema = z.object({
	endpoint: endpointSchema,
	keys: z.object({
		p256dh: z.string().min(1).max(512),
		auth: z.string().min(1).max(512),
	}),
});

const unsubscribeSchema = z.object({ endpoint: endpointSchema });

/**
 * @swagger
 * /api/push/subscription:
 *   get:
 *     tags: [Notificações]
 *     summary: Chave pública VAPID para inscrever o aparelho
 *     responses:
 *       200:
 *         description: "{ publicKey }; publicKey é null se o servidor não tiver as chaves configuradas"
 *       401:
 *         description: Não autenticado
 *   post:
 *     tags: [Notificações]
 *     summary: Inscreve o aparelho para receber notificações push
 *     description: |
 *       Recebe o PushSubscription do navegador (endpoint e chaves) e envia uma notificação de
 *       confirmação. Às 8h e às 18h (São Paulo) o servidor avisa sobre tarefas atrasadas, o que
 *       vence hoje ou amanhã, recorrentes e hábitos pendentes e metas e marcos próximos.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [endpoint, keys]
 *             properties:
 *               endpoint: { type: string, format: uri }
 *               keys:
 *                 type: object
 *                 properties:
 *                   p256dh: { type: string }
 *                   auth: { type: string }
 *     responses:
 *       201:
 *         description: Inscrição gravada
 *       400:
 *         description: Inscrição inválida
 *       401:
 *         description: Não autenticado
 *       503:
 *         description: Notificações push não configuradas no servidor
 *   delete:
 *     tags: [Notificações]
 *     summary: Cancela a inscrição do aparelho
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [endpoint]
 *             properties:
 *               endpoint: { type: string, format: uri }
 *     responses:
 *       204:
 *         description: Inscrição removida
 *       400:
 *         description: Endpoint inválido
 *       401:
 *         description: Não autenticado
 *       404:
 *         description: Inscrição não encontrada para o usuário
 */
export async function GET() {
	try {
		const session = await auth();
		if (!session?.user?.id) {
			return Response.json({ error: "Não autorizado" }, { status: 401 });
		}
		return Response.json({ publicKey: NotificationModule.publicKey() });
	} catch {
		return Response.json(
			{ error: "Falha ao consultar as notificações" },
			{ status: 500 },
		);
	}
}

export async function POST(request: Request) {
	try {
		const session = await auth();
		if (!session?.user?.id) {
			return Response.json({ error: "Não autorizado" }, { status: 401 });
		}

		const subscription = subscribeSchema.parse(await request.json());
		await NotificationModule.subscribe(session.user.id, {
			...subscription,
			userAgent: request.headers.get("user-agent")?.slice(0, 300) ?? "",
		});
		return Response.json({ subscribed: true }, { status: 201 });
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
		return Response.json(
			{ error: "Falha ao ativar as notificações" },
			{ status: 500 },
		);
	}
}

export async function DELETE(request: Request) {
	try {
		const session = await auth();
		if (!session?.user?.id) {
			return Response.json({ error: "Não autorizado" }, { status: 401 });
		}

		const { endpoint } = unsubscribeSchema.parse(await request.json());
		const removed = await NotificationModule.unsubscribe(
			session.user.id,
			endpoint,
		);
		if (!removed) {
			return Response.json(
				{ error: "Inscrição não encontrada" },
				{ status: 404 },
			);
		}
		return new Response(null, { status: 204 });
	} catch (error) {
		if (error instanceof z.ZodError) {
			return Response.json({ error: error.issues }, { status: 400 });
		}
		return Response.json(
			{ error: "Falha ao desativar as notificações" },
			{ status: 500 },
		);
	}
}
