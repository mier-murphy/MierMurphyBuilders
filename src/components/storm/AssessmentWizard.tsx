import { useMemo, useRef, useState } from "react";
import { z } from "zod";
import { AlertTriangle, ArrowDown, Bath, Camera, Check, CheckCircle2, ChevronRight, ClipboardCheck, CloudRain, CookingPot, Download, FileText, HardHat, House, Layers, Loader2, Lock, MailCheck, Phone, ShieldAlert, ShieldCheck, Sofa, Warehouse, Wrench } from "lucide-react";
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

const scrollToId = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

type Dossier = ReturnType<typeof buildDossier>;

const AssessmentWizard = () => {
  const [s, setS] = useState<Inspection>(emptyInspection);
  const [open, setOpen] = useState<string>("");
  const [shotsDone, setShotsDone] = useState<string[]>([]);
  const d = useMemo(() => buildDossier(s), [s]);
  const screened = s.safety.length > 0;
  const started = Object.keys(s.rooms).length > 0;
  const canSend = screened && (started || d.hazards.length > 0);

  // A room counts as filled in once the visitor has picked at least one thing they see.
  const isDone = (id: string) => (s.rooms[id]?.length ?? 0) > 0;
  const openRoom = ROOMS.find(r => r.id === open);
  // While a room is open, every other room stays locked until it is saved (or removed).
  const roomLocked = !!openRoom;
  const roomShots = d.shots.filter(x => x.id.startsWith(open + ":"));

  const setSafety = (o: string) => { if (!screened) trackEvent("storm_assessment_start"); setS(p => ({ ...p, safety: toggleOption("safety", p.safety, o) })); };
  const setSource = (o: string) => setS(p => ({ ...p, sources: toggleOption("sources", p.sources, o) }));

  /** Opens a room. While another room is still empty, other rooms stay locked. */
  const openRoomTab = (id: string) => {
    if (id === open || roomLocked) return;
    setS(p => ({ ...p, rooms: { ...p.rooms, [id]: p.rooms[id] ?? [] } }));
    setOpen(id);
  };
  const saveRoom = () => { setOpen(""); scrollToId("cc-rooms"); };
  const removeRoom = (id: string) => {
    setS(p => { const rooms = { ...p.rooms }; delete rooms[id]; return { ...p, rooms }; });
    setShotsDone(c => c.filter(x => !x.startsWith(id + ":")));
    setOpen("");
  };
  const toggleSymptom = (id: string, x: string) => setS(p => { const cur = p.rooms[id] ?? []; return { ...p, rooms: { ...p.rooms, [id]: cur.includes(x) ? cur.filter(y => y !== x) : [...cur, x] } }; });
  const toggleAction = (id: string) => setS(p => ({ ...p, actions: p.actions.includes(id) ? p.actions.filter(a => a !== id) : [...p.actions, id] }));

  return (
    <div className="overflow-clip rounded-2xl border border-border bg-background text-foreground shadow-xl">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-dark px-5 py-4 md:px-8">
        <p className="flex items-center gap-2 font-semibold text-white"><ClipboardCheck className="h-5 w-5 text-primary" aria-hidden="true" />Storm Recovery Command Center</p>
        <p className="text-xs text-white/70">Walk your home · Get answers as you go · No sign-up to use</p>
      </div>

      <div className="grid lg:grid-cols-[1fr_380px]">
        <div className="space-y-10 p-5 md:p-8">
          {/* 1: hazards first */}
          <section aria-labelledby="cc-safety">
            <Label n={1}>Safety check</Label>
            <h3 id="cc-safety" className="mt-3 font-serif text-2xl font-bold">Is anything in your home dangerous right now?</h3>
            <p className="mt-1 text-sm text-muted-foreground">Answer this first. Everything else unlocks once you have.</p>
            <div className="mt-4 flex flex-wrap gap-2">{SAFETY_OPTIONS.map(o => <button key={o} type="button" aria-pressed={s.safety.includes(o)} onClick={() => setSafety(o)} className={chip(s.safety.includes(o))}>{o}</button>)}</div>
            {d.hazards.length > 0 && <div role="alert" className="mt-5 rounded-xl border border-destructive/40 bg-destructive/10 p-5"><p className="flex items-center gap-2 font-semibold"><AlertTriangle className="h-5 w-5 shrink-0 text-destructive" aria-hidden="true" />Stop here first</p><ul className="mt-3 space-y-2 text-sm leading-relaxed">{d.hazards.map(h => <li key={h}>{SAFETY_GUIDANCE[h]}</li>)}</ul><p className="mt-3 text-sm">Only continue below from a safe place.</p></div>}
          </section>

          <div className={cn("space-y-10 transition-opacity motion-reduce:transition-none", !screened && "pointer-events-none select-none opacity-40")} aria-disabled={!screened}>
            {!screened && <p className="flex items-center gap-2 text-sm font-medium text-muted-foreground"><Lock className="h-4 w-4" aria-hidden="true" />Answer the safety check to continue.</p>}

            {/* 2: context */}
            <section aria-labelledby="cc-context">
              <Label n={2}>What happened</Label>
              <h3 id="cc-context" className="mt-3 font-serif text-2xl font-bold">Where did the water come from, and when?</h3>
              <p className="mt-4 text-sm font-semibold">Where did it come from? <span className="font-normal text-muted-foreground">Choose all that apply.</span></p>
              <div className="mt-2 flex flex-wrap gap-2">{SOURCE_OPTIONS.map(o => <button key={o} type="button" tabIndex={screened ? 0 : -1} aria-pressed={s.sources.includes(o)} onClick={() => setSource(o)} className={chip(s.sources.includes(o))}>{s.sources.includes(o) && <Check className="-ml-1 mr-1 inline h-3.5 w-3.5" aria-hidden="true" />}{o}</button>)}</div>
              <p className="mt-5 text-sm font-semibold">When did you first notice it? <span className="font-normal text-muted-foreground">Choose one.</span></p>
              <div className="mt-2 flex flex-wrap gap-2">{WHEN_OPTIONS.map(o => <button key={o} type="button" tabIndex={screened ? 0 : -1} aria-pressed={s.when === o} onClick={() => setS(p => ({ ...p, when: p.when === o ? "" : o }))} className={chip(s.when === o)}>{o}</button>)}</div>
              {s.when && <ol className="mt-5 grid gap-2 sm:grid-cols-3">{d.plan.timeline.map((t, i) => <li key={t.time} className={cn("rounded-xl border p-3 text-sm", i === d.stage ? "border-primary bg-primary/5" : "border-border")}>{i === d.stage && <span className="mb-1 inline-block rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold uppercase text-primary-foreground">You are here</span>}<p className="text-xs font-semibold text-primary">{t.time}</p><p className="mt-1 font-semibold">{t.title}</p>{i === d.stage && <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{t.actions[0]}</p>}</li>)}</ol>}
            </section>

            {/* 3: walk the home, one room at a time */}
            <section aria-labelledby="cc-rooms" id="cc-rooms-section" className="scroll-mt-28">
              <Label n={3}>Walk through your home</Label>
              <h3 id="cc-rooms" className="mt-3 scroll-mt-28 font-serif text-2xl font-bold">Tap each part of the house that got wet.</h3>
              <p className="mt-1 text-sm text-muted-foreground">One room at a time: pick what you see and save it, then choose the next room.</p>
              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">{ROOMS.map(r => {
                const I = ROOM_ICONS[r.id]; const isOpen = open === r.id; const done = isDone(r.id); const blocked = roomLocked && !isOpen;
                return (
                  <button key={r.id} type="button" tabIndex={screened ? 0 : -1} aria-pressed={isOpen} aria-disabled={blocked} onClick={() => openRoomTab(r.id)}
                    className={cn("relative flex min-h-28 flex-col items-start justify-between rounded-xl border-2 p-4 text-left text-sm font-semibold transition-colors motion-reduce:transition-none",
                      isOpen ? "border-primary bg-primary/10" : done ? "border-primary/60 bg-primary/5 hover:border-primary" : "border-border hover:border-primary/50",
                      blocked && "cursor-not-allowed opacity-45 hover:border-border")}>
                    <I className="h-6 w-6 text-primary" aria-hidden="true" />{r.label}
                    {done && !isOpen && <span className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground"><Check className="h-3 w-3" aria-hidden="true" /><span className="sr-only">Saved</span></span>}
                    {isOpen && <span className="absolute right-3 top-3 rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold uppercase text-primary-foreground">Open</span>}
                  </button>);
              })}</div>
              {openRoom && <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground" aria-live="polite"><Lock className="h-4 w-4 shrink-0" aria-hidden="true" /><span>{isDone(openRoom.id)
                ? <>Click <strong className="text-foreground">Save room</strong> below to unlock the other rooms.</>
                : <>Finish <strong className="text-foreground">{openRoom.label}</strong> first: pick what you see below, then click <strong className="text-foreground">Save room</strong>.</>}</span></p>}

              {openRoom && <div className="mt-5 rounded-2xl border-2 border-primary/40 bg-muted/60 p-5 md:p-6">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h4 className="font-serif text-xl font-bold">{openRoom.label}</h4>
                  <Button variant="ghost" size="sm" onClick={() => removeRoom(openRoom.id)}>Remove room</Button>
                </div>
                <p className="mt-2 flex gap-2 text-sm leading-relaxed"><ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" /><span><strong>What may be hiding here:</strong> {openRoom.hidden}</span></p>
                <p className="mt-5 text-sm font-semibold">What do you see? <span className="font-normal text-muted-foreground">Required. Choose all that apply.</span></p>
                <div className="mt-2 flex flex-wrap gap-2">{openRoom.symptoms.map(x => <button key={x} type="button" aria-pressed={s.rooms[openRoom.id]?.includes(x)} onClick={() => toggleSymptom(openRoom.id, x)} className={chip(!!s.rooms[openRoom.id]?.includes(x))}>{x}</button>)}</div>
                {d.rooms.find(r => r.id === openRoom.id)?.insights.map(i => <div key={i.symptom} className="mt-3 rounded-lg border-l-4 border-primary bg-background p-4 text-sm leading-relaxed"><p className="font-semibold">{i.symptom}</p><p className="mt-1 text-muted-foreground">{i.text}</p></div>)}
                <p className="mt-6 flex items-center gap-2 text-sm font-semibold"><Camera className="h-4 w-4 text-primary" aria-hidden="true" />Photos to take in this room, from a safe spot <span className="font-normal text-muted-foreground">(optional)</span></p>
                <ul className="mt-2 space-y-2">{roomShots.map(x => <li key={x.id}><label className="flex cursor-pointer gap-3 rounded-lg bg-background p-3 text-sm"><input type="checkbox" className="mt-0.5 h-4 w-4 shrink-0 accent-primary" checked={shotsDone.includes(x.id)} onChange={() => setShotsDone(c => c.includes(x.id) ? c.filter(y => y !== x.id) : [...c, x.id])} />{x.text}</label></li>)}</ul>
                <div className="mt-6 flex flex-col gap-2 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs text-muted-foreground">{isDone(openRoom.id) ? "Click Save room to add it to your dossier and unlock the other rooms." : "Pick at least one thing you see to save this room."}</p>
                  <Button onClick={saveRoom} disabled={!isDone(openRoom.id)}><CheckCircle2 aria-hidden="true" />Save room</Button>
                </div>
              </div>}
            </section>

            {/* 4: mistakes */}
            <section aria-labelledby="cc-actions">
              <Label n={4}>Protect your claim</Label>
              <h3 id="cc-actions" className="mt-3 font-serif text-2xl font-bold">Have you already done any of these?</h3>
              <p className="mt-1 text-sm text-muted-foreground">Common first-week moves that can cost homeowners money. Tick any that apply and you’ll see how to fix it.</p>
              <div className="mt-4 space-y-3">{ACTIONS.map(a => { const on = s.actions.includes(a.id); return (
                <div key={a.id} className={cn("rounded-xl border p-4", on ? "border-destructive/40 bg-destructive/5" : "border-border")}>
                  <label className="flex cursor-pointer items-center gap-3 text-sm font-medium"><input type="checkbox" tabIndex={screened ? 0 : -1} className="h-4 w-4 shrink-0 accent-primary" checked={on} onChange={() => toggleAction(a.id)} />{a.label}</label>
                  {on && <div className="mt-3 pl-7 text-sm leading-relaxed"><p className="font-semibold text-destructive">{a.warning}</p><p className="mt-1"><strong>What to do:</strong> {a.fix}</p></div>}
                </div>); })}</div>
            </section>
          </div>
        </div>

        <DossierPanel d={d} started={started} screened={screened} shotsDone={shotsDone} canSend={canSend} />
      </div>

      {/* 5: send the dossier, full width at the end of the walkthrough */}
      <DossierSend s={s} d={d} shotsDone={shotsDone} enabled={canSend} />
    </div>
  );
};

