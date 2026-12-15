import { PrismaAnalyticsRepository } from "@/infra/database/prisma/prisma-analytics-repository";
import { getStartOfTodayInSaoPaulo } from "@/lib/date-utils";
import { GoalModule } from "@/modules/goal";
import type { AnalyticsRepository } from "./repository";
import type { AnalyticsRange, AnalyticsSnapshot } from "./types";
import { RANGE_DAYS } from "./types";
import { computeAnalytics } from "./use-cases";

export type * from "./types";

/** A sequência de dias ativos olha pelo menos este histórico, além dos dois períodos comparados. */
const MIN_HISTORY_DAYS = 120;

const repo: AnalyticsRepository = new PrismaAnalyticsRepository();

export const AnalyticsModule = {
	/** Retrato do período (últimos 7, 30 ou 90 dias) com as sugestões de gestão. */
	async snapshot(
		userId: string,
		range: AnalyticsRange,
	): Promise<AnalyticsSnapshot> {
		const now = new Date();
		const historyDays = Math.max(RANGE_DAYS[range] * 2, MIN_HISTORY_DAYS);
		const since = new Date(
			getStartOfTodayInSaoPaulo(now).getTime() -
				historyDays * 24 * 60 * 60 * 1000,
		);

		const [todos, todoLogs, habits, habitEntries, goals] =
			await Promise.all([
				repo.todos(userId),
				repo.todoLogs(userId, since),
				repo.habits(userId),
				repo.habitEntries(userId, since),
				GoalModule.list({ userId }),
			]);

		return computeAnalytics({
			range,
			now,
			todos,
			todoLogs,
			habits,
			habitEntries,
			goals: goals.map((goal) => ({
				id: goal.id,
				title: goal.title,
				status: goal.status,
				targetDate: goal.targetDate,
				finishedAt: goal.finishedAt ?? null,
				updatedAt: goal.updatedAt,
				progress: goal.progress,
			})),
		});
	},
};
