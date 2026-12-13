"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { PageHeader } from "@/components/layout/page-header";
import { GeneralSettings } from "@/components/settings/general-settings";
import { TagsSettings } from "@/components/settings/tags-settings";
import { TagsProvider } from "@/contexts/tags-context";
import { BellIcon, DatabaseBackupIcon } from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = {
	title: "Configurações - Orbia",
	description: "Configure suas preferências e opções do sistema"
};

export default function SettingsPage() {
	return (
		<TagsProvider>
			<div className="flex flex-col gap-6 mx-auto p-4 md:p-6 max-w-7xl">
				<PageHeader
					title="Configurações"
					description="Configure suas preferências e opções do sistema"
				/>

				<Tabs defaultValue="general" className="w-full">
					<TabsList className="max-w-full">
						<TabsTrigger value="general">Geral</TabsTrigger>
						<TabsTrigger value="tags">Tags</TabsTrigger>
						<TabsTrigger value="notifications">
							Notificações
						</TabsTrigger>
						<TabsTrigger value="backup">Backup</TabsTrigger>
					</TabsList>

					<TabsContent value="tags" className="mt-6">
						<TagsSettings />
					</TabsContent>

					<TabsContent value="general" className="mt-6">
						<GeneralSettings />
					</TabsContent>

					<TabsContent value="notifications" className="mt-6">
						<div className="flex flex-col items-center gap-3 py-16 border border-dashed rounded-2xl text-muted-foreground text-center">
							<BellIcon className="size-8 opacity-60" />
							<p className="font-medium text-foreground">Notificações</p>
							<p className="text-sm">Em breve você poderá configurar isto por aqui.</p>
						</div>
					</TabsContent>

					<TabsContent value="backup" className="mt-6">
						<div className="flex flex-col items-center gap-3 py-16 border border-dashed rounded-2xl text-muted-foreground text-center">
							<DatabaseBackupIcon className="size-8 opacity-60" />
							<p className="font-medium text-foreground">Backup</p>
							<p className="text-sm">Em breve você poderá configurar isto por aqui.</p>
						</div>
					</TabsContent>
				</Tabs>
			</div>
		</TagsProvider>
	);
}
