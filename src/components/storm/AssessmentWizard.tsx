import { useMemo, useState } from "react";
import { z } from "zod";
import { AlertTriangle, Bath, Camera, Check, ChevronRight, ClipboardCheck, CloudRain, CookingPot, Download, FileText, HardHat, House, Layers, Loader2, Lock, MailCheck, Phone, ShieldAlert, ShieldCheck, Sofa, Warehouse, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RECOMMENDATION, SAFETY_GUIDANCE, toggleOption } from "@/lib/storm/assessment";
import { ACTIONS, buildDossier, emptyInspection, ROOMS, SAFETY_OPTIONS, SOURCE_OPTIONS, WHEN_OPTIONS, type Inspection } from "@/lib/storm/inspector";
import { CAMPAIGN } from "@/lib/storm/content";
import { trackEvent } from "@/lib/storm/tracking";
import { requestDossier } from "@/lib/storm/submissions";
import { NAME_RE, PHONE_RE } from "@/lib/storm/request";
import { cn } from "@/lib/utils";

const ROOM_ICONS: Record<string, typeof Sofa> = { living: Sofa, kitchen: CookingPot, bathroom: Bath, ceiling: House, garage: Warehouse, crawl: Layers, exterior: CloudRain };
const chip = (on: boolean) => cn("rounded-full border px-4 py-2 text-sm font-medium transition-colors motion-reduce:transition-none", on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background text-foreground hover:border-primary/60");

const Label = ({ n, children }: { n: number; children: React.ReactNode }) => (
  <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-primary"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-[11px] text-primary-foreground">{n}</span>{children}</p>
);

const AssessmentWizard = () => {
  const [s, setS] = useState<Inspection>(emptyInspection);
  const [open, setOpen] = useState<string>("");
  const [shotsDone, setShotsDone] = useState<string[]>([]);
  const d = useMemo(() => buildDossier(s), [s]);
  const screened = s.safety.length > 0;
  const started = Object.keys(s.rooms).length > 0;

  const setSafety = (o: string) => { if (!screened) trackEvent("storm_assessment_start"); setS(p => ({ ...p, safety: toggleOption("safety", p.safety, o) })); };
  const toggleRoom = (id: string) => {
    setS(p => { const rooms = { ...p.rooms }; if (rooms[id] && open === id) { delete rooms[id]; setOpen(""); } else { rooms[id] = rooms[id] ?? []; setOpen(id); } return { ...p, rooms }; });
  };
  const toggleSymptom = (id: string, x: string) => setS(p => { const cur = p.rooms[id] ?? []; return { ...p, rooms: { ...p.rooms, [id]: cur.includes(x) ? cur.filter(y => y !== x) : [...cur, x] } }; });
  const toggleAction = (id: string) => setS(p => ({ ...p, actions: p.actions.includes(id) ? p.actions.filter(a => a !== id) : [...p.actions, id] }));
  const openRoom = ROOMS.find(r => r.id === open);
  const roomShots = d.shots.filter(x => x.id.startsWith(open + ":"));

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-background text-foreground shadow-xl">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-dark px-5 py-4 md:px-8">
        <p className="flex items-center gap-2 font-semibold text-white"><ClipboardCheck className="h-5 w-5 text-primary" />Storm Recovery Command Center</p>
        <p className="text-xs text-white/70">Walk your home · Get answers as you go · No sign-up to use</p>
      </div>

      <div className="grid lg:grid-cols-[1fr_380px]">
        <div className="space-y-10 p-5 md:p-8">
          {/* 1 — hazards first */}
          <section aria-labelledby="cc-safety">
            <Label n={1}>Safety check</Label>
            <h3 id="cc-safety" className="mt-3 font-serif text-2xl font-bold">Is anything in your home dangerous right now?</h3>
            <p className="mt-1 text-sm text-muted-foreground">Answer this first. Everything else unlocks once you have.</p>
            <div className="mt-4 flex flex-wrap gap-2">{SAFETY_OPTIONS.map(o => <button key={o} type="button" aria-pressed={s.safety.includes(o)} onClick={() => setSafety(o)} className={chip(s.safety.includes(o))}>{o}</button>)}</div>
            {d.hazards.length > 0 && <div role="alert" className="mt-5 rounded-xl border border-destructive/40 bg-destructive/10 p-5"><p className="flex items-center gap-2 font-semibold"><AlertTriangle className="h-5 w-5 shrink-0 text-destructive" />Stop here first</p><ul className="mt-3 space-y-2 text-sm leading-relaxed">{d.hazards.map(h => <li key={h}>{SAFETY_GUIDANCE[h]}</li>)}</ul><p className="mt-3 text-sm">Only continue below from a safe place.</p></div>}
          </section>

          <div className={cn("space-y-10 transition-opacity motion-reduce:transition-none", !screened && "pointer-events-none select-none opacity-40")} aria-disabled={!screened}>
            {!screened && <p className="flex items-center gap-2 text-sm font-medium text-muted-foreground"><Lock className="h-4 w-4" />Answer the safety check to continue.</p>}
            {/* 2 — context */}
            <section aria-labelledby="cc-context">
              <Label n={2}>What happened</Label>
              <h3 id="cc-context" className="mt-3 font-serif text-2xl font-bold">Where did the water come from, and when?</h3>
              <div className="mt-4 flex flex-wrap gap-2">{SOURCE_OPTIONS.map(o => <button key={o} type="button" tabIndex={screened ? 0 : -1} aria-pressed={s.source === o} onClick={() => setS(p => ({ ...p, source: o }))} className={chip(s.source === o)}>{o}</button>)}</div>
              <div className="mt-3 flex flex-wrap gap-2">{WHEN_OPTIONS.map(o => <button key={o} type="button" tabIndex={screened ? 0 : -1} aria-pressed={s.when === o} onClick={() => setS(p => ({ ...p, when: o }))} className={chip(s.when === o)}>{o}</button>)}</div>
              {s.when && <ol className="mt-5 grid gap-2 sm:grid-cols-3">{d.plan.timeline.map((t, i) => <li key={t.time} className={cn("rounded-xl border p-3 text-sm", i === d.stage ? "border-primary bg-primary/5" : "border-border")}>{i === d.stage && <span className="mb-1 inline-block rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold uppercase text-primary-foreground">You are here</span>}<p className="text-xs font-semibold text-primary">{t.time}</p><p className="mt-1 font-semibold">{t.title}</p>{i === d.stage && <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{t.actions[0]}</p>}</li>)}</ol>}
            </section>

            {/* 3 — walk the home */}
            <section aria-labelledby="cc-rooms">
              <Label n={3}>Walk through your home</Label>
              <h3 id="cc-rooms" className="mt-3 font-serif text-2xl font-bold">Tap each part of the house that got wet.</h3>
              <p className="mt-1 text-sm text-muted-foreground">You’ll see what to look for, what may be hiding there and exactly what to photograph.</p>
              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">{ROOMS.map(r => { const I = ROOM_ICONS[r.id]; const on = !!s.rooms[r.id]; return (
                <button key={r.id} type="button" tabIndex={screened ? 0 : -1} aria-pressed={on} onClick={() => toggleRoom(r.id)} className={cn("relative flex min-h-28 flex-col items-start justify-between rounded-xl border-2 p-4 text-left text-sm font-semibold transition-colors motion-reduce:transition-none", open === r.id ? "border-primary bg-primary/10" : on ? "border-primary/60 bg-primary/5" : "border-border hover:border-primary/50")}>
                  <I className="h-6 w-6 text-primary" />{r.label}
                  {on && <span className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground"><Check className="h-3 w-3" /></span>}
                </button>); })}</div>

              {openRoom && <div className="mt-5 rounded-2xl border border-primary/30 bg-muted/60 p-5 md:p-6" aria-live="polite">
                <div className="flex flex-wrap items-start justify-between gap-2"><h4 className="font-serif text-xl font-bold">{openRoom.label}</h4><Button variant="ghost" size="sm" onClick={() => toggleRoom(openRoom.id)}>Remove room</Button></div>
                <p className="mt-2 flex gap-2 text-sm leading-relaxed"><ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-primary" /><span><strong>What may be hiding here:</strong> {openRoom.hidden}</span></p>
                <p className="mt-5 text-sm font-semibold">What do you see?</p>
                <div className="mt-2 flex flex-wrap gap-2">{openRoom.symptoms.map(x => <button key={x} type="button" aria-pressed={s.rooms[openRoom.id]?.includes(x)} onClick={() => toggleSymptom(openRoom.id, x)} className={chip(!!s.rooms[openRoom.id]?.includes(x))}>{x}</button>)}</div>
                {d.rooms.find(r => r.id === openRoom.id)?.insights.map(i => <div key={i.symptom} className="mt-3 rounded-lg border-l-4 border-primary bg-background p-4 text-sm leading-relaxed"><p className="font-semibold">{i.symptom}</p><p className="mt-1 text-muted-foreground">{i.text}</p></div>)}
                <p className="mt-6 flex items-center gap-2 text-sm font-semibold"><Camera className="h-4 w-4 text-primary" />Photos to take in this room — from a safe spot</p>
                <ul className="mt-2 space-y-2">{roomShots.map(x => <li key={x.id}><label className="flex cursor-pointer gap-3 rounded-lg bg-background p-3 text-sm"><input type="checkbox" className="mt-0.5 h-4 w-4 shrink-0 accent-primary" checked={shotsDone.includes(x.id)} onChange={() => setShotsDone(c => c.includes(x.id) ? c.filter(y => y !== x.id) : [...c, x.id])} />{x.text}</label></li>)}</ul>
              </div>}
            </section>

            {/* 4 — mistakes */}
            <section aria-labelledby="cc-actions">
              <Label n={4}>Protect your claim</Label>
              <h3 id="cc-actions" className="mt-3 font-serif text-2xl font-bold">Have you already done any of these?</h3>
              <p className="mt-1 text-sm text-muted-foreground">Common first-week moves that can cost homeowners money. Tick any that apply — you’ll see how to fix it.</p>
              <div className="mt-4 space-y-3">{ACTIONS.map(a => { const on = s.actions.includes(a.id); return (
                <div key={a.id} className={cn("rounded-xl border p-4", on ? "border-destructive/40 bg-destructive/5" : "border-border")}>
                  <label className="flex cursor-pointer items-center gap-3 text-sm font-medium"><input type="checkbox" tabIndex={screened ? 0 : -1} className="h-4 w-4 shrink-0 accent-primary" checked={on} onChange={() => toggleAction(a.id)} />{a.label}</label>
                  {on && <div className="mt-3 pl-7 text-sm leading-relaxed"><p className="font-semibold text-destructive">{a.warning}</p><p className="mt-1"><strong>What to do:</strong> {a.fix}</p></div>}
                </div>); })}</div>
            </section>
          </div>
        </div>

        <DossierPanel s={s} d={d} started={started} screened={screened} shotsDone={shotsDone} />
      </div>
    </div>
  );
};

