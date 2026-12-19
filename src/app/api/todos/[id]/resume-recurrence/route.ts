import { auth } from "@/auth";
import { InputSanitizer } from "@/infra/validation/input-sanitizer";
import { idSchema } from "@/infra/validation/schemas";
import { TodoModule, TodoNotFoundError } from "@/modules/todo";
import type { NextRequest } from "next/server";
import { z } from "zod";

/**
 * @swagger
 * /api/todos/{id}/resume-recurrence:
 *   post:
 *     tags: [Tasks]
 *     summary: Desfaz a interrupção da recorrência de uma tarefa
 *     description: |
 *       A tarefa volta às listas com a mesma recorrência e o mesmo histórico (`endedAt` vira nulo).
 *       A interrupção fica registrada em `pauses`: as ocorrências que caíram nela não contam
 *       como atraso nem como previstas no Analytics.
 *       Chamar numa tarefa que não está encerrada não muda nada.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Tarefa retomada
 *       400:
 *         description: Id inválido
 *       401:
 *         description: Não autorizado
 *       404:
 *         description: Tarefa não encontrada
 */
export async function POST(
	_request: NextRequest,
	{ params }: { params: Promise<{ id: string }> },
) {
	try {
		const session = await auth();
		if (!session?.user?.id) {
			return Response.json({ error: "Não autorizado" }, { status: 401 });
		}

		const { id } = await params;
		const todoId = InputSanitizer.sanitizeId(idSchema.parse(id));

		const todo = await TodoModule.resumeRecurrence(todoId);
		return Response.json({ todo });
	} catch (error) {
		if (error instanceof z.ZodError) {
			return Response.json({ error: error.issues }, { status: 400 });
		}
		if (error instanceof TodoNotFoundError) {
			return Response.json(
				{ error: "Tarefa não encontrada" },
				{ status: 404 },
			);
		}
		console.error("Erro ao retomar recorrência da tarefa:", error);
		return Response.json(
			{ error: "Erro interno do servidor" },
			{ status: 500 },
		);
	}
}
