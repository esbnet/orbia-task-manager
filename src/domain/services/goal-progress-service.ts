import { getDateInSaoPaulo } from "@/lib/date-utils";

/**
 * Ritmo da meta em relação ao plano do próprio usuário (as datas das etapas).
 * - adiantada: mais etapas concluídas do que as previstas até hoje.
 * - no-ritmo: exatamente as previstas até hoje.
 * - atrasada: menos que as previstas, ou prazo da meta vencido com etapas pendentes.
 * - sem-medida: meta sem etapas; não há como medir o avanço.
 * - concluida / nao-alcancada / cancelada: meta encerrada.
 */
export type GoalPace =
	| "adiantada"
	| "no-ritmo"
	| "atrasada"
	| "sem-medida"
	| "concluida"
	| "nao-alcancada"
	| "cancelada";

export interface GoalProgress {
	/** % de etapas concluídas (100 para meta concluída). Null quando não há etapas. */
	percent: number | null;
	completedMilestones: number;
	totalMilestones: number;
	/** Etapas com data até hoje: quantas já deveriam estar concluídas. */
	expectedByToday: number;
	/** Etapas com data passada e ainda não concluídas. */
	overdueMilestones: number;
	/** % do prazo da meta já decorrido (da criação à data-alvo). */
	timeElapsedPercent: number;
	pace: GoalPace;
	/** Todas as etapas concluídas com a meta ainda em andamento: hora de concluí-la. */
	readyToComplete: boolean;
}

export interface GoalProgressInput {
	status: "IN_PROGRESS" | "COMPLETED" | "NOT_ACHIEVED" | "CANCELLED";
	createdAt: Date;
	targetDate: Date;
	milestones: Array<{ targetDate: Date; completed: boolean }>;
	now?: Date;
}

function calculate(input: GoalProgressInput): GoalProgress {
	const now = input.now ?? new Date();
	const today = getDateInSaoPaulo(now);
	const milestones = input.milestones;

	const totalMilestones = milestones.length;
	const completedMilestones = milestones.filter((m) => m.completed).length;
	const isDueByToday = (date: Date) => getDateInSaoPaulo(date) <= today;
	const expectedByToday = milestones.filter((m) =>
		isDueByToday(m.targetDate),
	).length;
	const overdueMilestones = milestones.filter(
		(m) => !m.completed && getDateInSaoPaulo(m.targetDate) < today,
	).length;

	const percent =
		input.status === "COMPLETED"
			? 100
			: totalMilestones > 0
				? Math.round((completedMilestones / totalMilestones) * 100)
				: null;

	return {
		percent,
		completedMilestones,
		totalMilestones,
		expectedByToday,
		overdueMilestones,
		timeElapsedPercent: timeElapsedPercent(
			input.createdAt,
			input.targetDate,
			now,
		),
		pace: classify({
			status: input.status,
			totalMilestones,
			completedMilestones,
			expectedByToday,
			targetPassed: getDateInSaoPaulo(input.targetDate) < today,
		}),
		readyToComplete:
			input.status === "IN_PROGRESS" &&
			totalMilestones > 0 &&
			completedMilestones === totalMilestones,
	};
}

function classify(params: {
	status: GoalProgressInput["status"];
	totalMilestones: number;
	completedMilestones: number;
	expectedByToday: number;
	targetPassed: boolean;
}): GoalPace {
	const {
		status,
		totalMilestones,
		completedMilestones,
		expectedByToday,
		targetPassed,
	} = params;

	if (status === "COMPLETED") return "concluida";
	if (status === "NOT_ACHIEVED") return "nao-alcancada";
	if (status === "CANCELLED") return "cancelada";
	if (totalMilestones === 0) return "sem-medida";
	if (targetPassed && completedMilestones < totalMilestones)
		return "atrasada";
	if (completedMilestones > expectedByToday) return "adiantada";
	if (completedMilestones === expectedByToday) return "no-ritmo";
	return "atrasada";
}

function timeElapsedPercent(
	createdAt: Date,
	targetDate: Date,
	now: Date,
): number {
	const total = targetDate.getTime() - createdAt.getTime();
	if (total <= 0) return 100;
	const elapsed = now.getTime() - createdAt.getTime();
	return Math.round(Math.min(Math.max((elapsed / total) * 100, 0), 100));
}

export const GoalProgressService = { calculate };
