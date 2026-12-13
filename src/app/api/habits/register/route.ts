import { auth } from "@/auth";
import { idSchema } from "@/infra/validation/schemas";
import { HabitModule } from "@/modules/habit";
import type { NextRequest } from "next/server";
import { z } from "zod";

const registerSchema = z.object({
	habitId: idSchema,
	note: z.string().max(500).optional(),
});

/**
 * @swagger
 * /api/habits/register:
 *   post:
 *     tags: [Habits]
 *     summary: Registra uma execução do hábito (equivalente a POST /api/habits/{id}/register)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               habitId:
 *                 type: string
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
export async function POST(request: NextRequest) {
	try {
		const session = await auth();
		if (!session?.user?.id) {
			return Response.json({ error: "Não autorizado" }, { status: 401 });
		}

		const { habitId, note } = registerSchema.parse(await request.json());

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
