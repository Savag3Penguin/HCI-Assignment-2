import { ArrowLeft, Inbox } from "lucide-react";
import { useNavigate } from "react-router";
import type { ReactNode } from "react";

export function MobilePageHeader({ title, eyebrow, back, action }: { title: string; eyebrow?: string; back?: boolean; action?: ReactNode }) {
  const navigate = useNavigate();
  return (
    <div className="flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-3">
      {back && <button onClick={() => navigate(-1)} className="grid size-10 shrink-0 place-items-center rounded-lg text-slate-600 hover:bg-slate-100" aria-label="Go back"><ArrowLeft size={19} /></button>}
      <div className="min-w-0 flex-1">{eyebrow && <div className="text-[9px] font-bold uppercase tracking-[0.13em] text-blue-600">{eyebrow}</div>}<h1 className="truncate text-base font-bold text-slate-900">{title}</h1></div>
      {action}
    </div>
  );
}

export function MobileEmptyState({ title, description }: { title: string; description: string }) {
  return <div className="rounded-xl border border-dashed border-slate-300 bg-white p-7 text-center"><Inbox className="mx-auto text-slate-300" size={28} /><div className="mt-3 text-sm font-bold text-slate-800">{title}</div><p className="mt-1 text-xs leading-5 text-slate-500">{description}</p></div>;
}

export function SyncLabel({ synchronized }: { synchronized: boolean }) {
  return <span className={`rounded-full px-2 py-1 text-[9px] font-bold ${synchronized ? "bg-green-50 text-green-700" : "bg-amber-50 text-amber-700"}`}>{synchronized ? "Synchronized" : "Queued offline"}</span>;
}