type Dossier = ReturnType<typeof buildDossier>;

const DossierPanel = ({ s, d, started, screened, shotsDone }: { s: Inspection; d: Dossier; started: boolean; screened: boolean; shotsDone: string[] }) => {
  const done = d.shots.filter(x => shotsDone.includes(x.id)).length;
  const stats = [{ I: House, v: d.rooms.length, l: "rooms logged" }, { I: Camera, v: `${done}/${d.shots.length}`, l: "photos taken" }, { I: AlertTriangle, v: d.warnings.length, l: "claim risks" }, { I: HardHat, v: d.questions.length, l: "contractor questions" }];
  return (
    <aside className="border-t border-border bg-muted/60 p-5 md:p-8 lg:border-l lg:border-t-0" aria-label="Your live damage dossier">
      <div className="lg:sticky lg:top-24">
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-primary"><FileText className="h-4 w-4" />Your live dossier</p>
        <p className="mt-1 text-xs text-muted-foreground">Builds itself as you go.</p>
        {!screened ? <p className="mt-6 rounded-xl border border-dashed border-border p-5 text-sm text-muted-foreground">Start with the safety check. Your room log, photo list, claim warnings and contractor questions will collect here.</p> : <>
          <div className="mt-5 rounded-xl bg-dark p-5 text-white">
            <p className="text-xs uppercase tracking-widest text-white/60">Where you stand</p>
            <p className="mt-1 font-serif text-lg font-bold">{started || d.hazards.length ? d.category : "Mark the rooms that got wet"}</p>
            {(started || d.hazards.length > 0) && <p className="mt-2 text-xs leading-relaxed text-white/75">{RECOMMENDATION[d.category]}</p>}
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-3">{stats.map(({ I, v, l }) => <div key={l} className="rounded-xl bg-background p-3"><I className="h-4 w-4 text-primary" /><dt className="sr-only">{l}</dt><dd className="mt-1 text-xl font-bold">{v}</dd><p className="text-xs text-muted-foreground">{l}</p></div>)}</dl>
          {d.rooms.length > 0 && <div className="mt-5"><p className="text-sm font-semibold">Room log</p><ul className="mt-2 space-y-2 text-sm">{d.rooms.map(r => <li key={r.id} className="flex gap-2"><ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-primary" /><span><strong>{r.label}:</strong> <span className="text-muted-foreground">{r.seen.join(", ") || "marked as affected"}</span></span></li>)}</ul></div>}
          {d.warnings.length > 0 && <div className="mt-5"><p className="text-sm font-semibold">Fix first</p><ul className="mt-2 space-y-2 text-sm">{d.warnings.map(w => <li key={w.id} className="flex gap-2"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />{w.label}</li>)}</ul></div>}
          <details className="mt-5 rounded-xl bg-background p-4 text-sm"><summary className="flex cursor-pointer items-center gap-2 font-semibold"><Wrench className="h-4 w-4 text-primary" />Your contractor interview ({d.questions.length})</summary><ol className="mt-3 list-decimal space-y-2 pl-5 text-muted-foreground">{d.questions.map(q => <li key={q}>{q}</li>)}</ol></details>
          <DossierCapture s={s} d={d} enabled={started || d.hazards.length > 0} />
          <Button asChild variant="outline" className="mt-3 w-full"><a href={CAMPAIGN.phoneHref}><Phone />Book a site visit · {CAMPAIGN.phoneDisplay}</a></Button>
          <p className="mt-4 text-[11px] leading-relaxed text-muted-foreground">A planning aid based on what you report — not an inspection, diagnosis, mold test, water classification or insurance decision.</p>
        </>}
      </div>
    </aside>
  );
};

const contactSchema = z.object({
  name: z.string().trim().min(1, "Full name is required").max(100).regex(NAME_RE, "Please use letters only"),
  email: z.string().trim().email("Please enter a valid email").max(254),
  phone: z.string().trim().max(20),
  callback: z.boolean(),
}).refine(v => !v.phone || PHONE_RE.test(v.phone), { message: "Please enter a valid phone number", path: ["phone"] })
  .refine(v => !v.callback || PHONE_RE.test(v.phone), { message: "A valid phone number is required for a callback", path: ["phone"] });

const DossierCapture = ({ s, d, enabled }: { s: Inspection; d: Dossier; enabled: boolean }) => {
  const [show, setShow] = useState(false);
  const [f, setF] = useState({ name: "", email: "", phone: "", callback: false });
  const [company, setCompany] = useState(""); // honeypot
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [state, setState] = useState<"idle" | "loading" | "sent" | "unsent">("idle");
  const [sendError, setSendError] = useState("");
  const [dlError, setDlError] = useState("");
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const r = contactSchema.safeParse(f);
    if (!r.success) { setErrors(Object.fromEntries(r.error.errors.map(x => [x.path[0], x.message]))); return; }
    setErrors({}); setState("loading"); setSendError("");
    const contact = { name: r.data.name, email: r.data.email, phone: r.data.phone || undefined };
    const res = await requestDossier({ contact, callback_requested: f.callback, inspection: s, company });
    trackEvent("storm_assessment_complete", { result: d.category });
    trackEvent("storm_report_request", { result: d.category, emailed: res.ok });
    if (f.callback && res.ok) trackEvent("callback_request", { source: "report" });
    if (res.ok) {
      setState("sent");
      const { gtag } = window as Window & { gtag?: (...args: unknown[]) => void };
      gtag?.("event", "generate_lead", { form: "storm_dossier", callback_requested: f.callback });
    } else {
      setSendError(res.error || "We couldn't email your dossier right now. You can download it below, or call us.");
      setState("unsent");
    }
  };
  const download = async () => {
    setDlError("");
    try { const { downloadReport } = await import("@/lib/storm/pdf"); await downloadReport(f.name.trim(), d.answers, d.category, false, d); trackEvent("storm_report_download", { result: d.category }); }
    catch { setDlError("The PDF could not be prepared. Please try again."); }
  };
  const field = "w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring";
  if (state === "sent" || state === "unsent") return <div className="mt-5 rounded-xl border border-primary/40 bg-background p-4 text-center" aria-live="polite">
    {state === "sent"
      ? <p className="mb-3 flex items-start gap-2 text-left text-sm"><MailCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary" /><span><strong>Sent!</strong> Your storm dossier is on its way to <strong className="break-all">{f.email.trim()}</strong>. Check your spam folder if it isn’t there in a few minutes.{f.callback && " Our team will also call you about your property."}</span></p>
      : <p role="alert" className="mb-3 text-left text-sm text-destructive">{sendError}</p>}
    <Button onClick={download} variant={state === "sent" ? "outline" : "default"} className="w-full"><Download />Download My Storm Dossier (PDF)</Button>
    {dlError && <p role="alert" className="mt-2 text-sm text-destructive">{dlError}</p>}
  </div>;
  if (!show) return <Button disabled={!enabled} onClick={() => setShow(true)} className="mt-5 w-full"><ShieldCheck />Email me my dossier as a PDF</Button>;
  return <form onSubmit={submit} noValidate className="relative mt-5 space-y-3 rounded-xl border border-primary/40 bg-background p-4">
    <p className="text-sm font-semibold">Where should we send your dossier?</p>
    <p className="text-xs text-muted-foreground">We’ll email you a PDF with your room log, photo checklist, claim fixes, contractor interview, printable photo log and inventory.</p>
    {([["name", "Full name *", "text", "name"], ["email", "Email address *", "email", "email"], ["phone", f.callback ? "Phone number *" : "Phone number (optional)", "tel", "tel"]] as const).map(([k, l, t, ac]) => <div key={k}>
      <label htmlFor={`r-${k}`} className="mb-1 block text-xs font-medium">{l}</label>
      <input id={`r-${k}`} type={t} autoComplete={ac} value={f[k]} aria-invalid={!!errors[k]} aria-describedby={errors[k] ? `r-${k}-err` : undefined} onChange={e => setF({ ...f, [k]: e.target.value })} className={field} />
      {errors[k] && <p id={`r-${k}-err`} className="mt-1 text-xs text-destructive">{errors[k]}</p>}
    </div>)}
    {/* Honeypot: hidden from people, often filled in by spam bots */}
    <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
      <label htmlFor="r-company">Company</label>
      <input id="r-company" type="text" tabIndex={-1} autoComplete="off" value={company} onChange={e => setCompany(e.target.value)} />
    </div>
    <label className="flex items-start gap-2 text-xs"><input type="checkbox" checked={f.callback} onChange={e => setF({ ...f, callback: e.target.checked })} className="mt-0.5 h-4 w-4 accent-primary" />I would like Mier & Murphy Builders to contact me about my property damage.</label>
    <p className="text-[11px] text-muted-foreground">We don't sell your information. No marketing or SMS unless you separately agree.</p>
    <Button disabled={state === "loading"} className="w-full">{state === "loading" ? <><Loader2 className="animate-spin" />Sending…</> : "Email My Storm Dossier"}</Button>
  </form>;
};

export default AssessmentWizard;
