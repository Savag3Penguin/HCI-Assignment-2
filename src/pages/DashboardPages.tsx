import {
  Bell,
  ChevronRight,
  ClipboardList,
  Construction,
  Glasses,
  Home,
  LockKeyhole,
  LogOut,
  Map,
  MessageSquare,
  Navigation,
  Radio,
  ShieldCheck,
  UserRound,
  Wifi,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";
import { Navigate, useNavigate } from "react-router";
import { dashboardPath, useAuth } from "../auth/AuthContext";
import { DesktopShell } from "../components/shells";
import { Button, Card, Logo, Modal, StatusBadge } from "../components/ui";
import { operation, type Role } from "../data/mockData";

export function ProtectedRoute({
  roles,
  children,
  loginInterface = "web",
}: {
  roles: Role[];
  children: React.ReactNode;
  loginInterface?: "web" | "mobile";
}) {
  const { user } = useAuth();
  if (!user) {
    return <Navigate to={loginInterface === "mobile" ? "/responder/login" : "/login"} replace />;
  }
  if (!roles.includes(user.role)) return <Navigate to="/access-denied" replace />;
  return children;
}

function DevelopmentNotice({ screen }: { screen: string }) {
  return (
    <Card className="mt-6 overflow-hidden">
      <div className="flex flex-col items-start gap-5 p-6 sm:flex-row sm:items-center">
        <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-600"><Construction size={24} /></span>
        <div className="flex-1">
          <div className="text-xs font-bold uppercase tracking-[0.14em] text-blue-600">Development preview</div>
          <h2 className="mt-1 text-lg font-bold text-slate-900">{screen} foundation is ready</h2>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-500">Complete operational dashboard functionality will be added in a subsequent phase. Authentication, role permissions and shared operation context are active.</p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
          <div className="flex items-center gap-2 text-xs font-bold text-green-700"><Wifi size={15} /> Connected</div>
          <div className="mt-1 text-[10px] text-slate-500">Last sync 10:16:24 MYT</div>
        </div>
      </div>
    </Card>
  );
}

export function DesktopDashboardPage({ role }: { role: "helpline" | "coordinator" }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [confirmLogout, setConfirmLogout] = useState(false);
  if (!user) return null;
  const firstName = user.name.split(" ")[0];

  const signOut = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <>
      <DesktopShell
        role={role}
        fullPage
        profile={{ name: user.name, title: user.title, department: user.department, initials: user.avatar, email: user.email }}
        onRequestLogout={() => setConfirmLogout(true)}
      >
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="text-xs font-bold uppercase tracking-[0.14em] text-blue-600">{role === "helpline" ? "S02 · Helpline operations" : "S06 · Unified command"}</div>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">Welcome, {firstName}</h1>
              <p className="mt-2 text-sm text-slate-500">You are signed in as <strong className="text-slate-700">{user.title}</strong>.</p>
            </div>
            <StatusBadge status="Online" />
          </div>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            <Card className="p-5">
              <div className="text-xs font-bold uppercase tracking-wide text-slate-400">Current operation</div>
              <div className="mt-3 text-base font-bold text-slate-900">{operation.name}</div>
              <div className="mt-1 text-xs text-slate-500">{operation.id} · Malaysia Time</div>
            </Card>
            <Card className="p-5">
              <div className="text-xs font-bold uppercase tracking-wide text-slate-400">Assigned role</div>
              <div className="mt-3 flex items-center gap-2 text-base font-bold text-slate-900"><ShieldCheck size={19} className="text-blue-600" /> {user.title}</div>
              <div className="mt-1 text-xs text-slate-500">{user.department}</div>
            </Card>
            <Card className="p-5">
              <div className="text-xs font-bold uppercase tracking-wide text-slate-400">Account status</div>
              <div className="mt-3 flex items-center gap-2 text-base font-bold text-green-700"><span className="size-2 rounded-full bg-green-500" /> Active and secure</div>
              <div className="mt-1 text-xs text-slate-500">Role permissions applied</div>
            </Card>
          </div>
          <DevelopmentNotice screen={role === "helpline" ? "Helpline Agent Dashboard" : "Emergency Coordinator Dashboard"} />
        </div>
      </DesktopShell>
      <Modal open={confirmLogout} title="Sign out of ResQ?" onClose={() => setConfirmLogout(false)}>
        <p className="text-sm leading-6 text-slate-600">Your authentication session will end. Shared emergency records and operation data will remain unchanged.</p>
        <div className="mt-5 flex justify-end gap-2"><Button variant="secondary" onClick={() => setConfirmLogout(false)}>Cancel</Button><Button variant="danger" icon={LogOut} onClick={signOut}>Sign Out</Button></div>
      </Modal>
    </>
  );
}

const mobileItems: Array<{ label: string; icon: LucideIcon }> = [
  { label: "Home", icon: Home },
  { label: "Assignments", icon: ClipboardList },
  { label: "Map", icon: Navigation },
  { label: "Messages", icon: MessageSquare },
  { label: "Profile", icon: UserRound },
];

