import { useState, Component, type ErrorInfo, type ReactNode } from "react";
import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/hooks/use-auth";
import { ProtectedRoute } from "@/lib/protected-route";
import { WelcomePopup } from "@/components/WelcomePopup";
import LandingPage from "@/pages/landing";
import AuthPage from "@/pages/auth-page";
import DashboardPage from "@/pages/dashboard";
import DocumentViewPage from "@/pages/document-view";
import SettingsPage from "@/pages/settings";
import AdminPage from "@/pages/admin";
import AdminNewsletterPage from "@/pages/admin-newsletter";
import FieldEditorPage from "@/pages/field-editor";
import ProjectRoomEditPage from "@/pages/project-room-edit";
import ProjectRoomViewPage from "@/pages/project-room-view";
import ShowcasePage from "@/pages/showcase";
import FolderViewPage from "@/pages/folder-view";
import PricingPage from "@/pages/pricing";
import StreamSaferPage from "@/pages/streamsafer";
import ContattaciPage from "@/pages/contattaci";
import ProgettiPage from "@/pages/progetti";
import MaMarketplacePage from "@/pages/ma-marketplace";
import FaqPage from "@/pages/faq";
import PrivacyPage from "@/pages/privacy";
import TerminiPage from "@/pages/termini";
import UtentiPage from "@/pages/utenti";
import VotingRoomsPage from "@/pages/voting-rooms";
import VotingRoomPublicPage from "@/pages/voting-room-view";
import AddOnsPage from "@/pages/add-ons";
import NotFound from "@/pages/not-found";
import CookieConsent from "@/components/cookie-consent";
import { AiChatWidget } from "@/components/AiChatWidget";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";

class ErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("App error boundary caught:", error, errorInfo);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "100vh", fontFamily: "sans-serif" }}>
          <div style={{ textAlign: "center" }}>
            <h2 style={{ marginBottom: 8 }}>Si è verificato un errore</h2>
            <p style={{ color: "#666", marginBottom: 16 }}>Ricarica la pagina per riprovare.</p>
            <button onClick={() => window.location.reload()} style={{ padding: "8px 24px", cursor: "pointer", borderRadius: 6, border: "1px solid #ccc" }}>
              Ricarica
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function WelcomeWrapper() {
  const { user } = useAuth();
  const [dismissed, setDismissed] = useState(false);

  if (!user || dismissed) return null;
  const needsWelcome = !user.welcomeSeenAt;
  if (!needsWelcome) return null;

  return <WelcomePopup open={true} onClose={() => setDismissed(true)} />;
}

function AiChatWrapper() {
  const { user } = useAuth();
  const [location] = useLocation();
  if (!user || location !== "/dashboard") return null;
  return <AiChatWidget />;
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={LandingPage} />
      <Route path="/auth" component={AuthPage} />
      <ProtectedRoute path="/dashboard" component={DashboardPage} />
      <Route path="/d/:shareId" component={DocumentViewPage} />
      <Route path="/f/:shareId" component={FolderViewPage} />
      <ProtectedRoute path="/settings" component={SettingsPage} />
      <ProtectedRoute path="/admin/newsletter" component={AdminNewsletterPage} />
      <ProtectedRoute path="/admin" component={AdminPage} />
      <ProtectedRoute path="/documents/:id/fields" component={FieldEditorPage} />
      <ProtectedRoute path="/project-rooms/new" component={ProjectRoomEditPage} />
      <ProtectedRoute path="/project-rooms/:id/edit" component={ProjectRoomEditPage} />
      <Route path="/p/:shareId" component={ProjectRoomViewPage} />
      <ProtectedRoute path="/showcase/:slug" component={ShowcasePage} />
      <ProtectedRoute path="/utenti" component={UtentiPage} />
      <ProtectedRoute path="/pricing" component={PricingPage} />
      <Route path="/streamsafer" component={StreamSaferPage} />
      <Route path="/contattaci" component={ContattaciPage} />
      <ProtectedRoute path="/progetti" component={ProgettiPage} />
      <ProtectedRoute path="/ma-marketplace" component={MaMarketplacePage} />
      <Route path="/faq" component={FaqPage} />
      <Route path="/privacy" component={PrivacyPage} />
      <Route path="/termini" component={TerminiPage} />
      <ProtectedRoute path="/voting-rooms" component={VotingRoomsPage} />
      <Route path="/v/:shareId" component={VotingRoomPublicPage} />
      <ProtectedRoute path="/add-ons" component={AddOnsPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <AuthProvider>
            <Toaster />
            <WelcomeWrapper />
            <Router />
            <AiChatWrapper />
            <CookieConsent />
          </AuthProvider>
        </TooltipProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

export default App;
