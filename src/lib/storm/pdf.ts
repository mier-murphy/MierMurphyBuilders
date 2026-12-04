import type { jsPDF as JsPDF } from 'jspdf';
import { CAMPAIGN } from './content.js';
import { RECOMMENDATION, SAFETY_GUIDANCE, type Answers, type Category } from './assessment.js';
import { buildRecoveryPlan, INSURANCE_CHECKLIST, CONTRACTOR_CHECKLIST, GUIDANCE_SOURCES } from './guidance.js';

export type DossierExtra = { rooms: { label: string; seen: string[]; insights: { symptom: string; text: string }[]; shots: string[] }[]; warnings: { label: string; warning: string; fix: string }[]; questions: string[] };

type RGB = [number, number, number];
type Palette = { green: RGB; ink: RGB; muted: RGB; light: RGB; paper: RGB };

/** The site's brand colors (index.css), used on the server and as a fallback in the browser. */
export const BRAND_PALETTE: Palette = {
  green: [88, 123, 55], // --primary
  ink: [37, 43, 55], // --foreground
  muted: [103, 111, 126], // --muted-foreground
  light: [239, 241, 239], // --muted
  paper: [255, 255, 255], // --background
};

/** Reads the live CSS theme in the browser; falls back to BRAND_PALETTE. */
function browserPalette(): Palette {
  if (typeof document === 'undefined') return BRAND_PALETTE;
  const token = (key: string, fallback: RGB): RGB => {
    const probe = document.createElement('span');
    probe.style.color = `hsl(var(--${key}))`; document.body.appendChild(probe);
    const parts = getComputedStyle(probe).color.match(/[\d.]+/g)?.slice(0, 3).map(Number); probe.remove();
    return parts && parts.length === 3 ? [parts[0], parts[1], parts[2]] : fallback;
  };
  return { green: token('primary', BRAND_PALETTE.green), ink: token('foreground', BRAND_PALETTE.ink), muted: token('muted-foreground', BRAND_PALETTE.muted), light: token('muted', BRAND_PALETTE.light), paper: token('background', BRAND_PALETTE.paper) };
}

