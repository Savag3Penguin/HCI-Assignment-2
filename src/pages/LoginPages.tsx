import {
  BrainCircuit,
  Check,
  ChevronDown,
  ChevronUp,
  ClipboardCopy,
  Eye,
  EyeOff,
  Headphones,
  HelpCircle,
  Layers3,
  LoaderCircle,
  LockKeyhole,
  Mail,
  Network,
  Radio,
  ShieldCheck,
  Smartphone,
  Wifi,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { dashboardPath, useAuth, type LoginInterface } from "../auth/AuthContext";
import { Button, Logo, Modal, TextInput } from "../components/ui";
import { users } from "../data/mockData";

type Errors = { email?: string; password?: string; form?: string };

function validate(email: string, password: string) {
  const errors: Errors = {};
  if (!email.trim()) errors.email = "Enter your email address.";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = "Enter a valid email address.";
  }
  if (!password) errors.password = "Enter your password.";
  return errors;
}

function PasswordField({
  value,
  error,
  onChange,
}: {
  value: string;
  error?: string;
  onChange: (value: string) => void;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold text-slate-700">Password</span>
      <span className="relative block">
        <LockKeyhole className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
        <input
          className={`h-12 w-full rounded-lg border bg-white pl-10 pr-12 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 ${error ? "border-red-500" : "border-slate-300"}`}
          type={visible ? "text" : "password"}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="Enter your password"
          autoComplete="current-password"
          aria-invalid={Boolean(error)}
        />
        <button type="button" className="absolute right-1.5 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-md text-slate-500 hover:bg-slate-100" onClick={() => setVisible((value) => !value)} aria-label={visible ? "Hide password" : "Show password"}>
          {visible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </span>
      {error && <span className="mt-1.5 flex items-center gap-1 text-xs text-red-600"><span className="font-bold">Error:</span> {error}</span>}
    </label>
  );
}

function ForgotPassword({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Enter a valid email address.");
      return;
    }
    setError("");
    setSent(true);
  };

  return (
    <Modal open={open} title="Password recovery" onClose={onClose}>
      {sent ? (
        <div>
          <span className="grid size-11 place-items-center rounded-full bg-green-100 text-green-700"><Check size={21} /></span>
          <p className="mt-4 text-sm leading-6 text-slate-600">If an authorized account exists for this email address, password recovery instructions would be sent.</p>
          <p className="mt-2 text-xs text-slate-400">Simulated interaction — no email has been sent.</p>
          <Button className="mt-5 w-full" onClick={onClose}>Return to login</Button>
        </div>
      ) : (
        <form onSubmit={submit}>
          <p className="mb-4 text-sm leading-6 text-slate-600">Enter your authorized ResQ email address. This prototype will simulate a recovery request.</p>
          <TextInput label="Email address" icon={Mail} value={email} onChange={(event) => setEmail(event.target.value)} error={error} placeholder="name@resq.demo" />
          <div className="mt-5 flex justify-end gap-2"><Button type="button" variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit">Submit request</Button></div>
        </form>
      )}
    </Modal>
  );
}

const credentials = {
  helpline: { id: "USR-001", label: "Helpline Agent", email: "agent@resq.demo" },
  coordinator: { id: "USR-002", label: "Emergency Coordinator", email: "coordinator@resq.demo" },
  responder: { id: "USR-003", label: "Frontline Responder", email: "responder@resq.demo" },
};

