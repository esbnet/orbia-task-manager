import { auth } from "@/auth";
import { InputSanitizer } from "@/infra/validation/input-sanitizer";
import { idSchema, updateMilestoneSchema } from "@/infra/validation/schemas";
import {
	GoalMilestoneNotFoundError,
	GoalModule,
	GoalNotFoundError,
} from "@/modules/goal";
import type { NextRequest } from "next/server";
import { z } from "zod";

type Params = { params: Promise<{ id: string; milestoneId: string }> };

/**
 * @swagger
 * /api/goals/{id}/milestones/{milestoneId}:
 *   patch:
 *     tags: [Goals]
 *     summary: Edita uma etapa ou marca/desmarca como concluída
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: milestoneId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               title:
 *                 type: string
 *               targetDate:
 *                 type: string
 *                 format: date
 *               completed:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Etapa atualizada
 *       400:
 *         description: Dados inválidos
 *       401:
 *         description: Não autorizado
 *       404:
 *         description: Meta ou etapa não encontrada
 *   delete:
 *     tags: [Goals]
 *     summary: Exclui uma etapa
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: milestoneId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       204:
 *         description: Etapa excluída
 *       401:
 *         description: Não autorizado
 *       404:
 *         description: Meta ou etapa não encontrada
 */
export async function PATCH(request: NextRequest, { params }: Params) {
	try {
		const session = await auth();
		if (!session?.user?.id) {
			return Response.json({ error: "Não autorizado" }, { status: 401 });
		}

		const { id, milestoneId } = await params;
		const goalId = InputSanitizer.sanitizeId(idSchema.parse(id));
		const sanitizedMilestoneId = InputSanitizer.sanitizeId(
			idSchema.parse(milestoneId),
		);
		const data = updateMilestoneSchema.parse(await request.json());

		const milestone = await GoalModule.updateMilestone({
			goalId,
			milestoneId: sanitizedMilestoneId,
			...data,
		});
		return Response.json({ milestone });
	} catch (error) {
		return handleError(error, "Erro ao atualizar etapa da meta:");
	}
}

export async function DELETE(_request: NextRequest, { params }: Params) {
	try {
		const session = await auth();
		if (!session?.user?.id) {
			return Response.json({ error: "Não autorizado" }, { status: 401 });
		}

		const { id, milestoneId } = await params;
		const goalId = InputSanitizer.sanitizeId(idSchema.parse(id));
		const sanitizedMilestoneId = InputSanitizer.sanitizeId(
			idSchema.parse(milestoneId),
		);

		await GoalModule.deleteMilestone(goalId, sanitizedMilestoneId);
		return new Response(null, { status: 204 });
	} catch (error) {
		return handleError(error, "Erro ao excluir etapa da meta:");
	}
}

function handleError(error: unknown, logMessage: string) {
	if (error instanceof z.ZodError) {
		return Response.json({ error: error.issues }, { status: 400 });
	}
	if (error instanceof SyntaxError) {
		return Response.json({ error: "JSON inválido" }, { status: 400 });
	}
	if (error instanceof GoalNotFoundError) {
		return Response.json({ error: "Meta não encontrada" }, { status: 404 });
	}
	if (error instanceof GoalMilestoneNotFoundError) {
		return Response.json(
			{ error: "Etapa não encontrada" },
			{ status: 404 },
		);
	}
	console.error(logMessage, error);
	return Response.json(
		{ error: "Erro interno do servidor" },
		{ status: 500 },
	);
}
