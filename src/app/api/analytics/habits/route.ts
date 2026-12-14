import { auth } from "@/auth";
import { InputSanitizer } from "@/infra/validation/input-sanitizer";
import { HabitModule } from "@/modules/habit";
import type { NextRequest } from "next/server";

/**
 * @swagger
 * /api/analytics/habits:
 *   get:
 *     tags: [Analytics]
 *     summary: Analytics de hábitos
 *     description: |
 *       Métricas de volume (dias seguidos, registros, taxa de conclusão) consideram só hábitos a
 *       adquirir. O bloco `progress` traz a tendência de cada hábito rumo ao êxito, nas duas
 *       direções, e os totais por classificação (aproximando, afastando, estável, sem dados).
 *     parameters:
 *       - in: query
 *         name: timeRange
 *         schema:
 *           type: string
 *           enum: [week, month, quarter, year]
 *           default: month
 *     responses:
 *       200:
 *         description: Analytics de hábitos
 *       401:
 *         description: Não autorizado
 */
export async function GET(request: NextRequest) {
	try {
		const session = await auth();
		if (!session?.user?.id) {
			return Response.json({ error: "Não autorizado" }, { status: 401 });
		}

		const url = new URL(request.url);
		const timeRange = url.searchParams.get("timeRange") || "month";

		const sanitizedTimeRange = InputSanitizer.sanitizeForLog(timeRange);
		const validatedTimeRange = InputSanitizer.sanitizeTimeRange(sanitizedTimeRange);

		const [analytics, progress] = await Promise.all([
			HabitModule.analytics(validatedTimeRange),
			HabitModule.progressSummary(),
		]);

		return Response.json({ ...analytics, progress });
	} catch (error) {
		console.error("Erro ao calcular analytics de hábitos:", error);
		return Response.json(
			{ error: "Erro interno do servidor" },
			{ status: 500 }
		);
	}
}
