import {
  Activity,
  Ambulance,
  BarChart3,
  Bell,
  Bot,
  Boxes,
  BrainCircuit,
  Building2,
  ChevronDown,
  CircleGauge,
  ClipboardList,
  Clock3,
  CloudRain,
  Glasses,
  Headphones,
  HeartPulse,
  Home,
  Map,
  Menu,
  MessageSquare,
  Navigation,
  PhoneCall,
  Radio,
  Route,
  Search,
  Settings,
  ShieldCheck,
  LogOut,
  Sparkles,
  UserRound,
  Users,
  Warehouse,
  X,
  type LucideIcon,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { operation } from "../data/mockData";
import { Button, Logo, StatusBadge } from "./ui";

type RoleView = "helpline" | "coordinator";

const helplineNavigation = [
  { label: "Dashboard", icon: CircleGauge },
  { label: "Emergency Requests", icon: ClipboardList },
  { label: "Create Request", icon: PhoneCall },
  { label: "ASI Assistant", icon: Bot },
  { label: "Notifications", icon: Bell },
];

const coordinatorNavigation = [
  { group: "Overview", items: [{ label: "Dashboard", icon: CircleGauge }, { label: "Emergency Incidents", icon: Ambulance }, { label: "Live Emergency Map", icon: Map }] },
  { group: "Intelligence", items: [{ label: "Predictive Analysis", icon: CloudRain }, { label: "ASI Assistant", icon: Bot }, { label: "Decision Support", icon: BrainCircuit }] },
  { group: "Operations", items: [{ label: "Resources", icon: Boxes }, { label: "Responders", icon: Users }, { label: "Shelters", icon: Building2 }] },
  { group: "Optimization", items: [{ label: "Resource Allocation", icon: Warehouse }, { label: "Responder Assignment", icon: ShieldCheck }, { label: "Evacuation Routes", icon: Route }] },
  { group: "Monitoring", items: [{ label: "Live Responder Monitoring", icon: Activity }, { label: "Notifications", icon: Bell }] },
  { group: "Extended Reality", items: [{ label: "MR Command Centre", icon: Glasses }, { label: "VR Training", icon: Sparkles }] },
];

function NavItem({ icon: Icon, label, active, onClick }: { icon: LucideIcon; label: string; active?: boolean; onClick?: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition ${active ? "bg-blue-600 text-white shadow-sm" : "text-slate-300 hover:bg-white/10 hover:text-white"}`}
    >
      <Icon size={18} />
      <span>{label}</span>
    </button>
  );
}

interface ShellProfile {
  name: string;
  title: string;
  department: string;
  initials: string;
  email: string;
}

interface ShellActions {
  activeItem?: string;
  onNavigate?: (label: string) => void;
  unreadCount?: number;
  onNotifications?: () => void;
  lastSyncText?: string;
}

export function DesktopShell({
  role,
  children,
  fullPage = false,
  profile: suppliedProfile,
  onRequestLogout,
  activeItem,
  onNavigate,
  unreadCount = 0,
  onNotifications,
  lastSyncText = "10:16:24 MYT",
}: {
  role: RoleView;
  children: ReactNode;
  fullPage?: boolean;
  profile?: ShellProfile;
  onRequestLogout?: () => void;
} & ShellActions) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState("Dashboard");
  const [profileOpen, setProfileOpen] = useState(false);
  const profile = suppliedProfile ?? (role === "helpline"
    ? { name: "Nur Aisyah Rahman", title: "Helpline Agent", department: "Emergency Helpline Operations", initials: "NA", email: "agent@resq.demo" }
    : { name: "Ahmad Hakim Ismail", title: "Emergency Coordinator", department: "Emergency Coordination Centre", initials: "AH", email: "coordinator@resq.demo" });
  const frameHeight = fullPage ? "h-screen" : "h-[680px]";
  const contentHeight = fullPage ? "h-[calc(100vh-4rem)]" : "h-[616px]";

  const navigation = role === "helpline"
    ? <div className="space-y-1">{helplineNavigation.map((item) => <NavItem key={item.label} {...item} active={(activeItem ?? active) === item.label} onClick={() => { setActive(item.label); onNavigate?.(item.label); setOpen(false); }} />)}</div>
    : <div className="space-y-5">{coordinatorNavigation.map((section) => (
      <div key={section.group}>
        <div className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">{section.group}</div>
        <div className="space-y-1">{section.items.map((item) => <NavItem key={item.label} {...item} active={(activeItem ?? active) === item.label} onClick={() => { setActive(item.label); onNavigate?.(item.label); setOpen(false); }} />)}</div>
      </div>
    ))}</div>;

  return (
    <div className={`flex overflow-hidden bg-slate-100 ${frameHeight} ${fullPage ? "" : "rounded-xl border border-slate-300 shadow-xl"}`}>
      {open && <button className="absolute inset-0 z-20 bg-slate-950/40 lg:hidden" aria-label="Close navigation" onClick={() => setOpen(false)} />}
      <aside className={`absolute z-30 flex w-60 flex-col bg-[#142B49] transition-transform lg:relative lg:translate-x-0 ${frameHeight} ${open ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
          <Logo inverse />
          <button className="text-slate-300 lg:hidden" onClick={() => setOpen(false)} aria-label="Close navigation"><X size={20} /></button>
        </div>
        <nav className="flex-1 overflow-y-auto px-3 py-5">{navigation}</nav>
        <div className="border-t border-white/10 p-3">
          <NavItem icon={Settings} label="Settings" />
          <div className="mt-3 rounded-lg bg-white/5 p-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-teal-300"><span className="size-2 rounded-full bg-teal-400" /> Systems operational</div>
            <div className="mt-1 text-[10px] text-slate-400">Last sync {lastSyncText}</div>
          </div>
        </div>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="flex h-16 items-center gap-3 border-b border-slate-200 bg-white px-4">
          <button className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden" onClick={() => setOpen(true)} aria-label="Open navigation"><Menu size={20} /></button>
          <div className="min-w-0">
            <div className="truncate text-sm font-bold text-slate-800">{operation.name}</div>
            <div className="text-xs text-slate-500">{operation.id}</div>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <div className="hidden md:block"><StatusBadge status="Online" /></div>
            <button className="relative rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50" aria-label={`${unreadCount} unread notifications`} onClick={onNotifications}>
              <Bell size={18} />{unreadCount > 0 && <span className="absolute -right-1.5 -top-1.5 grid min-w-5 place-items-center rounded-full border-2 border-white bg-red-600 px-1 text-[9px] font-bold leading-4 text-white">{Math.min(unreadCount, 99)}</span>}
            </button>
            <button className="flex items-center gap-2 rounded-lg p-1.5 text-left hover:bg-slate-50" onClick={() => setProfileOpen((value) => !value)} aria-expanded={profileOpen}>
              <span className="grid size-8 place-items-center rounded-lg bg-slate-800 text-xs font-bold text-white">{profile.initials}</span>
              <span className="hidden xl:block"><strong className="block text-xs text-slate-800">{profile.name}</strong><span className="block text-[10px] text-slate-500">{profile.title}</span></span>
              <ChevronDown size={14} className="text-slate-400" />
            </button>
            {profileOpen && (
              <div className="absolute right-4 top-14 z-40 w-72 rounded-xl border border-slate-200 bg-white p-2 shadow-xl">
                <div className="border-b border-slate-100 p-3">
                  <div className="text-sm font-bold text-slate-900">{profile.name}</div>
                  <div className="mt-0.5 text-xs font-medium text-blue-600">{profile.title}</div>
                  <div className="mt-2 text-xs text-slate-500">{profile.department}</div>
                  <div className="mt-0.5 text-xs text-slate-400">{profile.email}</div>
                </div>
                <button className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-red-600 hover:bg-red-50" onClick={onRequestLogout}>
                  <LogOut size={16} /> Sign Out
                </button>
              </div>
            )}
          </div>
        </header>
        <main className={`overflow-y-auto p-4 md:p-5 ${contentHeight}`}>{children}</main>
      </div>
    </div>
  );
}

const mobileNav = [
  { label: "Home", icon: Home },
  { label: "Assignments", icon: ClipboardList },
  { label: "Map", icon: Navigation },
  { label: "Messages", icon: MessageSquare },
  { label: "Profile", icon: UserRound },
];

export function MobileShell() {
  const [active, setActive] = useState("Home");
  return (
    <div className="mx-auto flex h-[620px] w-full max-w-[340px] flex-col overflow-hidden rounded-[28px] border-[6px] border-slate-900 bg-slate-100 shadow-2xl">
      <header className="bg-[#142B49] px-4 pb-4 pt-3 text-white">
        <div className="flex items-center justify-between">
          <Logo compact inverse />
          <button className="relative rounded-lg p-2 hover:bg-white/10" aria-label="Responder notifications"><Bell size={19} /><span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-orange-500" /></button>
        </div>
        <div className="mt-4 flex items-center justify-between">
          <div><div className="text-xs text-slate-300">Good morning</div><div className="mt-0.5 text-base font-bold">Siti Hajar</div></div>
          <StatusBadge status="Deployed" />
        </div>
      </header>
      <main className="min-h-0 flex-1 overflow-y-auto p-4">
        <div className="rounded-xl border border-red-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between"><span className="text-xs font-bold uppercase tracking-wide text-red-600">Critical assignment</span><span className="text-xs text-slate-500">REQ-001</span></div>
          <div className="mt-2 font-bold text-slate-900">Rescue and evacuation</div>
          <div className="mt-1 text-sm text-slate-600">Taman Sri Muda, Shah Alam</div>
          <div className="mt-3 flex items-center gap-2 text-xs text-slate-500"><Clock3 size={14} /> ETA 18 min · 8.4 km</div>
          <Button className="mt-4 w-full" icon={Navigation}>View route</Button>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-slate-200 bg-white p-3"><HeartPulse size={19} className="text-teal-600" /><div className="mt-2 text-xs text-slate-500">Heart rate</div><div className="font-bold text-slate-900">88 bpm</div></div>
          <div className="rounded-xl border border-slate-200 bg-white p-3"><Radio size={19} className="text-blue-600" /><div className="mt-2 text-xs text-slate-500">Team channel</div><div className="font-bold text-slate-900">Alpha 1</div></div>
        </div>
        <div className="mt-4 rounded-xl border border-slate-200 bg-white p-4"><div className="text-sm font-bold text-slate-800">Safety check</div><div className="mt-1 text-xs leading-5 text-slate-500">Wearable connected · Environmental readings normal</div></div>
      </main>
      <nav className="grid grid-cols-5 border-t border-slate-200 bg-white px-1 pb-2 pt-1">
        {mobileNav.map(({ label, icon: Icon }) => <button key={label} onClick={() => setActive(label)} className={`flex min-h-12 flex-col items-center justify-center gap-1 text-[9px] font-semibold ${active === label ? "text-blue-600" : "text-slate-500"}`}><Icon size={19} /><span>{label}</span></button>)}
      </nav>
    </div>
  );
}

export function XRPreview() {
  return (
    <div className="relative h-[560px] overflow-hidden rounded-xl bg-slate-950 text-white shadow-xl">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,#164e63_0%,#0f172a_45%,#020617_100%)]" />
      <div className="absolute inset-6 rounded-xl border border-cyan-400/30">
        <div className="absolute left-4 top-4 flex items-center gap-2 text-xs font-semibold text-cyan-300"><Glasses size={18} /> MR COMMAND CENTRE · SIMULATION</div>
        <div className="absolute right-4 top-4 rounded-md border border-green-400/40 bg-green-400/10 px-3 py-1 text-xs text-green-300">Systems linked</div>
        <div className="absolute left-[12%] top-[25%] w-[32%] rounded-lg border border-cyan-400/30 bg-slate-900/70 p-4">
          <div className="text-xs uppercase tracking-widest text-cyan-300">Flood intelligence</div><div className="mt-3 text-3xl font-bold">1.8 m</div><div className="text-sm text-slate-400">Taman Sri Muda · Rising</div>
        </div>
        <div className="absolute right-[10%] top-[34%] w-[30%] rounded-lg border border-red-400/30 bg-slate-900/70 p-4">
          <div className="text-xs uppercase tracking-widest text-red-300">Priority incident</div><div className="mt-2 font-bold">REQ-001</div><div className="mt-1 text-xs leading-5 text-slate-400">Family of five awaiting water rescue</div>
        </div>
        <div className="absolute bottom-6 left-1/2 flex -translate-x-1/2 gap-2 rounded-xl border border-white/10 bg-slate-900/80 p-2">
          {[Map, Users, BrainCircuit, BarChart3].map((Icon, index) => <button key={index} className="rounded-lg p-3 text-cyan-300 hover:bg-cyan-400/10"><Icon size={20} /></button>)}
        </div>
      </div>
    </div>
  );
}

export function WearablePreview() {
  return (
    <div className="mx-auto flex h-[420px] w-[340px] flex-col items-center justify-center rounded-[72px] bg-slate-800 p-5 shadow-2xl ring-8 ring-slate-300">
      <div className="flex h-full w-full flex-col rounded-[52px] bg-slate-950 p-6 text-white">
        <div className="flex items-center justify-between text-xs text-slate-400"><span>10:16 MYT</span><span className="text-green-400">● Connected</span></div>
        <div className="mt-7 text-center"><div className="text-xs font-bold uppercase tracking-widest text-teal-400">Responder status</div><div className="mt-2 text-xl font-bold">Deployed</div><div className="mt-1 text-xs text-slate-400">Alpha Water Rescue</div></div>
        <div className="mt-7 grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-slate-900 p-4 text-center"><HeartPulse className="mx-auto text-red-400" size={22} /><div className="mt-2 text-2xl font-bold">88</div><div className="text-[10px] text-slate-500">BPM</div></div>
          <div className="rounded-2xl bg-slate-900 p-4 text-center"><Activity className="mx-auto text-cyan-400" size={22} /><div className="mt-2 text-2xl font-bold">98%</div><div className="text-[10px] text-slate-500">SPO₂</div></div>
        </div>
        <button className="mt-auto flex items-center justify-center gap-2 rounded-2xl bg-red-600 py-3 text-sm font-bold hover:bg-red-700"><PhoneCall size={18} /> Safety alert</button>
      </div>
    </div>
  );
}
