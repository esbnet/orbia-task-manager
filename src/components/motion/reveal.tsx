"use client";

import { cn } from "@/lib/utils";
import { motion } from "motion/react";

/**
 * Entrada suave (sobe e aparece) ao montar. `delay` em segundos permite
 * escalonar itens de uma grade: delay={index * 0.05}.
 */
export function Reveal({
	children,
	delay = 0,
	className,
}: {
	children: React.ReactNode;
	delay?: number;
	className?: string;
}) {
	return (
		<motion.div
			className={cn(className)}
			initial={{ opacity: 0, y: 14 }}
			animate={{ opacity: 1, y: 0 }}
			transition={{ delay, duration: 0.4, ease: "easeOut" }}
		>
			{children}
		</motion.div>
	);
}
