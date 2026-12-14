"use client";

import { ChartColumn } from "@/components/animate-ui/icons/chart-column";
import { CheckCheck } from "@/components/animate-ui/icons/check-check";
import { Gauge } from "@/components/animate-ui/icons/gauge";
import { House } from "@/components/animate-ui/icons/house";
import { Kanban } from "@/components/animate-ui/icons/kanban";
import { LayoutDashboard } from "@/components/animate-ui/icons/layout-dashboard";
import { useTranslation } from "@/hooks/use-translation";
import { cn } from "@/lib/utils";
import { AnimateIcon } from "@animate-ui/react/icons";
import { motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_ITEMS = [
	{ href: "/", labelKey: "navigation.home", Icon: House },
	{ href: "/tasks", labelKey: "navigation.tasks", Icon: CheckCheck },
	{
		href: "/dashboard",
		labelKey: "navigation.dashboard",
		Icon: LayoutDashboard,
	},
	{ href: "/analytics", labelKey: "navigation.analytics", Icon: ChartColumn },
	{ href: "/metrics", labelKey: "navigation.metrics", Icon: Gauge },
	{ href: "/organize", labelKey: "navigation.organize", Icon: Kanban },
] as const;

function isActive(pathname: string, href: string) {
	return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

/**
 * Navegação principal: um trilho com um indicador que desliza até a página
 * ativa. Em telas pequenas mostra só os ícones (o texto continua acessível).
 */
export function MainNav({ className }: { className?: string }) {
	const pathname = usePathname();
	const { t } = useTranslation();

	return (
		<nav aria-label={t("navigation.mainMenu")} className={className}>
			<ul className="flex items-center gap-0.5 bg-muted/60 p-1 border rounded-full">
				{NAV_ITEMS.map(({ href, labelKey, Icon }) => {
					const active = isActive(pathname, href);
					return (
						<li key={href}>
							<AnimateIcon animateOnHover asChild>
								<Link
									href={href}
									aria-current={active ? "page" : undefined}
									className={cn(
										"isolate relative flex items-center gap-2 px-3 py-1.5 rounded-full outline-none font-medium text-sm transition-colors",
										"focus-visible:ring-2 focus-visible:ring-ring",
										active
											? "text-foreground"
											: "text-muted-foreground hover:text-foreground",
									)}
								>
									{active && (
										<motion.span
											layoutId="main-nav-active"
											className="-z-10 absolute inset-0 bg-background shadow-sm border rounded-full"
											transition={{
												type: "spring",
												stiffness: 420,
												damping: 34,
											}}
										/>
									)}
									<Icon size={16} className="relative" />
									<span className="relative sr-only lg:not-sr-only">
										{t(labelKey)}
									</span>
								</Link>
							</AnimateIcon>
						</li>
					);
				})}
			</ul>
		</nav>
	);
}
