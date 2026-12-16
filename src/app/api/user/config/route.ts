import { GetUserConfigUseCase } from "@/application/use-cases/user-config/get-user-config/get-user-config-use-case";
import { UpdateUserConfigUseCase } from "@/application/use-cases/user-config/update-user-config/update-user-config-use-case";
import { auth } from "@/auth";
import {
	DayPlanService,
	MAX_DAILY_AVAILABLE_MINUTES,
	MIN_DAILY_AVAILABLE_MINUTES,
} from "@/domain/services/day-plan-service";
import { LOCALE_COOKIE } from "@/i18n/shared";
import { PrismaUserConfigRepository } from "@/infra/database/prisma/prisma-user-config-repository";
import { InputSanitizer } from "@/infra/validation/input-sanitizer";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

const userConfigRepository = new PrismaUserConfigRepository();
const getUserConfigUseCase = new GetUserConfigUseCase(userConfigRepository);
const updateUserConfigUseCase = new UpdateUserConfigUseCase(userConfigRepository);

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
		// Autenticação
		const session = await auth();
		if (!session?.user?.id) {
			return NextResponse.json(
				{ error: "Não autorizado" },
				{ status: 401 },
			);
		}

		// Sanitizar userId
		const sanitizedUserId = InputSanitizer.sanitizeId(session.user.id);

		// Executar use case
		const result = await getUserConfigUseCase.execute({
			userId: sanitizedUserId,
		});

		return NextResponse.json(result);
	} catch (error) {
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
 *         description: Dados inválidos
 *       500:
 *         description: Erro interno
 */
export async function PUT(request: NextRequest) {
	try {
		// Autenticação
		const session = await auth();
		if (!session?.user?.id) {
			return NextResponse.json(
				{ error: "Não autorizado" },
				{ status: 401 },
			);
		}

		// Parsing do body
		let body;
		try {
			body = await request.json();
		} catch {
			return NextResponse.json(
				{ error: "JSON inválido" },
				{ status: 400 },
			);
		}

		const {
			theme,
			language,
			homeLayout,
			notifications,
			timezone,
			dailyAvailableMinutes,
			workdayStart,
			workdayEnd,
		} = body;

		/**
		 * Validação de entrada - idiomas suportados limitados a pt-BR, en-US e es-ES
		 * para manter consistência com o sistema de i18n implementado
		 */
		const validThemes = ["light", "dark", "system"];
		const validLanguages = ["pt-BR", "en-US", "es-ES"];
		const validHomeLayouts = ["default", "openclaw"];

		if (theme && !validThemes.includes(theme)) {
			return NextResponse.json(
				{ error: "Tema inválido" },
				{ status: 400 },
			);
		}

		if (language && !validLanguages.includes(language)) {
			return NextResponse.json(
				{ error: "Idioma inválido" },
				{ status: 400 },
			);
		}

		if (homeLayout && !validHomeLayouts.includes(homeLayout)) {
			return NextResponse.json(
				{ error: "Layout da home inválido" },
				{ status: 400 },
			);
		}

		if (
			dailyAvailableMinutes !== undefined &&
			(!Number.isInteger(dailyAvailableMinutes) ||
				dailyAvailableMinutes < MIN_DAILY_AVAILABLE_MINUTES ||
				dailyAvailableMinutes > MAX_DAILY_AVAILABLE_MINUTES)
		) {
			return NextResponse.json(
				{
					error: `Tempo livre por dia deve ser um número inteiro de minutos entre ${MIN_DAILY_AVAILABLE_MINUTES} e ${MAX_DAILY_AVAILABLE_MINUTES}`,
				},
				{ status: 400 },
			);
		}

		const hasWorkday = workdayStart !== undefined || workdayEnd !== undefined;
		const workdayError = hasWorkday
			? DayPlanService.validateWorkday(workdayStart, workdayEnd)
			: null;
		if (workdayError) {
			return NextResponse.json({ error: workdayError }, { status: 400 });
		}

		// Sanitizar userId e dados de entrada
		const sanitizedUserId = InputSanitizer.sanitizeId(session.user.id);
		const sanitizedInput = {
			userId: sanitizedUserId,
			...(theme && { theme: String(theme) }),
			...(language && { language: String(language) }),
			...(homeLayout && { homeLayout: String(homeLayout) }),
			...(typeof notifications === "boolean" && { notifications }),
			...(timezone && { timezone: String(timezone) }),
			...(dailyAvailableMinutes !== undefined && { dailyAvailableMinutes }),
			...(hasWorkday && {
				workdayStart: workdayStart as string | null,
				workdayEnd: workdayEnd as string | null,
			}),
		};

		// Executar use case
		const result = await updateUserConfigUseCase.execute(sanitizedInput);

		const res = NextResponse.json(result);
		// Se o idioma foi enviado e é válido, persistir no cookie de locale
		if (language && validLanguages.includes(language)) {
			res.cookies.set(LOCALE_COOKIE, language, { path: "/", sameSite: "lax" });
		}
		return res;
	} catch (error) {
		return NextResponse.json(
			{ error: "Erro interno do servidor" },
			{ status: 500 },
		);
	}
}