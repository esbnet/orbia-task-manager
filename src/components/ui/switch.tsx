"use client";

import { LiquidSwitch } from "@/components/spaceui/liquid-switch";
import { cn } from "@/lib/utils";

interface SwitchProps {
	checked?: boolean;
	onCheckedChange?: (checked: boolean) => void;
	disabled?: boolean;
	className?: string;
	"aria-label"?: string;
}

/**
 * Switch do app: o Liquid Switch (SpaceUI) reduzido para o tamanho de um
 * controle de formulário (44×22 px). A API é a mesma do switch anterior.
 */
function Switch({ className, ...props }: SwitchProps) {
	return (
		<span
			className={cn(
				"inline-block relative w-11 h-[22px] shrink-0",
				className,
			)}
		>
			<LiquidSwitch
				{...props}
				className="top-1/2 left-1/2 absolute p-0 -translate-x-1/2 -translate-y-1/2 scale-[0.48]"
			/>
		</span>
	);
}

export { Switch };
