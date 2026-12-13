import { auth } from "@/auth";
import { InputSanitizer } from "@/infra/validation/input-sanitizer";
import { isoDateStringSchema } from "@/infra/validation/schemas";
import { TodoModule } from "@/modules/todo";
import type { NextRequest } from "next/server";
import { z } from "zod";

/**
 * @swagger
 * /api/todo-logs:
 *   get:
 *     tags: [Tasks]
 *     summary: Conclusões de tarefas do usuário
 *     description: |
 *       Devolve só as conclusões das tarefas do usuário logado, das mais recentes para as mais antigas.
 *       Com `since`, devolve apenas as feitas a partir desse dia (fuso de São Paulo).
 *       Os registros são criados ao concluir a tarefa (`/api/todos/{id}/complete` e `complete-pontual`).
 *     parameters:
 *       - in: query
 *         name: since
 *         required: false
 *         schema:
 *           type: string
 *           format: date
 *         description: AAAA-MM-DD
 *     responses:
 *       200:
 *         description: "`{ todoLogs }`"
 *       400:
 *         description: Data inválida
 *       401:
 *         description: Não autorizado
 */
export async function GET(request: NextRequest) {
	try {
		const session = await auth();
		if (!session?.user?.id) {
			return Response.json({ error: "Não autorizado" }, { status: 401 });
		}

		const sinceParam = request.nextUrl.searchParams.get("since");
		const since = sinceParam
			? new Date(
					`${isoDateStringSchema.parse(sinceParam)}T00:00:00-03:00`,
				)
			: undefined;

		const todoLogs = await TodoModule.logs(
			InputSanitizer.sanitizeId(session.user.id),
			since,
		);
		return Response.json({ todoLogs });
	} catch (error) {
		if (error instanceof z.ZodError) {
			return Response.json({ error: error.issues }, { status: 400 });
		}
		console.error("Erro ao buscar conclusões de tarefas:", error);
		return Response.json(
			{ error: "Erro interno do servidor" },
			{ status: 500 },
		);
	}
}
