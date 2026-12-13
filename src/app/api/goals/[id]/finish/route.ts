import { auth } from "@/auth";
import { InputSanitizer } from "@/infra/validation/input-sanitizer";
import { finishGoalSchema, idSchema } from "@/infra/validation/schemas";
import {
	GoalAlreadyFinishedError,
	GoalModule,
	GoalNotFoundError,
} from "@/modules/goal";
import type { NextRequest } from "next/server";
import { z } from "zod";

/**
 * @swagger
 * /api/goals/{id}/finish:
 *   post:
 *     tags: [Goals]
 *     summary: Encerra uma meta em andamento
 *     description: |
 *       Registra o encerramento: `achieved: true` conclui a meta (COMPLETED);
 *       `false` a encerra como não alcançada (NOT_ACHIEVED). Grava a data de encerramento
 *       (`finishedAt`) e o comentário opcional (`closingNote`).
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [achieved]
 *             properties:
 *               achieved: { type: boolean }
 *               note: { type: string, maxLength: 1000, description: "O que aprendi / o que faltou" }
 *     responses:
 *       200:
 *         description: "`{ goal }` encerrada"
 *       400:
 *         description: Corpo inválido
 *       401:
 *         description: Não autorizado
 *       404:
 *         description: Meta não encontrada
 *       409:
 *         description: A meta já foi encerrada
 */
export async function POST(
	request: NextRequest,
	{ params }: { params: Promise<{ id: string }> },
) {
	try {
		const session = await auth();
		if (!session?.user?.id) {
			return Response.json({ error: "Não autorizado" }, { status: 401 });
		}

		const id = InputSanitizer.sanitizeId(idSchema.parse((await params).id));
		const { achieved, note } = finishGoalSchema.parse(await request.json());

		const goal = await GoalModule.finish({ id, achieved, note });
		return Response.json({ goal });
	} catch (error) {
		if (error instanceof z.ZodError) {
			return Response.json({ error: error.issues }, { status: 400 });
		}
		if (error instanceof SyntaxError) {
			return Response.json({ error: "JSON inválido" }, { status: 400 });
		}
		if (error instanceof GoalNotFoundError) {
			return Response.json(
				{ error: "Meta não encontrada" },
				{ status: 404 },
			);
		}
		if (error instanceof GoalAlreadyFinishedError) {
			return Response.json({ error: error.message }, { status: 409 });
		}
		console.error("Erro ao encerrar meta:", error);
		return Response.json(
			{ error: "Erro interno do servidor" },
			{ status: 500 },
		);
	}
}
