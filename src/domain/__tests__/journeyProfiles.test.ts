import { describe, expect, it } from 'vitest';
import { PROGRAMMES } from '../data';
import { journeyState } from '../journey';
import { computePanel } from '../profile';
import { signpostOf } from '../signpost';
import { MISSIONS_V04, OPENING_MISSION_IDS } from '../../data/missions-v04';
import { followUpMissions, ROLE_PROGRAMME } from '../journey';
import type { FeedbackValue } from '../../types';
import { PROFILES, feedbackFor, play } from './journeyProfiles';

const school = (id: string) => PROGRAMMES[id].school as string;
const HEIA = (id: string) => school(id) === 'heia';

const V: FeedbackValue[] = ['oui', 'un_peu', 'pas_pour_moi'];
const mission = (id: string) => MISSIONS_V04.find((m) => m.id === id)!;

/** Les trois flèches principales des 20 736 parcours complets possibles. */
function* allJourneyPanels(withLiked = false): Generator<any> {
  const [a, b] = OPENING_MISSION_IDS.map(mission);
  for (const r1 of a.scene.choices) for (const v1 of V) for (const r2 of b.scene.choices) for (const v2 of V) {
    const open = [feedbackFor(a.id, r1 as never, v1), feedbackFor(b.id, r2 as never, v2)];
    const [c, d] = followUpMissions(open).map(mission);
    for (const r3 of c.scene.choices) for (const v3 of V) for (const r4 of d.scene.choices) for (const v4 of V) {
      const f = [...open, feedbackFor(c.id, r3 as never, v3), feedbackFor(d.id, r4 as never, v4)];
      const main = signpostOf(computePanel({ answers: {}, feedbacks: f }), f, journeyState(f).missionIds)
        .arrows.filter((x) => !x.aside)
        .map((x) => x.programmeId);
      if (!withLiked) yield main;
      else yield { main, liked: new Set(f.filter((x) => x.feedback !== 'pas_pour_moi').map((x) => ROLE_PROGRAMME[x.choiceId])) };
    }
  }
}

function panelOf(id: string) {
  const p = PROFILES.find((x) => x.id === id)!;
  const feedbacks = play(p);
  const journey = journeyState(feedbacks);
  const { arrows } = signpostOf(computePanel({ answers: {}, feedbacks }), feedbacks, journey.missionIds);
  const main = arrows.filter((a) => !a.aside).map((a) => a.programmeId);
  const all = arrows.map((a) => a.programmeId);
  return { p, feedbacks, journey, arrows, main, all, schools: new Set(all.map(school)) };
}

