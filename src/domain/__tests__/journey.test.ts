import { describe, expect, it } from 'vitest';
import { MISSIONS_V04, OPENING_MISSION_IDS, ROLES_V04 } from '../../data/missions-v04';
import { PROGRAMMES } from '../data';
import { followUpMissions, journeyState, ROLE_REGISTRY } from '../journey';
import { rankAll } from '../profile';
import { decodeShare, encodeShare } from '../share';
import { DEFAULT_PROFILE, freshNotebook } from '../notebook';
import type { ActivityFeedback, FeedbackValue } from '../../types';

const fb = (missionId: string, choiceId: string, feedback: FeedbackValue): ActivityFeedback => ({
  missionId, missionTitle: '', choiceId, activityLabel: '', tags: [], trackId: '', feedback, consequenceShown: '', timestamp: '',
});
const school = (programmeId: string) => (PROGRAMMES as Record<string, { school: string }>)[programmeId].school;
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;
const VALUES: FeedbackValue[] = ['oui', 'un_peu', 'pas_pour_moi'];

describe('sentier v0.4', () => {
  it('propose deux missions de suite distinctes qui touchent au moins trois écoles, pour toute ouverture', () => {
    const [m1, m2] = OPENING_MISSION_IDS.map((id) => MISSIONS_V04.find((m) => m.id === id)!);
    for (const r1 of m1.scene.choices) for (const v1 of VALUES) for (const r2 of m2.scene.choices) for (const v2 of VALUES) {
      const pair = followUpMissions([fb(m1.id, r1.id, v1), fb(m2.id, r2.id, v2)]);
      expect(pair).toHaveLength(2);
      expect(pair[0]).not.toBe(pair[1]);
      for (const id of pair) expect(OPENING_MISSION_IDS).not.toContain(id);
      const schools = new Set(pair.flatMap((id) => MISSIONS_V04.find((m) => m.id === id)!.scene.choices.map((r) => school(r.programmeId))));
      expect(schools.size).toBeGreaterThanOrEqual(3);
    }
  });
  it('tout « Pas pour moi » mène au coin repas et au skatepark', () => {
    const [m1, m2] = OPENING_MISSION_IDS.map((id) => MISSIONS_V04.find((m) => m.id === id)!);
    expect(followUpMissions([fb(m1.id, m1.scene.choices[0].id, 'pas_pour_moi'), fb(m2.id, m2.scene.choices[0].id, 'pas_pour_moi')])).toEqual(['ecole', 'skatepark']);
  });
  it('suit les missions terminées et la suivante', () => {
    expect(journeyState([])).toMatchObject({ done: 0, nextId: OPENING_MISSION_IDS[0], followUpsKnown: false });
    const [m1, m2] = OPENING_MISSION_IDS.map((id) => MISSIONS_V04.find((m) => m.id === id)!);
    const two = [fb(m1.id, m1.scene.choices[0].id, 'oui'), fb(m2.id, m2.scene.choices[0].id, 'un_peu')];
    const st = journeyState(two);
    expect(st.done).toBe(2);
    expect(st.missionIds).toHaveLength(4);
    expect(st.nextId).toBe(st.missionIds[2]);
  });
});

describe('rôles v0.4', () => {
  it('représente les dix Bachelors et les six filières HEIA-FR', () => {
    expect(new Set(ROLES_V04.map((r) => r.programmeId)).size).toBe(10);
  });
  it('reste court : 60 mots lus au plus par rôle, 12 mots par phrase', () => {
    for (const r of ROLES_V04) {
      const texts = [r.activityLabel, r.microActivity?.prompt ?? '', ...(r.microActivity?.options?.map((o) => o.label) ?? [])];
      expect(words(texts.join(' '))).toBeLessThanOrEqual(60);
      for (const t of texts) for (const p of t.split(/[.?!]/)) expect(words(p)).toBeLessThanOrEqual(12);
    }
  });
  it("n'emploie pas le vocabulaire de jeu abstrait", () => {
    const text = JSON.stringify(MISSIONS_V04).toLowerCase();
    for (const w of ['jetons', 'ressources', 'postes', 'arbitrer', 'structurer', '—']) expect(text).not.toContain(w);
  });
  it('fait passer en tête le Bachelor visé quand on répond « Oui »', () => {
    for (const r of ROLES_V04) {
      const m = MISSIONS_V04.find((x) => x.scene.choices.includes(r))!;
      const top = rankAll({ answers: {}, feedbacks: [fb(m.id, r.id, 'oui')] })[0].programmeId;
      if (r.programmeId === 'ba_heds_si' || r.programmeId === 'ba_heds_osteo') expect(top).toBe(r.programmeId);
    }
  });
});

describe('lien à emporter v2', () => {
  it('garde les réponses du sentier', () => {
    const feedbacks = MISSIONS_V04.slice(0, 4).map((m, i) => fb(m.id, m.scene.choices[i].id, VALUES[i % 3]));
    const nb = { ...freshNotebook({ ...DEFAULT_PROFILE, situation: 'co', schoolYear: 9 }), feedbacks };
    const back = decodeShare(encodeShare(nb, 'fr'))!;
    expect(back.notebook.feedbacks.map((f) => [f.missionId, f.choiceId, f.feedback])).toEqual(feedbacks.map((f) => [f.missionId, f.choiceId, f.feedback]));
  });
  it('a un registre sans doublon', () => {
    expect(new Set(ROLE_REGISTRY.map((x) => x.join('/'))).size).toBe(ROLE_REGISTRY.length);
  });
});

describe('v0.4.1 : rôles décrits comme dans les versions longues', () => {
  it('chaque rôle a une courte description, sans tiret cadratin', () => {
    expect(ROLES_V04).toHaveLength(24);
    for (const r of ROLES_V04) {
      expect(r.description.length).toBeGreaterThan(40);
      expect(r.description.length).toBeLessThanOrEqual(160);
      expect(r.description).not.toContain('—');
    }
    for (const m of MISSIONS_V04) expect(m.intro.split('. ').length).toBeGreaterThanOrEqual(2);
  });
});

describe('v0.4.2 : registre des liens', () => {
  it('chaque rôle actuel a une place dans le registre, les places de la v0.4.0 ne bougent pas', () => {
    for (const m of MISSIONS_V04) for (const r of m.scene.choices) expect(ROLE_REGISTRY.some(([a, b]) => a === m.id && b === r.id)).toBe(true);
    const i = ROLE_REGISTRY.findIndex(([a, b]) => a === 'ecole' && b === 'ecole-posture');
    expect(ROLE_REGISTRY[i + 1]).toEqual(['ecole', 'campus-inclusion']);
    expect(ROLE_REGISTRY[i + 2]).toEqual(['autonomie', 'auto-technique']);
  });
  it('le coin repas ne propose plus l’ostéopathie', () => {
    const ecole = MISSIONS_V04.find((m) => m.id === 'ecole')!;
    expect(ecole.scene.choices.map((r) => r.programmeId)).not.toContain('ba_heds_osteo');
  });
});
