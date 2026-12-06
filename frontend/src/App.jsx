import { Toaster } from "@/components/ui/toaster";
import { Toaster as ToasterSonner } from "@/components/ui/sonner";
import { initAppConfig } from "./lib/appConfig";
initAppConfig();
import { QueryClientProvider, QueryClient } from '@tanstack/react-query';
import { BrowserRouter as Router, Route, Routes, Navigate } from 'react-router-dom';
import { Suspense, lazy, useEffect } from 'react';
import PageNotFound from './lib/PageNotFound';

import Layout from './Layout';
import { prefetchAllPages, setupHoverPrefetch } from './lib/pagePrefetch';
import PageTransition from './components/layout/PageTransition';

// Eager load pages needed on first paint
import HomePage from './pages/Home';
import LoginPage from './pages/Login';

// Lazy load the rest
const Admin = lazy(() => import('./pages/Admin'));
const Integrantes = lazy(() => import('./pages/Members'));
const Calendario = lazy(() => import('./pages/Calendar'));
const Memoria = lazy(() => import('./pages/AnnualReport'));
const Cuentas = lazy(() => import('./pages/Shopping'));
const Cerveza = lazy(() => import('./pages/Beer'));
const ToDo = lazy(() => import('./pages/Todo'));
const Obra = lazy(() => import('./pages/Play'));
const Almacen = lazy(() => import('./pages/Warehouse'));
const Concurso = lazy(() => import('./pages/Contest'));
const Resultados = lazy(() => import('./pages/Results'));
const Trofeos = lazy(() => import('./pages/Trophies'));
const Desfile = lazy(() => import('./pages/Parade'));
const Sugerencias = lazy(() => import('./pages/Suggestions'));
const Votaciones = lazy(() => import('./pages/Polls'));
const Comunidad = lazy(() => import('./pages/Community'));
const NotasPersonales = lazy(() => import('./pages/PersonalNotes'));
const Notificaciones = lazy(() => import('./pages/Notifications'));
const Chat = lazy(() => import('./pages/Chat'));
const Ajustes = lazy(() => import('./pages/Settings'));
const Perfil = lazy(() => import('./pages/Profile'));
const PanelCargos = lazy(() => import('./pages/RolePanel'));
const Ayuda = lazy(() => import('./pages/Help'));
const Presupuesto = lazy(() => import('./pages/Budget'));
const Cuotas = lazy(() => import('./pages/Fees'));
const Vehiculos = lazy(() => import('./pages/Vehicles'));
const Enlaces = lazy(() => import('./pages/Links'));
const GruposTrabajo = lazy(() => import('./pages/WorkGroups'));
const Organizacion = lazy(() => import('./pages/Organization'));
const TareasReunion = lazy(() => import('./pages/MeetingTasks'));
const LibroCaja = lazy(() => import('./pages/Cashbook'));
const GestionDocumental = lazy(() => import('./pages/Documents'));
const ActasReunion = lazy(() => import('./pages/MeetingMinutes'));
const Finanzas = lazy(() => import('./pages/Finance'));
const Secretaria = lazy(() => import('./pages/Secretary'));
const Herramientas = lazy(() => import('./pages/Tools'));
const Actividades = lazy(() => import('./pages/Activities'));
const Seguridad = lazy(() => import('./pages/Security'));
const GestionCargos = lazy(() => import('./pages/RoleManagement'));
const Tesoreria = lazy(() => import('./pages/Treasury'));
const Loteria = lazy(() => import('./pages/Lottery'));
const Tickets = lazy(() => import('./pages/Tickets'));
const GuiaEstilo = lazy(() => import('./pages/StyleGuide'));
const DatosPena = lazy(() => import('./pages/ClubInfo'));
const Contabilidad = lazy(() => import('./pages/Accounting'));
const TourGuia = lazy(() => import('./pages/GuidedTours'));
const Logros = lazy(() => import('./pages/Achievements'));

