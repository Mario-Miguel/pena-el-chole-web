import React from "react";
import { Trophy } from "lucide-react";
import ContestSectionPanel from "../components/contest/ContestSectionPanel";
import HelpIcon from "../components/layout/HelpIcon";

export default function ContestPage() {
  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      <div className="flex items-center gap-3 mb-8">
        <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center">
          <Trophy className="w-6 h-6 text-brand" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="headline text-3xl">Concurso</h1>
            <HelpIcon section="concurso" />
          </div>
          <p className="muted-text">Información del concurso</p>
        </div>
      </div>

      <div className="space-y-5">
        <ContestSectionPanel tipo="bases" />
        <ContestSectionPanel tipo="puntuaciones" />
        <ContestSectionPanel tipo="penalizaciones" />
      </div>
    </div>
  );
}