"use client";

import { X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatMinutes } from "@/lib/day-plan-display";

const QUICK_ESTIMATES = [15, 30, 60, 120];

interface TodoPlanningFieldsProps {
	/** Prazo só existe em tarefas pontuais. */
	showDueDate: boolean;
	/** AAAA-MM-DD ou "" sem prazo. */
	dueDate: string;
	onDueDateChange: (dueDate: string) => void;
	estimatedMinutes?: number;
	onEstimatedMinutesChange: (minutes: number | undefined) => void;
}

/** Prazo e duração estimada: alimentam o plano do dia. */
export function TodoPlanningFields({
	showDueDate,
	dueDate,
	onDueDateChange,
	estimatedMinutes,
	onEstimatedMinutesChange,
}: TodoPlanningFieldsProps) {
	return (
		<>
			{showDueDate && (
				<div className="flex flex-col gap-1">
					<Label className="font-bold" htmlFor="todo-due-date">
						Prazo
					</Label>
					<div className="flex items-center gap-1">
						<Input
							id="todo-due-date"
							type="date"
							value={dueDate}
							onChange={(e) => onDueDateChange(e.target.value)}
						/>
						{dueDate && (
							<Button
								type="button"
								size="icon"
								variant="ghost"
								title="Remover prazo"
								aria-label="Remover prazo"
								onClick={() => onDueDateChange("")}
							>
								<X className="w-4 h-4" />
							</Button>
						)}
					</div>
				</div>
			)}

			<div className="flex flex-col gap-1">
				<Label className="font-bold" htmlFor="todo-estimate">
					Duração estimada
				</Label>
				<div className="flex flex-wrap items-center gap-1">
					{QUICK_ESTIMATES.map((minutes) => (
						<Button
							key={minutes}
							type="button"
							size="sm"
							variant={
								estimatedMinutes === minutes
									? "default"
									: "outline"
							}
							aria-pressed={estimatedMinutes === minutes}
							onClick={() =>
								onEstimatedMinutesChange(
									estimatedMinutes === minutes
										? undefined
										: minutes,
								)
							}
						>
							{formatMinutes(minutes)}
						</Button>
					))}
					<Input
						id="todo-estimate"
						type="number"
						min={5}
						max={1440}
						step={5}
						inputMode="numeric"
						value={estimatedMinutes ?? ""}
						onChange={(e) => {
							const value = Number.parseInt(e.target.value, 10);
							onEstimatedMinutesChange(
								Number.isNaN(value) ? undefined : value,
							);
						}}
						placeholder="min"
						aria-label="Duração estimada em minutos"
						className="w-20"
					/>
				</div>
				<p className="text-muted-foreground text-xs">
					Com a duração, o plano do dia avisa quando o dia está cheio.
				</p>
			</div>
		</>
	);
}
