import { Bot, Construction, LogOut } from "lucide-react";
import { useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router";
import { useAuth } from "../../auth/AuthContext";
import { useAppState } from "../../state/AppState";
import { AssistantPanel, Breadcrumbs } from "../helpline/HelplineLayout";
import { DesktopShell } from "../shells";
import { Button, Card, Modal } from "../ui";

const paths: Record<string, string> = {
  Dashboard: "/app/coordinator",
  "Emergency Incidents": "/app/coordinator/incidents",
  "Live Emergency Map": "/app/coordinator/map",
  "Predictive Analysis": "/app/coordinator/predictive",
  "ASI Assistant": "/app/coordinator/assistant",
  "Decision Support": "/app/coordinator/decision-support",
  Resources: "/app/coordinator/resources",
  Responders: "/app/coordinator/responders",
  Shelters: "/app/coordinator/shelters",
  Notifications: "/app/coordinator/notifications",
  "Resource Allocation": "/app/coordinator/resource-allocation",
  "Responder Assignment": "/app/coordinator/responder-assignment",
  "Evacuation Routes": "/app/coordinator/evacuation-routes",
  "MR Command Centre": "/xr/mr?origin=%2Fapp%2Fcoordinator",
  "VR Training": "/xr/training?origin=%2Fapp%2Fcoordinator",
  "Live Responder Monitoring": "/app/coordinator/responder-monitoring",
};

const futurePaths: Record<string, string> = {
};

export default function CoordinatorLayout() {
  const { user, logout } = useAuth();
  const { notifications, lastSyncAt } = useAppState();
  const location = useLocation();
  const navigate = useNavigate();
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  if (!user) return null;

  const activeItem = location.pathname.includes("/incidents")
    ? "Emergency Incidents"
    : location.pathname.includes("/map")
      ? "Live Emergency Map"
      : location.pathname.includes("/resources")
        ? "Resources"
        : location.pathname.includes("/responders")
          ? location.pathname.includes("/responder-monitoring") ? "Live Responder Monitoring" : "Responders"
          : location.pathname.includes("/shelters")
            ? "Shelters"
            : location.pathname.includes("/notifications")
              ? "Notifications"
      : location.pathname.includes("/predictive")
        ? "Predictive Analysis"
        : location.pathname.includes("/assistant")
          ? "ASI Assistant"
          : location.pathname.includes("/decision-support")
            ? "Decision Support"
              : location.pathname.includes("/resource-allocation")
                ? "Resource Allocation"
                : location.pathname.includes("/responder-assignment")
                  ? "Responder Assignment"
                  : location.pathname.includes("/evacuation-routes")
                    ? "Evacuation Routes"
            : Object.entries(futurePaths).find(([, path]) => location.pathname.includes(path))?.[0] ?? "Dashboard";

  const navigateItem = (label: string) => {
    if (paths[label]) navigate(paths[label]);
    else navigate(`/app/coordinator/future/${futurePaths[label] ?? "module"}`);
  };

  const coordinatorNotifications = notifications.filter((item) => !item.targetRole || item.targetRole === "all" || item.targetRole === "coordinator");

  return (
    <>
      <DesktopShell
        role="coordinator"
        fullPage
        activeItem={activeItem}
        onNavigate={navigateItem}
        unreadCount={coordinatorNotifications.filter((item) => !item.read).length}
        onNotifications={() => navigate("/app/coordinator/notifications")}
        lastSyncText={`${new Date(lastSyncAt).toLocaleTimeString("en-MY", { hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: "Asia/Kuala_Lumpur" })} MYT`}
        profile={{ name: user.name, title: user.title, department: user.department, initials: user.avatar, email: user.email }}
        onRequestLogout={() => setLogoutOpen(true)}
      >
        <Outlet context={{ openAssistant: () => setAssistantOpen(true) }} />
      </DesktopShell>
      <button onClick={() => setAssistantOpen(true)} className="fixed bottom-5 right-5 z-30 flex h-12 items-center gap-2 rounded-full bg-blue-600 px-4 text-sm font-bold text-white shadow-lg hover:bg-blue-700"><Bot size={19} /><span className="hidden sm:inline">Ask ASI</span></button>
      <AssistantPanel open={assistantOpen} onClose={() => setAssistantOpen(false)} requestBasePath="/app/coordinator/incidents" />
      <Modal open={logoutOpen} title="Sign out of ResQ?" onClose={() => setLogoutOpen(false)}>
        <p className="text-sm leading-6 text-slate-600">Your session will end. Operational decisions and shared records will remain saved.</p>
        <div className="mt-5 flex justify-end gap-2"><Button variant="secondary" onClick={() => setLogoutOpen(false)}>Continue Working</Button><Button variant="danger" icon={LogOut} onClick={() => { logout(); navigate("/login", { replace: true }); }}>Sign Out</Button></div>
      </Modal>
    </>
  );
}

export function FutureModulePage() {
  const location = useLocation();
  const label = location.pathname.split("/").pop()?.replaceAll("-", " ") ?? "module";
  return (
    <div>
      <Breadcrumbs items={[{ label: "Dashboard", path: "/app/coordinator" }, { label: label.replace(/\b\w/g, (letter) => letter.toUpperCase()) }]} />
      <Card className="p-8 text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-blue-50 text-blue-600"><Construction size={27} /></span>
        <h1 className="mt-4 text-xl font-bold text-slate-950">Future module development state</h1>
        <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-slate-500">This navigation point is prepared for a subsequent ResQ phase. No simulated optimization or predictive result has been generated.</p>
        <Button className="mt-5" onClick={() => history.back()}>Return to previous screen</Button>
      </Card>
    </div>
  );
}