const DossierPanel = ({ d, started, screened, shotsDone, canSend }: { d: Dossier; started: boolean; screened: boolean; shotsDone: string[]; canSend: boolean }) => {
  const done = d.shots.filter(x => shotsDone.includes(x.id)).length;
  const stats = [{ I: House, v: d.rooms.length, l: "rooms logged" }, { I: Camera, v: `${done}/${d.shots.length}`, l: "photos taken" }, { I: AlertTriangle, v: d.warnings.length, l: "claim risks" }, { I: HardHat, v: d.questions.length, l: "contractor questions" }];
  return (
    <aside className="border-t border-border bg-muted/60 p-5 md:p-8 lg:border-l lg:border-t-0" aria-label="Your live damage dossier">
      <div className="lg:sticky lg:top-28">
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-primary"><FileText className="h-4 w-4" aria-hidden="true" />Your live dossier</p>
        <p className="mt-1 text-xs text-muted-foreground">Builds itself as you go.</p>
        {!screened ? <p className="mt-6 rounded-xl border border-dashed border-border p-5 text-sm text-muted-foreground">Start with the safety check. Your room log, photo list, claim warnings and contractor questions will collect here.</p> : <>
          <div className="mt-5 rounded-xl bg-dark p-5 text-white">
            <p className="text-xs uppercase tracking-widest text-white/60">Where you stand</p>
            <p className="mt-1 font-serif text-lg font-bold">{started || d.hazards.length ? d.category : "Mark the rooms that got wet"}</p>
            {(started || d.hazards.length > 0) && <p className="mt-2 text-xs leading-relaxed text-white/75">{RECOMMENDATION[d.category]}</p>}
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-3">{stats.map(({ I, v, l }) => <div key={l} className="rounded-xl bg-background p-3"><I className="h-4 w-4 text-primary" aria-hidden="true" /><dt className="sr-only">{l}</dt><dd className="mt-1 text-xl font-bold">{v}</dd><p className="text-xs text-muted-foreground">{l}</p></div>)}</dl>
          {d.rooms.length > 0 && <div className="mt-5"><p className="text-sm font-semibold">Room log</p><ul className="mt-2 space-y-2 text-sm">{d.rooms.map(r => <li key={r.id} className="flex gap-2"><ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" /><span><strong>{r.label}:</strong> <span className="text-muted-foreground">{r.seen.join(", ") || "in progress"}</span></span></li>)}</ul></div>}
          {d.warnings.length > 0 && <div className="mt-5"><p className="text-sm font-semibold">Fix first</p><ul className="mt-2 space-y-2 text-sm">{d.warnings.map(w => <li key={w.id} className="flex gap-2"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" aria-hidden="true" />{w.label}</li>)}</ul></div>}
          <details className="mt-5 rounded-xl bg-background p-4 text-sm"><summary className="flex cursor-pointer items-center gap-2 font-semibold"><Wrench className="h-4 w-4 text-primary" aria-hidden="true" />Your contractor interview ({d.questions.length})</summary><ol className="mt-3 list-decimal space-y-2 pl-5 text-muted-foreground">{d.questions.map(q => <li key={q}>{q}</li>)}</ol></details>
          <Button disabled={!canSend} onClick={() => scrollToId("cc-send")} className="mt-5 w-full"><ArrowDown aria-hidden="true" />Get my dossier (step 5)</Button>
          <Button asChild variant="outline" className="mt-3 w-full"><a href={CAMPAIGN.phoneHref}><Phone aria-hidden="true" />Book a site visit · {CAMPAIGN.phoneDisplay}</a></Button>
          <p className="mt-4 text-[11px] leading-relaxed text-muted-foreground">A planning aid based on what you report. Not an inspection, diagnosis, mold test, water classification or insurance decision.</p>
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

const INCLUDED = [
  "Where you stand and your first priorities",
  "Room-by-room damage log with photo shot list",
  "Early claim mistakes and how to fix them",
  "Questions to ask every contractor",
  "Printable photo log and damaged-item inventory",
];

const DossierSend = ({ s, d, shotsDone, enabled }: { s: Inspection; d: Dossier; shotsDone: string[]; enabled: boolean }) => {
  const [f, setF] = useState({ name: "", email: "", phone: "", callback: false });
  const [company, setCompany] = useState(""); // honeypot
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [state, setState] = useState<"idle" | "loading" | "sent" | "unsent">("idle");
  const [sendError, setSendError] = useState("");
  const [dlError, setDlError] = useState("");
  const resultRef = useRef<HTMLDivElement>(null);
  const photos = d.shots.filter(x => shotsDone.includes(x.id)).length;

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
    requestAnimationFrame(() => resultRef.current?.focus());
  };
  const download = async () => {
    setDlError("");
    try { const { downloadReport } = await import("@/lib/storm/pdf"); await downloadReport(f.name.trim(), d.answers, d.category, false, d); trackEvent("storm_report_download", { result: d.category }); }
    catch { setDlError("The PDF could not be prepared. Please try again."); }
  };
  const field = "w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-60";

  return (
    <section id="cc-send" aria-labelledby="cc-send-title" className="scroll-mt-28 border-t border-border bg-gradient-to-br from-primary/10 via-background to-muted/60 p-5 md:p-8">
      <div className="grid gap-8 lg:grid-cols-[1fr_420px] lg:items-start">
        <div>
          <Label n={5}>Get your dossier</Label>
          <h3 id="cc-send-title" className="mt-3 font-serif text-2xl font-bold md:text-3xl">Your storm dossier, emailed as a PDF</h3>
          <p className="mt-2 max-w-xl text-sm text-muted-foreground">Everything you’ve recorded above, organized into a document you can share with your insurer and any contractor you speak to.</p>
          <dl className="mt-5 grid max-w-xl grid-cols-2 gap-3 sm:grid-cols-4">
            {[{ v: d.rooms.length, l: "rooms" }, { v: `${photos}/${d.shots.length}`, l: "photos" }, { v: d.warnings.length, l: "claim risks" }, { v: d.questions.length, l: "questions" }].map(x => (
              <div key={x.l} className="rounded-xl border border-border bg-background p-3 text-center"><dt className="sr-only">{x.l}</dt><dd className="text-xl font-bold text-primary">{x.v}</dd><p className="text-xs text-muted-foreground">{x.l}</p></div>
            ))}
          </dl>
          <ul className="mt-5 space-y-2 text-sm">{INCLUDED.map(t => <li key={t} className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />{t}</li>)}</ul>
        </div>

        <div className="rounded-2xl border border-border bg-background p-5 shadow-lg md:p-6">
          {!enabled ? (
            <div className="py-6 text-center text-sm text-muted-foreground"><Lock className="mx-auto mb-3 h-6 w-6" aria-hidden="true" />Complete the safety check and save at least one room to get your dossier.</div>
          ) : state === "sent" || state === "unsent" ? (
            <div ref={resultRef} tabIndex={-1} className="outline-none" aria-live="polite">
              {state === "sent" ? <>
                <MailCheck className="h-10 w-10 text-primary" aria-hidden="true" />
                <p className="mt-3 font-serif text-xl font-bold">Your dossier is on its way</p>
                <p className="mt-2 text-sm text-muted-foreground">We sent it to <strong className="break-all text-foreground">{f.email.trim()}</strong>. If it isn’t in your inbox in a few minutes, check your spam folder.{f.callback && " Our team will also call you about your property."}</p>
              </> : <p role="alert" className="text-sm text-destructive">{sendError}</p>}
              <Button onClick={download} variant={state === "sent" ? "outline" : "default"} className="mt-5 w-full"><Download aria-hidden="true" />Download a copy (PDF)</Button>
              {dlError && <p role="alert" className="mt-2 text-sm text-destructive">{dlError}</p>}
            </div>
          ) : (
            <form onSubmit={submit} noValidate className="relative space-y-4">
              <div>
                <p className="font-semibold">Where should we send it?</p>
                <p className="mt-1 text-xs text-muted-foreground">Fields marked * are required.</p>
              </div>
              {([["name", "Full name *", "text", "name"], ["email", "Email address *", "email", "email"], ["phone", f.callback ? "Phone number *" : "Phone number", "tel", "tel"]] as const).map(([k, l, t, ac]) => <div key={k}>
                <label htmlFor={`r-${k}`} className="mb-1 block text-xs font-medium">{l}</label>
                <input id={`r-${k}`} type={t} autoComplete={ac} value={f[k]} disabled={state === "loading"} aria-invalid={!!errors[k]} aria-describedby={errors[k] ? `r-${k}-err` : undefined} onChange={e => setF({ ...f, [k]: e.target.value })} className={field} />
                {errors[k] && <p id={`r-${k}-err`} className="mt-1 text-xs text-destructive">{errors[k]}</p>}
              </div>)}
              {/* Honeypot: hidden from people, often filled in by spam bots */}
              <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
                <label htmlFor="r-company">Company</label>
                <input id="r-company" type="text" tabIndex={-1} autoComplete="off" value={company} onChange={e => setCompany(e.target.value)} />
              </div>
              <label className="flex items-start gap-2 rounded-lg bg-muted/60 p-3 text-xs"><input type="checkbox" checked={f.callback} onChange={e => setF({ ...f, callback: e.target.checked })} className="mt-0.5 h-4 w-4 shrink-0 accent-primary" />I would like Mier & Murphy Builders to contact me about my property damage.</label>
              <Button disabled={state === "loading"} className="h-11 w-full text-base">{state === "loading" ? <><Loader2 className="animate-spin" aria-hidden="true" />Sending…</> : <><ShieldCheck aria-hidden="true" />Email My Storm Dossier</>}</Button>
              <p className="text-center text-[11px] text-muted-foreground">We don't sell your information. No marketing or SMS unless you separately agree.</p>
            </form>
          )}
        </div>
      </div>
    </section>
  );
};

export default AssessmentWizard;