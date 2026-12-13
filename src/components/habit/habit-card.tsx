"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
    AlertTriangle,
    Archive,
    Ban,
    Calendar,
    CheckCircle,
    ChevronDown,
    Edit,
    LoaderCircle,
    RotateCcw,
    ShieldCheck,
    Sprout,
    Tag,
    TrendingUp
} from "lucide-react";
import { memo, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { type Habit, isActiveHabitStatus } from "@/domain/entities/habit";
import { useArchiveHabit } from "@/hooks/use-archive-habit";
import { useButtonLoading } from "@/hooks/use-button-loading";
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
	"Baixa": "border-gray-300 text-gray-600",
	"Média": "border-blue-300 text-blue-600",
	"Alta": "border-orange-300 text-orange-600",
	"Urgente": "border-red-300 text-red-600",
};

const statusColors: Record<Habit["status"], string> = {
	"Em Andamento": "bg-blue-50 text-blue-700 border border-blue-200",
	"Completo": "bg-green-50 text-green-700 border border-green-200",
	"Cancelado": "bg-gray-50 text-gray-700 border border-gray-200",
	"active": "bg-blue-50 text-blue-700 border border-blue-200",
	"archived": "bg-zinc-50 text-zinc-700 border border-zinc-200",
};

type DifficultyLevel = "Trivial" | "Fácil" | "Média" | "Difícil";

interface DifficultyConfig {
	color: string;
	stars: string;
}

