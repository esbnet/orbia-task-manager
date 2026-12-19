"use client";

import type { ReactNode } from "react";

import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";

interface TaskDetailsDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	title: string;
	/** Linha curta abaixo do título (tipo do item, prazo). */
	description?: string;
	children: ReactNode;
}

/** Detalhes de um item do quadro: o que antes aparecia ao expandir o card. */
export function TaskDetailsDialog({
	open,
	onOpenChange,
	title,
	description,
	children,
}: TaskDetailsDialogProps) {
	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
				<DialogHeader>
					<DialogTitle className="pr-6 break-words">
						{title}
					</DialogTitle>
					{description && (
						<DialogDescription>{description}</DialogDescription>
					)}
				</DialogHeader>
				<div className="space-y-4 text-sm">{children}</div>
			</DialogContent>
		</Dialog>
	);
}
