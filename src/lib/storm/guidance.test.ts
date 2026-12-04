import { describe, it, expect } from 'vitest';
import { buildRecoveryPlan, dryingContext, waterContext } from './guidance';
import type { Answers } from './assessment';
const base: Answers = { sources: ['Roof or ceiling leak'], when: 'Within the last 24 hours', areas: ['Walls'], signs: ['Ceiling stains'], safety: ['None noticed'], zip: '91360' };
describe('personalized recovery plan', () => {
  it('keeps a gas hazard ahead of repairs and suppresses homeowner cleanup', () => {
    const p = buildRecoveryPlan({ ...base, safety: ['Gas odor'] });
    expect(p.category).toBe('Immediate Safety Concern');
    expect(p.priorities[0].title).toBe('Keep people away from reported hazards');
    expect(p.timeline[0].actions[0]).toBe('Stay out of affected areas until appropriate professionals have assessed the hazards.');
  });
  it('treats floodwater as potentially contaminated, never as a formal category', () => {
    expect(waterContext({ ...base, sources: ['Floodwater'] }).caution).toBe(true);
    expect(waterContext(base).title).toBe('Water quality is unconfirmed');
  });
  it('tailors flooring guidance only to affected flooring areas', () => {
    expect(buildRecoveryPlan(base).materials.some(m => m.title === 'Flooring, carpet & subfloor')).toBe(false);
    expect(buildRecoveryPlan({ ...base, areas: ['Flooring'] }).materials.some(m => m.title === 'Flooring, carpet & subfloor')).toBe(true);
  });
  it('does not calculate a false safe drying countdown from unknown timing', () => {
    expect(dryingContext('Unsure')).toBe('Exposure time unknown: do not assume materials are dry');
    expect(dryingContext('3–7 days ago')).toBe('Noticed over 48 hours ago: check for lingering moisture');
  });
});