const difficultyConfig: Record<DifficultyLevel, DifficultyConfig> = {
	"Trivial": { color: "bg-gray-50 text-gray-700 border border-gray-200", stars: "⭐" },
	"Fácil": { color: "bg-green-50 text-green-700 border border-green-200", stars: "⭐⭐" },
	"Média": { color: "bg-yellow-50 text-yellow-800 border border-yellow-200", stars: "⭐⭐⭐" },
	"Difícil": { color: "bg-red-50 text-red-700 border border-red-200", stars: "⭐⭐⭐⭐" },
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

export const HabitCard = memo(function HabitCard({
	habit,
	onEdit,
	onStatusChange,
	onRegister,
	currentCount = 0,
	todayCount = 0,
	nextAvailableAt,
	streak,
	progress,
}: HabitCardProps) {
	const [isExpanded, setIsExpanded] = useState(false);
	const [isRegistering, setIsRegistering] = useState(false);
	const [isCompleteDialogOpen, setIsCompleteDialogOpen] = useState(false);
	const registerLoading = useButtonLoading();
	const editLoading = useButtonLoading();
	const archiveHabit = useArchiveHabit();
	const isActive = isActiveHabitStatus(habit.status);
	const isOverdue =
		isActive && habit.lastCompletedDate && habit.createdAt < new Date();

	// Em hábitos a abandonar cada registro é uma recaída: a sequência de dias seguidos
	// não faz sentido e dá lugar aos dias sem ocorrência.
	const isAbandon = habit.direction === "abandonar";
	const trend = progress ? trendDisplay[progress.trend] : null;
	const TrendIcon = trend?.icon;
	const DirectionIcon = isAbandon ? Ban : Sprout;

	const difficultyBadge =
		difficultyConfig[habit.difficulty as DifficultyLevel] ||
		difficultyConfig["Fácil"];

	const handleRegister = async () => {
		if (isRegistering || registerLoading.isLoading) return;

		setIsRegistering(true);
		try {
			await registerLoading.executeAsync(async () => {
				if (onRegister) {
					await onRegister(habit.id);
				}
			});
		} finally {
			setIsRegistering(false);
		}
	};

	const handleComplete = async () => {
		if (archiveHabit.isPending) return;

		try {
			await archiveHabit.mutateAsync(habit.id);
			toast.success(`Hábito "${habit.title}" arquivado com sucesso!`);
			setIsCompleteDialogOpen(false);
		} catch (error) {
			toast.error("Erro ao arquivar hábito. Tente novamente.");
		}
	};

	return (
		<Card
			className={`hover:shadow-md gap-0 transition-shadow duration-200 overflow-hidden relative ${isOverdue ? "border-red-300 bg-red-50 dark:border-red-600 dark:bg-red-950/20" : ""
				} ${(registerLoading.isLoading || isRegistering) ? "opacity-50 pointer-events-none" : ""}`}
		>
			{/* Barra de controles fixa no canto superior direito */}
			<div className="top-2 right-2 z-10 absolute flex items-center gap-1">
				{isActive && (
					<>
						<Button
							title={isAbandon ? "Registrar ocorrência (recaída)" : "Registrar execução"}
							aria-label={isAbandon ? "Registrar ocorrência (recaída)" : "Registrar execução"}
							size="icon"
							variant="ghost"
							onClick={handleRegister}
							className={`p-2 border rounded-full w-7 h-7 ${isAbandon
								? "hover:bg-amber-100 dark:hover:bg-amber-900/30 border-amber-200/50 dark:border-amber-700/50 text-amber-600"
								: "hover:bg-green-100 dark:hover:bg-green-900/30 border-green-200/50 dark:border-green-700/50 text-green-600"
								}`}
							disabled={registerLoading.isLoading || isRegistering}
						>
							{(registerLoading.isLoading || isRegistering) ? (
								<LoaderCircle className="w-3 h-3 animate-spin" />
							) : isAbandon ? (
								<AlertTriangle className="w-3 h-3" />
							) : (
								<CheckCircle className="w-3 h-3" />
							)}
						</Button>

						{onEdit && (
							<Button
								title="Editar"
								size="icon"
								variant="ghost"
								onClick={() => onEdit(habit)}
								disabled={editLoading.isLoading}
								className="hover:bg-gray-100 dark:hover:bg-gray-800 p-2 border border-gray-200/50 dark:border-gray-600/50 rounded-full w-7 h-7 text-gray-600"
							>
								{editLoading.isLoading ? (
									<div className="border-2 border-t-transparent rounded-full w-3 h-3 text-gray-400 animate-spin" />
								) : (
									<Edit className="w-3 h-3" />
								)}
							</Button>
						)}

						<Button
							className="hover:bg-red-100 dark:hover:bg-red-900/30 p-2 border border-red-200/50 dark:border-red-700/50 rounded-full w-7 h-7 text-red-600"
							title="Arquivar hábito"
							size="icon"
							variant="ghost"
							onClick={() => setIsCompleteDialogOpen(true)}
							disabled={archiveHabit.isPending}
						>
							{archiveHabit.isPending ? (
								<LoaderCircle className="w-3 h-3 text-red-600 animate-spin" />
							) : (
								<Archive className="w-3 h-3" />
							)}
						</Button>
				</>
			)}

				<Button
					size="sm"
					variant="ghost"
					onClick={() => setIsExpanded(!isExpanded)}
					className="p-0 border border-gray-200/50 dark:border-gray-600/50 w-7 h-7"
				>
					{isExpanded ? <ChevronDown className="w-3 h-3 rotate-180 transition-all duration-200" /> : <ChevronDown className="w-3 h-3 rotate-0 transition-all duration-200" />}
				</Button>
			</div>
			<CardHeader className="pb-0">
				<div className="pr-20">
					<CardTitle className="font-semibold text-gray-900 dark:text-gray-100 text-sm sm:text-base break-words leading-snug">
						{habit.title}
					</CardTitle>
					<div className="flex flex-wrap items-center gap-1.5 mt-1.5">
						<Badge
							variant="outline"
							className="flex items-center gap-1 text-muted-foreground text-xs"
							title={isAbandon ? "Hábito a abandonar: menos registros é melhor" : "Hábito a adquirir: mais registros é melhor"}
						>
							<DirectionIcon className="w-3 h-3" aria-hidden="true" />
							{directionLabels[habit.direction ?? "adquirir"]}
						</Badge>
						{trend && TrendIcon && progress && progress.trend !== "sem-dados" && (
							<Badge
								variant="outline"
								className={`flex items-center gap-1 text-xs ${trend.className}`}
								title={describeFrequency(progress)}
							>
								<TrendIcon className="w-3 h-3" aria-hidden="true" />
								{trend.label}
							</Badge>
						)}
					</div>
				</div>
	
			</CardHeader>

			<CardContent className="py-0">
				{/* Conteúdo expandido */}
				{isExpanded && (
					<div className="space-y-4 pt-4 border-gray-100 dark:border-gray-700 border-t max-w-full overflow-hidden">
						{/* Informações básicas */}
						<div className="space-y-3">
							<div className="font-medium text-gray-700 dark:text-gray-300 text-sm">
								Informações Básicas
							</div>
							<div className="flex flex-wrap items-center gap-2">
								<Badge
									variant="outline"
									className={`${priorityColors[habit.priority]} truncate max-w-20`}
									title={habit.priority}
								>
									{habit.priority}
								</Badge>
								<Badge
									variant="outline"
									className={`${statusColors[habit.status]} flex items-center gap-1 min-w-0`}
								>
									{isActive && <TrendingUp className="flex-shrink-0 w-3 h-3" />}
									{habit.status === "Completo" && <CheckCircle className="flex-shrink-0 w-3 h-3" />}
									{habit.status === "Cancelado" && <AlertTriangle className="flex-shrink-0 w-3 h-3" />}
									<span className="truncate">{habit.status}</span>
								</Badge>
							</div>
						</div>

						{/* Estatísticas do período atual */}
						{(currentCount > 0 || todayCount > 0 || (!isAbandon && streak)) && (
							<div className="space-y-2">
								<div className="font-medium text-gray-700 dark:text-gray-300 text-sm">
									Atividade Atual
								</div>
								<div className="flex flex-wrap gap-3 text-gray-600 dark:text-gray-400 text-sm">
									{currentCount > 0 && (
										<div className="flex items-center gap-1 min-w-0">
											<TrendingUp className="flex-shrink-0 w-4 h-4" />
											<span className="truncate">Registros: {currentCount}</span>
										</div>
									)}
									{todayCount > 0 && (
										<div className="flex items-center gap-1 min-w-0">
											<Calendar className="flex-shrink-0 w-4 h-4" />
											<span className="truncate">Hoje: {todayCount}</span>
										</div>
									)}
									{!isAbandon && streak && streak.currentStreak > 0 && (
										<div className="flex items-center gap-1 min-w-0">
											<span className="flex-shrink-0 text-orange-600 dark:text-orange-400">🔥</span>
											<span className="font-medium text-orange-600 dark:text-orange-400 truncate">{streak.currentStreak} dias</span>
										</div>
									)}
								</div>
							</div>
						)}

						{/* Próximo período disponível */}
						{nextAvailableAt && (
							<div className="flex items-center gap-2 text-orange-600 dark:text-orange-400 text-sm">
								<RotateCcw className="flex-shrink-0 w-4 h-4" />
								<span className="break-words">Disponível em: {format(nextAvailableAt, "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}</span>
							</div>
						)}

						{/* Observações */}
						{habit.observations && (
							<div>
								<div className="mb-2 font-medium text-gray-700 dark:text-gray-300 text-sm">
									Observações
								</div>
								<p className="max-h-20 overflow-hidden text-gray-600 dark:text-gray-400 break-words leading-relaxed">
									{habit.observations.length > 100
										? `${habit.observations.substring(0, 100)}...`
										: habit.observations
									}
								</p>
							</div>
						)}

						{/* Detalhes do hábito */}
						<div className="space-y-3">
							<div className="font-medium text-gray-700 dark:text-gray-300 text-sm">
								Detalhes
							</div>

							<div className="flex items-center gap-2 text-gray-500 dark:text-gray-400 text-sm">
								<Calendar className="flex-shrink-0 w-4 h-4" />
								<span className="break-words">
									Criado em {format(habit.createdAt, "dd 'de' MMMM 'de' yyyy", {
										locale: ptBR,
									})}
								</span>
								{isOverdue && (
									<AlertTriangle className="flex-shrink-0 w-4 h-4 text-red-500 dark:text-red-400" />
								)}
							</div>

							<div className="flex flex-wrap items-center gap-2">
								<Badge className={`text-xs ${difficultyBadge.color} truncate max-w-24`}>
									<span className="flex-shrink-0">{difficultyBadge.stars}</span> <span className="truncate">{habit.difficulty}</span>
								</Badge>
								<Badge className="flex items-center gap-1 bg-purple-50 dark:bg-purple-900/30 border border-purple-200 dark:border-purple-700 min-w-0 text-purple-700 dark:text-purple-300 text-xs">
									<RotateCcw className="flex-shrink-0 w-3 h-3" />
									<span className="truncate">Sempre disponível</span>
								</Badge>
							</div>

							{habit.tags.length > 0 && (
								<div className="flex flex-wrap gap-1">
									{habit.tags.slice(0, 3).map((tag) => (
										<Badge
											key={tag}
											variant="secondary"
											className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-600 max-w-24 text-slate-700 dark:text-slate-300 text-xs truncate"
											title={tag}
										>
											<Tag className="flex-shrink-0 mr-1 w-3 h-3" />
											<span className="truncate">{tag}</span>
										</Badge>
									))}
									{habit.tags.length > 3 && (
										<Badge
											variant="secondary"
											className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-300 text-xs"
										>
											+{habit.tags.length - 3}
										</Badge>
									)}
								</div>
							)}
						</div>

						{/* Tendência rumo ao êxito */}
						{progress && trend && (
							<div className={`p-3 border rounded-lg text-sm ${trend.className}`}>
								<div className="flex items-center gap-1.5 mb-1 font-medium">
									{TrendIcon && <TrendIcon className="w-4 h-4" aria-hidden="true" />}
									{trend.label}
								</div>
								<p className="text-xs">{describeFrequency(progress)}</p>
							</div>
						)}

						{/* Dias sem ocorrência (hábito a abandonar) */}
						{isAbandon && progress?.cleanDays && (
							<div className="bg-emerald-50 dark:bg-emerald-900/20 p-3 border border-emerald-200 dark:border-emerald-800 rounded-lg">
								<div className="flex items-center gap-1.5 mb-2 font-medium text-emerald-800 dark:text-emerald-200">
									<ShieldCheck className="w-4 h-4" aria-hidden="true" />
									Dias sem ocorrência
								</div>
								<div className="flex items-center gap-4 text-gray-700 dark:text-gray-300 text-sm">
									<span>Atual: <strong className="text-emerald-700 dark:text-emerald-300">{progress.cleanDays.current}</strong></span>
									<span>Recorde: <strong className="text-emerald-700 dark:text-emerald-300">{progress.cleanDays.longest}</strong></span>
								</div>
							</div>
						)}

						{/* Estatísticas de streak (só para hábitos a adquirir) */}
						{!isAbandon && streak && (
							<div className="bg-orange-50 dark:bg-orange-900/20 p-3 border border-orange-200 dark:border-orange-800 rounded-lg">
								<div className="flex justify-between items-center mb-2">
									<span className="font-medium text-orange-800 dark:text-orange-200">Sequência</span>
									{streak.isActiveToday && (
										<Badge className="bg-green-100 dark:bg-green-900/30 border-green-200 dark:border-green-700 text-green-800 dark:text-green-200 text-xs">
											Ativo hoje
										</Badge>
									)}
								</div>
								<div className="flex items-center gap-4 text-sm">
									<div className="flex items-center gap-1 text-gray-700 dark:text-gray-300">
										<span>🔥</span>
										<span>Atual: <strong className="text-orange-600 dark:text-orange-400">{streak.currentStreak}</strong></span>
									</div>
									<div className="flex items-center gap-1 text-gray-700 dark:text-gray-300">
										<span>🏆</span>
										<span>Recorde: <strong className="text-orange-600 dark:text-orange-400">{streak.longestStreak}</strong></span>
									</div>
								</div>
							</div>
						)}

						{/* Última atualização */}
						<div className="pt-2 border-gray-100 dark:border-gray-700 border-t text-gray-600 dark:text-gray-400 text-sm">
							<strong>Última atualização:</strong>{" "}
							<span className="break-words">
								{format(habit.updatedAt, "dd/MM/yyyy 'às' HH:mm", {
									locale: ptBR,
								})}
							</span>
						</div>
					</div>
				)}
			</CardContent>

			<ConfirmationDialog
				open={isCompleteDialogOpen}
				onOpenChange={setIsCompleteDialogOpen}
				title="Arquivar Hábito"
				description={`Tem certeza que deseja arquivar o hábito "${habit.title}" definitivamente? Esta ação não pode ser desfeita.`}
				confirmText="Arquivar"
				cancelText="Cancelar"
				onConfirm={handleComplete}
				variant="destructive"
			/>
		</Card>
	);
});
