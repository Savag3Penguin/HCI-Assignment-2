import { createBrowserRouter, Navigate } from "react-router";
import { dashboardPath, useAuth } from "../auth/AuthContext";
import {
  AccessDeniedPage,
  DesktopDashboardPage,
  ProtectedRoute,
} from "../pages/DashboardPages";
import DevelopmentPreview from "../pages/DevelopmentPreview";
import { MobileLoginPage, WebLoginPage } from "../pages/LoginPages";
import HelplineLayout from "../components/helpline/HelplineLayout";
import HelplineDashboard from "../pages/helpline/HelplineDashboard";
import RequestManagement from "../pages/helpline/RequestManagement";
import CreateRequest from "../pages/helpline/CreateRequest";
import RequestDetails from "../pages/helpline/RequestDetails";
import NotificationsPage from "../pages/helpline/NotificationsPage";
import CoordinatorLayout, { FutureModulePage } from "../components/coordinator/CoordinatorLayout";
import CoordinatorDashboard from "../pages/coordinator/CoordinatorDashboard";
import IncidentManagement from "../pages/coordinator/IncidentManagement";
import IncidentDetails from "../pages/coordinator/IncidentDetails";
import LiveEmergencyMap from "../pages/coordinator/LiveEmergencyMap";
import ResourceManagement from "../pages/coordinator/ResourceManagement";
import ResponderManagement from "../pages/coordinator/ResponderManagement";
import ShelterManagement from "../pages/coordinator/ShelterManagement";
import CoordinatorNotifications from "../pages/coordinator/CoordinatorNotifications";
import PredictiveAnalysis from "../pages/coordinator/PredictiveAnalysis";
import AsiAssistantPage from "../pages/coordinator/AsiAssistantPage";
import DecisionSupport from "../pages/coordinator/DecisionSupport";
import QuantumResourceAllocation from "../pages/coordinator/QuantumResourceAllocation";
import QuantumResponderAssignment from "../pages/coordinator/QuantumResponderAssignment";
import EvacuationRouteOptimization from "../pages/coordinator/EvacuationRouteOptimization";
import ResponderLayout from "../components/mobile/ResponderLayout";
import ResponderDashboard from "../pages/responder/ResponderDashboard";
import AssignmentsPage from "../pages/responder/AssignmentsPage";
import RouteGuidance from "../pages/responder/RouteGuidance";
import OperationalStatus from "../pages/responder/OperationalStatus";
import Communications from "../pages/responder/Communications";
import TrainingLobby from "../pages/xr/TrainingLobby";
import TrainingEnvironment from "../pages/xr/TrainingEnvironment";
import ARFrontlineAssistance from "../pages/xr/ARFrontlineAssistance";
import MRCommandCentre from "../pages/xr/MRCommandCentre";
import LiveResponderMonitoring from "../pages/coordinator/LiveResponderMonitoring";
import SmartwatchInterface from "../pages/wearable/SmartwatchInterface";

function EntryRedirect() {
  const { user } = useAuth();
  return <Navigate to={user ? dashboardPath(user.role) : "/login"} replace />;
}

export const router = createBrowserRouter([
  { path: "/", Component: EntryRedirect },
  { path: "/login", Component: WebLoginPage },
  { path: "/responder/login", Component: MobileLoginPage },
  {
    path: "/app/helpline",
    element: (
      <ProtectedRoute roles={["helpline"]}>
        <HelplineLayout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, Component: HelplineDashboard },
      { path: "requests", Component: RequestManagement },
      { path: "requests/create", Component: CreateRequest },
      { path: "requests/:requestId", Component: RequestDetails },
      { path: "notifications", Component: NotificationsPage },
    ],
  },
  {
    path: "/app/coordinator",
    element: (
      <ProtectedRoute roles={["coordinator"]}>
        <CoordinatorLayout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, Component: CoordinatorDashboard },
      { path: "incidents", Component: IncidentManagement },
      { path: "incidents/:requestId", Component: IncidentDetails },
      { path: "map", Component: LiveEmergencyMap },
      { path: "resources", Component: ResourceManagement },
      { path: "responders", Component: ResponderManagement },
      { path: "shelters", Component: ShelterManagement },
      { path: "notifications", Component: CoordinatorNotifications },
      { path: "predictive", Component: PredictiveAnalysis },
      { path: "assistant", Component: AsiAssistantPage },
      { path: "decision-support", Component: DecisionSupport },
      { path: "resource-allocation", Component: QuantumResourceAllocation },
      { path: "responder-assignment", Component: QuantumResponderAssignment },
      { path: "evacuation-routes", Component: EvacuationRouteOptimization },
      { path: "responder-monitoring", Component: LiveResponderMonitoring },
      { path: "future/resource-allocation", Component: QuantumResourceAllocation },
      { path: "future/responder-assignment", Component: QuantumResponderAssignment },
      { path: "future/evacuation-routes", Component: EvacuationRouteOptimization },
      { path: "future/:module", Component: FutureModulePage },
    ],
  },
  {
    path: "/responder",
    element: (
      <ProtectedRoute roles={["responder"]} loginInterface="mobile">
        <ResponderLayout />
      </ProtectedRoute>
    ),
    children: [
      { path: "dashboard", Component: ResponderDashboard },
      { path: "assignments", Component: AssignmentsPage },
      { path: "assignments/:assignmentId", Component: AssignmentsPage },
      { path: "map", Component: RouteGuidance },
      { path: "status", Component: OperationalStatus },
      { path: "messages", Component: Communications },
    ],
  },
  {
    path: "/xr/training",
    element: (
      <ProtectedRoute roles={["coordinator", "responder"]}>
        <TrainingLobby />
      </ProtectedRoute>
    ),
  },
  {
    path: "/wearable/watch",
    element: (
      <ProtectedRoute roles={["responder"]} loginInterface="mobile">
        <SmartwatchInterface />
      </ProtectedRoute>
    ),
  },
  {
    path: "/xr/training/:scenarioId",
    element: (
      <ProtectedRoute roles={["coordinator", "responder"]}>
        <TrainingEnvironment />
      </ProtectedRoute>
    ),
  },
  {
    path: "/xr/ar",
    element: (
      <ProtectedRoute roles={["responder"]} loginInterface="mobile">
        <ARFrontlineAssistance />
      </ProtectedRoute>
    ),
  },
  {
    path: "/xr/mr",
    element: (
      <ProtectedRoute roles={["coordinator"]}>
        <MRCommandCentre />
      </ProtectedRoute>
    ),
  },
  { path: "/access-denied", Component: AccessDeniedPage },
  { path: "/preview", Component: DevelopmentPreview },
  { path: "*", element: <Navigate to="/" replace /> },
]);
