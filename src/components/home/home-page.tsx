"use client";

import { Eye } from "@/components/animate-ui/icons/eye";
import { EyeOff } from "@/components/animate-ui/icons/eye-off";
import { Button } from "@/components/ui/button";
import { useInitialDialog } from "@/hooks/use-initial-dialog";
import { useTodayTasks } from "@/hooks/use-today-tasks";
import { useTranslation } from "@/hooks/use-translation";
import {
	DEFAULT_TASK_BOARD_VIEW,
	TASK_BOARD_VIEW_COOKIE,
	TASK_BOARD_VIEW_PARAM,
	type TaskBoardView,
	taskBoardViewToParam,
} from "@/lib/task-board-view";
import { AnimateIcon } from "@animate-ui/react/icons";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { WeeklyEvolutionChart } from "../dashboard/weekly-evolution-chart";
import { ColumnFilter } from "../navigation/column-filter";
import { ClientProviders } from "../providers/client-providers";
import { DayPlanCard } from "./day-plan-card";
import { HomeHero } from "./home-hero";
import { TasksOverviewDialog } from "./tasks-overview-dialog";

const fadeUp = {
	initial: { opacity: 0, y: 16 },
	animate: { opacity: 1, y: 0 },
};

/** Guarda a categoria no endereço (sem nova entrada no histórico) e no cookie. */
function persistView(view: TaskBoardView) {
	const url = new URL(window.location.href);
	url.searchParams.set(TASK_BOARD_VIEW_PARAM, taskBoardViewToParam(view));
	window.history.replaceState(window.history.state, "", url);
	document.cookie = `${TASK_BOARD_VIEW_COOKIE}=${view}; path=/; max-age=31536000; SameSite=Lax`;
}

export default function HomePage({
	initialView = DEFAULT_TASK_BOARD_VIEW,
}: {
	/** Categoria resolvida no servidor (endereço, cookie ou padrão). */
	initialView?: TaskBoardView;
}) {
	const { t } = useTranslation();
	const { shouldShowDialog, markDialogAsShown } = useInitialDialog();
	const { totalCount, isLoading: tasksLoading } = useTodayTasks();
	const [view, setView] = useState<TaskBoardView>(initialView);
	// Um link para outra categoria (ex.: /tasks?ver=metas) estando já no quadro.
	useEffect(() => setView(initialView), [initialView]);
	const [isChartVisible, setIsChartVisible] = useState(false);

	const changeView = (next: TaskBoardView) => {
		setView(next);
		persistView(next);
	};

	const handleDialogClose = (open: boolean) => {
		if (!open) {
			markDialogAsShown();
		}
	};

	const chartLabel = isChartVisible
		? t("home.hideChart")
		: t("home.showChart");

	return (
		<section className="relative flex flex-col gap-6 mx-auto p-4 md:p-6 w-full max-w-7xl min-h-screen">
			<HomeHero totalCount={totalCount} isLoading={tasksLoading} />

			<motion.div
				{...fadeUp}
				transition={{ delay: 0.2, duration: 0.4, ease: "easeOut" }}
				className="flex justify-end items-center gap-2"
			>
				<ColumnFilter value={view} onChange={changeView} />
				<AnimateIcon animateOnHover asChild>
					<Button
						variant="outline"
						size="icon"
						onClick={() => setIsChartVisible((visible) => !visible)}
						title={chartLabel}
						aria-label={chartLabel}
						aria-expanded={isChartVisible}
						className="rounded-full shrink-0"
					>
						{isChartVisible ? (
							<EyeOff size={16} />
						) : (
							<Eye size={16} />
						)}
					</Button>
				</AnimateIcon>
			</motion.div>

			<AnimatePresence initial={false}>
				{isChartVisible && (
					<motion.div
						key="weekly-chart"
						initial={{ height: 0, opacity: 0 }}
						animate={{ height: "auto", opacity: 1 }}
						exit={{ height: 0, opacity: 0 }}
						transition={{
							type: "spring",
							stiffness: 220,
							damping: 30,
						}}
						className="w-full overflow-hidden"
					>
						<WeeklyEvolutionChart />
					</motion.div>
				)}
			</AnimatePresence>

			{/* O plano do dia é das tarefas: fica só na categoria Tarefas. */}
			{view === "todos" && (
				<motion.div
					{...fadeUp}
					transition={{ delay: 0.25, duration: 0.4, ease: "easeOut" }}
				>
					<DayPlanCard />
				</motion.div>
			)}

			<motion.div
				{...fadeUp}
				transition={{ delay: 0.3, duration: 0.5, ease: "easeOut" }}
				className="flex-1 min-h-0"
			>
				<ClientProviders view={view} />
			</motion.div>

			<TasksOverviewDialog
				open={shouldShowDialog}
				onOpenChange={handleDialogClose}
			/>
		</section>
	);
}
