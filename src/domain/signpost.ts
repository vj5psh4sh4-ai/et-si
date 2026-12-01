// Panneau v0.4 (V4-40, V4-41) : trois flèches, plus une flèche « Et si… » d'une autre école
// quand les trois premières ne couvrent qu'une ou deux écoles. Une seule raison par flèche.
import type { ActivityFeedback } from '../types';
import { PROGRAMMES } from './data';
import { findRole, ROLE_PROGRAMME } from './journey';
import { FEEDBACK_VALUES } from './policy';
import type { PanelResult, Ranked } from './profile';

export const ARROWS = 3;

export interface ArrowReason {
  kind: 'mission' | 'card';
  /** Identifiant du rôle (choiceId) ou de la carte. */
  id: string;
  /** Mission du rôle, pour retrouver son titre. */
  missionId?: string;
  /** Numéro de la mission sur le sentier (1 à 4), ou null si jouée hors du sentier. */
  missionNo: number | null;
}

export interface Arrow {
  programmeId: string;
  aside: boolean;
  reason: ArrowReason | null;
}

export interface Signpost {
  arrows: Arrow[];
}

const schoolOf = (programmeId: string) => PROGRAMMES[programmeId].school as string;

/** La raison la plus forte : un rôle joué qui vise ce Bachelor, sinon le rôle le plus proche, sinon une carte. */
function bestReason(r: Ranked, feedbacks: ActivityFeedback[], journeyIds: string[]): ArrowReason | null {
  let best: { reason: ArrowReason; score: number } | null = null;
  for (const reason of r.reasons) {
    if (reason.kind !== 'mission') continue;
    const fb = [...feedbacks].reverse().find((f) => f.choiceId === reason.id && findRole(f.missionId, f.choiceId));
    if (!fb) continue;
    const value = (FEEDBACK_VALUES[fb.feedback] ?? 0) / 3;
    const no = journeyIds.indexOf(fb.missionId);
    // À poids égal, une mission du sentier passe avant une mission libre.
    const score = reason.weight * value + (no >= 0 ? 0.01 : 0);
    if (!best || score > best.score) best = { reason: { kind: 'mission', id: reason.id, missionId: fb.missionId, missionNo: no >= 0 ? no + 1 : null }, score };
  }
  if (best) return best.reason;
  const card = r.reasons.find((x) => x.kind === 'card');
  return card ? { kind: 'card', id: card.id, missionNo: null } : null;
}

/**
 * Formations voisines qui ne partagent le panneau que si la personne a aimé un rôle de chacune
 * (décision d'Ugo, WP5, option B) : soins infirmiers et ostéopathie sont deux métiers distincts.
 */
const PAIRED: Record<string, string> = { ba_heds_si: 'ba_heds_osteo', ba_heds_osteo: 'ba_heds_si' };

/** Bachelors visés par au moins un rôle aimé (Oui ou Un peu). */
function likedProgrammes(feedbacks: ActivityFeedback[]): Set<string> {
  const out = new Set<string>();
  for (const f of feedbacks) if ((FEEDBACK_VALUES[f.feedback] ?? 0) > 0 && ROLE_PROGRAMME[f.choiceId]) out.add(ROLE_PROGRAMME[f.choiceId]);
  return out;
}

/** Les trois flèches : les mieux placées, sans voisines non jouées toutes les deux. */
export function mainArrows(panel: PanelResult, feedbacks: ActivityFeedback[]): Ranked[] {
  const liked = likedProgrammes(feedbacks);
  const clash = (r: Ranked, list: Ranked[]) => {
    const pair = PAIRED[r.programmeId];
    return !!pair && list.some((m) => m.programmeId === pair) && !(liked.has(pair) && liked.has(r.programmeId));
  };
  const main: Ranked[] = [];
  let skipped = false;
  for (const r of panel.all) {
    if (main.length === ARROWS) break;
    if (!r.eligible) continue;
    if (clash(r, main)) {
      skipped = true;
      continue;
    }
    main.push(r);
  }
  // Place libérée par la règle : si la dernière flèche vient d'une formation non jouée,
  // elle cède à la mieux placée des formations jouées et aimées (WP6, une seule itération d'équilibre).
  if (skipped && main.length === ARROWS && !liked.has(main[ARROWS - 1].programmeId)) {
    const head = main.slice(0, ARROWS - 1);
    const swap = panel.all.find((r) => r.eligible && liked.has(r.programmeId) && !main.includes(r) && !clash(r, head));
    if (swap) main[ARROWS - 1] = swap;
  }
  return main;
}

export function signpostOf(panel: PanelResult, feedbacks: ActivityFeedback[], journeyIds: string[]): Signpost {
  if (panel.status !== 'ready') return { arrows: [] };
  const main = mainArrows(panel, feedbacks);
  const schools = new Set(main.map((r) => schoolOf(r.programmeId)));
  const taken = new Set(main.map((r) => r.programmeId));
  // « Et si… » : de préférence une formation qui a une raison ; sinon la mieux placée d'une autre école,
  // présentée comme une école à découvrir (règle des quatre écoles).
  const others = panel.all.filter((r) => !taken.has(r.programmeId) && !schools.has(schoolOf(r.programmeId)));
  const aside = schools.size <= 2 ? others.find((r) => r.eligible) ?? others[0] : undefined;
  const arrows: Arrow[] = main.map((r) => ({ programmeId: r.programmeId, aside: false, reason: bestReason(r, feedbacks, journeyIds) }));
  if (aside) arrows.push({ programmeId: aside.programmeId, aside: true, reason: bestReason(aside, feedbacks, journeyIds) });
  return { arrows };
}