const PageLoader = () => (
  <div className="screen-loader">
    <div className="spinner" />
  </div>
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      gcTime: 10 * 60 * 1000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

const LayoutWrapper = ({ children, currentPageName }) => (
  <Layout currentPageName={currentPageName}>
    <PageTransition>{children}</PageTransition>
  </Layout>
);

const AppRoutes = () => {
  // Prefetch all lazy page chunks after initial load + hover/touch prefetch on nav links
  useEffect(() => {
    const timer = setTimeout(prefetchAllPages, 2000);
    const cleanupHover = setupHoverPrefetch();
    return () => {
      clearTimeout(timer);
      cleanupHover();
    };
  }, []);

  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route path="/" element={<Navigate to="/Inicio" replace />} />
        <Route path="/Acceso" element={<LayoutWrapper currentPageName="Acceso"><LoginPage /></LayoutWrapper>} />
        <Route path="/Inicio" element={<LayoutWrapper currentPageName="Inicio"><HomePage /></LayoutWrapper>} />
        <Route path="/Admin" element={<LayoutWrapper currentPageName="Admin"><Admin /></LayoutWrapper>} />
        <Route path="/Integrantes" element={<LayoutWrapper currentPageName="Integrantes"><Integrantes /></LayoutWrapper>} />
        <Route path="/Calendario" element={<LayoutWrapper currentPageName="Calendario"><Calendario /></LayoutWrapper>} />
        <Route path="/Memoria" element={<LayoutWrapper currentPageName="Memoria"><Memoria /></LayoutWrapper>} />
        <Route path="/Cuentas" element={<Navigate to="/Almacen" replace />} />
        <Route path="/Cerveza" element={<LayoutWrapper currentPageName="Cerveza"><Cerveza /></LayoutWrapper>} />

        <Route path="/Obra" element={<Navigate to="/Desfile" replace />} />
        <Route path="/Almacen" element={<LayoutWrapper currentPageName="Almacen"><Almacen /></LayoutWrapper>} />
        <Route path="/Concurso" element={<Navigate to="/Desfile" replace />} />
        <Route path="/Resultados" element={<Navigate to="/Desfile" replace />} />
        <Route path="/Trofeos" element={<Navigate to="/Desfile" replace />} />
        <Route path="/Desfile" element={<LayoutWrapper currentPageName="Desfile"><Desfile /></LayoutWrapper>} />
        <Route path="/Sugerencias" element={<Navigate to="/Comunidad" replace />} />
        <Route path="/NotasPersonales" element={<LayoutWrapper currentPageName="NotasPersonales"><NotasPersonales /></LayoutWrapper>} />
        <Route path="/Notificaciones" element={<LayoutWrapper currentPageName="Notificaciones"><Notificaciones /></LayoutWrapper>} />
        <Route path="/Chat" element={<LayoutWrapper currentPageName="Chat"><Chat /></LayoutWrapper>} />
        <Route path="/Votaciones" element={<Navigate to="/Comunidad" replace />} />
        <Route path="/Comunidad" element={<LayoutWrapper currentPageName="Comunidad"><Comunidad /></LayoutWrapper>} />
        <Route path="/Ajustes" element={<LayoutWrapper currentPageName="Ajustes"><Ajustes /></LayoutWrapper>} />
        <Route path="/Perfil" element={<LayoutWrapper currentPageName="Perfil"><Perfil /></LayoutWrapper>} />
        <Route path="/PanelCargos" element={<Navigate to="/GestionCargos" replace />} />
        <Route path="/GestionCargos" element={<LayoutWrapper currentPageName="GestionCargos"><GestionCargos /></LayoutWrapper>} />
        <Route path="/Ayuda" element={<LayoutWrapper currentPageName="Ayuda"><Ayuda /></LayoutWrapper>} />

        <Route path="/Vehiculos" element={<LayoutWrapper currentPageName="Vehiculos"><Vehiculos /></LayoutWrapper>} />
        <Route path="/Enlaces" element={<LayoutWrapper currentPageName="Enlaces"><Enlaces /></LayoutWrapper>} />
        <Route path="/GruposTrabajo" element={<Navigate to="/Organizacion" replace />} />
        <Route path="/ToDo" element={<Navigate to="/Organizacion" replace />} />
        <Route path="/Organizacion" element={<LayoutWrapper currentPageName="Organizacion"><Organizacion /></LayoutWrapper>} />
        <Route path="/TareasReunion" element={<Navigate to="/Organizacion" replace />} />

        <Route path="/GestionDocumental" element={<Navigate to="/Secretaria" replace />} />
        <Route path="/ActasReunion" element={<Navigate to="/Secretaria" replace />} />
        <Route path="/LibroCaja" element={<Navigate to="/Finanzas" replace />} />
        <Route path="/Cuotas" element={<Navigate to="/Finanzas" replace />} />
        <Route path="/Presupuesto" element={<Navigate to="/Finanzas" replace />} />
        <Route path="/Finanzas" element={<LayoutWrapper currentPageName="Finanzas"><Finanzas /></LayoutWrapper>} />
        <Route path="/Secretaria" element={<Navigate to="/GestionCargos" replace />} />
        <Route path="/Herramientas" element={<LayoutWrapper currentPageName="Herramientas"><Herramientas /></LayoutWrapper>} />
        <Route path="/Actividades" element={<LayoutWrapper currentPageName="Actividades"><Actividades /></LayoutWrapper>} />
        <Route path="/Seguridad" element={<LayoutWrapper currentPageName="Seguridad"><Seguridad /></LayoutWrapper>} />
        <Route path="/Tesoreria" element={<LayoutWrapper currentPageName="Tesoreria"><Tesoreria /></LayoutWrapper>} />
        <Route path="/Loteria" element={<LayoutWrapper currentPageName="Loteria"><Loteria /></LayoutWrapper>} />
        <Route path="/Tickets" element={<LayoutWrapper currentPageName="Tickets"><Tickets /></LayoutWrapper>} />
        <Route path="/GuiaEstilo" element={<LayoutWrapper currentPageName="GuiaEstilo"><GuiaEstilo /></LayoutWrapper>} />
        <Route path="/DatosPena" element={<LayoutWrapper currentPageName="DatosPena"><DatosPena /></LayoutWrapper>} />
        <Route path="/Contabilidad" element={<LayoutWrapper currentPageName="Contabilidad"><Contabilidad /></LayoutWrapper>} />
        <Route path="/TourGuia" element={<LayoutWrapper currentPageName="TourGuia"><TourGuia /></LayoutWrapper>} />
        <Route path="/Logros" element={<LayoutWrapper currentPageName="Logros"><Logros /></LayoutWrapper>} />
        <Route path="*" element={<PageNotFound />} />
      </Routes>
    </Suspense>
  );
};

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Router>
        <AppRoutes />
      </Router>
      <Toaster />
      <ToasterSonner position="top-center" richColors closeButton />
    </QueryClientProvider>
  );
}

export default App;