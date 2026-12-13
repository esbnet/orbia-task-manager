import { auth } from "@/auth";
import { InputSanitizer } from "@/infra/validation/input-sanitizer";
import { idSchema, reorderMilestonesSchema } from "@/infra/validation/schemas";
import {
	GoalModule,
	GoalNotFoundError,
	InvalidMilestoneOrderError,
} from "@/modules/goal";
import type { NextRequest } from "next/server";
import { z } from "zod";

/**
 * @swagger
 * /api/goals/{id}/milestones/reorder:
 *   patch:
 *     tags: [Goals]
 *     summary: Reordena as etapas de uma meta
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
 *             required: [ids]
 *             properties:
 *               ids:
 *                 type: array
 *                 description: Todos os ids das etapas da meta, na nova ordem.
 *                 items:
 *                   type: string
 *     responses:
 *       204:
 *         description: Etapas reordenadas
 *       400:
 *         description: Lista não corresponde às etapas da meta
 *       401:
 *         description: Não autorizado
 *       404:
 *         description: Meta não encontrada
 */
export async function PATCH(
	request: NextRequest,
	{ params }: { params: Promise<{ id: string }> },
) {
	try {
		const session = await auth();
		if (!session?.user?.id) {
			return Response.json({ error: "Não autorizado" }, { status: 401 });
		}

		const { id } = await params;
		const goalId = InputSanitizer.sanitizeId(idSchema.parse(id));
		const { ids } = reorderMilestonesSchema.parse(await request.json());

		await GoalModule.reorderMilestones(
			goalId,
			ids.map((milestoneId) => InputSanitizer.sanitizeId(milestoneId)),
		);
		return new Response(null, { status: 204 });
	} catch (error) {
		if (error instanceof z.ZodError) {
			return Response.json({ error: error.issues }, { status: 400 });
		}
		if (error instanceof SyntaxError) {
			return Response.json({ error: "JSON inválido" }, { status: 400 });
		}
		if (error instanceof InvalidMilestoneOrderError) {
			return Response.json({ error: error.message }, { status: 400 });
		}
		if (error instanceof GoalNotFoundError) {
			return Response.json(
				{ error: "Meta não encontrada" },
				{ status: 404 },
			);
		}
		console.error("Erro ao reordenar etapas da meta:", error);
		return Response.json(
			{ error: "Erro interno do servidor" },
			{ status: 500 },
		);
	}
}
