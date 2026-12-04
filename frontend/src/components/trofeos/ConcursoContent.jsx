import { conBackend } from "@/components/shared/EnConstruccion";
import React from "react";
import ConcursoSeccionPanel from "../concurso/ConcursoSeccionPanel";

function ConcursoContent() {
  return (
    <div className="space-y-5">
      <ConcursoSeccionPanel tipo="bases" />
      <ConcursoSeccionPanel tipo="puntuaciones" />
      <ConcursoSeccionPanel tipo="penalizaciones" />
    </div>
  );
}

export default conBackend(ConcursoContent, ["ConcursoSeccion"]);
