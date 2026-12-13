import { auth } from "@/auth";
import { InputSanitizer } from "@/infra/validation/input-sanitizer";
import { idSchema } from "@/infra/validation/schemas";
import {
	TodoModule,
	TodoNotFoundError,
	TodoNotRecurringError,
} from "@/modules/todo";
import type { NextRequest } from "next/server";
import { z } from "zod";

/**
 * @swagger
 * /api/todos/{id}/end-recurrence:
 *   post:
 *     tags: [Tasks]
 *     summary: Interrompe a recorrência de uma tarefa
 *     description: |
 *       A tarefa deixa de se repetir e sai das listas imediatamente, sem contar como concluída.
 *       Nada é apagado: os logs de conclusões anteriores continuam no histórico.
 *       Chamar de novo numa tarefa já encerrada não muda nada.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Tarefa encerrada (`todo.endedAt` preenchido)
 *       400:
 *         description: Id inválido ou tarefa não recorrente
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

		const todo = await TodoModule.endRecurrence(todoId);
		return Response.json({ todo });
	} catch (error) {
		if (error instanceof z.ZodError) {
			return Response.json({ error: error.issues }, { status: 400 });
		}
		if (error instanceof TodoNotRecurringError) {
			return Response.json(
				{ error: "Só é possível interromper tarefas recorrentes" },
				{ status: 400 },
			);
		}
		if (error instanceof TodoNotFoundError) {
			return Response.json(
				{ error: "Tarefa não encontrada" },
				{ status: 404 },
			);
		}
		console.error("Erro ao interromper recorrência da tarefa:", error);
		return Response.json(
			{ error: "Erro interno do servidor" },
			{ status: 500 },
		);
	}
}
