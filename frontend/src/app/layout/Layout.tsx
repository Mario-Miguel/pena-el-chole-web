// Shell de la app: cabecera, barra lateral (escritorio), barra inferior (móvil),
// burbujas flotantes, avisos y tour. App.jsx lo monta en cada ruta (vía src/Layout.jsx).

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { api } from "@/api/client";
import { AuthProvider, useAuth } from "@/app/auth/AuthContext";
import { usePreferencesSync } from "@/app/preferences";
import ChatBubble from "@/components/chat/ChatBubble";
import NotesBubble from "@/components/notes/NotesBubble";
import NotifPushBanner from "@/components/notifications/NotifPushBanner";
import TourOverlay from "@/components/tour/TourOverlay";
import { TOUR_SECCIONES } from "@/lib/tourData";
import { syncAppConfigFromDB } from "@/lib/appConfig";
import { Loading } from "@/shared/ui";
import { cn } from "@/lib/utils";
import { readBoolean, useLandscape, useBottomBarState, useUiPrefs } from "./hooks";
import { useWindowEvent, useSyncedValue } from "@/shared/hooks/useWindowEvent";
import { bottomPadding } from "./logic";
import { useBrowserNotifications } from "./browserNotifications";
import { AppHeader } from "./components/AppHeader";
import { AppSidebar } from "./components/AppSidebar";
import { BottomBar } from "./components/BottomBar";
import { Breadcrumbs } from "./components/Breadcrumbs";

// Fuente Limelight del nombre de la app
if (typeof document !== "undefined" && !document.getElementById("limelight-font")) {
  const enlace = document.createElement("link");
  enlace.id = "limelight-font";
  enlace.rel = "stylesheet";
  enlace.href = "https://fonts.googleapis.com/css2?family=Limelight&display=swap";
  document.head.appendChild(enlace);
}

const PAGINAS_PUBLICAS = ["Acceso"];
/** Si la pestaña vuelve tras más de 5 min oculta, se recarga la app. */
const RECARGA_TRAS_MS = 5 * 60 * 1000;

type Tour = (typeof TOUR_SECCIONES)[number];

interface LayoutProps {
  children: ReactNode;
  currentPageName: string;
}

export default function Layout({ children, currentPageName }: LayoutProps) {
  return (
    <AuthProvider>
      <ContenidoApp nombrePagina={currentPageName}>{children}</ContenidoApp>
    </AuthProvider>
  );
}

function useRecargaTrasInactividad() {
  useEffect(() => {
    let ocultaDesde: number | null = null;
    const alCambiar = () => {
      if (document.visibilityState === "hidden") ocultaDesde = Date.now();
      else if (ocultaDesde && Date.now() - ocultaDesde > RECARGA_TRAS_MS) window.location.reload();
    };
    document.addEventListener("visibilitychange", alCambiar);
    return () => document.removeEventListener("visibilitychange", alCambiar);
  }, []);
}

function ContenidoApp({ children, nombrePagina }: { children: ReactNode; nombrePagina: string }) {
  const { sesion, loading } = useAuth();
  const navigate = useNavigate();
  const preferencias = useUiPrefs();
  const barra = useBottomBarState();
  const apaisado = useLandscape();
  const [plegada, setPlegada] = useState(() => readBoolean("pena_sidebar_collapsed"));
  const lateralOculta = useSyncedValue(() => readBoolean("pena_sidebar_hidden"), ["sidebarVisibilityChanged"]);
  const [tour, setTour] = useState<Tour | null>(null);
  const esPublica = PAGINAS_PUBLICAS.includes(nombrePagina);

  useWindowEvent(["startTour"], e => setTour((e as CustomEvent<Tour>).detail));
  useEffect(() => { void syncAppConfigFromDB(api); }, []);
  useRecargaTrasInactividad();
  useBrowserNotifications(!!sesion);
  usePreferencesSync(sesion);

  useEffect(() => {
    if (loading) return;
    if (!sesion && !esPublica) window.location.href = createPageUrl("Acceso");
    if (sesion && nombrePagina === "Acceso") window.location.href = createPageUrl("Inicio");
  }, [sesion, loading, esPublica, nombrePagina]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loading />
      </div>
    );
  }
  if (esPublica) return <>{children}</>;
  if (!sesion) return null;

  const alternarPlegada = () => {
    localStorage.setItem("pena_sidebar_collapsed", String(!plegada));
    setPlegada(!plegada);
  };
  const alternarLateral = () => {
    localStorage.setItem("pena_sidebar_hidden", String(!lateralOculta));
    window.dispatchEvent(new Event("sidebarVisibilityChanged"));
  };
  const empezarTour = () => {
    const delaPagina = TOUR_SECCIONES.find(t => t.page === nombrePagina);
    if (delaPagina) setTour(delaPagina);
    else navigate("/TourGuia");
  };

  const burbujaChat = nombrePagina !== "Chat" && preferencias.burbujaChat;
  // NotasBubble no se pinta para el admin
  const burbujaNotas = nombrePagina !== "NotasPersonales" && preferencias.burbujaNotas;
  const relleno = bottomPadding({
    barraInferior: barra.mostrada && !apaisado,
    accesosVisibles: barra.accesosVisibles,
    burbujaChat,
    burbujaNotas: burbujaNotas && !sesion.esAdmin,
  });

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <AppHeader
        sesion={sesion}
        nombrePagina={nombrePagina}
        preferencias={preferencias}
        barraLateralOculta={lateralOculta}
        onAlternarBarraLateral={alternarLateral}
        onTour={empezarTour}
      />

      <div className="flex min-h-0 flex-1">
        {!lateralOculta && <AppSidebar plegada={plegada} onAlternarPlegada={alternarPlegada} />}
        <div className={cn("flex min-w-0 flex-1 flex-col", barra.mostrada && apaisado && "pl-14 md:pl-0")}>
          {preferencias.migasDePan && <Breadcrumbs />}
          <main
            className="app-bottom-padding flex-1"
            style={{ "--relleno-movil": `${relleno.movil}px`, "--relleno-escritorio": `${relleno.escritorio}px` } as CSSProperties}
          >
            {children}
          </main>
        </div>
      </div>

      {/* Las burbujas se colocan con `bottom` fijo; esta capa las sube por encima del safe-area */}
      {(burbujaChat || burbujaNotas) && (
        <div className="safe-floating-layer">
          {burbujaChat && <ChatBubble />}
          {burbujaNotas && <NotesBubble />}
        </div>
      )}
      <BottomBar />
      <NotifPushBanner />
      {tour && <TourOverlay tour={tour} onClose={() => setTour(null)} onComplete={() => setTour(null)} />}
    </div>
  );
}
