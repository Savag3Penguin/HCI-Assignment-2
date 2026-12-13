import {
  AlertCircle,
  Bell,
  Check,
  ChevronDown,
  CircleHelp,
  LoaderCircle,
  Search,
  ShieldCheck,
  X,
  type LucideIcon,
} from "lucide-react";
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from "react";
import type { Priority, RequestStatus } from "../data/mockData";

export function Logo({ compact = false, inverse = false }: { compact?: boolean; inverse?: boolean }) {
  return (
    <div className="flex items-center gap-3" aria-label="ResQ">
      <span className="relative grid size-10 shrink-0 place-items-center rounded-xl bg-blue-600 text-white shadow-sm">
        <ShieldCheck size={22} strokeWidth={2.2} />
        <span className="absolute -right-1 -top-1 size-3 rounded-full border-2 border-current bg-teal-400" />
      </span>
      {!compact && (
        <span>
          <strong className={`block text-xl font-bold tracking-tight ${inverse ? "text-white" : "text-slate-900"}`}>ResQ</strong>
          <span className={`block text-[10px] font-semibold uppercase tracking-[0.16em] ${inverse ? "text-slate-400" : "text-slate-500"}`}>
            Emergency Intelligence
          </span>
        </span>
      )}
    </div>
  );
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "danger" | "ghost";
  icon?: LucideIcon;
};

export function Button({ variant = "primary", icon: Icon, className = "", children, ...props }: ButtonProps) {
  const styles = {
    primary: "bg-blue-600 text-white border-blue-600 hover:bg-blue-700 disabled:bg-blue-300",
    secondary: "bg-white text-slate-700 border-slate-300 hover:bg-slate-50 disabled:text-slate-400",
    danger: "bg-red-600 text-white border-red-600 hover:bg-red-700 disabled:bg-red-300",
    ghost: "bg-transparent text-slate-600 border-transparent hover:bg-slate-100",
  };
  return (
    <button
      className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border px-4 text-sm font-semibold transition-colors focus-visible:outline-blue-600 disabled:cursor-not-allowed ${styles[variant]} ${className}`}
      {...props}
    >
      {Icon && <Icon size={17} />}
      {children}
    </button>
  );
}

export function TextInput({
  label,
  hint,
  error,
  icon: Icon,
  className = "",
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label?: string; hint?: string; error?: string; icon?: LucideIcon }) {
  return (
    <label className={`block ${className}`}>
      {label && <span className="mb-1.5 block text-sm font-semibold text-slate-700">{label}</span>}
      <span className="relative block">
        {Icon && <Icon className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={17} />}
        <input
          className={`h-10 w-full rounded-lg border bg-white text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 ${Icon ? "pl-10 pr-3" : "px-3"} ${error ? "border-red-500" : "border-slate-300"}`}
          {...props}
        />
      </span>
      {(error || hint) && <span className={`mt-1 block text-xs ${error ? "text-red-600" : "text-slate-500"}`}>{error || hint}</span>}
    </label>
  );
}

export function SearchField(props: InputHTMLAttributes<HTMLInputElement>) {
  return <TextInput icon={Search} aria-label="Search" placeholder="Search requests, locations…" {...props} />;
}

export function SelectField({
  label,
  children,
  className = "",
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { label?: string; children: ReactNode }) {
  return (
    <label className={`block ${className}`}>
      {label && <span className="mb-1.5 block text-sm font-semibold text-slate-700">{label}</span>}
      <span className="relative block">
        <select
          className="h-10 w-full appearance-none rounded-lg border border-slate-300 bg-white px-3 pr-9 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          {...props}
        >
          {children}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
      </span>
    </label>
  );
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  const styles = {
    Critical: "border-red-200 bg-red-50 text-red-700",
    High: "border-orange-200 bg-orange-50 text-orange-700",
    Medium: "border-yellow-200 bg-yellow-50 text-yellow-700",
    Low: "border-green-200 bg-green-50 text-green-700",
  };
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-bold ${styles[priority]}`}>
      <span className="size-1.5 rounded-full bg-current" />
      {priority}
    </span>
  );
}

