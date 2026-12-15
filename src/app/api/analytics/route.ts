import { auth } from "@/auth";
import { AnalyticsModule } from "@/modules/analytics";
import type { NextRequest } from "next/server";
import { z } from "zod";

export const dynamic = "force-dynamic";

const rangeSchema = z.enum(["week", "month", "quarter"]).default("week");

/**
 * @swagger
 * /api/analytics:
 *   get:
 *     tags: [Analytics]
 *     summary: Analytics do período com sugestões de gestão
 *     description: |
 *       Calculado a partir do histórico real (conclusões de tarefas, registros de hábitos e
 *       metas), no calendário de São Paulo. Traz conclusões por dia, consistência, sequência,
 *       cumprimento das recorrentes (feitas ÷ previstas), pontualidade das tarefas com prazo,
 *       aderência a cada hábito, situação das metas, tempo estimado, padrões por dia e hora,
 *       desempenho por tag e sugestões de gestão ordenadas por prioridade.
 *     parameters:
 *       - in: query
 *         name: range
 *         schema:
 *           type: string
 *           enum: [week, month, quarter]
 *           default: week
 *         description: Últimos 7, 30 ou 90 dias, comparados com o período anterior de mesmo tamanho.
 *     responses:
 *       200:
 *         description: "{ analytics }"
 *       400:
 *         description: Período inválido
 *       401:
 *         description: Não autorizado
 */
export async function GET(request: NextRequest) {
	try {
		const session = await auth();
		if (!session?.user?.id) {
			return Response.json({ error: "Não autorizado" }, { status: 401 });
		}

		const range = rangeSchema.parse(
			request.nextUrl.searchParams.get("range") ?? undefined,
		);
		const analytics = await AnalyticsModule.snapshot(
			session.user.id,
			range,
		);
		return Response.json({ analytics });
	} catch (error) {
		if (error instanceof z.ZodError) {
			return Response.json(
				{ error: "Período inválido" },
				{ status: 400 },
			);
		}
		console.error("Erro ao calcular analytics:", error);
		return Response.json(
			{ error: "Erro interno do servidor" },
			{ status: 500 },
		);
	}
}
