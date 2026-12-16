import { z } from "zod";

// Common schemas
export const idSchema = z.string().min(1).regex(/^[a-zA-Z0-9_-]+$/);

/** Data de calendário guardada como texto (AAAA-MM-DD), sem fuso. */
export const isoDateStringSchema = z
	.string()
	.regex(/^\d{4}-\d{2}-\d{2}$/, "Use o formato AAAA-MM-DD")
	.refine((date) => {
		const parsed = new Date(`${date}T12:00:00Z`);
		return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(date);
	}, "Data inválida");

/** Duração estimada de uma tarefa, em minutos. */
export const estimatedMinutesSchema = z.number().int().min(5).max(1440);

/** Horário planejado de uma tarefa (HH:MM, 24 h, hora de São Paulo). */
export const scheduledTimeSchema = z
	.string()
	.regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use o formato HH:MM");

// Todo schemas
export const createTodoSchema = z.object({
	userId: z.string().min(1),
	title: z.string().min(1),
	observations: z.string().optional().default(""),
	tasks: z.array(z.string()).optional().default([]),
	difficulty: z.enum(["Trivial", "Fácil", "Média", "Difícil"]).optional().default("Fácil"),
	startDate: z.coerce.date().optional(),
	recurrence: z.enum(["none", "daily", "weekly", "monthly", "custom"]).optional().default("none"),
	recurrenceInterval: z.number().optional(),
	tags: z.array(z.string()).optional().default([]),
	/** Prazo, só em tarefas pontuais. null limpa na edição. */
	dueDate: isoDateStringSchema.nullable().optional(),
	estimatedMinutes: estimatedMinutesSchema.nullable().optional(),
	/** Horário planejado. null limpa na edição. */
	scheduledTime: scheduledTimeSchema.nullable().optional(),
});

// Habit schemas
export const habitDirectionSchema = z.enum(["adquirir", "abandonar"]);

export const createHabitSchema = z.object({
	title: z.string().min(1),
	observations: z.string().optional(),
	/** Nome antigo de `observations`, aceito por compatibilidade. */
	description: z.string().optional().default(""),
	difficulty: z.enum(["Trivial", "Fácil", "Média", "Difícil"]).optional().default("Fácil"),
	priority: z.enum(["Baixa", "Média", "Alta", "Urgente"]).optional().default("Média"),
	reset: z
		.enum(["Sempre disponível", "Diariamente", "Semanalmente", "Mensalmente"])
		.optional()
		.default("Sempre disponível"),
	direction: habitDirectionSchema.optional().default("adquirir"),
	tags: z.array(z.string()).optional().default([]),
});

// Goal schemas
export const createGoalSchema = z.object({
	userId: z.string().min(1),
	title: z.string().min(1),
	description: z.string().optional().default(""),
	targetDate: z.string().datetime().optional(),
	status: z.enum(["pending", "in_progress", "completed", "cancelled"]).optional().default("pending"),
	tags: z.array(z.string()).optional().default([]),
});

// Goal milestone schemas
/** Data de calendário (AAAA-MM-DD), gravada ao meio-dia de São Paulo para não mudar de dia no UTC. */
export const calendarDateSchema = z
	.string()
	.regex(/^\d{4}-\d{2}-\d{2}$/, "Use o formato AAAA-MM-DD")
	.transform((date) => new Date(`${date}T12:00:00-03:00`))
	.refine((date) => !Number.isNaN(date.getTime()), "Data inválida");

const milestoneTitleSchema = z.string().trim().min(1, "Título é obrigatório").max(200);

export const createMilestoneSchema = z.object({
	title: milestoneTitleSchema,
	targetDate: calendarDateSchema.optional(),
});

export const updateMilestoneSchema = z
	.object({
		title: milestoneTitleSchema.optional(),
		targetDate: calendarDateSchema.optional(),
		completed: z.boolean().optional(),
	})
	.refine(
		(data) =>
			data.title !== undefined ||
			data.targetDate !== undefined ||
			data.completed !== undefined,
		"Informe ao menos um campo para atualizar",
	);

export const reorderMilestonesSchema = z.object({
	ids: z.array(idSchema).min(1),
});

/** Etapas iniciais na criação da meta. */
export const initialMilestonesSchema = z.array(createMilestoneSchema).max(50).optional();

/** Data da meta: AAAA-MM-DD (dia de São Paulo) ou instante ISO 8601, como o cliente envia um Date. */
const goalDateSchema = z.union([
	calendarDateSchema,
	z
		.string()
		.datetime({ offset: true })
		.transform((date) => new Date(date)),
]);

/** Plano de ação da meta (WOOP): textos curtos e opcionais. */
const actionPlanTextSchema = z.string().trim().max(500);

/** Plano de ação aceito na criação da meta. */
export const goalActionPlanSchema = z.object({
	obstacle: actionPlanTextSchema.optional(),
	actionPlan: actionPlanTextSchema.optional(),
});

/** Corpo do PUT /api/goals/{id}. Campos desconhecidos são descartados. */
export const updateGoalSchema = z.object({
	title: z.string().trim().min(1, "Título é obrigatório").max(500).optional(),
	description: z.string().max(5000).optional(),
	targetDate: goalDateSchema.optional(),
	priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).optional(),
	status: z.enum(["IN_PROGRESS", "COMPLETED", "NOT_ACHIEVED", "CANCELLED"]).optional(),
	tags: z.array(z.string().max(100)).max(50).optional(),
	obstacle: actionPlanTextSchema.optional(),
	actionPlan: actionPlanTextSchema.optional(),
	attachedTasks: z
		.array(
			z.object({
				taskId: idSchema,
				taskType: z.enum(["habit", "todo"]),
			}),
		)
		.max(100)
		.optional(),
});

/** Corpo do POST /api/goals/{id}/finish. */
export const finishGoalSchema = z.object({
	achieved: z.boolean(),
	note: z.string().trim().max(1000).optional(),
});
