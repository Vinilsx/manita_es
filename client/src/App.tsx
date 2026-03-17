import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";

// Public pages
import Home from "./pages/Home";
import Categories from "./pages/Categories";
import CategoryDetail from "./pages/CategoryDetail";
import Profesionales from "./pages/Profesionales";
import SolicitarServicio from "./pages/SolicitarServicio";
import SolicitudSuccess from "./pages/SolicitudSuccess";
import Notificaciones from "./pages/Notificaciones";
import LocalLogin from "./pages/LocalLogin";

// Pro pages
import ProDashboard from "./pages/pro/Dashboard";
import ProLeads from "./pages/pro/Leads";
import ProPerfil from "./pages/pro/Perfil";
import ProTokens from "./pages/pro/Tokens";

// Admin pages
import AdminDashboard from "./pages/admin/Dashboard";
import AdminUsuarios from "./pages/admin/Usuarios";
import AdminCategorias from "./pages/admin/Categorias";
import AdminSolicitudes from "./pages/admin/Solicitudes";
import AdminTokens from "./pages/admin/TokensAdmin";
import AdminConfiguracion from "./pages/admin/Configuracion";

function Router() {
  return (
    <Switch>
      {/* Public */}
      <Route path="/" component={Home} />
      <Route path="/login" component={LocalLogin} />
      <Route path="/categorias" component={Categories} />
      <Route path="/categorias/:slug" component={CategoryDetail} />
      <Route path="/profesionales" component={Profesionales} />
      <Route path="/solicitar" component={SolicitarServicio} />
      <Route path="/solicitud/:id" component={SolicitudSuccess} />
      <Route path="/notificaciones" component={Notificaciones} />

      {/* Pro area */}
      <Route path="/pro/dashboard" component={ProDashboard} />
      <Route path="/pro/leads" component={ProLeads} />
      <Route path="/pro/perfil" component={ProPerfil} />
      <Route path="/pro/tokens" component={ProTokens} />

      {/* Admin area */}
      <Route path="/admin" component={AdminDashboard} />
      <Route path="/admin/usuarios" component={AdminUsuarios} />
      <Route path="/admin/categorias" component={AdminCategorias} />
      <Route path="/admin/solicitudes" component={AdminSolicitudes} />
      <Route path="/admin/tokens" component={AdminTokens} />
      <Route path="/admin/configuracion" component={AdminConfiguracion} />

      {/* Fallback */}
      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster position="top-right" richColors />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
