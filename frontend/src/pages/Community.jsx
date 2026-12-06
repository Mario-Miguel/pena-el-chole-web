import React, { useState } from "react";
import { motion } from "framer-motion";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MessageSquare, BarChart2, Bell, MessageCircle, ArrowRight, BookOpen, Cake } from "lucide-react";
import HelpIcon from "../components/layout/HelpIcon";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../components/auth/AuthContext";
import BirthdaysModal from "../components/community/BirthdaysModal";

const SugerenciasContent = React.lazy(() => import("../components/community/SuggestionsContent"));
const VotacionesContent = React.lazy(() => import("../components/community/PollsContent"));

const Loader = () => (
  <div className="flex items-center justify-center py-16">
    <div className="spinner" />
  </div>
);

function AccesoDirecto({ icon: Icon, titulo, desc, color, bg, onClick }) {
  return (
    <motion.button
      onClick={onClick}
      whileHover={{ x: 2 }}
      whileTap={{ scale: 0.98 }}
      transition={{ type: "spring", stiffness: 400, damping: 25 }}
      className="w-full flex items-center gap-3 bg-card rounded-xl border border-border/60 shadow-sm px-4 py-3 hover:border-primary/20 transition-colors text-left group"
    >
      <div className={`w-9 h-9 rounded-xl ${bg} flex items-center justify-center flex-shrink-0`}>
        <Icon className={`w-4 h-4 ${color}`} />
      </div>
      <div className="flex-1 min-w-0">
        <p className={`font-bold text-sm ${color} leading-tight`}>{titulo}</p>
        <p className="hint truncate">{desc}</p>
      </div>
      <ArrowRight className="w-4 h-4 text-muted-foreground/40 group-hover:text-brand transition-colors flex-shrink-0" />
    </motion.button>
  );
}

const containerVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07, delayChildren: 0.05 } }
};
const itemVariant = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] } }
};

export default function CommunityPage() {
  const navigate = useNavigate();
  const { sesion } = useAuth();
  const puedeEditar = sesion?.esAdmin || ["presidente", "vicepresidente", "secretario"].includes(sesion?.cargo);
  const [cumpleanosOpen, setCumpleanosOpen] = useState(false);

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className="max-w-2xl mx-auto px-4 py-8"
    >
      {/* Header */}
      <motion.div variants={itemVariant} className="flex items-center gap-3 mb-6">
        <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center">
          <MessageSquare className="w-6 h-6 text-brand" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="headline text-3xl">Comunidad</h1>
            <HelpIcon section="comunidad" />
          </div>
          <p className="muted-text">Chat, avisos, sugerencias y votaciones</p>
        </div>
      </motion.div>

      {/* Accesos directos */}
      <motion.div variants={itemVariant} className="flex flex-col gap-2 mb-6">
        <AccesoDirecto
          icon={MessageCircle}
          titulo="Chat"
          desc="Mensajes en tiempo real"
          color="text-green-700"
          bg="bg-green-50"
          onClick={() => navigate("/Chat")}
        />
        <AccesoDirecto
          icon={Bell}
          titulo="Notificaciones"
          desc="Avisos y anuncios"
          color="text-amber-700"
          bg="bg-amber-50"
          onClick={() => navigate("/Notificaciones")}
        />
        <AccesoDirecto
          icon={BookOpen}
          titulo="Galería"
          desc="Fotos y vídeos"
          color="text-purple-700"
          bg="bg-purple-50"
          onClick={() => navigate("/Memoria")}
        />
        <AccesoDirecto
          icon={Cake}
          titulo="Cumpleaños"
          desc="Próximos y calendario"
          color="text-pink-700"
          bg="bg-pink-50"
          onClick={() => setCumpleanosOpen(true)}
        />
      </motion.div>

      {/* Tabs: Votaciones y Sugerencias — DEBAJO de los accesos directos */}
      <motion.div variants={itemVariant} className="mb-6">
        <Tabs defaultValue="votaciones">
          <TabsList className="mb-4 bg-muted rounded-xl p-1 w-full grid grid-cols-2">
            <TabsTrigger value="votaciones" className="rounded-lg data-[state=active]:bg-card data-[state=active]:text-brand data-[state=active]:shadow-sm flex items-center gap-1.5 text-xs">
              <BarChart2 className="w-3.5 h-3.5" /> Votaciones
            </TabsTrigger>
            <TabsTrigger value="sugerencias" className="rounded-lg data-[state=active]:bg-card data-[state=active]:text-brand data-[state=active]:shadow-sm flex items-center gap-1.5 text-xs">
              <MessageSquare className="w-3.5 h-3.5" /> Sugerencias
            </TabsTrigger>
          </TabsList>
          <TabsContent value="votaciones">
            <React.Suspense fallback={<Loader />}>
              <VotacionesContent />
            </React.Suspense>
          </TabsContent>
          <TabsContent value="sugerencias">
            <React.Suspense fallback={<Loader />}>
              <SugerenciasContent />
            </React.Suspense>
          </TabsContent>
        </Tabs>
      </motion.div>

      <BirthdaysModal open={cumpleanosOpen} onClose={() => setCumpleanosOpen(false)} />
    </motion.div>
  );
}