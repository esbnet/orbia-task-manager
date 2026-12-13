"use client";

import { cn } from "@/lib/utils";
import { motion, useReducedMotion } from "motion/react";

const DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];

/**
 * Número cujos dígitos rolam verticalmente até o novo valor.
 * Cada dígito é uma coluna 0–9 deslocada por mola; a largura é tabular,
 * então o número não "pula" de tamanho durante a troca.
 */
export function RollingNumber({
	value,
	className,
}: {
	value: number;
	className?: string;
}) {
	const reduceMotion = useReducedMotion();
	const text = String(Math.max(0, Math.round(value)));

	return (
		<span
			className={cn("inline-flex tabular-nums leading-none", className)}
			aria-label={text}
		>
			{text.split("").map((digit, index) => (
				<span
					// A posição (da direita para a esquerda) mantém a coluna estável quando o número cresce.
					// biome-ignore lint/suspicious/noArrayIndexKey: a chave é a casa decimal, não o índice na lista.
					key={text.length - index}
					aria-hidden="true"
					className="relative inline-block h-[1em] overflow-hidden"
				>
					<span className="invisible">0</span>
					<motion.span
						className="absolute inset-x-0 top-0 flex flex-col"
						initial={false}
						animate={{ y: `${-Number(digit)}em` }}
						transition={
							reduceMotion
								? { duration: 0 }
								: {
										type: "spring",
										stiffness: 260,
										damping: 28,
									}
						}
					>
						{DIGITS.map((d) => (
							<span key={d} className="h-[1em] leading-none">
								{d}
							</span>
						))}
					</motion.span>
				</span>
			))}
		</span>
	);
}
