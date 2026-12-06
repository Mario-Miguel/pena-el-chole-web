import { withBackend } from "@/components/shared/UnderConstruction";
import React from "react";
import ContestSectionPanel from "../contest/ContestSectionPanel";

function ConcursoContent() {
  return (
    <div className="space-y-5">
      <ContestSectionPanel tipo="bases" />
      <ContestSectionPanel tipo="puntuaciones" />
      <ContestSectionPanel tipo="penalizaciones" />
    </div>
  );
}

export default withBackend(ConcursoContent, ["ConcursoSeccion"]);
