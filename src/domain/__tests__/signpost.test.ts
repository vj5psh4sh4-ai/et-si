import { describe, expect, it } from 'vitest';
import { DESTINATIONS, startLine, standInvitation } from '../../data/destinations';
import { MISSIONS_V04, OPENING_MISSION_IDS } from '../../data/missions-v04';
import { BACHELOR_IDS, PROGRAMMES } from '../data';
import { followUpMissions, journeyState } from '../journey';
import { computePanel } from '../profile';
import { signpostOf } from '../signpost';
import type { ActivityFeedback, FeedbackValue } from '../../types';

const fb = (missionId: string, choiceId: string, feedback: FeedbackValue): ActivityFeedback => ({
  missionId, missionTitle: '', choiceId, activityLabel: '', tags: [], trackId: '', feedback, consequenceShown: '', timestamp: '',
});
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;
const sentences = (s: string) => s.split(/[.?!:]/).map((x) => x.trim()).filter(Boolean);
const school = (id: string) => PROGRAMMES[id].school as string;
const V: FeedbackValue[] = ['oui', 'un_peu', 'pas_pour_moi'];

/** Un échantillon de parcours complets : chaque rôle d'ouverture, puis les rôles des missions 3 et 4. */
function* journeys() {
  const [a, b] = OPENING_MISSION_IDS.map((id) => MISSIONS_V04.find((m) => m.id === id)!);
  for (const r1 of a.scene.choices) for (const r2 of b.scene.choices) for (const v of V) {
    const open = [fb(a.id, r1.id, v), fb(b.id, r2.id, 'oui')];
    const [c, d] = followUpMissions(open).map((id) => MISSIONS_V04.find((m) => m.id === id)!);
    for (let k = 0; k < 4; k++) yield [...open, fb(c.id, c.scene.choices[k].id, V[k % 3]), fb(d.id, d.scene.choices[(k + 1) % 4].id, 'oui')];
  }
}

describe('panneau v0.4', () => {
  it('montre trois flèches, plus « Et si… » seulement si elles couvrent une ou deux écoles', () => {
    for (const feedbacks of journeys()) {
      const sign = signpostOf(computePanel({ answers: {}, feedbacks }), feedbacks, journeyState(feedbacks).missionIds);
      const main = sign.arrows.filter((a) => !a.aside);
      const aside = sign.arrows.filter((a) => a.aside);
      expect(main.length).toBeLessThanOrEqual(3);
      expect(aside.length).toBeLessThanOrEqual(1);
      const schools = new Set(main.map((a) => school(a.programmeId)));
      if (aside.length) {
        expect(schools.size).toBeLessThanOrEqual(2);
        expect(schools.has(school(aside[0].programmeId))).toBe(false);
      }
      if (schools.size === 3) expect(aside).toHaveLength(0);
    }
  });
  it('donne à chaque flèche principale une raison tirée d’un rôle joué, avec le numéro de mission', () => {
    for (const feedbacks of journeys()) {
      const ids = journeyState(feedbacks).missionIds;
      for (const a of signpostOf(computePanel({ answers: {}, feedbacks }), feedbacks, ids).arrows) {
        // La flèche « Et si… » peut venir sans raison : c'est une école à découvrir.
        if (a.aside && !a.reason) continue;
        expect(a.reason?.kind).toBe('mission');
        expect(a.reason?.missionNo).toBeGreaterThanOrEqual(1);
        expect(a.reason?.missionNo).toBeLessThanOrEqual(4);
        expect(feedbacks.some((f) => f.choiceId === a.reason?.id && f.missionId === a.reason?.missionId)).toBe(true);
      }
    }
  });
  it('reste vide sans réponse positive', () => {
    const [a, b] = OPENING_MISSION_IDS;
    const feedbacks = [fb(a, MISSIONS_V04[0].scene.choices[0].id, 'pas_pour_moi'), fb(b, MISSIONS_V04[1].scene.choices[0].id, 'pas_pour_moi')];
    expect(signpostOf(computePanel({ answers: {}, feedbacks }), feedbacks, OPENING_MISSION_IDS).arrows).toHaveLength(0);
  });
});

describe('destinations', () => {
  it('rédige les dix destinations, noms simples de cinq mots au plus', () => {
    expect(Object.keys(DESTINATIONS).sort()).toEqual([...BACHELOR_IDS].sort());
    for (const d of Object.values(DESTINATIONS)) expect(words(d.simple)).toBeLessThanOrEqual(5);
  });
  it('garde des phrases de 12 mots au plus, sans durée ni diplôme sur la carte', () => {
    for (const d of Object.values(DESTINATIONS)) {
      for (const s of sentences(`${d.doing} ${d.question}`)) expect(words(s)).toBeLessThanOrEqual(12);
      expect(`${d.doing} ${d.question}`).not.toMatch(/\bans?\b|Bachelor|Master|CFC|maturité|années de marche/);
    }
    for (const s of sentences(startLine('co', 11) + standInvitation('HEIA-FR'))) expect(words(s)).toBeLessThanOrEqual(12);
  });
  it('distingue soins infirmiers et ostéopathie, sans phrase commune', () => {
    const si = DESTINATIONS.ba_heds_si, os = DESTINATIONS.ba_heds_osteo;
    // La mention de statut « À confirmer avec la HEdS-FR » n'est pas un contenu.
    const all = (d: typeof si) => new Set(sentences(`${d.doing} ${d.question} ${d.sheetNote ?? ''}`).filter((x) => !x.startsWith('À confirmer')));
    for (const s of all(si)) expect(all(os).has(s)).toBe(false);
    expect(os.sheetNote).toMatch(/cinq ans/);
    expect(os.sheetNote).toMatch(/ne permet pas d'exercer/);
    expect(os.sheetNote).toMatch(/À confirmer/);
    expect(si.doing).toMatch(/équipe/);
  });
  it('adapte la phrase au point de départ et à l’année', () => {
    expect(startLine('co', 9)).toContain('9H');
    expect(startLine('apprentissage', null)).toContain('apprentissage');
    expect(startLine('non_precise', null)).toBe('Plusieurs chemins mènent ici. On te les montre sur le stand.');
  });
});
