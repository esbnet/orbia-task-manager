import { auth } from "@/auth";
import { InputSanitizer } from "@/infra/validation/input-sanitizer";
import { idSchema } from "@/infra/validation/schemas";
import {
	DayFocusFullError,
	TodoModule,
	TodoNotFoundError,
	TodoNotPendingError,
} from "@/modules/todo";
import type { NextRequest } from "next/server";
import { z } from "zod";

type RouteContext = { params: Promise<{ id: string }> };

/**
 * @swagger
 * /api/todos/{id}/focus:
 *   post:
 *     tags: [Tasks]
 *     summary: Põe a tarefa no foco de hoje
 *     description: |
 *       O foco do dia aceita no máximo 3 tarefas, ativas e pendentes hoje.
 *       Uma tarefa em foco num dia anterior passa para hoje. Repetir numa tarefa já em foco não muda nada.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Tarefa em foco (`todo.focusDate` = hoje)
 *       400:
 *         description: Id inválido ou tarefa não pendente hoje
 *       401:
 *         description: Não autorizado
 *       404:
 *         description: Tarefa não encontrada
 *       409:
 *         description: O foco do dia já tem 3 tarefas
 *   delete:
 *     tags: [Tasks]
 *     summary: Tira a tarefa do foco
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Tarefa fora do foco
 *       400:
 *         description: Id inválido
 *       401:
 *         description: Não autorizado
 *       404:
 *         description: Tarefa não encontrada
 */
export async function POST(_request: NextRequest, { params }: RouteContext) {
	return handle(params, (id) => TodoModule.focus(id), "pôr tarefa no foco");
}

export async function DELETE(_request: NextRequest, { params }: RouteContext) {
	return handle(
		params,
		(id) => TodoModule.unfocus(id),
		"tirar tarefa do foco",
	);
}

async function handle(
	params: RouteContext["params"],
	action: (id: string) => Promise<unknown>,
	description: string,
) {
	try {
		const session = await auth();
		if (!session?.user?.id) {
			return Response.json({ error: "Não autorizado" }, { status: 401 });
		}

		const { id } = await params;
		const todo = await action(
			InputSanitizer.sanitizeId(idSchema.parse(id)),
		);
		return Response.json({ todo });
	} catch (error) {
		if (error instanceof z.ZodError) {
			return Response.json({ error: error.issues }, { status: 400 });
		}
		if (error instanceof TodoNotPendingError) {
			return Response.json({ error: error.message }, { status: 400 });
		}
		if (error instanceof DayFocusFullError) {
			return Response.json({ error: error.message }, { status: 409 });
		}
		if (error instanceof TodoNotFoundError) {
			return Response.json(
				{ error: "Tarefa não encontrada" },
				{ status: 404 },
			);
		}
		console.error(`Erro ao ${description}:`, error);
		return Response.json(
			{ error: "Erro interno do servidor" },
			{ status: 500 },
		);
	}
}
