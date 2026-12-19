"use client";

import {
	AlertTriangle,
	Archive,
	Ban,
	Calendar,
	Check,
	CheckCircle,
	Edit,
	Info,
	RotateCcw,
	ShieldCheck,
	Sprout,
	Tag,
	TrendingUp,
} from "lucide-react";
import { memo, useState } from "react";

import { TaskDetailsDialog } from "@/components/board/task-details-dialog";
import { TaskOrb, type TaskOrbAction } from "@/components/board/task-orb";
import { Badge } from "@/components/ui/badge";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { type Habit, isActiveHabitStatus } from "@/domain/entities/habit";
import { useArchiveHabit } from "@/hooks/use-archive-habit";
import {
	type HabitProgress,
	describeFrequency,
	directionLabels,
	trendDisplay,
} from "@/lib/habit-progress-display";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { toast } from "sonner";

const priorityColors = {
	Baixa: "border-gray-300 text-gray-600",
	Média: "border-blue-300 text-blue-600",
	Alta: "border-orange-300 text-orange-600",
	Urgente: "border-red-300 text-red-600",
};

const statusColors: Record<Habit["status"], string> = {
	"Em Andamento": "bg-blue-50 text-blue-700 border border-blue-200",
	Completo: "bg-green-50 text-green-700 border border-green-200",
	Cancelado: "bg-gray-50 text-gray-700 border border-gray-200",
	active: "bg-blue-50 text-blue-700 border border-blue-200",
	archived: "bg-zinc-50 text-zinc-700 border border-zinc-200",
};

type DifficultyLevel = "Trivial" | "Fácil" | "Média" | "Difícil";

const difficultyConfig: Record<
	DifficultyLevel,
	{ color: string; stars: string }
> = {
	Trivial: {
		color: "bg-gray-50 text-gray-700 border border-gray-200",
		stars: "⭐",
	},
	Fácil: {
		color: "bg-green-50 text-green-700 border border-green-200",
		stars: "⭐⭐",
	},
	Média: {
		color: "bg-yellow-50 text-yellow-800 border border-yellow-200",
		stars: "⭐⭐⭐",
	},
	Difícil: {
		color: "bg-red-50 text-red-700 border border-red-200",
		stars: "⭐⭐⭐⭐",
	},
};

interface HabitCardProps {
	habit: Habit;
	onEdit?: (habit: Habit) => void;
	onStatusChange?: (habitId: string, status: Habit["status"]) => void;
	onRegister?: (habitId: string, note?: string) => void | Promise<void>;
	currentCount?: number;
	target?: number;
	todayCount?: number;
	nextAvailableAt?: Date;
	streak?: {
		currentStreak: number;
		longestStreak: number;
		isActiveToday: boolean;
	};
	progress?: HabitProgress;
}

function plural(count: number, singular: string, pluralForm: string): string {
	return `${count} ${count === 1 ? singular : pluralForm}`;
}

/**
 * Hábito no quadro como uma tecla redonda: tocar registra a execução (ou a
 * recaída, num hábito a abandonar); segurar abre edição, detalhes e arquivamento.
 * Feito hoje, a tecla fica levemente afundada e mostra quantas vezes.
 */
