import { describe, it, expect } from 'vitest';
import { buildDossier, toAnswers, emptyInspection, ACTIONS } from './inspector';

const base = { ...emptyInspection, safety: ['None noticed'], sources: ['Roof or ceiling leak'], when: '1–2 days ago' };

describe('recovery command center', () => {
  it('a reported hazard always comes first, whatever the rooms show', () => {
    expect(buildDossier({ ...base, safety: ['Gas odor'], rooms: { living: ['Standing water'] } }).category).toBe('Immediate Safety Concern');
  });
  it('rooms walked become affected areas and signs for the shared guidance', () => {
    const a = toAnswers({ ...base, rooms: { ceiling: ['Ceiling stains'], kitchen: ['Swollen cabinet bases'] } });
    expect(a.areas).toEqual(['Ceilings', 'Kitchen', 'Multiple rooms']);
    expect(a.signs).toEqual(['Ceiling stains', 'Swollen cabinet bases']);
  });
  it('a photo shot list is built only for rooms the homeowner marked', () => {
    const d = buildDossier({ ...base, rooms: { garage: [] } });
    expect(d.shots.every(s => s.room === 'Garage')).toBe(true);
    expect(d.shots.length).toBe(3);
  });
  it('contractor questions add room-specific checks', () => {
    expect(buildDossier({ ...base, rooms: { crawl: [] } }).questions.some(q => q.includes('crawlspace'))).toBe(true);
    expect(buildDossier(base).questions.some(q => q.includes('crawlspace'))).toBe(false);
  });
  it('the deposit warning states California’s $1,000 or 10% cap', () => {
    expect(ACTIONS.find(a => a.id === 'deposit')!.warning).toContain('$1,000 or 10%');
  });
});
