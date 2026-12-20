"use client";

import { useTheme } from "next-themes";
import { Toaster as Sonner, type ToasterProps } from "sonner";

const Toaster = ({ ...props }: ToasterProps) => {
	const { theme = "system" } = useTheme();

	return (
		<Sonner
			theme={theme as ToasterProps["theme"]}
			className="toaster group"
			style={
				{
					"--normal-bg": "var(--glass-strong)",
					"--normal-text": "var(--popover-foreground)",
					"--normal-border": "var(--glass-border)",
				} as React.CSSProperties
			}
			toastOptions={{
				classNames: {
					toast: "backdrop-blur-xl backdrop-saturate-150 shadow-glass-lg! rounded-xl!",
				},
			}}
			{...props}
		/>
	);
};

export { Toaster };