export const HabitCard = memo(function HabitCard({
	habit,
	onEdit,
	onRegister,
	currentCount = 0,
	todayCount = 0,
	nextAvailableAt,
	streak,
	progress,
}: HabitCardProps) {
	const [isDetailsOpen, setIsDetailsOpen] = useState(false);
	const [isRegistering, setIsRegistering] = useState(false);
	const [isArchiveDialogOpen, setIsArchiveDialogOpen] = useState(false);
	const archiveHabit = useArchiveHabit();
	const isActive = isActiveHabitStatus(habit.status);

	// Em hábitos a abandonar cada registro é uma recaída: a sequência de dias seguidos
	// não faz sentido e dá lugar aos dias sem ocorrência.
	const isAbandon = habit.direction === "abandonar";
	const trend = progress ? trendDisplay[progress.trend] : null;
	const TrendIcon = trend?.icon;
	const DirectionIcon = isAbandon ? Ban : Sprout;
	const registerLabel = isAbandon
		? "Registrar ocorrência (recaída)"
		: "Registrar execução";

	const difficultyBadge =
		difficultyConfig[habit.difficulty as DifficultyLevel] ||
		difficultyConfig.Fácil;

	const handleRegister = async () => {
		if (isRegistering || !onRegister || !isActive) return;
		setIsRegistering(true);
		try {
			await onRegister(habit.id);
		} finally {
			setIsRegistering(false);
		}
	};

	const handleArchive = async () => {
		if (archiveHabit.isPending) return;
		try {
			await archiveHabit.mutateAsync(habit.id);
			toast.success(`Hábito "${habit.title}" arquivado com sucesso!`);
			setIsArchiveDialogOpen(false);
		} catch {
			toast.error("Erro ao arquivar hábito. Tente novamente.");
		}
	};

	// Linha curta sob o título: o dado que mais motiva em cada direção.
	const cleanDays = progress?.cleanDays?.current ?? 0;
	const caption = isAbandon
		? cleanDays > 0
			? `${plural(cleanDays, "dia", "dias")} sem`
			: todayCount > 0
				? `${plural(todayCount, "recaída", "recaídas")} hoje`
				: undefined
		: streak && streak.currentStreak > 0
			? `🔥 ${plural(streak.currentStreak, "dia", "dias")}`
			: todayCount > 0
				? "Feito hoje"
				: undefined;

	const actions: TaskOrbAction[] = [
		...(isActive
			? [
					{
						id: "register",
						label: registerLabel,
						icon: isAbandon ? AlertTriangle : CheckCircle,
						onSelect: handleRegister,
						disabled: isRegistering,
					},
				]
			: []),
		...(onEdit && isActive
			? [
					{
						id: "edit",
						label: "Editar",
						icon: Edit,
						onSelect: () => onEdit(habit),
					},
				]
			: []),
		{
			id: "details",
			label: "Detalhes",
			icon: Info,
			onSelect: () => setIsDetailsOpen(true),
		},
		...(isActive
			? [
					{
						id: "archive",
						label: "Arquivar hábito",
						icon: Archive,
						onSelect: () => setIsArchiveDialogOpen(true),
						destructive: true,
						disabled: archiveHabit.isPending,
						separated: true,
					},
				]
			: []),
	];

	return (
		<>
			<TaskOrb
				title={habit.title}
				tone={isAbandon ? "amber" : "emerald"}
				pressLabel={
					isActive
						? `${registerLabel}: "${habit.title}"`
						: `Detalhes de "${habit.title}"`
				}
				onPress={
					isActive ? handleRegister : () => setIsDetailsOpen(true)
				}
				actions={actions}
				caption={caption}
				captionTone={isAbandon && todayCount > 0 ? "warning" : "muted"}
				badge={todayCount > 0 ? todayCount : undefined}
				badgeLabel={
					todayCount > 0
						? `${plural(todayCount, "registro", "registros")} hoje`
						: undefined
				}
				done={!isAbandon && todayCount > 0}
				busy={isRegistering || archiveHabit.isPending}
			>
				{isAbandon ? (
					<Ban aria-hidden="true" />
				) : (
					<Check aria-hidden="true" strokeWidth={3} />
				)}
			</TaskOrb>

			<TaskDetailsDialog
				open={isDetailsOpen}
				onOpenChange={setIsDetailsOpen}
				title={habit.title}
				description={
					isAbandon
						? "Hábito a abandonar: menos registros é melhor"
						: "Hábito a adquirir: mais registros é melhor"
				}
			>
				<div className="flex flex-wrap items-center gap-1.5">
					<Badge
						variant="outline"
						className="flex items-center gap-1 text-muted-foreground text-xs"
					>
						<DirectionIcon className="w-3 h-3" aria-hidden="true" />
						{directionLabels[habit.direction ?? "adquirir"]}
					</Badge>
					{trend &&
						TrendIcon &&
						progress &&
						progress.trend !== "sem-dados" && (
							<Badge
								variant="outline"
								className={`flex items-center gap-1 text-xs ${trend.className}`}
								title={describeFrequency(progress)}
							>
								<TrendIcon
									className="w-3 h-3"
									aria-hidden="true"
								/>
								{trend.label}
							</Badge>
						)}
				</div>

				{/* Informações básicas */}
				<div className="space-y-3">
					<div className="font-medium text-gray-700 dark:text-gray-300 text-sm">
						Informações Básicas
					</div>
					<div className="flex flex-wrap items-center gap-2">
						<Badge
							variant="outline"
							className={`${priorityColors[habit.priority]} truncate`}
							title={habit.priority}
						>
							{habit.priority}
						</Badge>
						<Badge
							variant="outline"
							className={`${statusColors[habit.status]} flex items-center gap-1 min-w-0`}
						>
							{isActive && (
								<TrendingUp className="flex-shrink-0 w-3 h-3" />
							)}
							{habit.status === "Completo" && (
								<CheckCircle className="flex-shrink-0 w-3 h-3" />
							)}
							{habit.status === "Cancelado" && (
								<AlertTriangle className="flex-shrink-0 w-3 h-3" />
							)}
							<span className="truncate">{habit.status}</span>
						</Badge>
						<Badge className={`text-xs ${difficultyBadge.color}`}>
							{difficultyBadge.stars} {habit.difficulty}
						</Badge>
					</div>
				</div>

				{/* Estatísticas do período atual */}
				{(currentCount > 0 || todayCount > 0) && (
					<div className="space-y-2">
						<div className="font-medium text-gray-700 dark:text-gray-300 text-sm">
							Atividade Atual
						</div>
						<div className="flex flex-wrap gap-3 text-gray-600 dark:text-gray-400 text-sm">
							{currentCount > 0 && (
								<div className="flex items-center gap-1">
									<TrendingUp className="w-4 h-4" />
									Registros no período: {currentCount}
								</div>
							)}
							{todayCount > 0 && (
								<div className="flex items-center gap-1">
									<Calendar className="w-4 h-4" />
									Hoje: {todayCount}
								</div>
							)}
						</div>
					</div>
				)}

				{/* Próximo período disponível */}
				{nextAvailableAt && (
					<div className="flex items-center gap-2 text-orange-600 dark:text-orange-400 text-sm">
						<RotateCcw className="flex-shrink-0 w-4 h-4" />
						Disponível em:{" "}
						{format(nextAvailableAt, "dd/MM/yyyy 'às' HH:mm", {
							locale: ptBR,
						})}
					</div>
				)}

				{/* Tendência rumo ao êxito */}
				{progress && trend && (
					<div
						className={`p-3 border rounded-lg text-sm ${trend.className}`}
					>
						<div className="flex items-center gap-1.5 mb-1 font-medium">
							{TrendIcon && (
								<TrendIcon
									className="w-4 h-4"
									aria-hidden="true"
								/>
							)}
							{trend.label}
						</div>
						<p className="text-xs">{describeFrequency(progress)}</p>
					</div>
				)}

				{/* Dias sem ocorrência (hábito a abandonar) */}
				{isAbandon && progress?.cleanDays && (
					<div className="bg-emerald-50 dark:bg-emerald-900/20 p-3 border border-emerald-200 dark:border-emerald-800 rounded-lg">
						<div className="flex items-center gap-1.5 mb-2 font-medium text-emerald-800 dark:text-emerald-200">
							<ShieldCheck
								className="w-4 h-4"
								aria-hidden="true"
							/>
							Dias sem ocorrência
						</div>
						<div className="flex items-center gap-4 text-gray-700 dark:text-gray-300 text-sm">
							<span>
								Atual:{" "}
								<strong className="text-emerald-700 dark:text-emerald-300">
									{progress.cleanDays.current}
								</strong>
							</span>
							<span>
								Recorde:{" "}
								<strong className="text-emerald-700 dark:text-emerald-300">
									{progress.cleanDays.longest}
								</strong>
							</span>
						</div>
					</div>
				)}

				{/* Sequência (só para hábitos a adquirir) */}
				{!isAbandon && streak && (
					<div className="bg-orange-50 dark:bg-orange-900/20 p-3 border border-orange-200 dark:border-orange-800 rounded-lg">
						<div className="flex justify-between items-center mb-2">
							<span className="font-medium text-orange-800 dark:text-orange-200">
								Sequência
							</span>
							{streak.isActiveToday && (
								<Badge className="bg-green-100 dark:bg-green-900/30 border-green-200 dark:border-green-700 text-green-800 dark:text-green-200 text-xs">
									Ativo hoje
								</Badge>
							)}
						</div>
						<div className="flex items-center gap-4 text-sm">
							<span className="text-gray-700 dark:text-gray-300">
								🔥 Atual:{" "}
								<strong className="text-orange-600 dark:text-orange-400">
									{streak.currentStreak}
								</strong>
							</span>
							<span className="text-gray-700 dark:text-gray-300">
								🏆 Recorde:{" "}
								<strong className="text-orange-600 dark:text-orange-400">
									{streak.longestStreak}
								</strong>
							</span>
						</div>
					</div>
				)}

				{/* Observações */}
				{habit.observations && (
					<div>
						<div className="mb-2 font-medium text-gray-700 dark:text-gray-300 text-sm">
							Observações
						</div>
						<p className="text-gray-600 dark:text-gray-400 break-words leading-relaxed whitespace-pre-line">
							{habit.observations}
						</p>
					</div>
				)}

				{habit.tags.length > 0 && (
					<div className="flex flex-wrap gap-1">
						{habit.tags.map((tag) => (
							<Badge
								key={tag}
								variant="secondary"
								className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-300 text-xs"
							>
								<Tag className="mr-1 w-3 h-3" />
								{tag}
							</Badge>
						))}
					</div>
				)}

				<div className="space-y-1 pt-2 border-gray-100 dark:border-gray-700 border-t text-gray-500 dark:text-gray-400 text-xs">
					<div>
						Criado em{" "}
						{format(habit.createdAt, "dd 'de' MMMM 'de' yyyy", {
							locale: ptBR,
						})}
					</div>
					<div>
						Última atualização:{" "}
						{format(habit.updatedAt, "dd/MM/yyyy 'às' HH:mm", {
							locale: ptBR,
						})}
					</div>
				</div>
			</TaskDetailsDialog>

			<ConfirmationDialog
				open={isArchiveDialogOpen}
				onOpenChange={setIsArchiveDialogOpen}
				title="Arquivar Hábito"
				description={`Tem certeza que deseja arquivar o hábito "${habit.title}" definitivamente? Esta ação não pode ser desfeita.`}
				confirmText="Arquivar"
				cancelText="Cancelar"
				onConfirm={handleArchive}
				variant="destructive"
			/>
		</>
	);
});
