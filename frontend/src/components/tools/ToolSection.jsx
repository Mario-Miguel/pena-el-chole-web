import React, { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function ToolSection({ titulo, icon: Icon, iconColor, bgColor, children, defaultOpen = false }) {
  const [abierto, setAbierto] = useState(defaultOpen);
  return (
    <div className="card overflow-hidden">
      <button onClick={() => setAbierto(v => !v)} className="w-full flex items-center gap-3 px-5 py-4 text-left hover:bg-muted/50 transition-colors">
        <div className={`w-9 h-9 rounded-xl ${bgColor} flex items-center justify-center flex-shrink-0`}>
          <Icon className={`w-5 h-5 ${iconColor}`} />
        </div>
        <span className="flex-1 font-bold text-foreground text-sm">{titulo}</span>
        {abierto ? <ChevronUp className="w-4 h-4 text-muted-foreground/80 flex-shrink-0" /> : <ChevronDown className="w-4 h-4 text-muted-foreground/80 flex-shrink-0" />}
      </button>
      <AnimatePresence>
        {abierto && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22 }} className="overflow-hidden">
            <div className="px-5 pb-5 border-t border-border/40 pt-4">
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}