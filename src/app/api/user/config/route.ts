import { auth } from "@/auth";
import { LOCALE_COOKIE } from "@/i18n/shared";
import { InputSanitizer } from "@/infra/validation/input-sanitizer";
import {
	InvalidUserConfigError,
	UserConfigModule,
} from "@/modules/user-config";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

/**
 * @swagger
 * /api/user/config:
 *   get:
 *     tags: [User Config]
 *     summary: Obtém as configurações do usuário
 *     responses:
 *       200:
 *         description: Configurações do usuário
 *       401:
 *         description: Não autorizado
 *       500:
 *         description: Erro interno
 */
export async function GET() {
	try {
		const session = await auth();
		if (!session?.user?.id) {
			return NextResponse.json(
				{ error: "Não autorizado" },
				{ status: 401 },
			);
		}

		const config = await UserConfigModule.get(
			InputSanitizer.sanitizeId(session.user.id),
		);
		return NextResponse.json({ config });
	} catch {
		return NextResponse.json(
			{ error: "Erro interno do servidor" },
			{ status: 500 },
		);
	}
}

/**
 * @swagger
 * /api/user/config:
 *   put:
 *     tags: [User Config]
 *     summary: Atualiza as configurações do usuário
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               theme:
 *                 type: string
 *                 enum: [light, dark, system]
 *               language:
 *                 type: string
 *                 enum: ["pt-BR", "en-US", "es-ES"]
 *               homeLayout:
 *                 type: string
 *                 enum: [default, openclaw]
 *               notifications:
 *                 type: boolean
 *               timezone:
 *                 type: string
 *               dailyAvailableMinutes:
 *                 type: integer
 *                 minimum: 30
 *                 maximum: 960
 *                 description: Tempo livre por dia para tarefas, em minutos (plano do dia)
 *               workdayStart:
 *                 type: string
 *                 nullable: true
 *                 description: Início da janela do dia (HH:MM, São Paulo). Enviar junto com workdayEnd; os dois null tiram a janela.
 *               workdayEnd:
 *                 type: string
 *                 nullable: true
 *                 description: Fim da janela do dia (HH:MM), ao menos 30 min depois do início.
 *     responses:
 *       200:
 *         description: Configurações atualizadas
 *       401:
 *         description: Não autorizado
 *       400:
 *         description: Dados inválidos, JSON inválido ou corpo que não é objeto
 *       500:
 *         description: Erro interno
 */
export async function PUT(request: NextRequest) {
	try {
		const session = await auth();
		if (!session?.user?.id) {
			return NextResponse.json(
				{ error: "Não autorizado" },
				{ status: 401 },
			);
		}

		let body: unknown;
		try {
			body = await request.json();
		} catch {
			return NextResponse.json(
				{ error: "JSON inválido" },
				{ status: 400 },
			);
		}

		const config = await UserConfigModule.update(
			InputSanitizer.sanitizeId(session.user.id),
			body,
		);

		const res = NextResponse.json({ config });
		// O módulo já validou o corpo e o idioma: persiste o idioma no cookie de locale.
		if ((body as { language?: unknown }).language) {
			res.cookies.set(LOCALE_COOKIE, config.language, {
				path: "/",
				sameSite: "lax",
			});
		}
		return res;
	} catch (error) {
		if (error instanceof InvalidUserConfigError) {
			return NextResponse.json({ error: error.message }, { status: 400 });
		}
		return NextResponse.json(
			{ error: "Erro interno do servidor" },
			{ status: 500 },
		);
	}
}
