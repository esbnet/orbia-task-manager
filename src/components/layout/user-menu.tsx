"use client";

import { ChevronDown } from "@/components/animate-ui/icons/chevron-down";
import { Globe } from "@/components/animate-ui/icons/globe";
import { LogOut } from "@/components/animate-ui/icons/log-out";
import { Settings } from "@/components/animate-ui/icons/settings";
import { SunMoon } from "@/components/animate-ui/icons/sun-moon";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { usePushNotifications } from "@/hooks/use-push-notifications";
import { useTranslation } from "@/hooks/use-translation";
import { useUserConfig } from "@/hooks/use-user-config";
import { LOCALE_COOKIE, type Locale } from "@/i18n/shared";
import { cn } from "@/lib/utils";
import { AnimateIcon } from "@animate-ui/react/icons";
import { Bell, BellOff, Check } from "lucide-react";
import { motion } from "motion/react";
import { signOut, useSession } from "next-auth/react";
import { useTheme } from "next-themes";
import { useRouter } from "next/navigation";
import { useState } from "react";

const LANGUAGES: { code: Locale; name: string }[] = [
	{ code: "pt-BR", name: "🇧🇷 Português" },
	{ code: "en-US", name: "🇺🇸 English" },
	{ code: "es-ES", name: "🇪🇸 Español" },
];

/** Menu do usuário no header: idioma, tema do sistema, configurações e saída. */
export function UserMenu() {
	const { data: session } = useSession();
	const { theme, setTheme, resolvedTheme } = useTheme();
	const { t, changeLocale, locale } = useTranslation();
	const { config, updateConfig } = useUserConfig();
	const push = usePushNotifications();
	const router = useRouter();
	const [open, setOpen] = useState(false);

	const user = session?.user;
	const initials =
		user?.name
			?.split(" ")
			.map((n) => n[0])
			.slice(0, 2)
			.join("")
			.toUpperCase() || "U";

	const handleLanguageChange = async (code: Locale) => {
		setOpen(false);
		document.cookie = `${LOCALE_COOKIE}=${code}; path=/; SameSite=Lax`;
		changeLocale(code);
		await updateConfig({ ...config, language: code });
		window.location.reload();
	};

	const followsSystem = theme === "system";

	return (
		<DropdownMenu open={open} onOpenChange={setOpen}>
			<DropdownMenuTrigger
				aria-label={t("navigation.userMenu")}
				className="flex items-center gap-2 hover:bg-accent p-1 md:pr-2.5 border rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring text-sm transition-colors"
			>
				<Avatar className="w-7 h-7">
					<AvatarImage
						src={user?.image || ""}
						alt={user?.name || ""}
					/>
					<AvatarFallback className="text-xs">
						{initials}
					</AvatarFallback>
				</Avatar>
				<span className="hidden md:block max-w-32 truncate">
					{user?.name?.split(" ")[0] || "Usuário"}
				</span>
				<motion.span
					className="hidden md:flex"
					animate={{ rotate: open ? 180 : 0 }}
					transition={{ type: "spring", stiffness: 400, damping: 28 }}
				>
					<ChevronDown size={14} />
				</motion.span>
			</DropdownMenuTrigger>

			<DropdownMenuContent align="end" sideOffset={8} className="w-60">
				<DropdownMenuLabel className="font-normal">
					<p className="font-medium text-sm truncate">{user?.name}</p>
					<p className="text-muted-foreground text-xs truncate">
						{user?.email}
					</p>
				</DropdownMenuLabel>

				<DropdownMenuSeparator />

				<AnimateIcon animateOnHover asChild>
					<DropdownMenuItem
						onSelect={(event) => {
							event.preventDefault();
							setTheme(
								followsSystem
									? (resolvedTheme ?? "light")
									: "system",
							);
						}}
					>
						<SunMoon size={16} />
						<span className="flex-1">
							{t("navigation.systemTheme")}
						</span>
						{followsSystem && (
							<Check className="w-4 h-4 text-primary" />
						)}
					</DropdownMenuItem>
				</AnimateIcon>

				<AnimateIcon animateOnHover asChild>
					<DropdownMenuItem
						className="sm:hidden"
						onSelect={(event) => {
							event.preventDefault();
							setTheme(
								resolvedTheme === "dark" ? "light" : "dark",
							);
						}}
					>
						<SunMoon size={16} />
						<span className="flex-1">
							{t("navigation.darkMode")}
						</span>
						{resolvedTheme === "dark" && (
							<Check className="w-4 h-4 text-primary" />
						)}
					</DropdownMenuItem>
				</AnimateIcon>

				<DropdownMenuItem
					disabled={
						push.busy ||
						push.status === "checking" ||
						push.status === "unsupported" ||
						push.status === "blocked"
					}
					onSelect={(event) => {
						event.preventDefault();
						void push.toggle();
					}}
				>
					{push.status === "enabled" ? (
						<Bell className="w-4 h-4" />
					) : (
						<BellOff className="w-4 h-4" />
					)}
					<span className="flex flex-col flex-1">
						{t("navigation.notifications")}
						{(push.status === "blocked" ||
							push.status === "unsupported") && (
							<span className="text-muted-foreground text-xs">
								{push.status === "blocked"
									? t("navigation.notificationsBlocked")
									: t("navigation.notificationsUnsupported")}
							</span>
						)}
					</span>
					{push.status === "enabled" && (
						<Check className="w-4 h-4 text-primary" />
					)}
				</DropdownMenuItem>

				<DropdownMenuSeparator />

				<DropdownMenuLabel className="text-muted-foreground text-xs">
					{t("navigation.language")}
				</DropdownMenuLabel>
				{LANGUAGES.map((lang) => (
					<AnimateIcon key={lang.code} animateOnHover asChild>
						<DropdownMenuItem
							onSelect={() => handleLanguageChange(lang.code)}
							className={cn(
								locale === lang.code && "bg-accent/60",
							)}
						>
							<Globe size={16} />
							<span className="flex-1">{lang.name}</span>
							{locale === lang.code && (
								<Check className="w-4 h-4 text-primary" />
							)}
						</DropdownMenuItem>
					</AnimateIcon>
				))}

				<DropdownMenuSeparator />

				<AnimateIcon animateOnHover asChild>
					<DropdownMenuItem onSelect={() => router.push("/settings")}>
						<Settings size={16} />
						{t("navigation.settings")}
					</DropdownMenuItem>
				</AnimateIcon>

				<AnimateIcon animateOnHover asChild>
					<DropdownMenuItem
						variant="destructive"
						onSelect={() => signOut()}
					>
						<LogOut size={16} />
						{t("navigation.signOut")}
					</DropdownMenuItem>
				</AnimateIcon>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
