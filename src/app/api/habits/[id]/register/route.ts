import { auth } from "@/auth";
import { InputSanitizer } from "@/infra/validation/input-sanitizer";
import { idSchema } from "@/infra/validation/schemas";
import { HabitModule } from "@/modules/habit";
import type { NextRequest } from "next/server";
import { z } from "zod";

const bodySchema = z.object({
	note: z.string().max(500).optional(),
});

/**
 * @swagger
 * /api/habits/{id}/register:
 *   post:
 *     tags: [Habits]
 *     summary: Registra uma execução do hábito
 *     description: Cria a entrada no período ativo e o log usado pelos analytics.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               note:
 *                 type: string
 *     responses:
 *       201:
 *         description: Execução registrada
 *       400:
 *         description: Dados inválidos
 *       401:
 *         description: Não autorizado
 *       404:
 *         description: Hábito não encontrado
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

		const { id } = await params;
		const habitId = InputSanitizer.sanitizeId(idSchema.parse(id));
		const { note } = bodySchema.parse(
			await request.json().catch(() => ({})),
		);

		const result = await HabitModule.register({
			userId: session.user.id,
			habitId,
			note: note?.trim() || undefined,
		});
		if (!result) {
			return Response.json(
				{ error: "Hábito não encontrado" },
				{ status: 404 },
			);
		}

		return Response.json(result, { status: 201 });
	} catch (error) {
		if (error instanceof z.ZodError) {
			return Response.json({ error: error.issues }, { status: 400 });
		}
		return Response.json(
			{ error: "Erro interno do servidor" },
			{ status: 500 },
		);
	}
}
