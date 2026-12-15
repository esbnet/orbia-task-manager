"use client";

import Logo from "@/components/logo";
import { playStartupSoundOnce } from "@/lib/sounds";
import { motion } from "motion/react";
import { useEffect } from "react";
import { MainNav } from "./main-nav";
import { ThemeSwitch } from "./theme-switch";
import { UserMenu } from "./user-menu";

/** Header fixo da área logada: logo, navegação principal, tema e menu do usuário. */
export function Header() {
	// O header só aparece na área logada: é o "início" do app para o som de abertura.
	useEffect(() => playStartupSoundOnce(), []);

	return (
		<motion.header
			initial={{ opacity: 0, y: -12 }}
			animate={{ opacity: 1, y: 0 }}
			transition={{ duration: 0.4, ease: "easeOut" }}
			className="top-0 z-40 sticky bg-background/80 supports-[backdrop-filter]:bg-background/60 backdrop-blur-md border-b w-full"
		>
			<div className="flex justify-between items-center gap-3 px-4 md:px-6 h-16">
				<Logo compact />
				<MainNav />
				<div className="flex items-center gap-2">
					<div className="hidden sm:block">
						<ThemeSwitch />
					</div>
					<UserMenu />
				</div>
			</div>
		</motion.header>
	);
}
