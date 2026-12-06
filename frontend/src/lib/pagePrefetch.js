// Centralized dynamic import functions for all lazy-loaded pages.
// Enables bulk prefetching (after initial load) and hover-based prefetch on nav links
// so navigation feels instant — chunks are already cached by the time the user clicks.

export const pageImports = {
  Admin: () => import('../pages/Admin'),
  Integrantes: () => import('../pages/Members'),
  Calendario: () => import('../pages/Calendar'),
  Memoria: () => import('../pages/AnnualReport'),
  Cuentas: () => import('../pages/Shopping'),
  Cerveza: () => import('../pages/Beer'),
  ToDo: () => import('../pages/Todo'),
  Obra: () => import('../pages/Play'),
  Almacen: () => import('../pages/Warehouse'),
  Concurso: () => import('../pages/Contest'),
  Resultados: () => import('../pages/Results'),
  Trofeos: () => import('../pages/Trophies'),
  Desfile: () => import('../pages/Parade'),
  Sugerencias: () => import('../pages/Suggestions'),
  Votaciones: () => import('../pages/Polls'),
  Comunidad: () => import('../pages/Community'),
  NotasPersonales: () => import('../pages/PersonalNotes'),
  Notificaciones: () => import('../pages/Notifications'),
  Chat: () => import('../pages/Chat'),
  Ajustes: () => import('../pages/Settings'),
  Perfil: () => import('../pages/Profile'),
  PanelCargos: () => import('../pages/RolePanel'),
  Ayuda: () => import('../pages/Help'),
  Presupuesto: () => import('../pages/Budget'),
  Cuotas: () => import('../pages/Fees'),
  Vehiculos: () => import('../pages/Vehicles'),
  Enlaces: () => import('../pages/Links'),
  GruposTrabajo: () => import('../pages/WorkGroups'),
  Organizacion: () => import('../pages/Organization'),
  LibroCaja: () => import('../pages/Cashbook'),
  GestionDocumental: () => import('../pages/Documents'),
  ActasReunion: () => import('../pages/MeetingMinutes'),
  Finanzas: () => import('../pages/Finance'),
  Secretaria: () => import('../pages/Secretary'),
  Herramientas: () => import('../pages/Tools'),
  Actividades: () => import('../pages/Activities'),
  Seguridad: () => import('../pages/Security'),
  GestionCargos: () => import('../pages/RoleManagement'),
  Tesoreria: () => import('../pages/Treasury'),
  Loteria: () => import('../pages/Lottery'),
  Tickets: () => import('../pages/Tickets'),
  GuiaEstilo: () => import('../pages/StyleGuide'),
  DatosPena: () => import('../pages/ClubInfo'),
  Contabilidad: () => import('../pages/Accounting'),
  TourGuia: () => import('../pages/GuidedTours'),
  Logros: () => import('../pages/Achievements'),
};

const prefetched = new Set();

export function prefetchPage(name) {
  if (prefetched.has(name)) return;
  const fn = pageImports[name];
  if (fn) {
    prefetched.add(name);
    fn();
  }
}

export function prefetchAllPages() {
  Object.keys(pageImports).forEach((name) => prefetchPage(name));
}

// Global hover/touch prefetch: when the user hovers or taps an internal link,
// preload that page's chunk before they actually click.
export function setupHoverPrefetch() {
  const handler = (e) => {
    const link = e.target.closest?.('a[href^="/"]');
    if (!link) return;
    const path = link.getAttribute('href').slice(1);
    if (path) prefetchPage(path);
  };
  document.addEventListener('mouseover', handler, { passive: true });
  document.addEventListener('touchstart', handler, { passive: true });
  return () => {
    document.removeEventListener('mouseover', handler);
    document.removeEventListener('touchstart', handler);
  };
}