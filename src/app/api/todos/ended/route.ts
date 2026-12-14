import { auth } from "@/auth";
import { TodoModule } from "@/modules/todo";

/**
 * @swagger
 * /api/todos/ended:
 *   get:
 *     tags: [Tasks]
 *     summary: Lista as tarefas com recorrência interrompida
 *     description: Tarefas com `endedAt` preenchido, da interrupção mais recente para a mais antiga.
 *     responses:
 *       200:
 *         description: Tarefas encerradas
 *       401:
 *         description: Não autorizado
 */
export async function GET() {
	try {
		const session = await auth();
		if (!session?.user?.id) {
			return Response.json({ error: "Não autorizado" }, { status: 401 });
		}

		const todos = await TodoModule.listEnded();
		return Response.json({ todos });
	} catch (error) {
		console.error("Erro ao listar tarefas encerradas:", error);
		return Response.json(
			{ error: "Erro interno do servidor" },
			{ status: 500 },
		);
	}
}
