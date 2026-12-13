import type {
	GoalPace,
	GoalProgress,
} from "@/domain/services/goal-progress-service";

export type { GoalPace, GoalProgress };

interface PaceDisplay {
	label: string;
	/** Explicação curta para tooltip/title. */
	description: string;
	badgeClassName: string;
	barClassName: string;
}

export const paceDisplay: Record<GoalPace, PaceDisplay> = {
	adiantada: {
		label: "Adiantada",
		description: "Mais etapas concluídas do que o previsto até hoje.",
		badgeClassName:
			"bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-700",
		barClassName: "bg-emerald-500",
	},
	"no-ritmo": {
		label: "No ritmo",
		description: "As etapas previstas até hoje estão concluídas.",
		badgeClassName:
			"bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-200 border border-blue-200 dark:border-blue-700",
		barClassName: "bg-blue-500",
	},
	atrasada: {
		label: "Atrasada",
		description: "Há etapas com data vencida ainda pendentes.",
		badgeClassName:
			"bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-200 border border-red-200 dark:border-red-700",
		barClassName: "bg-red-500",
	},
	"sem-medida": {
		label: "Sem etapas",
		description:
			"Adicione etapas para medir o progresso e o ritmo da meta.",
		badgeClassName:
			"bg-gray-50 dark:bg-gray-900/30 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700",
		barClassName: "bg-gray-400",
	},
	concluida: {
		label: "Concluída",
		description: "Meta concluída.",
		badgeClassName:
			"bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-200 border border-green-200 dark:border-green-700",
		barClassName: "bg-green-500",
	},
	"nao-alcancada": {
		label: "Não alcançada",
		description: "Meta encerrada sem ser alcançada.",
		badgeClassName:
			"bg-orange-50 dark:bg-orange-900/30 text-orange-700 dark:text-orange-200 border border-orange-200 dark:border-orange-700",
		barClassName: "bg-orange-400",
	},
	cancelada: {
		label: "Cancelada",
		description: "Meta cancelada.",
		badgeClassName:
			"bg-gray-50 dark:bg-gray-900/30 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700",
		barClassName: "bg-gray-400",
	},
};

/** Ordem para listar metas: as que pedem atenção primeiro. */
export const paceSortOrder: Record<GoalPace, number> = {
	atrasada: 0,
	"no-ritmo": 1,
	"sem-medida": 2,
	adiantada: 3,
	concluida: 4,
	"nao-alcancada": 5,
	cancelada: 6,
};

/** "2 de 5 etapas" ou a orientação para criar etapas. */
export function describeMilestoneProgress(progress: GoalProgress): string {
	if (progress.totalMilestones === 0) return "Nenhuma etapa definida";
	const noun = progress.totalMilestones === 1 ? "etapa" : "etapas";
	return `${progress.completedMilestones} de ${progress.totalMilestones} ${noun}`;
}
