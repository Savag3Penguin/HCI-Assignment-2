import { ArrowLeft, Headphones, Pause, Play, Volume2, VolumeX } from "lucide-react";
import { useEffect, type ReactNode } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { Button } from "../ui";

export function XRFrame({
  title,
  label,
  children,
  paused,
  onPause,
  muted,
  onMute,
  reducedMotion,
  onReducedMotion,
  fallbackPath,
}: {
  title: string;
  label: string;
  children: ReactNode;
  paused?: boolean;
  onPause?: () => void;
  muted?: boolean;
  onMute?: () => void;
  reducedMotion?: boolean;
  onReducedMotion?: () => void;
  fallbackPath: string;
}) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const origin = params.get("origin");
  const exit = () => navigate(origin?.startsWith("/") ? origin : fallbackPath);

  useEffect(() => {
    const listener = (event: KeyboardEvent) => {
      if (event.key === "Escape" && onPause) onPause();
    };
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, [onPause]);

  return (
    <main className="fixed inset-0 z-50 overflow-auto bg-slate-950 text-white">
      <header className="sticky top-0 z-40 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-slate-950/95 px-4 py-3 backdrop-blur">
        <div className="flex min-w-0 items-center gap-3">
          <Button variant="ghost" className="border-white/10 text-white hover:bg-white/10" icon={ArrowLeft} onClick={exit}>Exit</Button>
          <div className="min-w-0">
            <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-cyan-300">{label} · Browser simulation</div>
            <div className="truncate text-sm font-bold text-white">{title}</div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {onMute && <Button variant="ghost" className="border-white/10 text-white hover:bg-white/10" icon={muted ? VolumeX : Volume2} onClick={onMute}>{muted ? "Audio off" : "Audio on"}</Button>}
          {onReducedMotion && <Button variant="ghost" className="border-white/10 text-white hover:bg-white/10" icon={Headphones} onClick={onReducedMotion}>{reducedMotion ? "Reduced motion" : "Motion standard"}</Button>}
          {onPause && <Button variant="secondary" icon={paused ? Play : Pause} onClick={onPause}>{paused ? "Resume" : "Pause"}</Button>}
        </div>
      </header>
      <div className="border-b border-white/10 bg-slate-950/90 px-4 py-1 text-center text-[9px] font-medium text-slate-300">
        Browser simulation · no native headset tracking, GPS, spatial mapping, hardware sensors, or live emergency guidance
      </div>
      {children}
    </main>
  );
}
