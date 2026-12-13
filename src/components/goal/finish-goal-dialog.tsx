"use client";

import { CheckCircle, LoaderCircle, XCircle } from "lucide-react";
import { useEffect, useId, useState } from "react";

import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const NOTE_MAX_LENGTH = 1000;

type Outcome = "achieved" | "not-achieved";

interface FinishGoalDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	goalTitle: string;
	/** Resultado já marcado ao abrir, ex.: todas as etapas concluídas. */
	defaultAchieved?: boolean;
	onConfirm: (result: { achieved: boolean; note?: string }) => Promise<void>;
}

/**
 * Confirma o encerramento da meta e registra se ela foi alcançada,
 * com um comentário opcional (o que aprendi / o que faltou).
 */
export function FinishGoalDialog({
	open,
	onOpenChange,
	goalTitle,
	defaultAchieved,
	onConfirm,
}: FinishGoalDialogProps) {
	const [outcome, setOutcome] = useState<Outcome | null>(null);
	const [note, setNote] = useState("");
	const [isSaving, setIsSaving] = useState(false);
	const noteId = useId();
	const groupName = useId();

	// Cada abertura começa limpa, com o resultado sugerido, se houver.
	useEffect(() => {
		if (!open) return;
		setOutcome(defaultAchieved ? "achieved" : null);
		setNote("");
	}, [open, defaultAchieved]);

	const handleConfirm = async () => {
		if (!outcome || isSaving) return;
		setIsSaving(true);
		try {
			await onConfirm({
				achieved: outcome === "achieved",
				note: note.trim() || undefined,
			});
			onOpenChange(false);
		} catch {
			// O erro já foi avisado; o dialog continua aberto para tentar de novo.
		} finally {
			setIsSaving(false);
		}
	};

	const options: Array<{
		value: Outcome;
		label: string;
		hint: string;
		icon: typeof CheckCircle;
		selectedClassName: string;
	}> = [
		{
			value: "achieved",
			label: "Sim, alcancei a meta",
			hint: "A meta fica como concluída.",
			icon: CheckCircle,
			selectedClassName:
				"border-green-500 bg-green-50 dark:bg-green-900/20 text-green-800 dark:text-green-200",
		},
		{
			value: "not-achieved",
			label: "Não, encerrar sem alcançar",
			hint: "Fica registrada como não alcançada, separada das canceladas.",
			icon: XCircle,
			selectedClassName:
				"border-orange-500 bg-orange-50 dark:bg-orange-900/20 text-orange-800 dark:text-orange-200",
		},
	];

	return (
		<Dialog
			open={open}
			onOpenChange={(value) => !isSaving && onOpenChange(value)}
		>
			<DialogContent className="sm:max-w-[460px]">
				<DialogHeader>
					<DialogTitle>Finalizar meta</DialogTitle>
					<DialogDescription className="break-words">
						“{goalTitle}”. Depois de finalizada, a meta sai da lista
						de metas em andamento.
					</DialogDescription>
				</DialogHeader>

				<fieldset className="space-y-2">
					<legend className="mb-2 font-medium text-sm">
						A meta foi alcançada?
					</legend>
					{options.map((option) => {
						const Icon = option.icon;
						const selected = outcome === option.value;
						return (
							<label
								key={option.value}
								className={`flex items-start gap-3 p-3 border rounded-lg cursor-pointer transition-colors focus-within:ring-2 focus-within:ring-ring ${selected ? option.selectedClassName : "border-gray-200 dark:border-gray-700 hover:bg-muted/50"}`}
							>
								<input
									type="radio"
									name={groupName}
									value={option.value}
									checked={selected}
									onChange={() => setOutcome(option.value)}
									className="sr-only"
								/>
								<Icon
									className="mt-0.5 w-4 h-4 shrink-0"
									aria-hidden="true"
								/>
								<span>
									<span className="block font-medium text-sm">
										{option.label}
									</span>
									<span className="block text-muted-foreground text-xs">
										{option.hint}
									</span>
								</span>
							</label>
						);
					})}
				</fieldset>

				<div className="space-y-1">
					<Label htmlFor={noteId} className="text-sm">
						O que aprendi / o que faltou{" "}
						<span className="font-normal text-muted-foreground">
							(opcional)
						</span>
					</Label>
					<Textarea
						id={noteId}
						value={note}
						onChange={(e) => setNote(e.target.value)}
						maxLength={NOTE_MAX_LENGTH}
						rows={3}
						placeholder="Ex.: dividir em etapas semanais ajudou; faltou reservar horário fixo."
					/>
				</div>

				<DialogFooter className="gap-2">
					<Button
						type="button"
						variant="outline"
						onClick={() => onOpenChange(false)}
						disabled={isSaving}
					>
						Voltar
					</Button>
					<Button
						type="button"
						onClick={handleConfirm}
						disabled={!outcome || isSaving}
					>
						{isSaving && (
							<LoaderCircle
								className="w-4 h-4 animate-spin"
								aria-hidden="true"
							/>
						)}
						Finalizar meta
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
