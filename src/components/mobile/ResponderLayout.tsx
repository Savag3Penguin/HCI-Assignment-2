import {
  Bell,
  ClipboardList,
  Home,
  LogOut,
  Map,
  MessageSquare,
  Radio,
  UserRound,
  Wifi,
  WifiOff,
  Watch,
  Glasses,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router";
import { useAuth } from "../../auth/AuthContext";
import { useResponderData } from "../../mobile/useResponder";
import type { ConnectivityState } from "../../mobile/types";
import { Button, Logo, Modal, SelectField } from "../ui";

const navigation: Array<{ label: string; path: string; icon: LucideIcon }> = [
  { label: "Home", path: "/responder/dashboard", icon: Home },
  { label: "Assignments", path: "/responder/assignments", icon: ClipboardList },
  { label: "Map", path: "/responder/map", icon: Map },
  { label: "Messages", path: "/responder/messages", icon: MessageSquare },
];

export default function ResponderLayout() {
  const { logout } = useAuth();
  const { user, state, responder, activeAssignment, notifications, operationalState, assignments } = useResponderData();
  const navigate = useNavigate();
  const location = useLocation();
  const [profileOpen, setProfileOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [syncFeedback, setSyncFeedback] = useState("");
  if (!user || !responder) return null;
  const wearableWatch = state.wearableDevices.find((item) => item.responderId === responder.id && item.type === "Smartwatch");
  const wearableGlasses = state.wearableDevices.find((item) => item.responderId === responder.id && item.type === "AR smart glasses");
  const connection = operationalState?.connectivity ?? "Connected";
  const team = state.teams.find((item) => item.id === responder.teamId);
  const queued = state.queuedMobileActions.filter((item) => item.responderId === responder.id && item.status === "Queued").length;

  const changeConnection = (value: ConnectivityState) => {
    if (value === "Connected" && connection !== "Connected") {
      state.setResponderConnectivity(responder.id, "Synchronizing");
      window.setTimeout(() => {
        const result = state.syncResponderQueue(responder.id);
        setSyncFeedback(result.message);
      }, 700);
    } else {
      state.setResponderConnectivity(responder.id, value);
      setSyncFeedback(value === "Offline" ? "Offline simulation enabled. Eligible updates will be queued." : "");
    }
  };

  return (
    <main className="min-h-screen bg-slate-200 sm:flex sm:items-center sm:justify-center sm:p-5">
      <section className="relative flex h-[100dvh] w-full flex-col overflow-hidden bg-slate-100 sm:h-[844px] sm:max-w-[390px] sm:rounded-[30px] sm:border-[6px] sm:border-slate-900 sm:shadow-2xl">
        <header className="shrink-0 bg-[#142B49] px-4 pb-3 pt-4 text-white">
          <div className="flex items-center justify-between">
            <Logo compact inverse />
            <div className="flex items-center gap-1">
              <span className={`flex items-center gap-1 rounded-full px-2 py-1 text-[9px] font-bold ${connection === "Connected" ? "bg-teal-400/15 text-teal-200" : connection === "Offline" ? "bg-red-400/15 text-red-200" : "bg-amber-400/15 text-amber-200"}`}>
                {connection === "Offline" ? <WifiOff size={11} /> : <Wifi size={11} />} {connection}
              </span>
              <button onClick={() => navigate("/responder/messages?tab=notifications")} className="relative grid size-10 place-items-center rounded-lg hover:bg-white/10" aria-label="Operational notifications">
                <Bell size={18} />
                {notifications.filter((item) => !item.read).length > 0 && <span className="absolute right-1.5 top-1.5 grid min-w-4 place-items-center rounded-full bg-red-500 px-1 text-[8px] font-bold leading-4">{notifications.filter((item) => !item.read).length}</span>}
              </button>
            </div>
          </div>
          <div className="mt-3 flex items-end justify-between">
            <div><div className="text-[10px] uppercase tracking-[0.13em] text-slate-400">Selangor Flood Response</div><div className="mt-0.5 text-sm font-bold">{user.name}</div></div>
            <span className="flex items-center gap-1 text-[10px] font-bold text-teal-200"><Radio size={12} /> {responder.status}</span>
          </div>
          {queued > 0 && <div className="mt-2 rounded-md bg-amber-400/15 px-2 py-1.5 text-[9px] font-semibold text-amber-100">{queued} update(s) queued for synchronization</div>}
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto">
          <Outlet context={{ responder, activeAssignment, assignments, connection }} />
        </div>

        <nav className="grid shrink-0 grid-cols-5 border-t border-slate-200 bg-white px-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1">
          {navigation.map(({ label, path, icon: Icon }) => {
            const active = path === "/responder/dashboard" ? location.pathname === path : location.pathname.startsWith(path);
            return <button key={label} onClick={() => navigate(path)} className={`flex min-h-14 flex-col items-center justify-center gap-1 text-[9px] font-semibold ${active ? "text-blue-600" : "text-slate-500"}`}><Icon size={20} /><span>{label}</span></button>;
          })}
          <button onClick={() => setProfileOpen(true)} className="flex min-h-14 flex-col items-center justify-center gap-1 text-[9px] font-semibold text-slate-500"><UserRound size={20} /><span>Profile</span></button>
        </nav>
      </section>

      <Modal open={profileOpen} title="Responder Profile" onClose={() => setProfileOpen(false)}>
        <div className="text-center"><span className="mx-auto grid size-14 place-items-center rounded-xl bg-slate-800 text-base font-bold text-white">{user.avatar}</span><div className="mt-3 text-base font-bold">{user.name}</div><div className="text-xs font-semibold text-blue-600">{responder.id} · {responder.callSign}</div></div>
        <div className="mt-4 grid grid-cols-2 gap-2 text-xs">{[["Agency", responder.agency], ["Team", team?.name ?? "No team"], ["Duty status", responder.status], ["Assignments", assignments.length]].map(([label, value]) => <div key={label} className="rounded-lg bg-slate-50 p-3"><div className="text-[9px] uppercase text-slate-400">{label}</div><div className="mt-1 font-bold text-slate-700">{value}</div></div>)}</div>
        <div className="mt-4 text-xs font-bold">Skills and qualifications</div><div className="mt-2 flex flex-wrap gap-1.5">{responder.skills?.map((item) => <span key={item} className="rounded-full bg-blue-50 px-2 py-1 text-[10px] font-semibold text-blue-700">{item}</span>)}</div>
        <SelectField className="mt-4" label="Prototype connectivity" value={connection} onChange={(event) => changeConnection(event.target.value as ConnectivityState)}><option>Connected</option><option>Limited Connection</option><option>Offline</option></SelectField>
        {syncFeedback && <div className="mt-2 rounded-lg bg-blue-50 p-2 text-[10px] text-blue-700">{syncFeedback}</div>}
        <div className="mt-4 grid grid-cols-2 gap-2"><div className="rounded-lg border border-slate-200 p-3 text-center"><Glasses className="mx-auto text-slate-400" size={18} /><div className="mt-1 text-[10px] font-bold">AR Glasses</div><div className="text-[9px] text-slate-400">{wearableGlasses?.connectionStatus ?? "Unavailable"} · {wearableGlasses ? `${wearableGlasses.batteryLevel}%` : "no battery data"}</div><button onClick={() => { setProfileOpen(false); if (activeAssignment) navigate(`/xr/ar?assignment=${activeAssignment.id}&origin=${encodeURIComponent("/responder/dashboard")}`); }} disabled={!activeAssignment} className="mt-2 text-[9px] font-bold text-blue-600 disabled:text-slate-400">Open AR</button></div><div className="rounded-lg border border-slate-200 p-3 text-center"><Watch className="mx-auto text-slate-400" size={18} /><div className="mt-1 text-[10px] font-bold">Smartwatch</div><div className="text-[9px] text-slate-400">{wearableWatch?.connectionStatus ?? "Unavailable"} · {wearableWatch ? `${wearableWatch.batteryLevel}%` : "no battery data"}</div><button onClick={() => { setProfileOpen(false); navigate(`/wearable/watch?origin=${encodeURIComponent("/responder/dashboard")}`); }} disabled={!wearableWatch} className="mt-2 text-[9px] font-bold text-blue-600 disabled:text-slate-400">Open simulation</button></div></div>
        <Button variant="danger" icon={LogOut} className="mt-4 w-full" onClick={() => setLogoutOpen(true)}>Sign Out</Button>
      </Modal>
      <Modal open={logoutOpen} title="Sign out of ResQ Responder?" onClose={() => setLogoutOpen(false)}><p className="text-sm leading-6 text-slate-600">Your session will end. Shared assignments and operational records will remain available.</p><div className="mt-5 flex justify-end gap-2"><Button variant="secondary" onClick={() => setLogoutOpen(false)}>Cancel</Button><Button variant="danger" onClick={() => { logout(); navigate("/responder/login", { replace: true }); }}>Sign Out</Button></div></Modal>
    </main>
  );
}
