"use client";

import { Moon } from "@/components/animate-ui/icons/moon";
import { Sun } from "@/components/animate-ui/icons/sun";
import { LiquidSwitch } from "@/components/spaceui/liquid-switch";
import { useTranslation } from "@/hooks/use-translation";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

/** Alterna entre tema claro e escuro com o Liquid Switch, ladeado por sol e lua. */
export function ThemeSwitch() {
	const { resolvedTheme, setTheme } = useTheme();
	const { t } = useTranslation();
	const [mounted, setMounted] = useState(false);

	useEffect(() => setMounted(true), []);

	// O tema só é conhecido no cliente; reserva o espaço para não deslocar o header.
	if (!mounted) return <div className="w-[104px] h-8" aria-hidden="true" />;

	const isDark = resolvedTheme === "dark";

	return (
		<div className="flex items-center gap-1 text-muted-foreground">
			<Sun
				size={16}
				animate={!isDark}
				className={isDark ? "opacity-50" : "text-amber-500"}
				aria-hidden="true"
			/>
			{/* O switch original mede 92×46 px; a escala o encaixa no header sem afetar o arraste. */}
			<div className="relative w-[60px] h-8">
				<LiquidSwitch
					checked={isDark}
					onCheckedChange={(dark) =>
						setTheme(dark ? "dark" : "light")
					}
					aria-label={t("navigation.darkMode")}
					className="top-1/2 left-1/2 absolute p-0 -translate-x-1/2 -translate-y-1/2 scale-[0.62]"
				/>
			</div>
			<Moon
				size={16}
				animate={isDark}
				className={isDark ? "text-sky-300" : "opacity-50"}
				aria-hidden="true"
			/>
		</div>
	);
}
