import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/hooks/use-auth";
import { ProtectedRoute } from "@/lib/protected-route";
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
import UtentiPage from "@/pages/utenti";
import NotFound from "@/pages/not-found";
import { AiChatWidget } from "@/components/AiChatWidget";
import { WelcomeDisclaimer } from "@/components/WelcomeDisclaimer";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";

function DisclaimerWrapper() {
  const { user } = useAuth();
  if (!user) return null;
  const needsDisclaimer = !user.disclaimerAcceptedAt;
  return <WelcomeDisclaimer open={needsDisclaimer} />;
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
      <Route path="/progetti" component={ProgettiPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthProvider>
          <Toaster />
          <DisclaimerWrapper />
          <Router />
          <AiChatWrapper />
        </AuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
