"use client";

import { Plus, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/** Etapa ainda não salva, editada no formulário de criação da meta. */
export interface MilestoneDraft {
	key: string;
	title: string;
	/** AAAA-MM-DD; vazio usa o prazo da meta. */
	targetDate: string;
}

export function createMilestoneDraft(): MilestoneDraft {
	return { key: crypto.randomUUID(), title: "", targetDate: "" };
}

interface GoalMilestoneDraftsProps {
	drafts: MilestoneDraft[];
	onChange: (drafts: MilestoneDraft[]) => void;
	/** Prazo da meta (AAAA-MM-DD): limite sugerido para as datas das etapas. */
	maxDate?: string;
}

export function GoalMilestoneDrafts({
	drafts,
	onChange,
	maxDate,
}: GoalMilestoneDraftsProps) {
	const update = (key: string, changes: Partial<MilestoneDraft>) =>
		onChange(
			drafts.map((draft) =>
				draft.key === key ? { ...draft, ...changes } : draft,
			),
		);

	return (
		<div className="space-y-2">
			<Label>Etapas</Label>
			<p className="text-muted-foreground text-xs">
				Divida a meta em entregas com data. O progresso e o ritmo da
				meta são medidos por elas. Sem data, a etapa vale para o prazo
				da meta.
			</p>
			{drafts.map((draft, index) => (
				<div key={draft.key} className="flex items-center gap-2">
					<Input
						aria-label={`Título da etapa ${index + 1}`}
						value={draft.title}
						onChange={(e) =>
							update(draft.key, { title: e.target.value })
						}
						placeholder={`Etapa ${index + 1}`}
						maxLength={200}
					/>
					<Input
						type="date"
						aria-label={`Data da etapa ${index + 1}`}
						value={draft.targetDate}
						max={maxDate}
						onChange={(e) =>
							update(draft.key, { targetDate: e.target.value })
						}
						className="w-40 shrink-0"
					/>
					<Button
						type="button"
						size="icon"
						variant="ghost"
						title="Remover etapa"
						aria-label={`Remover etapa ${index + 1}`}
						onClick={() =>
							onChange(drafts.filter((d) => d.key !== draft.key))
						}
					>
						<X className="w-4 h-4" />
					</Button>
				</div>
			))}
			<Button
				type="button"
				variant="outline"
				size="sm"
				onClick={() => onChange([...drafts, createMilestoneDraft()])}
				disabled={drafts.length >= 50}
			>
				<Plus className="mr-1 w-4 h-4" />
				Adicionar etapa
			</Button>
		</div>
	);
}
