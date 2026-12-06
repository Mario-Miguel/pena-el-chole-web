import type { ReactNode } from "react";
import { CalendarDays, Compass, Eye, PanelLeft } from "lucide-react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import type { Session } from "@/api/client";
import NotesButton from "@/components/notes/NotesButton";
import NotificationBell from "@/components/notifications/NotificationBell";
import SocialButton from "@/components/social/SocialButton";
import { useAppName } from "../hooks";
import { initials } from "@/shared/lib/names";
import type { UiPrefs } from "../types";
import { ThemeToggle } from "./ThemeToggle";
import { GlobalSearch } from "./GlobalSearch";
import { HamburgerMenu } from "./HamburgerMenu";
import { PageTitle } from "./PageTitle";

interface AppHeaderProps {
  sesion: Session;
  nombrePagina: string;
  preferencias: UiPrefs;
  barraLateralOculta: boolean;
  onAlternarBarraLateral: () => void;
  onTour: () => void;
}

/** Cabecera fija con el color primario (configurable en Ajustes). */
export function AppHeader({
  sesion, nombrePagina, preferencias: p, barraLateralOculta, onAlternarBarraLateral, onTour,
}: AppHeaderProps) {
  const nombreApp = useAppName();
  const fecha = new Date().toLocaleDateString("es-ES", { weekday: "short", day: "numeric", month: "short" });

  return (
    <header className="pt-safe pl-safe pr-safe sticky top-0 z-40 bg-primary text-primary-foreground shadow-lg">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3">
        <Link to={createPageUrl("Inicio")} className="flex min-w-0 items-center gap-2">
          <img src="/logo.jpg" alt="logo" className="h-11 w-11 shrink-0 rounded-lg object-cover shadow-md sm:h-12 sm:w-12" />
          <div className="flex min-w-0 flex-col justify-center">
            <span
              className="truncate"
              style={{ fontFamily: "'Limelight', cursive", fontSize: "clamp(1.15rem, 5vw, 1.75rem)", letterSpacing: "0.05em", lineHeight: 1 }}
            >
              {nombreApp}
            </span>
            <PageTitle />
          </div>
        </Link>

        <div className="hidden items-center gap-1.5 text-xs font-medium text-primary-foreground/60 lg:flex">
          <CalendarDays className="h-4 w-4" />
          <span className="capitalize">{fecha}</span>
        </div>

        <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
          <BotonCabecera
            className="hidden md:flex"
            onClick={onAlternarBarraLateral}
            titulo={barraLateralOculta ? "Mostrar barra lateral" : "Ocultar barra lateral"}
            dataTour="sidebar-toggle"
          >
            <PanelLeft className="h-5 w-5" />
          </BotonCabecera>
          {sesion.soloLectura && (
            <span className="hidden items-center gap-1 rounded-lg bg-primary-foreground/15 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-primary-foreground/90 sm:inline-flex">
              <Eye className="h-3 w-3" /> Solo lectura
            </span>
          )}
          {p.botonTema && <ThemeToggle />}
          <BotonCabecera className="hidden md:flex" onClick={onTour} titulo="Tour guiado de esta sección" dataTour="tour-button">
            <Compass className="h-5 w-5" />
          </BotonCabecera>
          {p.instagram && <SocialButton red="instagram" />}
          {p.tiktok && <SocialButton red="tiktok" />}
          {p.busqueda && <GlobalSearch />}
          {p.notasEnCabecera && <NotesButton variant="header" />}
          {p.campanaNotificaciones && <NotificationBell />}
          {p.avatar && nombrePagina !== "Inicio" && (
            <Link to={createPageUrl("Perfil")} aria-label="Mi perfil" className="flex h-10 w-10 items-center justify-center">
              <span className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border-2 border-primary-foreground/30 bg-primary-foreground/20 shadow transition-colors hover:border-primary-foreground/60">
                {sesion.avatarUrl
                  ? <img src={sesion.avatarUrl} alt="" className="h-full w-full object-cover" />
                  : <span className="text-sm font-bold">{initials(sesion.nombre)}</span>}
              </span>
            </Link>
          )}
          {p.hamburguesa && <HamburgerMenu />}
        </div>
      </div>
    </header>
  );
}

interface BotonCabeceraProps {
  onClick: () => void;
  titulo: string;
  dataTour?: string;
  className?: string;
  children: ReactNode;
}

function BotonCabecera({ onClick, titulo, dataTour, className = "", children }: BotonCabeceraProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={titulo}
      aria-label={titulo}
      data-tour={dataTour}
      className={`${className} h-10 w-10 items-center justify-center rounded-xl text-primary-foreground/80 transition-colors hover:bg-primary-foreground/15 hover:text-primary-foreground`}
    >
      {children}
    </button>
  );
}
