import { useEffect } from "react";
import { Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { Phone, ShieldCheck, Droplets, AlertTriangle, ExternalLink, MapPin, ArrowRight, ChevronDown } from "lucide-react";
import logo from "@/assets/mier-logo.webp";
import ogImage from "@/assets/water/water-damage-og.webp";
import LeadCaptureForm from "@/components/LeadCaptureForm";
import AssessmentWizard from "@/components/storm/AssessmentWizard";
import { CAMPAIGN, LINKS, TRUST, STORM_STATS, RAIN_EFFECTS, WARNING_SIGNS, SERVICE_AREAS, CAPABILITIES, RESOURCES, FAQS, estimateCta } from "@/lib/storm/content";
import { STORM_IMAGES } from "@/lib/storm/images";
import { trackEvent } from "@/lib/storm/tracking";
import { captureAttribution } from "@/lib/storm/attribution";

const onPhone = (where: string) => trackEvent("phone_click", { location: where });

const PAGE_TITLE = "Storm & Flood Damage Recovery, Thousand Oaks | Mier & Murphy";
const PAGE_DESCRIPTION =
  "Hit by the December 2026 storms in Thousand Oaks or Ventura County? Walk your home room by room and get a free storm recovery plan emailed as a PDF.";
const OG_IMAGE = `${CAMPAIGN.siteUrl}${ogImage}`;
const OG_IMAGE_ALT = "Technician extracting water from a floor with drying fans in place";

const jsonLd = [
  { "@context": "https://schema.org", "@type": "WebPage", "@id": `${CAMPAIGN.pageUrl}#webpage`, url: CAMPAIGN.pageUrl, name: PAGE_TITLE, description: PAGE_DESCRIPTION, dateModified: "2026-12-04", isPartOf: { "@id": `${CAMPAIGN.siteUrl}/#website` }, about: { "@id": `${CAMPAIGN.siteUrl}/#organization` } },
  { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Home", item: `${CAMPAIGN.siteUrl}/` }, { "@type": "ListItem", position: 2, name: "Storm Recovery", item: CAMPAIGN.pageUrl }] },
  { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: FAQS.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) },
];

const StormRecovery = () => {
  useEffect(() => { captureAttribution(); }, []);

  return (
    <div className="pb-20 md:pb-0">
      <Helmet>
        <title>{PAGE_TITLE}</title>
        <meta name="description" content={PAGE_DESCRIPTION} />
        <meta name="robots" content="index, follow" />
        <link rel="canonical" href={CAMPAIGN.pageUrl} />
        <meta property="og:type" content="website" />
        <meta property="og:url" content={CAMPAIGN.pageUrl} />
        <meta property="og:title" content={PAGE_TITLE} />
        <meta property="og:description" content={PAGE_DESCRIPTION} />
        <meta property="og:image" content={OG_IMAGE} />
        <meta property="og:image:type" content="image/webp" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content={OG_IMAGE_ALT} />
        <meta property="og:site_name" content="Mier & Murphy Builders" />
        <meta property="og:locale" content="en_US" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={PAGE_TITLE} />
        <meta name="twitter:description" content={PAGE_DESCRIPTION} />
        <meta name="twitter:image" content={OG_IMAGE} />
        <meta name="twitter:image:alt" content={OG_IMAGE_ALT} />
        <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
      </Helmet>

      {/* Minimal header */}
      <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 md:px-6">
          <Link to="/" aria-label="Mier & Murphy Builders home"><img src={logo} alt="Mier & Murphy Builders" width={120} height={100} className="h-12 w-auto md:h-14" /></Link>
          <div className="flex items-center gap-3">
            <a href={CAMPAIGN.phoneHref} onClick={() => onPhone("header")} className="hidden items-center gap-2 font-semibold text-foreground hover:text-primary sm:flex"><Phone className="h-4 w-4 text-primary" aria-hidden="true" />{CAMPAIGN.phoneDisplay}</a>
            <a href="#estimate" className="rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90">{estimateCta()}</a>
          </div>
        </div>
      </header>

      <div>
        {/* Hero */}
        <section className="relative overflow-hidden bg-dark">
          <img src={STORM_IMAGES.hero} alt="" aria-hidden="true" width={1600} height={900} loading="eager" {...{ fetchpriority: "high" }} className="absolute inset-0 h-full w-full object-cover opacity-60" />
          <div className="absolute inset-0 bg-gradient-to-r from-dark via-dark/85 to-dark/40" />
          <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 md:px-6 md:py-24 lg:grid-cols-[1.15fr_1fr]">
            <div>
              <p className="inline-block rounded-full border border-primary/40 bg-primary/15 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-primary-foreground">December 2026 | Southern California Storm Recovery</p>
              <h1 className="mt-6 text-sm font-semibold uppercase tracking-wider text-white/70">Storm & Flood Damage Recovery in Thousand Oaks and Ventura County</h1>
              <p className="mt-3 font-serif text-4xl font-bold leading-tight text-white md:text-6xl">The Storm Has Passed. <span className="text-primary">Has Your Home Recovered?</span></p>
              <p className="mt-6 max-w-2xl text-lg leading-relaxed text-white/80">Recent heavy rainfall and flooding have affected homes and businesses across our community. From visible water damage and ceiling leaks to damp walls and hidden moisture, Mier & Murphy Builders helps property owners understand the damage and take the next steps toward recovery.</p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                <a href="#estimate" className="rounded-full bg-primary px-7 py-3.5 text-center font-semibold text-primary-foreground hover:bg-primary/90">{estimateCta()}</a>
                <a href="#recovery-plan" className="rounded-full border-2 border-white/80 px-7 py-3.5 text-center font-semibold text-white hover:bg-white/10">Get My Storm Recovery Plan</a>
                <a href={CAMPAIGN.phoneHref} onClick={() => onPhone("hero")} className="inline-flex items-center justify-center gap-2 px-4 py-3.5 font-semibold text-white/90 hover:text-white"><Phone className="h-4 w-4" aria-hidden="true" /> Speak With Our Restoration Team</a>
              </div>
            </div>
            {/* The header, hero and mobile "Schedule a Site Visit" buttons scroll here. */}
            <div id="estimate" className="scroll-mt-24">
              <LeadCaptureForm variant="full" />
            </div>
          </div>
          {STORM_IMAGES.heroIsOriginal && <p className="absolute bottom-2 right-3 text-[10px] text-white/40">Photo: Sarah Stierch, CC BY 4.0, via Wikimedia Commons</p>}
        </section>

        {/* Trust strip */}
        <section aria-label="Credentials" className="border-b border-border bg-muted">
          <ul className="mx-auto flex max-w-7xl flex-wrap justify-center gap-x-8 gap-y-3 px-4 py-5">
            {TRUST.map((t) => <li key={t} className="flex items-center gap-2 text-sm font-semibold text-foreground"><ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" />{t}</li>)}
          </ul>
        </section>

        {/* Storm coverage */}
        <section className="px-4 py-20 md:px-6">
          <div className="mx-auto max-w-6xl">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-primary">Storm update · {CAMPAIGN.stormDate}</p>
            <h2 className="mt-3 max-w-3xl font-serif text-3xl font-bold text-foreground md:text-4xl">Helping Our Community Recover After the December Storms</h2>
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
              {STORM_STATS.map((s) => (
                <div key={s.label} className="rounded-2xl border border-border bg-card p-6">
                  <p className="font-serif text-2xl font-bold text-primary">{s.value}</p>
                  <p className="mt-2 font-medium text-foreground">{s.label}</p>
                  <a href={s.href} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-primary">Source: {s.source} <ExternalLink className="h-3 w-3" aria-hidden="true" /></a>
                </div>
              ))}
            </div>
            <div className="mt-12 grid gap-10 md:grid-cols-2">
              <div>
                <h3 className="font-serif text-2xl font-bold text-foreground">Why prolonged rain causes damage</h3>
                <p className="mt-3 text-foreground/80">Days of steady rain saturate soil, roofs and exterior walls. Water finds small gaps and can soak into materials long before stains appear. Rainfall varied by neighborhood, so not every property was affected the same way.</p>
              </div>
              <ul className="grid gap-3 sm:grid-cols-2">
                {RAIN_EFFECTS.map((r) => <li key={r} className="flex gap-2 rounded-xl bg-muted p-3 text-sm text-foreground"><Droplets className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />{r}</li>)}
              </ul>
            </div>
            <p className="mt-6 text-xs text-muted-foreground">Content reviewed {CAMPAIGN.contentReviewed}. Weather warnings referenced here are historical and not active alerts.</p>
          </div>
        </section>

        {/* Lead magnet */}
        <section id="recovery-plan" className="scroll-mt-20 bg-muted px-4 py-20 md:px-6">
          <div className="mx-auto max-w-6xl">
            <p className="text-center text-xs font-semibold uppercase tracking-[0.3em] text-primary">My Storm Recovery Plan</p>
            <h2 className="mt-3 text-center font-serif text-3xl font-bold text-foreground md:text-4xl">Your Home. Your Next Steps. A Clear Recovery Plan.</h2>
            <p className="mx-auto mt-3 mb-10 max-w-2xl text-center text-foreground/75">Understand what needs attention first, what to ask about repairs, and how to document your damage—with a plan tailored to what you report.</p>
            <AssessmentWizard />
          </div>
        </section>

        {/* Warning signs */}
        <section className="bg-dark px-4 py-20 md:px-6">
          <div className="mx-auto max-w-7xl">
            <h2 className="font-serif text-3xl font-bold text-white md:text-4xl">What to Look for After Heavy Rain</h2>
            <p className="mt-3 max-w-2xl text-white/70">Visual signs can't confirm damage or mold on their own, but they tell you when an evaluation is worth arranging.</p>
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {WARNING_SIGNS.map((w, i) => (
                <article key={w.title} className="overflow-hidden rounded-2xl border border-white/10 bg-white/5">
                  {STORM_IMAGES.cards[i] && <img src={STORM_IMAGES.cards[i]} alt={`Example of ${w.title.toLowerCase()}`} width={600} height={340} loading="lazy" className="h-44 w-full object-cover" />}
                  <div className="p-6">
                    <h3 className="font-serif text-xl font-bold text-white">{w.title}</h3>
                    <dl className="mt-3 space-y-2 text-sm">
                      <div><dt className="font-semibold text-primary">What you may notice</dt><dd className="text-white/75">{w.notice}</dd></div>
                      <div><dt className="font-semibold text-primary">Why it matters</dt><dd className="text-white/75">{w.why}</dd></div>
                      <div><dt className="font-semibold text-primary">How we help</dt><dd className="text-white/75">{w.help}</dd></div>
                    </dl>
                  </div>
                </article>
              ))}
            </div>
            <div role="note" className="mt-10 flex gap-4 rounded-2xl border border-destructive/40 bg-destructive/15 p-6">
              <AlertTriangle className="h-6 w-6 shrink-0 text-destructive" aria-hidden="true" />
              <p className="text-sm text-white/90"><strong className="text-white">Safety notice:</strong> Stay away from water near electrical outlets or equipment, sagging or unstable ceilings, and structurally damaged areas. Avoid contact with floodwater, which may be contaminated with sewage or chemicals. If you smell gas, leave immediately and call 911 and your gas utility.</p>
            </div>
          </div>
        </section>

        {/* Why us */}
        <section className="px-4 py-20 md:px-6">
          <div className="mx-auto grid max-w-6xl items-center gap-12 md:grid-cols-2">
            <img src={STORM_IMAGES.repair} alt="Repairing and finishing drywall in a water-damaged home" width={800} height={600} loading="lazy" className="aspect-[4/3] w-full rounded-3xl object-cover" />
            <div>
              <h2 className="font-serif text-3xl font-bold text-foreground md:text-4xl">We Know What You're Going Through.</h2>
              <p className="mt-4 text-foreground/80">Our family experienced mold damage in our own home. Living through the worry, the disruption and the questions shaped how we restore properties today: honest assessments, clear communication and repairs done properly, from drying through reconstruction.</p>
              <ul className="mt-6 grid gap-2 sm:grid-cols-2">{CAPABILITIES.map((c) => <li key={c} className="flex items-center gap-2 text-sm font-medium text-foreground"><ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" />{c}</li>)}</ul>
              <Link to={LINKS.waterDamage} className="mt-8 inline-flex items-center gap-2 font-semibold text-primary hover:underline">Explore Our Water Damage and Mold Remediation Services <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
              <p className="mt-4 text-sm text-muted-foreground">Also see our <Link to={LINKS.drywall} className="text-primary hover:underline">drywall, plaster and stucco repair</Link>, <Link to={LINKS.balcony} className="text-primary hover:underline">balcony and deck repair</Link>, <Link to={LINKS.projects} className="text-primary hover:underline">project portfolio</Link> and <Link to={LINKS.about} className="text-primary hover:underline">about Mier & Murphy</Link>.</p>
            </div>
          </div>
        </section>

        {/* Service areas */}
        <section className="bg-dark px-4 py-16 md:px-6">
          <div className="mx-auto max-w-5xl text-center">
            <h2 className="font-serif text-3xl font-bold text-white">Serving Homeowners Across the Conejo Valley</h2>
            <p className="mt-3 text-white/70">Based in Thousand Oaks, our team works with property owners throughout the surrounding area.</p>
            <ul className="mt-8 flex flex-wrap justify-center gap-3">{SERVICE_AREAS.map((s) => <li key={s} className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm text-white"><MapPin className="h-3.5 w-3.5 text-primary" aria-hidden="true" />{s}</li>)}</ul>
          </div>
        </section>

        {/* FAQ */}
        <section className="px-4 py-20 md:px-6">
          <div className="mx-auto max-w-3xl">
            <h2 className="text-center font-serif text-3xl font-bold text-foreground md:text-4xl">Storm Damage Questions, Answered</h2>
            <div className="mt-10 space-y-3">
              {FAQS.map((f) => (
                <details key={f.q} className="group rounded-2xl border border-border bg-card p-5 open:shadow-sm">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"><h3>{f.q}</h3><ChevronDown className="h-5 w-5 shrink-0 text-primary transition-transform group-open:rotate-180" aria-hidden="true" /></summary>
                  <p className="mt-3 text-foreground/80">{f.a}</p>
                </details>
              ))}
            </div>
            <div className="mt-10 rounded-2xl bg-muted p-6">
              <h3 className="font-semibold text-foreground">Official homeowner resources</h3>
              <ul className="mt-3 space-y-2">{RESOURCES.map((r) => <li key={r.href}><a href={r.href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm text-primary hover:underline">{r.label} <ExternalLink className="h-3 w-3" aria-hidden="true" /></a></li>)}</ul>
            </div>
          </div>
        </section>

      </div>

      {/* Sticky mobile footer */}
      <div className="fixed inset-x-0 bottom-0 z-50 grid grid-cols-2 gap-2 border-t border-border bg-background p-3 md:hidden">
        <a href={CAMPAIGN.phoneHref} onClick={() => onPhone("sticky")} className="inline-flex items-center justify-center gap-2 rounded-full border-2 border-primary py-3 text-sm font-semibold text-primary"><Phone className="h-4 w-4" aria-hidden="true" /> Call Our Team</a>
        <a href="#estimate" className="rounded-full bg-primary py-3 text-center text-sm font-semibold text-primary-foreground">{estimateCta()}</a>
      </div>
    </div>
  );
};
export default StormRecovery;
