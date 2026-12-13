"use client";

import { MotionConfig } from "motion/react";

/**
 * Configuração global das animações: respeita "reduzir movimento" do sistema
 * operacional, desligando transformações e mantendo só mudanças de opacidade.
 */
export function MotionProvider({ children }: { children: React.ReactNode }) {
	return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
