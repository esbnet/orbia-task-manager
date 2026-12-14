import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { PageHeader } from "@/components/layout/page-header";
import { FocusMode } from "@/components/organization/focus-mode";
import { TaskOrganizer } from "@/components/organization/task-organizer";
import { TimeEstimator } from "@/components/organization/time-estimator";

export default function OrganizePage() {
  return (
    <div className="flex flex-col gap-6 mx-auto p-4 md:p-6 max-w-7xl">
      <PageHeader
        title="Ferramentas de Organização"
        description="Organize suas tarefas com ferramentas avançadas de produtividade"
      />

      <Tabs defaultValue="organizer" className="space-y-6">
        <TabsList className="max-w-full">
          <TabsTrigger value="organizer">Organizador</TabsTrigger>
          <TabsTrigger value="focus">Modo Foco</TabsTrigger>
          <TabsTrigger value="estimator">Estimador</TabsTrigger>
        </TabsList>

        <TabsContent value="organizer" className="space-y-6">
          <TaskOrganizer />
        </TabsContent>

        <TabsContent value="focus" className="space-y-6">
          <FocusMode />
        </TabsContent>

        <TabsContent value="estimator" className="space-y-6">
          <TimeEstimator />
        </TabsContent>
      </Tabs>
    </div>
  );
}