/** Builds the dossier PDF. Works in the browser and in Node (the email endpoint). */
export async function buildReportPdf(name: string, a: Answers, cat: Category, test: boolean, extra?: DossierExtra, palette: Palette = browserPalette()): Promise<JsPDF> {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ unit: 'pt', format: 'letter' });
  const p = buildRecoveryPlan(a);
  const M = 46, width = 520;
  let y = 0;
  const { green, ink, muted, light, paper } = palette;
  const page = (title:string) => {
    if(y) doc.addPage();
    doc.setFillColor(...ink).rect(0,0,612,82,'F');
    doc.setTextColor(...paper).setFont('helvetica','bold').setFontSize(16).text('MIER & MURPHY BUILDERS',M,32);
    doc.setFont('helvetica','normal').setFontSize(10).text('STORM DAMAGE DOSSIER  |  '+title,M,56);
    y=112;
  };
  const ensure = (h:number) => { if(y+h>724) page('Continued'); };
  const para = (t:string,size=10) => { const lines=doc.splitTextToSize(t,width); ensure(lines.length*size*1.45+10); doc.setFont('helvetica','normal').setFontSize(size).setTextColor(...ink).text(lines,M,y); y+=lines.length*size*1.45+8; };
  const head = (t:string) => {ensure(44);y+=8;doc.setFont('helvetica','bold').setFontSize(13).setTextColor(...green).text(t,M,y);y+=22;};
  const list = (items:string[]) => items.forEach(t=>para('[  ]  '+t));
  page('Your recovery summary');
  head('Prepared for '+name);para(`Prepared: ${new Date().toLocaleDateString('en-US',{dateStyle:'long'})}`);
  if(test) para('PREVIEW REPORT - test copy generated in development.');
  head(cat);para(RECOMMENDATION[cat]);
  if(p.hazards.length){head('Immediate safety guidance');p.hazards.forEach(h=>para(SAFETY_GUIDANCE[h]));}
  head('What you reported');
  para(`Water source: ${a.sources.join(', ') || 'Not given'}\nFirst noticed: ${a.when || 'Not given'}\nAffected areas: ${a.areas.join(', ')}\nWarning signs: ${a.signs.join(', ')}\nSafety concerns: ${a.safety.join(', ')}`);
  head('Your first priorities');p.priorities.forEach((x,i)=>para(`${i+1}. ${x.title}: ${x.detail}`));
  para('Based on your answers only. Not an inspection, diagnosis, safety clearance, formal water classification, insurance determination or repair estimate.',9);
  if(extra?.warnings.length){head('Fix these early mistakes');extra.warnings.forEach(w=>para(`${w.label}: ${w.warning} ${w.fix}`));}
  if(extra?.rooms.length){page('Room-by-room damage log');extra.rooms.forEach(r=>{head(r.label);para('Observed: '+(r.seen.join(', ')||'Marked as affected'));r.insights.forEach(i=>para(`${i.symptom}: ${i.text}`,9));para('Photos to take:',9);list(r.shots);});}
  page('Your action plan');
  para('Begin now. Time bands are suggested priorities, not waiting periods. If exposure started days ago, arrange assessment today. Discovery time may not be exposure time.');
  p.timeline.forEach(t=>{head(t.time+' / '+t.title);list(t.actions);});
  head(p.water.title);para(p.water.text);
  head('Drying context');para(p.drying);para('The EPA recommends drying wet materials within 24-48 hours where safe and feasible. This is a prevention goal, not a guarantee or mold countdown.');
  page('Materials and hiring');
  p.materials.forEach(m=>{head(m.title);para(m.text);});
  head('Questions to ask every contractor');list(extra?.questions ?? CONTRACTOR_CHECKLIST);
  page('Insurance preparation');
  para('A documentation aid, not insurance advice. Flood and homeowners policies differ. Ask your insurer about your actual coverage and requirements; no payment is guaranteed.');
  list(INSURANCE_CHECKLIST);
  head('Conversation & expense log');
  ['Claim / policy number:','Insurance representative / adjuster:','Date / time / person contacted:','What was discussed / next step:','Mitigation contractor / invoice reference:','Out-of-pocket costs / receipts:'].forEach(t=>{para(t);doc.setDrawColor(...muted).line(M,y+3,M+width,y+3);y+=28;});
  const table = (title:string,headers:string[],columns:number[],rows:number,rowHeight:number) => {
    head(title);
    doc.setFillColor(...light).rect(M,y,width,28,'F');doc.setFontSize(9).setFont('helvetica','bold').setTextColor(...ink);
    let x=M;headers.forEach((h,i)=>{doc.text(h,x+6,y+17);x+=columns[i];});y+=28;
    doc.setFont('helvetica','normal').setDrawColor(...muted).setLineWidth(0.4);
    for(let r=0;r<rows;r++){doc.rect(M,y,width,rowHeight);x=M;columns.slice(0,-1).forEach(w=>{x+=w;doc.line(x,y,x,y+rowHeight);});y+=rowHeight;}
    y+=18;
  };
  page('Printable damage photo log');
  para('Photograph only from a safe location. Capture an overview, detail and serial number when relevant. Do not enter unsafe spaces or handle contaminated materials for evidence.');
  para('Property address: __________________________________________________\nDate damage noticed: __________________  Photographer: _______________');
  table('Photo record',['Photo / file','Date / time','Room / location','What it shows'],[100,90,130,200],7,48);
  para('Keep original files and a backup. Record observations without guessing the cause.');
  page('Printable damaged-item inventory');
  para('Keep receipts when available. Approximate values are your records, not a claim valuation. Ask your adjuster what to retain; never store hazardous materials for evidence.');
  table('Inventory',['Item / room','Make / model','Bought / value','Damage / photo ID'],[145,120,105,150],6,48);
  head('Official reference sources');GUIDANCE_SOURCES.forEach(s=>{para(s.label,9);para(s.href,8);});
  const count=doc.getNumberOfPages();
  for(let i=1;i<=count;i++){doc.setPage(i);doc.setFont('helvetica','normal').setFontSize(8).setTextColor(...muted).text(`${CAMPAIGN.phoneDisplay}  |  Homeowner planning aid - not an inspection`,M,760);doc.text(`${i} / ${count}`,566,760,{align:'right'});}
  return doc;
}

export const PDF_FILENAME = 'my-storm-recovery-plan.pdf';

/** Browser download of the dossier. */
export async function downloadReport(name: string, a: Answers, cat: Category, test: boolean, extra?: DossierExtra) {
  const doc = await buildReportPdf(name, a, cat, test, extra);
  doc.save(PDF_FILENAME);
}
