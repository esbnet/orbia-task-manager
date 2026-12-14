"use client";

import { CheckCheck } from "@/components/animate-ui/icons/check-check";
import { Layers } from "@/components/animate-ui/icons/layers";
import { Repeat } from "@/components/animate-ui/icons/repeat";
import { Trophy } from "@/components/animate-ui/icons/trophy";
import { RollingNumber } from "@/components/motion/rolling-number";
import { useTaskCounts } from "@/hooks/use-task-counts";
import { useTranslation } from "@/hooks/use-translation";
import { cn } from "@/lib/utils";
import { AnimateIcon } from "@animate-ui/react/icons";
import { motion } from "motion/react";
import { useState } from "react";

type ColumnType = "all" | "habits" | "todos" | "goals";

interface ColumnFilterProps {
	onFilterChange: (filter: ColumnType) => void;
}

const FILTERS = [
	{
		id: "all",
		labelKey: "home.filterAll",
		Icon: Layers,
		tone: "text-foreground",
	},
	{
		id: "habits",
		labelKey: "home.filterHabits",
		Icon: Repeat,
		tone: "text-emerald-600 dark:text-emerald-400",
	},
	{
		id: "todos",
		labelKey: "home.filterTodos",
		Icon: CheckCheck,
		tone: "text-blue-600 dark:text-blue-400",
	},
	{
		id: "goals",
		labelKey: "home.filterGoals",
		Icon: Trophy,
		tone: "text-violet-600 dark:text-violet-400",
	},
] as const;

/**
 * Filtro das colunas da home como controle segmentado: um indicador desliza
 * até a opção ativa e cada opção mostra a contagem de itens.
 */
export function ColumnFilter({ onFilterChange }: ColumnFilterProps) {
	const [activeFilter, setActiveFilter] = useState<ColumnType>("all");
	const { data: taskCounts, isLoading } = useTaskCounts();
	const { t } = useTranslation();

	const countFor = (id: ColumnType): number => {
		if (!taskCounts || isLoading) return 0;
		return id === "all" ? taskCounts.total : taskCounts[id];
	};

	const select = (id: ColumnType) => {
		setActiveFilter(id);
		onFilterChange(id);
	};

	return (
		// biome-ignore lint/a11y/useSemanticElements: fieldset traz estilos e layout próprios; role="group" dá a mesma semântica.
		<div
			role="group"
			aria-label={t("home.filterLabel")}
			className="flex items-center gap-0.5 bg-muted/60 p-1 border rounded-full w-fit"
		>
			{FILTERS.map(({ id, labelKey, Icon, tone }) => {
				const active = activeFilter === id;
				const count = countFor(id);
				return (
					<AnimateIcon key={id} animateOnHover asChild>
						<button
							type="button"
							aria-pressed={active}
							onClick={() => select(id)}
							className={cn(
								"isolate relative flex items-center gap-1.5 px-3 py-1.5 rounded-full outline-none font-medium text-xs transition-colors",
								"focus-visible:ring-2 focus-visible:ring-ring",
								active
									? tone
									: "text-muted-foreground hover:text-foreground",
							)}
						>
							{active && (
								<motion.span
									layoutId="column-filter-active"
									className="-z-10 absolute inset-0 bg-background shadow-sm border rounded-full"
									transition={{
										type: "spring",
										stiffness: 420,
										damping: 34,
									}}
								/>
							)}
							<Icon size={14} className="relative" />
							<span className="relative sr-only sm:not-sr-only">
								{t(labelKey)}
							</span>
							{count > 0 && (
								<span
									className={cn(
										"relative px-1.5 py-0.5 rounded-full text-[10px]",
										active
											? "bg-muted"
											: "bg-background/80",
									)}
								>
									<RollingNumber
										value={count > 99 ? 99 : count}
									/>
								</span>
							)}
						</button>
					</AnimateIcon>
				);
			})}
		</div>
	);
}
