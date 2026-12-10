import { useEffect, useRef, useState, type FormEvent } from "react";
import { Eye, EyeOff, LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/shared/ui";
import { errorMessage } from "@/shared/lib/toasts";

interface PasswordLoginFormProps {
  usuario: string;
  onUsuarioChange: (usuario: string) => void;
  /** Cambia cuando se elige un usuario en el selector rápido: pasa el foco a la contraseña. */
  focusPasswordKey: number;
  login: (usuario: string, contrasena: string) => Promise<unknown>;
  onLoggedIn: () => void;
  /** Si hay miembros en el selector rápido, enlace para abrirlo. */
  onShowMembers?: () => void;
}

/** Usuario + contraseña. */
export function PasswordLoginForm({
  usuario, onUsuarioChange, focusPasswordKey, login, onLoggedIn, onShowMembers,
}: PasswordLoginFormProps) {
  const [contrasena, setContrasena] = useState("");
  const [verContrasena, setVerContrasena] = useState(false);
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);
  const campoContrasena = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (focusPasswordKey > 0) campoContrasena.current?.focus();
  }, [focusPasswordKey]);

  const entrar = async (e: FormEvent) => {
    e.preventDefault();
    if (!usuario || !contrasena) return;
    setError("");
    setEnviando(true);
    try {
      await login(usuario.trim(), contrasena);
      onLoggedIn();
    } catch (err) {
      setError(errorMessage(err, "No se pudo iniciar sesión"));
      setEnviando(false);
    }
  };

  return (
    <form onSubmit={e => { void entrar(e); }} className="space-y-3">
      <Field label="Usuario" htmlFor="login-usuario">
        <Input
          id="login-usuario"
          autoComplete="username"
          placeholder="Tu nombre de usuario"
          value={usuario}
          onChange={e => { onUsuarioChange(e.target.value); setError(""); }}
          autoFocus
        />
      </Field>

      <Field label="Contraseña" htmlFor="login-contrasena">
        <div className="relative">
          <Input
            id="login-contrasena"
            ref={campoContrasena}
            type={verContrasena ? "text" : "password"}
            autoComplete="current-password"
            placeholder="••••••••"
            value={contrasena}
            onChange={e => { setContrasena(e.target.value); setError(""); }}
            className="pr-11"
          />
          <button
            type="button"
            onClick={() => setVerContrasena(v => !v)}
            aria-label={verContrasena ? "Ocultar contraseña" : "Mostrar contraseña"}
            className="action absolute right-0.5 top-1/2 -translate-y-1/2"
          >
            {verContrasena ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </Field>

      {error && <p role="alert" className="panel tone-danger p-3 text-xs font-semibold">{error}</p>}

      <Button type="submit" disabled={!usuario || !contrasena || enviando} className="btn-block">
        {enviando ? "Entrando…" : <><LogIn /> Entrar</>}
      </Button>

      {onShowMembers && (
        <p className="hint text-center">
          ¿No recuerdas tu usuario? Usa la pestaña{" "}
          <button type="button" onClick={onShowMembers} className="link">Miembros</button>
        </p>
      )}
    </form>
  );
}
