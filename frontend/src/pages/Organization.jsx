import React from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CheckSquare, Users, CalendarDays, ClipboardList } from "lucide-react";
import HelpIcon from "../components/layout/HelpIcon";

const TareasContent = React.lazy(() => import("../components/organization/TasksContent"));
const GruposContent = React.lazy(() => import("../components/organization/GroupsContent"));
const PlazosContent = React.lazy(() => import("../components/organization/DeadlinesContent"));
const KanbanTareas = React.lazy(() => import("../components/tasks/TaskKanban"));

const Loader = () => (
  <div className="flex items-center justify-center py-16">
    <div className="spinner" />
  </div>
);

export default function OrganizationPage() {
  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center">
          <CheckSquare className="w-6 h-6 text-brand" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="headline text-3xl">Organización</h1>
            <HelpIcon section="organizacion" />
          </div>
          <p className="muted-text">Tareas, grupos, plazos y reuniones</p>
        </div>
      </div>

      <Tabs defaultValue="tareas">
        <TabsList className="mb-6 bg-muted rounded-xl p-1 w-full grid grid-cols-4">
          <TabsTrigger value="tareas" className="rounded-lg data-[state=active]:bg-card data-[state=active]:text-brand data-[state=active]:shadow-sm flex items-center gap-1.5 text-xs sm:text-sm">
            <CheckSquare className="w-4 h-4" /> Tareas
          </TabsTrigger>
          <TabsTrigger value="grupos" className="rounded-lg data-[state=active]:bg-card data-[state=active]:text-brand data-[state=active]:shadow-sm flex items-center gap-1.5 text-xs sm:text-sm">
            <Users className="w-4 h-4" /> Grupos
          </TabsTrigger>
          <TabsTrigger value="plazos" className="rounded-lg data-[state=active]:bg-card data-[state=active]:text-brand data-[state=active]:shadow-sm flex items-center gap-1.5 text-xs sm:text-sm">
            <CalendarDays className="w-4 h-4" /> Plazos
          </TabsTrigger>
          <TabsTrigger value="reuniones" className="rounded-lg data-[state=active]:bg-card data-[state=active]:text-brand data-[state=active]:shadow-sm flex items-center gap-1.5 text-xs sm:text-sm">
            <ClipboardList className="w-4 h-4" /> Reuniones
          </TabsTrigger>
        </TabsList>

        <TabsContent value="tareas">
          <React.Suspense fallback={<Loader />}>
            <TareasContent />
          </React.Suspense>
        </TabsContent>
        <TabsContent value="grupos">
          <React.Suspense fallback={<Loader />}>
            <GruposContent />
          </React.Suspense>
        </TabsContent>
        <TabsContent value="plazos">
          <React.Suspense fallback={<Loader />}>
            <PlazosContent />
          </React.Suspense>
        </TabsContent>
        <TabsContent value="reuniones">
          <React.Suspense fallback={<Loader />}>
            <KanbanTareas />
          </React.Suspense>
        </TabsContent>
      </Tabs>
    </div>
  );
}