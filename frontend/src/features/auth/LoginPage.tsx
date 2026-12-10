import { useState } from "react";
import { motion } from "framer-motion";
import { LogIn, Users } from "lucide-react";
import { useAuth } from "@/app/auth/AuthContext";
import { SegmentedControl } from "@/shared/ui";
import { createPageUrl } from "@/utils";
import { useLoginUsers } from "./api";
import { PasswordLoginForm } from "./components/PasswordLoginForm";
import { QuickMemberPicker } from "./components/QuickMemberPicker";
import { GoogleLoginSection } from "./components/GoogleLoginSection";

type Modo = "form" | "quick";

const MODOS = [
  { value: "form", label: <span className="inline-flex items-center gap-1.5"><LogIn className="h-3.5 w-3.5" /> Acceso</span> },
  { value: "quick", label: <span className="inline-flex items-center gap-1.5"><Users className="h-3.5 w-3.5" /> Miembros</span> },
] as const;

/** Recarga completa al entrar, para que el resto de la app arranque con la sesión. */
const irAInicio = () => { window.location.href = createPageUrl("Inicio"); };

/** `/Acceso`: usuario y contraseña, selector rápido de miembros y Google. */
export default function LoginPage() {
  const { login, loginWithGoogle } = useAuth();
  const { data: usuarios = [], isLoading } = useLoginUsers();
  const [modo, setModo] = useState<Modo>("form");
  const [usuario, setUsuario] = useState("");
  // Sube cada vez que se elige a alguien en «Miembros», para enfocar la contraseña
  const [enfocarContrasena, setEnfocarContrasena] = useState(0);
  // Cuenta de Google sin vincular: se oculta el formulario y se pide la vinculación
  const [pidiendoGoogle, setPidiendoGoogle] = useState(false);

  const elegir = (usuarioLogin: string) => {
    setUsuario(usuarioLogin);
    setModo("form");
    setEnfocarContrasena(n => n + 1);
  };

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-primary">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary-foreground/20 border-t-primary-foreground" />
      </div>
    );
  }

  return (
    <div className="relative flex min-h-screen flex-col bg-primary">
      {/* Decoración superior */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-64 overflow-hidden" aria-hidden>
        <div className="absolute -left-20 -top-20 h-64 w-64 rounded-full bg-primary-foreground/5 blur-3xl" />
        <div className="absolute right-0 top-10 h-48 w-48 rounded-full bg-gold/10 blur-3xl" />
      </div>

      <main className="relative z-10 mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-4 py-8">
        <motion.header initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="mb-6 flex flex-col items-center">
          <div className="mb-3 h-24 w-24 overflow-hidden rounded-3xl border-4 border-primary-foreground/20 bg-primary-foreground/10 shadow-2xl">
            <img src="/logo.jpg" alt="Logo de la peña" className="h-full w-full object-cover" />
          </div>
          <h1
            className="text-center text-3xl font-black uppercase tracking-wider text-primary-foreground"
            style={{ fontFamily: "'Limelight', cursive" }}
          >
            El Chole
          </h1>
          <p className="mt-1 text-xs text-primary-foreground/60">Peña El Chole · Valdesoto</p>
        </motion.header>

        <motion.section
          initial={{ opacity: 0, y: 20, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ delay: 0.1 }}
          className="card w-full space-y-4 p-5"
        >
          {!pidiendoGoogle && (
            <>
              <SegmentedControl options={MODOS} value={modo} onChange={setModo} fullWidth />
              {modo === "form" ? (
                <PasswordLoginForm
                  usuario={usuario}
                  onUsuarioChange={setUsuario}
                  focusPasswordKey={enfocarContrasena}
                  login={login}
                  onLoggedIn={irAInicio}
                  onShowMembers={usuarios.length > 0 ? () => setModo("quick") : undefined}
                />
              ) : (
                <QuickMemberPicker usuarios={usuarios} onPick={elegir} />
              )}
            </>
          )}

          {(modo === "form" || pidiendoGoogle) && (
            <GoogleLoginSection
              loginWithGoogle={loginWithGoogle}
              onLoggedIn={irAInicio}
              onLinkingChange={setPidiendoGoogle}
            />
          )}
        </motion.section>

        <p className="mt-6 text-center text-[10px] text-primary-foreground/40">
          © {new Date().getFullYear()} Peña El Chole · Valdesoto, Siero
        </p>
      </main>
    </div>
  );
}
