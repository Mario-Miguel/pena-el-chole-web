/**
 * pages.config.js - Page routing configuration
 * 
 * This file is AUTO-GENERATED. Do not add imports or modify PAGES manually.
 * Pages are auto-registered when you create files in the ./pages/ folder.
 * 
 * THE ONLY EDITABLE VALUE: mainPage
 * This controls which page is the landing page (shown when users visit the app).
 * 
 * Example file structure:
 * 
 *   import HomePage from './pages/HomePage';
 *   import Dashboard from './pages/Dashboard';
 *   import Settings from './pages/Settings';
 *   
 *   export const PAGES = {
 *       "HomePage": HomePage,
 *       "Dashboard": Dashboard,
 *       "Settings": Settings,
 *   }
 *   
 *   export const pagesConfig = {
 *       mainPage: "HomePage",
 *       Pages: PAGES,
 *   };
 * 
 * Example with Layout (wraps all pages):
 *
 *   import Home from './pages/Home';
 *   import Settings from './pages/Settings';
 *   import __Layout from './Layout.jsx';
 *
 *   export const PAGES = {
 *       "Home": Home,
 *       "Settings": Settings,
 *   }
 *
 *   export const pagesConfig = {
 *       mainPage: "Home",
 *       Pages: PAGES,
 *       Layout: __Layout,
 *   };
 *
 * To change the main page from HomePage to Dashboard, use find_replace:
 *   Old: mainPage: "HomePage",
 *   New: mainPage: "Dashboard",
 *
 * The mainPage value must match a key in the PAGES object exactly.
 */
import Login from './pages/Login';
import Admin from './pages/Admin';
import Settings from './pages/Settings';
import Warehouse from './pages/Warehouse';
import Calendar from './pages/Calendar';
import Cerveza from './pages/Beer';
import Chat from './pages/Chat';
import Contest from './pages/Contest';
import Shopping from './pages/Shopping';
import Home from './pages/Home';
import Members from './pages/Members';
import AnnualReport from './pages/AnnualReport';
import PersonalNotes from './pages/PersonalNotes';
import Notifications from './pages/Notifications';
import Play from './pages/Play';
import Profile from './pages/Profile';
import Results from './pages/Results';
import Suggestions from './pages/Suggestions';
import Todo from './pages/Todo';
import Polls from './pages/Polls';
import __Layout from './Layout.jsx';


export const PAGES = {
    "Acceso": Login,
    "Admin": Admin,
    "Ajustes": Settings,
    "Almacen": Warehouse,
    "Calendario": Calendar,
    "Cerveza": Cerveza,
    "Chat": Chat,
    "Concurso": Contest,
    "Cuentas": Shopping,
    "Inicio": Home,
    "Integrantes": Members,
    "Memoria": AnnualReport,
    "NotasPersonales": PersonalNotes,
    "Notificaciones": Notifications,
    "Obra": Play,
    "Perfil": Profile,
    "Resultados": Results,
    "Sugerencias": Suggestions,
    "ToDo": Todo,
    "Votaciones": Polls,
}

export const pagesConfig = {
    mainPage: "Inicio",
    Pages: PAGES,
    Layout: __Layout,
};