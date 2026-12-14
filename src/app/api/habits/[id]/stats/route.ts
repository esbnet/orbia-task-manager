import { auth } from "@/auth";
import { InputSanitizer } from "@/infra/validation/input-sanitizer";
import { idSchema } from "@/infra/validation/schemas";
import { HabitModule } from "@/modules/habit";
import type { NextRequest } from "next/server";
import { z } from "zod";

/**
 * @swagger
 * /api/habits/{id}/stats:
 *   get:
 *     tags: [Habits]
 *     summary: Estatísticas de um hábito, incluindo a tendência rumo ao êxito
 *     description: |
 *       `progress.trend` compara a janela atual com a anterior (7 dias, 4 semanas ou ~3 meses,
 *       conforme a frequência). Para hábitos a adquirir, mais registros aproximam do êxito;
 *       para hábitos a abandonar, menos registros aproximam. `progress.cleanDays` traz os dias
 *       sem ocorrência dos hábitos a abandonar.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Estatísticas do hábito
 *       400:
 *         description: Id inválido
 *       401:
 *         description: Não autorizado
 *       404:
 *         description: Hábito não encontrado
 */
export async function GET(
	_request: NextRequest,
	{ params }: { params: Promise<{ id: string }> }
) {
	try {
		const session = await auth();
		if (!session?.user?.id) {
			return Response.json({ error: "Não autorizado" }, { status: 401 });
		}

		const { id } = await params;
		const habitId = InputSanitizer.sanitizeId(idSchema.parse(id));

		// findById filtra pelo usuário da sessão: hábito de outro usuário não é encontrado.
		const habit = await HabitModule.findById(habitId);
		if (!habit) {
			return Response.json({ error: "Hábito não encontrado" }, { status: 404 });
		}

		const result = await HabitModule.stats(habitId);
		return Response.json(result);
	} catch (error) {
		if (error instanceof z.ZodError) {
			return Response.json({ error: error.issues }, { status: 400 });
		}
		console.error("Erro ao calcular estatísticas do hábito:", error);
		return Response.json({ error: "Erro interno do servidor" }, { status: 500 });
	}
}
