import { auth } from "@/auth";
import { InputSanitizer } from "@/infra/validation/input-sanitizer";
import { createMilestoneSchema, idSchema } from "@/infra/validation/schemas";
import { GoalModule, GoalNotFoundError } from "@/modules/goal";
import type { NextRequest } from "next/server";
import { z } from "zod";

type Params = { params: Promise<{ id: string }> };

/**
 * @swagger
 * /api/goals/{id}/milestones:
 *   get:
 *     tags: [Goals]
 *     summary: Lista as etapas de uma meta, em ordem
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Etapas da meta
 *       401:
 *         description: Não autorizado
 *       404:
 *         description: Meta não encontrada
 *   post:
 *     tags: [Goals]
 *     summary: Cria uma etapa no fim da lista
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
 *             required: [title]
 *             properties:
 *               title:
 *                 type: string
 *               targetDate:
 *                 type: string
 *                 format: date
 *                 description: AAAA-MM-DD. Sem data, usa a data-alvo da meta.
 *     responses:
 *       201:
 *         description: Etapa criada
 *       400:
 *         description: Dados inválidos
 *       401:
 *         description: Não autorizado
 *       404:
 *         description: Meta não encontrada
 */
export async function GET(_request: NextRequest, { params }: Params) {
	try {
		const session = await auth();
		if (!session?.user?.id) {
			return Response.json({ error: "Não autorizado" }, { status: 401 });
		}

		const { id } = await params;
		const goalId = InputSanitizer.sanitizeId(idSchema.parse(id));

		const milestones = await GoalModule.listMilestones(goalId);
		return Response.json({ milestones });
	} catch (error) {
		return handleError(error, "Erro ao listar etapas da meta:");
	}
}

export async function POST(request: NextRequest, { params }: Params) {
	try {
		const session = await auth();
		if (!session?.user?.id) {
			return Response.json({ error: "Não autorizado" }, { status: 401 });
		}

		const { id } = await params;
		const goalId = InputSanitizer.sanitizeId(idSchema.parse(id));
		const data = createMilestoneSchema.parse(await request.json());

		const milestone = await GoalModule.createMilestone({ goalId, ...data });
		return Response.json({ milestone }, { status: 201 });
	} catch (error) {
		return handleError(error, "Erro ao criar etapa da meta:");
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
	console.error(logMessage, error);
	return Response.json(
		{ error: "Erro interno do servidor" },
		{ status: 500 },
	);
}