export function ResponderDashboardPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [active, setActive] = useState("Home");
  const [confirmLogout, setConfirmLogout] = useState(false);
  if (!user) return null;

  const signOut = () => {
    logout();
    navigate("/responder/login", { replace: true });
  };

  return (
    <main className="min-h-screen bg-slate-200 sm:flex sm:items-center sm:justify-center sm:p-6">
      <section className="flex min-h-screen w-full flex-col overflow-hidden bg-slate-100 sm:min-h-[780px] sm:max-w-[390px] sm:rounded-[28px] sm:border-[6px] sm:border-slate-900 sm:shadow-2xl">
        <header className="bg-[#142B49] px-5 pb-5 pt-5 text-white">
          <div className="flex items-center justify-between"><Logo inverse /><button className="relative grid size-11 place-items-center rounded-lg hover:bg-white/10" aria-label="Notifications"><Bell size={19} /><span className="absolute right-2.5 top-2.5 size-2 rounded-full bg-orange-500" /></button></div>
          <div className="mt-5 flex items-end justify-between"><div><div className="text-xs text-slate-300">Frontline Operations</div><div className="mt-1 text-lg font-bold">{user.name}</div></div><span className="flex items-center gap-1.5 text-xs font-bold text-teal-300"><Wifi size={14} /> Connected</span></div>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          {active === "Profile" ? (
            <div>
              <div className="rounded-xl border border-slate-200 bg-white p-5 text-center shadow-sm">
                <span className="mx-auto grid size-16 place-items-center rounded-2xl bg-slate-800 text-lg font-bold text-white">{user.avatar}</span>
                <div className="mt-3 text-base font-bold text-slate-900">{user.name}</div>
                <div className="mt-1 text-xs font-semibold text-blue-600">{user.title}</div>
                <div className="mt-3 border-t border-slate-100 pt-3 text-xs leading-5 text-slate-500">{user.department}<br />{user.email}<br />Responder ID: {user.responderId}</div>
              </div>
              <Button variant="danger" icon={LogOut} className="mt-4 h-12 w-full" onClick={() => setConfirmLogout(true)}>Sign Out</Button>
            </div>
          ) : (
            <div>
              <div className="text-xs font-bold uppercase tracking-[0.14em] text-blue-600">S21 · Responder dashboard</div>
              <h1 className="mt-1 text-xl font-bold text-slate-950">Welcome, {user.name.split(" ")[0]}</h1>
              <p className="mt-1 text-xs leading-5 text-slate-500">{operation.name}</p>
              <div className="mt-5 rounded-xl border border-blue-200 bg-white p-5 shadow-sm">
                <span className="grid size-11 place-items-center rounded-xl bg-blue-50 text-blue-600"><Construction size={22} /></span>
                <div className="mt-4 text-sm font-bold text-slate-900">{active} screen foundation</div>
                <p className="mt-1 text-xs leading-5 text-slate-500">Operational content and responder workflows will be added in a subsequent phase.</p>
              </div>
              <div className="mt-4 rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex items-center justify-between"><div><div className="text-xs text-slate-500">Status</div><div className="mt-0.5 text-sm font-bold text-green-700">Available for deployment</div></div><Radio size={21} className="text-teal-600" /></div>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <button className="min-h-20 rounded-xl border border-slate-200 bg-white p-3 text-left hover:border-blue-300"><Glasses size={20} className="text-blue-600" /><div className="mt-2 text-xs font-bold text-slate-700">AR Assistance</div></button>
                <button className="min-h-20 rounded-xl border border-slate-200 bg-white p-3 text-left hover:border-blue-300"><ShieldCheck size={20} className="text-teal-600" /><div className="mt-2 text-xs font-bold text-slate-700">VR Training</div></button>
              </div>
            </div>
          )}
        </div>
        <nav className="grid grid-cols-5 border-t border-slate-200 bg-white px-1 pb-2 pt-1">
          {mobileItems.map(({ label, icon: Icon }) => <button key={label} onClick={() => setActive(label)} className={`flex min-h-14 flex-col items-center justify-center gap-1 text-[9px] font-semibold ${active === label ? "text-blue-600" : "text-slate-500"}`}><Icon size={20} /><span>{label}</span></button>)}
        </nav>
      </section>
      <Modal open={confirmLogout} title="Sign out of ResQ Responder?" onClose={() => setConfirmLogout(false)}>
        <p className="text-sm leading-6 text-slate-600">Your mobile session will end. Operational records will not be changed.</p>
        <div className="mt-5 flex justify-end gap-2"><Button variant="secondary" onClick={() => setConfirmLogout(false)}>Cancel</Button><Button variant="danger" onClick={signOut}>Sign Out</Button></div>
      </Modal>
    </main>
  );
}

export function AccessDeniedPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  return (
    <main className="grid min-h-screen place-items-center bg-slate-100 p-5">
      <Card className="w-full max-w-lg p-8 text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-red-50 text-red-600"><LockKeyhole size={27} /></span>
        <h1 className="mt-5 text-2xl font-bold tracking-tight text-slate-950">Access Restricted</h1>
        <p className="mt-3 text-sm leading-6 text-slate-600">Your current role does not have permission to access the requested module. ResQ applies role-based access controls in addition to navigation visibility.</p>
        <Button className="mt-6" onClick={() => navigate(user ? dashboardPath(user.role) : "/login")}>Return to your dashboard</Button>
      </Card>
    </main>
  );
}
