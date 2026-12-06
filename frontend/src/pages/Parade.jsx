import React from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Theater, Trophy, Medal } from "lucide-react";
import HelpIcon from "../components/layout/HelpIcon";

const ObraContent = React.lazy(() => import("../components/trophies/PlayContent"));
const ResultadosContent = React.lazy(() => import("../components/trophies/ResultsContent"));
const ConcursoContent = React.lazy(() => import("../components/trophies/ContestContent"));

const Loader = () => (
  <div className="flex items-center justify-center py-16">
    <div className="spinner" />
  </div>
);

export default function ParadePage() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center">
          <span className="text-2xl">🎪</span>
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="headline text-3xl">Desfile</h1>
            <HelpIcon section="desfile" />
          </div>
          <p className="muted-text">Obra, concurso y resultados históricos</p>
        </div>
      </div>

      <Tabs defaultValue="obra">
        <TabsList className="mb-6 bg-muted rounded-xl p-1 w-full grid grid-cols-3">
          <TabsTrigger value="obra" className="rounded-lg data-[state=active]:bg-card data-[state=active]:text-brand data-[state=active]:shadow-sm flex items-center gap-2">
            <Theater className="w-4 h-4" /> Obra
          </TabsTrigger>
          <TabsTrigger value="resultados" className="rounded-lg data-[state=active]:bg-card data-[state=active]:text-brand data-[state=active]:shadow-sm flex items-center gap-2">
            <Medal className="w-4 h-4" /> Resultados
          </TabsTrigger>
          <TabsTrigger value="concurso" className="rounded-lg data-[state=active]:bg-card data-[state=active]:text-brand data-[state=active]:shadow-sm flex items-center gap-2">
            <Trophy className="w-4 h-4" /> Concurso
          </TabsTrigger>
        </TabsList>

        <TabsContent value="obra">
          <React.Suspense fallback={<Loader />}>
            <ObraContent />
          </React.Suspense>
        </TabsContent>
        <TabsContent value="resultados">
          <React.Suspense fallback={<Loader />}>
            <ResultadosContent />
          </React.Suspense>
        </TabsContent>
        <TabsContent value="concurso">
          <React.Suspense fallback={<Loader />}>
            <ConcursoContent />
          </React.Suspense>
        </TabsContent>
      </Tabs>
    </div>
  );
}