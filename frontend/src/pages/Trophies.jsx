import React from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Trophy, Medal } from "lucide-react";
import HelpIcon from "../components/layout/HelpIcon";

const ConcursoContent = React.lazy(() => import("../components/trophies/ContestContent"));
const ResultadosContent = React.lazy(() => import("../components/trophies/ResultsContent"));

const Loader = () => (
  <div className="flex items-center justify-center py-16">
    <div className="spinner" />
  </div>
);

export default function TrophiesPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center">
          <Trophy className="w-6 h-6 text-brand" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="headline text-3xl">Trofeos</h1>
            <HelpIcon section="trofeos" />
          </div>
          <p className="muted-text">Concurso y resultados históricos</p>
        </div>
      </div>

      <Tabs defaultValue="concurso">
        <TabsList className="mb-6 bg-muted rounded-xl p-1 w-full grid grid-cols-2">
          <TabsTrigger value="concurso" className="rounded-lg data-[state=active]:bg-card data-[state=active]:text-brand data-[state=active]:shadow-sm flex items-center gap-2">
            <Trophy className="w-4 h-4" /> Concurso
          </TabsTrigger>
          <TabsTrigger value="resultados" className="rounded-lg data-[state=active]:bg-card data-[state=active]:text-brand data-[state=active]:shadow-sm flex items-center gap-2">
            <Medal className="w-4 h-4" /> Resultados
          </TabsTrigger>
        </TabsList>

        <TabsContent value="concurso">
          <React.Suspense fallback={<Loader />}>
            <ConcursoContent />
          </React.Suspense>
        </TabsContent>
        <TabsContent value="resultados">
          <React.Suspense fallback={<Loader />}>
            <ResultadosContent />
          </React.Suspense>
        </TabsContent>
      </Tabs>
    </div>
  );
}