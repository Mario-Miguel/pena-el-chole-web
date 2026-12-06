import React, { useState } from "react";
import { motion } from "framer-motion";
import DocumentsContent from "../components/secretary/DocumentsContent";
import MeetingMinutesContent from "../components/secretary/MeetingMinutesContent";

const TABS = [
  { id: "documentos", label: "Documentación", emoji: "📄" },
  { id: "actas",      label: "Actas",          emoji: "📋" },
];

export default function SecretaryPage() {
  const [tab, setTab] = useState("documentos");

  return (
    <div className="max-w-2xl mx-auto px-4 py-6">
      {/* Header */}
      <div className="flex items-center gap-3 mb-5">
        <div className="w-10 h-10 rounded-xl bg-purple-50 flex items-center justify-center">
          <span className="text-xl">🗂️</span>
        </div>
        <div>
          <h1 className="headline text-2xl">Secretaría</h1>
          <p className="hint">Documentos · Actas de reunión</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="panel flex gap-1.5 mb-5 p-1">
        {TABS.map(t => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-all ${
              tab === t.id
                ? "bg-card text-brand shadow-sm"
                : "text-muted-foreground/80 hover:text-foreground/70"
            } min-h-9`}
          >
            <span>{t.emoji}</span>
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      <motion.div
        key={tab}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.15 }}
      >
        {tab === "documentos" && <DocumentsContent />}
        {tab === "actas"      && <MeetingMinutesContent />}
      </motion.div>
    </div>
  );
}