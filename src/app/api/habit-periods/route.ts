import { auth } from "@/auth";
import { InputSanitizer } from "@/infra/validation/input-sanitizer";
import { isoDateStringSchema } from "@/infra/validation/schemas";
import { HabitModule } from "@/modules/habit";
import type { NextRequest } from "next/server";
import { z } from "zod";

/**
 * @swagger
 * /api/habit-periods:
 *   get:
 *     tags: [Habits]
 *     summary: Períodos de hábitos do usuário com os registros
 *     description: |
 *       Devolve só os períodos dos hábitos do usuário logado. Com `since`, devolve apenas
 *       os registros feitos a partir desse dia (fuso de São Paulo) e os períodos que têm algum.
 *     parameters:
 *       - in: query
 *         name: since
 *         required: false
 *         schema:
 *           type: string
 *           format: date
 *         description: AAAA-MM-DD
 *     responses:
 *       200:
 *         description: "`{ habitPeriods }`"
 *       400:
 *         description: Data inválida
 *       401:
 *         description: Não autorizado
 */
export async function GET(request: NextRequest) {
	try {
		const session = await auth();
		if (!session?.user?.id) {
			return Response.json({ error: "Não autorizado" }, { status: 401 });
		}

		const sinceParam = request.nextUrl.searchParams.get("since");
		const since = sinceParam
			? new Date(
					`${isoDateStringSchema.parse(sinceParam)}T00:00:00-03:00`,
				)
			: undefined;

		const habitPeriods = await HabitModule.periodsWithEntries(
			InputSanitizer.sanitizeId(session.user.id),
			since,
		);
		return Response.json({ habitPeriods });
	} catch (error) {
		if (error instanceof z.ZodError) {
			return Response.json({ error: error.issues }, { status: 400 });
		}
		console.error("Erro ao buscar períodos de hábitos:", error);
		return Response.json(
			{ error: "Erro interno do servidor" },
			{ status: 500 },
		);
	}
}