export function StatusBadge({ status }: { status: RequestStatus | "Online" | "Available" | "Deployed" | "Unavailable" }) {
  const style =
    status === "Online" || status === "Available" || status === "Resolved"
      ? "border-green-200 bg-green-50 text-green-700"
      : status === "In progress" || status === "Deployed"
        ? "border-blue-200 bg-blue-50 text-blue-700"
        : status === "Unavailable"
          ? "border-slate-200 bg-slate-100 text-slate-600"
          : "border-amber-200 bg-amber-50 text-amber-700";
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${style}`}>
      <span className="size-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-xl border border-slate-200 bg-white shadow-sm ${className}`}>{children}</section>;
}

export function StatCard({
  label,
  value,
  detail,
  icon: Icon,
  tone = "blue",
}: {
  label: string;
  value: string | number;
  detail: string;
  icon: LucideIcon;
  tone?: "blue" | "red" | "teal" | "amber";
}) {
  const tones = {
    blue: "bg-blue-50 text-blue-600",
    red: "bg-red-50 text-red-600",
    teal: "bg-teal-50 text-teal-600",
    amber: "bg-amber-50 text-amber-600",
  };
  return (
    <Card className="p-4">
      <div className="flex items-start justify-between">
        <span className={`grid size-10 place-items-center rounded-lg ${tones[tone]}`}><Icon size={20} /></span>
        <CircleHelp size={16} className="text-slate-300" aria-label="More information" />
      </div>
      <div className="mt-4 text-2xl font-bold tracking-tight text-slate-900">{value}</div>
      <div className="mt-0.5 text-sm font-semibold text-slate-700">{label}</div>
      <div className="mt-1 text-xs text-slate-500">{detail}</div>
    </Card>
  );
}

export function NotificationPanel({
  level,
  title,
  message,
  time,
}: {
  level: "Info" | "Warning" | "Critical";
  title: string;
  message: string;
  time: string;
}) {
  const tones = {
    Info: "border-blue-200 bg-blue-50/70 text-blue-700",
    Warning: "border-amber-200 bg-amber-50/70 text-amber-700",
    Critical: "border-red-200 bg-red-50/70 text-red-700",
  };
  return (
    <div className={`flex gap-3 rounded-lg border p-3 ${tones[level]}`}>
      <AlertCircle size={18} className="mt-0.5 shrink-0" />
      <div className="min-w-0">
        <div className="flex items-start justify-between gap-3">
          <strong className="text-sm text-slate-800">{title}</strong>
          <span className="shrink-0 text-[11px] text-slate-500">{time}</span>
        </div>
        <p className="mt-1 text-xs leading-5 text-slate-600">{message}</p>
      </div>
    </div>
  );
}

export function Toast({ message }: { message: string }) {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-green-200 bg-white px-4 py-3 shadow-lg">
      <span className="grid size-7 place-items-center rounded-full bg-green-100 text-green-700"><Check size={15} /></span>
      <span className="text-sm font-semibold text-slate-700">{message}</span>
      <X size={16} className="ml-auto text-slate-400" />
    </div>
  );
}

export function LoadingState() {
  return <div className="flex items-center gap-2 text-sm text-slate-500"><LoaderCircle className="animate-spin" size={18} /> Updating operational data…</div>;
}

export function EmptyState() {
  return (
    <div className="rounded-lg border border-dashed border-slate-300 p-6 text-center">
      <Bell className="mx-auto text-slate-300" size={24} />
      <strong className="mt-2 block text-sm text-slate-700">No new notifications</strong>
      <span className="mt-1 block text-xs text-slate-500">You’re up to date with this operation.</span>
    </div>
  );
}

export function Modal({
  open,
  title,
  children,
  onClose,
}: {
  open: boolean;
  title: string;
  children: ReactNode;
  onClose: () => void;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/40 p-4" role="presentation" onMouseDown={onClose}>
      <section className="w-full max-w-md rounded-xl bg-white shadow-2xl" role="dialog" aria-modal="true" aria-labelledby="modal-title" onMouseDown={(event) => event.stopPropagation()}>
        <header className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <strong id="modal-title" className="text-base text-slate-900">{title}</strong>
          <button className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100" onClick={onClose} aria-label="Close dialog"><X size={18} /></button>
        </header>
        <div className="p-5">{children}</div>
      </section>
    </div>
  );
}
