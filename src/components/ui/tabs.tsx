"use client";

import * as TabsPrimitive from "@radix-ui/react-tabs";
import { motion } from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";

/** Aba ativa e um id único por instância, para o indicador deslizar só dentro do próprio grupo. */
const TabsContext = React.createContext<{
	value?: string;
	indicatorId: string;
}>({
	indicatorId: "tabs-indicator",
});

function Tabs({
	className,
	value: valueProp,
	defaultValue,
	onValueChange,
	...props
}: React.ComponentProps<typeof TabsPrimitive.Root>) {
	const [uncontrolled, setUncontrolled] = React.useState(defaultValue);
	const value = valueProp ?? uncontrolled;
	const indicatorId = `tabs-indicator-${React.useId()}`;

	return (
		<TabsContext.Provider value={{ value, indicatorId }}>
			<TabsPrimitive.Root
				data-slot="tabs"
				className={cn("flex flex-col gap-2", className)}
				value={value}
				onValueChange={(next) => {
					if (valueProp === undefined) setUncontrolled(next);
					onValueChange?.(next);
				}}
				{...props}
			/>
		</TabsContext.Provider>
	);
}

function TabsList({
	className,
	...props
}: React.ComponentProps<typeof TabsPrimitive.List>) {
	return (
		<TabsPrimitive.List
			data-slot="tabs-list"
			className={cn(
				"inline-flex justify-center items-center glass p-1 border rounded-full w-fit h-10 text-muted-foreground",
				className,
			)}
			{...props}
		/>
	);
}

function TabsTrigger({
	className,
	children,
	value,
	...props
}: React.ComponentProps<typeof TabsPrimitive.Trigger>) {
	const { value: active, indicatorId } = React.useContext(TabsContext);
	const isActive = active === value;

	return (
		<TabsPrimitive.Trigger
			data-slot="tabs-trigger"
			value={value}
			className={cn(
				"isolate relative inline-flex flex-1 justify-center items-center gap-1.5 px-3 py-1 rounded-full h-full font-medium text-sm whitespace-nowrap transition-colors",
				"hover:text-foreground data-[state=active]:text-foreground",
				"focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
				"disabled:pointer-events-none disabled:opacity-50",
				"[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
				className,
			)}
			{...props}
		>
			{isActive && (
				<motion.span
					layoutId={indicatorId}
					className="-z-10 absolute inset-0 bg-(--glass-strong) shadow-glass border border-(--glass-border) rounded-full"
					transition={{ type: "spring", stiffness: 420, damping: 34 }}
				/>
			)}
			{children}
		</TabsPrimitive.Trigger>
	);
}

function TabsContent({
	className,
	children,
	...props
}: React.ComponentProps<typeof TabsPrimitive.Content>) {
	return (
		<TabsPrimitive.Content data-slot="tabs-content" asChild {...props}>
			<motion.div
				className={cn("flex-1 outline-none", className)}
				initial={{ opacity: 0, y: 8 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.28, ease: "easeOut" }}
			>
				{children}
			</motion.div>
		</TabsPrimitive.Content>
	);
}

export { Tabs, TabsContent, TabsList, TabsTrigger };