function DemoAccess({ mobile, onDemo, busy }: { mobile: boolean; onDemo: (id: string) => void; busy: boolean }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState("");
  const items = mobile ? [credentials.responder] : [credentials.helpline, credentials.coordinator];
  const copy = async (email: string) => {
    await navigator.clipboard.writeText(`${email}\nResQ2026!`);
    setCopied(email);
    window.setTimeout(() => setCopied(""), 1500);
  };
  return (
    <div className="mt-6 rounded-xl border border-dashed border-slate-300 bg-slate-50">
      <button type="button" className="flex min-h-11 w-full items-center justify-between px-4 text-left text-xs font-bold text-slate-600" onClick={() => setOpen((value) => !value)} aria-expanded={open}>
        <span className="flex items-center gap-2"><Layers3 size={15} /> Prototype Demo Access</span>
        {open ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
      </button>
      {open && (
        <div className="border-t border-dashed border-slate-300 p-3">
          <p className="mb-3 text-[11px] leading-4 text-slate-500">Development-only shortcuts for testing role-based access.</p>
          <div className="space-y-2">
            {items.map((item) => (
              <div key={item.id} className="rounded-lg border border-slate-200 bg-white p-2.5">
                <button type="button" disabled={busy} onClick={() => onDemo(item.id)} className="min-h-10 w-full rounded-lg bg-slate-800 px-3 text-xs font-bold text-white hover:bg-slate-900 disabled:opacity-50">Continue as {item.label}</button>
                <div className="mt-2 flex items-center justify-between gap-2 px-1"><span className="truncate text-[10px] text-slate-500">{item.email} · ResQ2026!</span><button type="button" onClick={() => copy(item.email)} className="shrink-0 text-slate-400 hover:text-blue-600" aria-label={`Copy ${item.label} credentials`}>{copied === item.email ? <Check size={14} /> : <ClipboardCopy size={14} />}</button></div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function AuthForm({ loginInterface }: { loginInterface: LoginInterface }) {
  const mobile = loginInterface === "mobile";
  const { login, demoLogin } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [loading, setLoading] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);

  const finishLogin = async (action: ReturnType<typeof login>) => {
    setLoading(true);
    const result = await action;
    setLoading(false);
    if (result.ok) {
      navigate(dashboardPath(result.user.role), { replace: true });
      return;
    }
    if (result.reason === "wrong-interface") {
      setErrors({
        form: mobile
          ? "This account is assigned to the ResQ web operations interface."
          : "This account is assigned to the frontline responder mobile interface.",
      });
    } else {
      setErrors({ form: "Unable to sign in. Please check your email address and password." });
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const nextErrors = validate(email, password);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    void finishLogin(login(email, password, remember, loginInterface));
  };

  const handleDemo = (id: string) => {
    setErrors({});
    void finishLogin(demoLogin(id, loginInterface));
  };

  return (
    <>
      <form onSubmit={submit} noValidate>
        {errors.form && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-xs leading-5 text-red-700" role="alert">
            <div className="flex gap-2"><LockKeyhole className="mt-0.5 shrink-0" size={16} /><span>{errors.form}</span></div>
            <Link to={mobile ? "/login" : "/responder/login"} className="ml-6 mt-1 inline-block font-bold underline underline-offset-2">{mobile ? "Go to web login" : "Go to responder login"}</Link>
          </div>
        )}
        <TextInput label="Email address" icon={Mail} value={email} onChange={(event) => { setEmail(event.target.value); setErrors((current) => ({ ...current, email: undefined, form: undefined })); }} error={errors.email} placeholder="name@resq.demo" autoComplete="email" className="[&_input]:h-12" />
        <div className="mt-4"><PasswordField value={password} error={errors.password} onChange={(value) => { setPassword(value); setErrors((current) => ({ ...current, password: undefined, form: undefined })); }} /></div>
        <div className="mt-4 flex items-center justify-between gap-4">
          <label className="flex min-h-10 cursor-pointer items-center gap-2 text-sm text-slate-600"><input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} className="size-4 rounded border-slate-300 accent-blue-600" /> Remember me</label>
          <button type="button" onClick={() => setForgotOpen(true)} className="min-h-10 text-sm font-semibold text-blue-600 hover:text-blue-700 hover:underline">Forgot password?</button>
        </div>
        <Button type="submit" disabled={loading} className="mt-4 h-12 w-full">
          {loading ? <><LoaderCircle className="animate-spin" size={18} /> Authenticating…</> : "Sign In"}
        </Button>
      </form>
      <DemoAccess mobile={mobile} onDemo={handleDemo} busy={loading} />
      <ForgotPassword open={forgotOpen} onClose={() => setForgotOpen(false)} />
    </>
  );
}

const features = [
  { icon: Network, title: "Centralized Emergency Management", text: "A unified operational picture across flood response agencies." },
  { icon: BrainCircuit, title: "Intelligent Decision Support", text: "Explainable insights for rapid, accountable decisions." },
  { icon: Radio, title: "Coordinated Emergency Response", text: "Connected teams, resources and frontline operations." },
];

export function WebLoginPage() {
  return (
    <main className="grid min-h-screen lg:grid-cols-[55%_45%]">
      <section className="relative hidden overflow-hidden bg-[#142B49] p-10 text-white lg:flex lg:flex-col xl:p-14">
        <div className="pointer-events-none absolute inset-0 opacity-[0.08] [background-image:repeating-radial-gradient(ellipse_at_20%_80%,transparent_0,transparent_18px,#fff_19px,transparent_20px)] [background-size:120px_70px]" />
        <div className="relative"><Logo inverse /></div>
        <div className="relative my-auto max-w-2xl py-10">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-teal-400/30 bg-teal-400/10 px-3 py-1.5 text-xs font-semibold text-teal-200"><ShieldCheck size={15} /> Authorized operations platform</div>
          <h1 className="max-w-xl text-4xl font-bold leading-tight tracking-tight xl:text-5xl">Intelligent Flood Emergency Management</h1>
          <p className="mt-5 max-w-xl text-base leading-7 text-slate-300">ResQ connects emergency information, intelligent decision support and coordinated response operations in one secure operational environment.</p>
          <div className="mt-10 space-y-5">
            {features.map(({ icon: Icon, title, text }) => <div key={title} className="flex max-w-xl gap-4"><span className="grid size-10 shrink-0 place-items-center rounded-lg border border-white/15 bg-white/5 text-teal-300"><Icon size={20} /></span><div><div className="text-sm font-bold">{title}</div><div className="mt-1 text-xs leading-5 text-slate-400">{text}</div></div></div>)}
          </div>
        </div>
        <div className="relative text-xs text-slate-400">Designed for authorized emergency personnel in Malaysia.</div>
      </section>
      <section className="flex min-h-screen flex-col bg-slate-50">
        <div className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4 lg:hidden"><Logo /><Link to="/responder/login" className="text-xs font-bold text-blue-600">Responder login</Link></div>
        <div className="flex flex-1 items-center justify-center px-5 py-8 sm:px-10">
          <div className="w-full max-w-md">
            <div className="mb-8">
              <div className="text-xs font-bold uppercase tracking-[0.14em] text-blue-600">Secure access · S01</div>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">Welcome to ResQ</h2>
              <p className="mt-2 text-sm leading-6 text-slate-500">Sign in to access the emergency operations platform.</p>
            </div>
            <AuthForm loginInterface="web" />
            <div className="mt-6 flex items-start gap-2 rounded-lg border border-slate-200 bg-white p-3 text-xs leading-5 text-slate-500"><ShieldCheck className="mt-0.5 shrink-0 text-slate-400" size={16} /><span>Access is restricted to authorized personnel. Activity may be monitored for operational security.</span></div>
            <div className="mt-5 flex items-center justify-between text-xs"><button className="flex items-center gap-1.5 font-semibold text-slate-600 hover:text-blue-600"><HelpCircle size={15} /> Help and support</button><Link to="/responder/login" className="font-semibold text-blue-600 hover:underline">Responder mobile login</Link></div>
          </div>
        </div>
        <footer className="flex items-center justify-between border-t border-slate-200 bg-white px-5 py-4 text-[11px] text-slate-500 sm:px-10"><span>ResQ Alpha Prototype · v0.2 · <Link to="/preview" className="font-semibold text-blue-600 hover:underline">Foundation preview</Link></span><span className="flex items-center gap-1.5 font-semibold text-green-700"><span className="size-2 rounded-full bg-green-500" /> All systems operational</span></footer>
      </section>
    </main>
  );
}

export function MobileLoginPage() {
  return (
    <main className="min-h-screen bg-slate-200 sm:flex sm:items-center sm:justify-center sm:p-6">
      <section className="flex min-h-screen w-full flex-col overflow-hidden bg-slate-50 sm:min-h-[780px] sm:max-w-[390px] sm:rounded-[28px] sm:border-[6px] sm:border-slate-900 sm:shadow-2xl">
        <header className="bg-[#142B49] px-6 pb-7 pt-6 text-white">
          <div className="flex items-center justify-between"><Logo inverse /><span className="flex items-center gap-1.5 text-[10px] font-bold text-teal-300"><Wifi size={13} /> ONLINE</span></div>
          <div className="mt-7"><div className="text-lg font-bold">Frontline Responder</div><div className="mt-0.5 text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">Authorized Operations Access</div></div>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-7">
          <div className="text-xs font-bold uppercase tracking-[0.14em] text-blue-600">Secure access · S20</div>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-950">Sign In</h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">Access your assignments and emergency response information.</p>
          <div className="mt-6"><AuthForm loginInterface="mobile" /></div>
          <div className="mt-5 flex items-start gap-2 text-[11px] leading-5 text-slate-500"><ShieldCheck className="mt-0.5 shrink-0" size={15} /> Authorized frontline personnel only.</div>
        </div>
        <footer className="flex items-center justify-between border-t border-slate-200 bg-white px-6 py-4 text-[10px] text-slate-500"><span>ResQ Alpha · v0.2 · <Link to="/preview" className="font-bold text-blue-600">Preview</Link></span><Link to="/login" className="font-bold text-blue-600">Web login</Link></footer>
      </section>
    </main>
  );
}
