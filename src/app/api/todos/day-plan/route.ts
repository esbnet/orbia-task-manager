import { auth } from "@/auth";
import { InputSanitizer } from "@/infra/validation/input-sanitizer";
import { TodoModule } from "@/modules/todo";

/**
 * @swagger
 * /api/todos/day-plan:
 *   get:
 *     tags: [Tasks]
 *     summary: Plano do dia
 *     description: |
 *       Foco do dia (até 3 tarefas), carga de hoje comparada ao tempo livre do usuário,
 *       tarefas pontuais atrasadas ou que vencem hoje e amanhã, e o foco de dias anteriores
 *       que continua pendente. A carga soma só as estimativas informadas: tarefas sem
 *       estimativa são contadas à parte.
 *     responses:
 *       200:
 *         description: "`{ plan }` com focus, slotsLeft, load, overdue, dueSoon e carryOver"
 *       401:
 *         description: Não autorizado
 */
export async function GET() {
	try {
		const session = await auth();
		if (!session?.user?.id) {
			return Response.json({ error: "Não autorizado" }, { status: 401 });
		}

		const plan = await TodoModule.dayPlan(
			InputSanitizer.sanitizeId(session.user.id),
		);
		return Response.json({ plan });
	} catch (error) {
		console.error("Erro ao montar o plano do dia:", error);
		return Response.json(
			{ error: "Erro interno do servidor" },
			{ status: 500 },
		);
	}
}
