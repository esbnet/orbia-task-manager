import { auth } from "@/auth";
import { idSchema, updateGoalSchema } from "@/infra/validation/schemas";
import { GoalModule, GoalNotFoundError } from "@/modules/goal";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { ZodError } from "zod";

export async function GET(
	_request: NextRequest,
	{ params }: { params: Promise<{ id: string }> }
) {
	const { id } = await params;

	try {
		const session = await auth();
		if (!session?.user?.id) {
			return NextResponse.json(
				{ error: "Não autorizado" },
				{ status: 401 },
			);
		}

		const goal = await GoalModule.findById(id);
		if (!goal) {
			return NextResponse.json(
				{ error: "Meta não encontrada" },
				{ status: 404 },
			);
		}

		if (goal.userId !== session.user.id) {
			return NextResponse.json(
				{ error: "Não autorizado" },
				{ status: 403 },
			);
		}

		return NextResponse.json(goal);
	} catch (error) {
		return NextResponse.json(
			{ error: "Erro interno do servidor" },
			{ status: 500 },
		);
	}
}

/**
 * @swagger
 * /api/goals/{id}:
 *   put:
 *     summary: Atualiza uma meta do usuário
 *     description: Atualiza só os campos enviados. Campos desconhecidos são ignorados.
 *     tags: [Goals]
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
 *             properties:
 *               title: { type: string, maxLength: 500 }
 *               description: { type: string, maxLength: 5000 }
 *               targetDate:
 *                 type: string
 *                 description: AAAA-MM-DD ou data-hora ISO 8601
 *               priority: { type: string, enum: [LOW, MEDIUM, HIGH, URGENT] }
 *               status: { type: string, enum: [IN_PROGRESS, COMPLETED, NOT_ACHIEVED, CANCELLED] }
 *               tags: { type: array, items: { type: string } }
 *               obstacle: { type: string, maxLength: 500, description: "Obstáculo provável (WOOP)" }
 *               actionPlan: { type: string, maxLength: 500, description: "Quando [obstáculo], eu vou [ação]" }
 *               attachedTasks:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     taskId: { type: string }
 *                     taskType: { type: string, enum: [habit, todo] }
 *     responses:
 *       200:
 *         description: Meta atualizada
 *       400:
 *         description: Corpo inválido
 *       401:
 *         description: Não autorizado
 *       404:
 *         description: Meta não encontrada
 */
export async function PUT(
	request: NextRequest,
	{ params }: { params: Promise<{ id: string }> },
) {
	try {
		const session = await auth();
		if (!session?.user?.id) {
			return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
		}

		const id = idSchema.parse((await params).id);
		const data = updateGoalSchema.parse(await request.json());
		const updatedGoal = await GoalModule.update({ id, ...data });

		return NextResponse.json(updatedGoal);
	} catch (error) {
		if (error instanceof ZodError) {
			return NextResponse.json({ error: error.issues }, { status: 400 });
		}
		if (error instanceof SyntaxError) {
			return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
		}
		if (error instanceof GoalNotFoundError) {
			return NextResponse.json({ error: "Meta não encontrada" }, { status: 404 });
		}
		console.error("Erro ao atualizar meta:", error);
		return NextResponse.json(
			{ error: "Erro interno do servidor" },
			{ status: 500 },
		);
	}
}

export async function DELETE(
	_request: NextRequest,
	{ params }: { params: Promise<{ id: string }> }
) {
	const { id } = await params;
	try {
		const session = await auth();
		if (!session?.user?.id) {
			return NextResponse.json(
				{ error: "Não autorizado" },
				{ status: 401 },
			);
		}

		const goal = await GoalModule.findById(id);
		if (!goal) {
			return NextResponse.json(
				{ error: "Meta não encontrada" },
				{ status: 404 },
			);
		}

		if (goal.userId !== session.user.id) {
			return NextResponse.json(
				{ error: "Não autorizado" },
				{ status: 403 },
			);
		}

		await GoalModule.delete(id);

		return NextResponse.json({ message: "Meta excluída com sucesso" });
	} catch (error) {
		return NextResponse.json(
			{ error: "Erro interno do servidor" },
			{ status: 500 },
		);
	}
}
