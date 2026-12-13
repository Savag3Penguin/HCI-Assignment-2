import {
  Activity,
  AlertTriangle,
  Ambulance,
  ArrowRight,
  Bell,
  Bot,
  CheckCircle2,
  ChevronRight,
  CircleGauge,
  ClipboardList,
  CloudRain,
  Code2,
  Filter,
  LayoutDashboard,
  Map,
  Menu,
  Plus,
  Radio,
  RotateCcw,
  Search,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Users,
  Watch,
  XCircle,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router";
import { DesktopShell, MobileShell, WearablePreview, XRPreview } from "../components/shells";
import {
  Button,
  Card,
  EmptyState,
  LoadingState,
  Logo,
  Modal,
  NotificationPanel,
  PriorityBadge,
  SearchField,
  SelectField,
  StatCard,
  StatusBadge,
  TextInput,
  Toast,
} from "../components/ui";
import {
  dashboardStats,
  emergencyRequests,
  notifications,
  operation,
  shelters,
} from "../data/mockData";
import { AppStateProvider, useAppState } from "../state/AppState";

type Preview = "foundation" | "helpline" | "coordinator" | "responder" | "xr" | "wearable";

const previews: Array<{ id: Preview; label: string; icon: typeof Code2 }> = [
  { id: "foundation", label: "Foundation", icon: Code2 },
  { id: "helpline", label: "Helpline", icon: Radio },
  { id: "coordinator", label: "Coordinator", icon: LayoutDashboard },
  { id: "responder", label: "Responder", icon: Smartphone },
  { id: "xr", label: "XR", icon: Sparkles },
  { id: "wearable", label: "Wearable", icon: Watch },
];

function PageHeading({ eyebrow, title, description }: { eyebrow?: string; title: string; description: string }) {
  return (
    <div>
      {eyebrow && <div className="mb-1 text-xs font-bold uppercase tracking-[0.14em] text-blue-600">{eyebrow}</div>}
      <h2 className="text-xl font-bold tracking-tight text-slate-900">{title}</h2>
      <p className="mt-1 text-sm text-slate-500">{description}</p>
    </div>
  );
}

function RequestTable({ compact = false }: { compact?: boolean }) {
  const { requests } = useAppState();
  const rows = requests.slice(0, compact ? 4 : 5);
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[720px] text-left">
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500">
            <th className="px-4 py-3 font-bold">Request</th>
            <th className="px-4 py-3 font-bold">Location</th>
            <th className="px-4 py-3 font-bold">Priority</th>
            <th className="px-4 py-3 font-bold">Status</th>
            <th className="px-4 py-3 font-bold">Reported</th>
            <th className="px-4 py-3"><span className="sr-only">Open</span></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((request) => (
            <tr key={request.id} className="bg-white text-sm hover:bg-blue-50/40">
              <td className="px-4 py-3"><div className="font-bold text-slate-800">{request.id}</div><div className="mt-0.5 text-xs text-slate-500">{request.category}</div></td>
              <td className="max-w-[220px] px-4 py-3 text-slate-600"><div className="truncate">{request.location}</div></td>
              <td className="px-4 py-3"><PriorityBadge priority={request.priority} /></td>
              <td className="px-4 py-3"><StatusBadge status={request.status} /></td>
              <td className="px-4 py-3 text-xs text-slate-500">{new Date(request.reportedAt).toLocaleTimeString("en-MY", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kuala_Lumpur" })} MYT</td>
              <td className="px-4 py-3"><button className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-blue-600" aria-label={`Open ${request.id}`}><ChevronRight size={17} /></button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function FoundationPreview() {
  const [modal, setModal] = useState(false);
  const [toast, setToast] = useState(false);
  const palette = [
    ["Primary Navy", "#142B49", "bg-[#142B49]"],
    ["Action Blue", "#2563EB", "bg-blue-600"],
    ["Secondary Teal", "#0D9488", "bg-teal-600"],
    ["Background", "#F1F5F9", "bg-slate-100"],
    ["Critical", "#DC2626", "bg-red-600"],
    ["High", "#EA580C", "bg-orange-600"],
    ["Medium", "#CA8A04", "bg-yellow-600"],
    ["Low", "#16A34A", "bg-green-600"],
  ];
  return (
    <div className="space-y-6">
      <Card className="overflow-hidden">
        <div className="grid gap-6 p-6 md:grid-cols-[1.25fr_1fr] md:p-8">
          <div>
            <div className="mb-6"><Logo /></div>
            <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700"><ShieldCheck size={14} /> Foundation build · Alpha</div>
            <h1 className="mt-4 max-w-2xl text-3xl font-bold tracking-tight text-slate-950 md:text-4xl">One operational picture for every flood response team.</h1>
            <p className="mt-4 max-w-2xl text-sm leading-6 text-slate-600">A shared, role-aware foundation for helpline intake, emergency coordination, frontline response, immersive command and responder safety.</p>
            <div className="mt-6 flex flex-wrap gap-3"><Button icon={LayoutDashboard}>Open coordinator</Button><Button variant="secondary" icon={Smartphone}>Preview responder</Button></div>
          </div>
          <div className="rounded-xl bg-[#142B49] p-5 text-white">
            <div className="flex items-center justify-between"><div className="text-xs font-bold uppercase tracking-widest text-slate-400">Active operation</div><span className="flex items-center gap-1.5 text-xs text-teal-300"><span className="size-2 rounded-full bg-teal-400" /> Live</span></div>
            <div className="mt-3 text-xl font-bold">{operation.name}</div>
            <div className="mt-1 text-xs text-slate-400">{operation.id} · Selangor, Malaysia</div>
            <div className="mt-6 grid grid-cols-3 gap-2">
              {[["Requests", dashboardStats.activeRequests], ["Responders", dashboardStats.registeredResponders], ["Shelters", dashboardStats.activeShelters]].map(([label, value]) => <div key={label} className="rounded-lg bg-white/5 p-3"><div className="text-xl font-bold">{value}</div><div className="mt-1 text-[10px] text-slate-400">{label}</div></div>)}
            </div>
            <div className="mt-5 border-t border-white/10 pt-4 text-xs leading-5 text-slate-300"><strong className="text-white">Affected areas</strong><br />{operation.affectedAreas.join(" · ")}</div>
          </div>
        </div>
      </Card>

      <section>
        <PageHeading eyebrow="Design tokens" title="Colour and typography" description="A restrained operational palette designed for clarity, accessibility and rapid scanning." />
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
          {palette.map(([name, hex, color]) => <div key={name} className="overflow-hidden rounded-lg border border-slate-200 bg-white"><div className={`h-14 ${color}`} /><div className="p-2"><div className="text-[11px] font-bold text-slate-700">{name}</div><div className="mt-0.5 text-[10px] text-slate-400">{hex}</div></div></div>)}
        </div>
        <Card className="mt-3 grid gap-4 p-5 md:grid-cols-3">
          <div><div className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Display</div><div className="mt-2 text-3xl font-bold tracking-tight text-slate-900">Flood response</div></div>
          <div><div className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Section heading</div><div className="mt-2 text-xl font-bold text-slate-800">Emergency requests</div></div>
          <div><div className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Body</div><div className="mt-2 text-sm leading-6 text-slate-600">Inter supports legible, information-dense operational interfaces.</div></div>
        </Card>
      </section>

      <section>
        <PageHeading eyebrow="Reusable components" title="Controls and system states" description="Consistent controls with visible feedback, accessible labels and predictable behavior." />
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <Card className="p-5">
            <div className="text-sm font-bold text-slate-800">Actions</div>
            <div className="mt-4 flex flex-wrap gap-2"><Button icon={Plus}>Create request</Button><Button variant="secondary" icon={Filter}>Filter</Button><Button variant="danger">Escalate</Button><Button variant="ghost">Cancel</Button><Button disabled>Disabled</Button></div>
            <div className="mt-6 grid gap-4 sm:grid-cols-2"><TextInput label="Request title" placeholder="Enter a clear summary" hint="Use concise operational language." /><SelectField label="Affected area" defaultValue=""><option value="" disabled>Select area</option>{operation.affectedAreas.map((area) => <option key={area}>{area}</option>)}</SelectField><SearchField className="sm:col-span-2" /></div>
          </Card>
          <Card className="p-5">
            <div className="text-sm font-bold text-slate-800">Badges and feedback</div>
            <div className="mt-4 flex flex-wrap gap-2">{(["Critical", "High", "Medium", "Low"] as const).map((priority) => <PriorityBadge key={priority} priority={priority} />)}</div>
            <div className="mt-3 flex flex-wrap gap-2"><StatusBadge status="Pending assignment" /><StatusBadge status="In progress" /><StatusBadge status="Resolved" /></div>
            <div className="mt-6 flex flex-wrap items-center gap-4"><LoadingState /><Button variant="secondary" onClick={() => setToast((value) => !value)}>Toggle toast</Button><Button variant="secondary" onClick={() => setModal(true)}>Open dialog</Button></div>
            {toast && <div className="mt-4"><Toast message="Request changes saved" /></div>}
          </Card>
        </div>
      </section>

      <section>
        <div className="flex items-end justify-between gap-4"><PageHeading eyebrow="Data table" title="Recent emergency requests" description="Shared mock records from the Selangor operation." /><Button variant="secondary" icon={Filter} className="hidden sm:inline-flex">Filters</Button></div>
        <Card className="mt-4 overflow-hidden"><RequestTable /></Card>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div><PageHeading eyebrow="Notifications" title="Operational alerts" description="Severity is communicated with both labels and icons." /><div className="mt-4 space-y-2">{notifications.map((item) => <NotificationPanel key={item.id} level={item.level} title={item.title} message={item.message} time={item.createdAt} />)}</div></div>
        <div><PageHeading eyebrow="Empty state" title="Calm when there is no action" description="Clear status with a useful next expectation." /><div className="mt-4"><EmptyState /></div></div>
      </section>

      <Modal open={modal} title="Confirm operational update" onClose={() => setModal(false)}>
        <p className="text-sm leading-6 text-slate-600">This demonstration dialog shows how consequential actions will be confirmed before data is changed.</p>
        <div className="mt-5 flex justify-end gap-2"><Button variant="secondary" onClick={() => setModal(false)}>Cancel</Button><Button onClick={() => { setModal(false); setToast(true); }}>Confirm update</Button></div>
      </Modal>
    </div>
  );
}

function DashboardContent({ role }: { role: "helpline" | "coordinator" }) {
  const { requests, resetDemo } = useAppState();
  const liveStats = useMemo(() => ({
    active: requests.length,
    critical: requests.filter((request) => request.priority === "Critical").length,
  }), [requests]);
  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <PageHeading eyebrow={role === "helpline" ? "Helpline operations" : "Unified command"} title="Operational overview" description={`Tuesday, 18 November 2026 · 10:16 MYT · ${operation.affectedAreas.length} affected areas`} />
        <div className="flex gap-2"><Button variant="secondary" icon={RotateCcw} onClick={resetDemo}>Reset</Button><Button icon={role === "helpline" ? Plus : Map}>{role === "helpline" ? "New request" : "Open live map"}</Button></div>
      </div>
      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Active requests" value={liveStats.active} detail="Across all reporting sources" icon={ClipboardList} />
        <StatCard label="Critical priority" value={liveStats.critical} detail="Require immediate review" icon={AlertTriangle} tone="red" />
        <StatCard label={role === "helpline" ? "Pending assignment" : "Responders deployed"} value={role === "helpline" ? requests.filter((request) => request.status === "Pending assignment").length : dashboardStats.deployedResponders} detail={role === "helpline" ? "Awaiting coordinator action" : "60% of registered responders"} icon={Users} tone="teal" />
        <StatCard label="Active shelters" value={shelters.length} detail={`${shelters.reduce((sum, shelter) => sum + shelter.occupancy, 0).toLocaleString("en-MY")} people accommodated`} icon={ShieldCheck} tone="amber" />
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-[1fr_300px]">
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3"><div><div className="text-sm font-bold text-slate-800">Priority request queue</div><div className="text-xs text-slate-500">Updated moments ago</div></div><Button variant="ghost" className="px-2">View all <ArrowRight size={15} /></Button></div>
          <RequestTable compact />
        </Card>
        <div className="space-y-4">
          <Card className="p-4">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-800"><Bot size={18} className="text-blue-600" /> ASI situation brief</div>
            <p className="mt-3 text-xs leading-5 text-slate-600">Rising water in Taman Sri Muda may increase rescue demand over the next 3 hours. Prioritize REQ-001.</p>
            <div className="mt-3 rounded-lg bg-blue-50 p-3"><div className="text-[10px] font-bold uppercase tracking-wide text-blue-600">Confidence</div><div className="mt-1 text-lg font-bold text-blue-800">94%</div></div>
            <Button variant="secondary" className="mt-3 w-full">Review rationale</Button>
          </Card>
          <NotificationPanel {...notifications[1]} time={notifications[1].createdAt} />
        </div>
      </div>
    </div>
  );
}

function AppContent() {
  const [preview, setPreview] = useState<Preview>("foundation");
  return (
    <div className="min-h-screen bg-slate-100">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1500px] items-center gap-4 px-4 py-3 lg:px-6">
          <Logo />
          <div className="hidden h-8 w-px bg-slate-200 md:block" />
          <div className="hidden md:block"><div className="text-xs font-bold text-slate-700">Development Preview</div><div className="text-[10px] text-slate-500">Foundation · v0.1</div></div>
          <nav className="ml-auto hidden items-center gap-1 xl:flex" aria-label="Interface previews">
            {previews.map(({ id, label, icon: Icon }) => <button key={id} onClick={() => setPreview(id)} className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition ${preview === id ? "bg-blue-50 text-blue-700" : "text-slate-600 hover:bg-slate-100"}`}><Icon size={15} />{label}</button>)}
          </nav>
          <SelectField aria-label="Select interface preview" value={preview} onChange={(event) => setPreview(event.target.value as Preview)} className="ml-auto w-40 xl:hidden">
            {previews.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
          </SelectField>
          <div className="hidden items-center gap-2 rounded-full border border-green-200 bg-green-50 px-3 py-1.5 text-xs font-semibold text-green-700 sm:flex"><span className="size-2 rounded-full bg-green-500" /> Prototype ready</div>
          <Link to="/login" className="hidden rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 sm:block">Authentication</Link>
        </div>
      </header>

      <main className="mx-auto max-w-[1500px] px-4 py-6 lg:px-6">
        {preview === "foundation" && <FoundationPreview />}
        {preview === "helpline" && <DesktopShell role="helpline"><DashboardContent role="helpline" /></DesktopShell>}
        {preview === "coordinator" && <DesktopShell role="coordinator"><DashboardContent role="coordinator" /></DesktopShell>}
        {preview === "responder" && <div><PageHeading eyebrow="Frontline responder" title="Mobile application shell" description="Large touch targets and concise operational information for field use." /><div className="mt-5"><MobileShell /></div></div>}
        {preview === "xr" && <div><PageHeading eyebrow="Extended reality" title="MR command centre foundation" description="Browser-based spatial interface simulation for a future immersive command workflow." /><div className="mt-5"><XRPreview /></div></div>}
        {preview === "wearable" && <div><PageHeading eyebrow="Responder wearable" title="Safety and physiological monitoring" description="Compact glanceable status for hands-free field operations." /><div className="mt-5"><WearablePreview /></div></div>}
      </main>
    </div>
  );
}

export default function App() {
  return <AppStateProvider><AppContent /></AppStateProvider>;
}