describe('huit profils de test (V4-47)', () => {
  it('joue huit profils distincts', () => {
    expect(PROFILES).toHaveLength(8);
    expect(new Set(PROFILES.map((p) => p.id)).size).toBe(8);
  });

  for (const p of PROFILES) {
    it(`${p.label} : au moins deux écoles sur le panneau, ou un panneau vide`, () => {
      const { arrows, schools } = panelOf(p.id);
      if (p.id === 'pas-pour-moi') expect(arrows).toHaveLength(0);
      else expect(schools.size).toBeGreaterThanOrEqual(2);
      expect(arrows.filter((a) => !a.aside).length).toBeLessThanOrEqual(3);
    });

    it(`${p.label} : chaque raison vient d'un rôle joué et aimé`, () => {
      const { arrows, feedbacks } = panelOf(p.id);
      for (const a of arrows) {
        if (a.aside && !a.reason) continue;
        const fb = feedbacks.find((f) => f.choiceId === a.reason?.id);
        expect(fb).toBeDefined();
        expect(fb!.feedback).not.toBe('pas_pour_moi');
      }
    });
  }

  it('tout technique : trois flèches de la HEIA-FR, puis « Et si… » vers une autre école', () => {
    const { main, arrows } = panelOf('technique');
    expect(main).toHaveLength(3);
    expect(main.every(HEIA)).toBe(true);
    const aside = arrows.find((a) => a.aside);
    expect(aside && HEIA(aside.programmeId)).toBe(false);
  });

  it('tout social : le travail social en tête, et une autre école à découvrir', () => {
    const { main, schools } = panelOf('social');
    expect(main[0]).toBe('ba_hets_ts');
    expect(schools.size).toBeGreaterThanOrEqual(2);
  });

  it('mixte technique et soin : les soins infirmiers et une formation HEIA-FR, sans l’ostéopathie', () => {
    const { main } = panelOf('technique-soin');
    expect(main).toContain('ba_heds_si');
    expect(main.some(HEIA)).toBe(true);
    expect(main).not.toContain('ba_heds_osteo');
  });

  it('mixte gestion et social : la gestion et le travail social sur les flèches', () => {
    const { main } = panelOf('gestion-social');
    expect(main).toContain('ba_heg_ee');
    expect(main).toContain('ba_hets_ts');
  });

  it('tout « Un peu » : un panneau quand même, avec les formations des rôles joués', () => {
    const { main } = panelOf('un-peu');
    expect(main).toHaveLength(3);
    expect(main).toContain('ba_heia_archi');
    expect(main).toContain('ba_heds_si');
  });

  it('tout « Pas pour moi » : panneau vide, sentier terminé', () => {
    const { arrows, journey } = panelOf('pas-pour-moi');
    expect(arrows).toHaveLength(0);
    expect(journey.nextId).toBeNull();
  });

  it('sortie après deux missions : un panneau déjà lisible, deux missions restent à jouer', () => {
    const { main, journey } = panelOf('sortie');
    expect(journey.done).toBe(2);
    expect(journey.nextId).not.toBeNull();
    expect(main).toContain('ba_heia_archi');
    expect(main).toContain('ba_heia_isc');
  });

  // v0.4.2 : un seul rôle d'ostéopathie (Léa) en attendant la décision des écoles, elle n'est plus forcément en tête.
  it('goût du corps et du sport : l’ostéopathie sur le panneau', () => {
    const { main } = panelOf('corps-sport');
    expect(main).toContain('ba_heds_osteo');
  });

  it('soins infirmiers et ostéopathie ensemble seulement si un rôle de chacune a été aimé (option B)', () => {
    let together = 0;
    for (const { main, liked } of allJourneyPanels(true)) {
      if (main.includes('ba_heds_si') && main.includes('ba_heds_osteo')) {
        together++;
        expect(liked.has('ba_heds_si') && liked.has('ba_heds_osteo')).toBe(true);
      }
    }
    expect(together).toBeGreaterThan(0);
  });

  it('soins infirmiers et ostéopathie ne sortent pas toujours ensemble', () => {
    const panels = PROFILES.map((p) => panelOf(p.id).main);
    expect(panels.some((m) => m.includes('ba_heds_si') && !m.includes('ba_heds_osteo'))).toBe(true);
    // Sur tous les parcours possibles : chacune des deux formations sort aussi sans l'autre.
    let siAlone = 0, osteoAlone = 0;
    for (const main of allJourneyPanels()) {
      const si = main.includes('ba_heds_si'), os = main.includes('ba_heds_osteo');
      if (si && !os) siAlone++;
      if (os && !si) osteoAlone++;
    }
    expect(siAlone).toBeGreaterThan(0);
    expect(osteoAlone).toBeGreaterThan(0);
  });
});

describe('démo « Alex » (V4-48)', () => {
  it('joue les quatre missions du sentier et montre au moins deux écoles', async () => {
    const { createDemoNotebook } = await import('../../engine/recommendation');
    const nb = createDemoNotebook();
    const journey = journeyState(nb.feedbacks);
    expect(journey.done).toBe(4);
    expect(journey.nextId).toBeNull();
    const { arrows } = signpostOf(computePanel({ answers: nb.answers, feedbacks: nb.feedbacks }), nb.feedbacks, journey.missionIds);
    expect(new Set(arrows.map((a) => school(a.programmeId))).size).toBeGreaterThanOrEqual(2);
    expect(arrows.every((a) => a.reason?.kind === 'mission')).toBe(true);
  });
});
