import { auth } from "@/auth";
import { InputSanitizer } from "@/infra/validation/input-sanitizer";
import { TodoModule } from "@/modules/todo";

/**
 * @swagger
 * /api/todos/logs/count:
 *   get:
 *     tags: [Tasks]
 *     summary: Conclusões de tarefas do usuário, no formato usado pelos contadores
 *     description: |
 *       Devolve só as conclusões das tarefas do usuário logado (tabela todo_logs),
 *       cada uma no formato de tarefa concluída, e o total em `metadata.totalCompleted`.
 *     responses:
 *       200:
 *         description: "`{ todos, metadata: { totalCompleted, source } }`"
 *       401:
 *         description: Não autorizado
 */
export async function GET() {
	try {
		const session = await auth();
		if (!session?.user?.id) {
			return Response.json({ error: "Não autorizado" }, { status: 401 });
		}

		const userId = InputSanitizer.sanitizeId(session.user.id);
		const logs = await TodoModule.logs(userId);

		const completedTodos = logs.map((log) => ({
			id: log.todoId,
			title: log.todoTitle,
			difficulty: log.difficulty,
			tags: log.tags,
			completedAt: log.completedAt,
			// Campos mantidos por compatibilidade com o formato de tarefa
			observations: "",
			tasks: [],
			startDate: log.completedAt,
			order: 0,
			lastCompletedDate: log.completedAt.toISOString().split("T")[0],
			createdAt: log.completedAt,
			userId,
		}));

		return Response.json({
			todos: completedTodos,
			metadata: {
				totalCompleted: logs.length,
				source: "logs_only",
			},
		});
	} catch (error) {
		console.error("Erro ao contar conclusões de tarefas:", error);
		return Response.json(
			{ error: "Erro interno do servidor" },
			{ status: 500 },
		);
	}
}
