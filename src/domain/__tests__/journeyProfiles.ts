// Huit profils de test (V4-47) : des parcours typiques joués comme le ferait un jeune sur le sentier.
// Chaque profil choisit, dans chaque mission, le rôle qui lui ressemble le plus, puis donne sa réponse.
import { MISSIONS_V04, OPENING_MISSION_IDS, type RoleV04 } from '../../data/missions-v04';
import { PROGRAMMES } from '../data';
import { followUpMissions } from '../journey';
import type { ActivityFeedback, FeedbackValue } from '../../types';

export interface JourneyProfile {
  id: string;
  label: string;
  /** Bachelors préférés, du plus au moins attirant. Le premier rôle trouvé dans la mission est choisi. */
  likes: string[];
  /** Réponse donnée au rôle choisi, mission par mission (1 à 4). */
  answers: FeedbackValue[];
  /** Nombre de missions jouées (2 pour une sortie anticipée). */
  missions: 2 | 4;
}

const HEIA = ['ba_heia_gm', 'ba_heia_ge', 'ba_heia_gc', 'ba_heia_isc', 'ba_heia_chimie', 'ba_heia_archi'];

export const PROFILES: JourneyProfile[] = [
  { id: 'technique', label: 'Tout technique', likes: HEIA, answers: ['oui', 'oui', 'oui', 'oui'], missions: 4 },
  { id: 'social', label: 'Tout social', likes: ['ba_hets_ts'], answers: ['oui', 'oui', 'oui', 'oui'], missions: 4 },
  {
    id: 'technique-soin',
    label: 'Mixte technique et soin',
    likes: ['ba_heds_si', 'ba_heia_ge', 'ba_heia_gm', 'ba_heia_chimie', 'ba_heia_gc'],
    answers: ['oui', 'oui', 'oui', 'oui'],
    missions: 4,
  },
  {
    id: 'gestion-social',
    label: 'Mixte gestion et social',
    likes: ['ba_heg_ee', 'ba_hets_ts'],
    answers: ['oui', 'oui', 'un_peu', 'oui'],
    missions: 4,
  },
  {
    id: 'un-peu',
    label: 'Tout « Un peu »',
    likes: ['ba_heia_archi', 'ba_heds_si', 'ba_heg_ee', 'ba_heia_gc'],
    answers: ['un_peu', 'un_peu', 'un_peu', 'un_peu'],
    missions: 4,
  },
  {
    id: 'pas-pour-moi',
    label: 'Tout « Pas pour moi »',
    likes: ['ba_heia_ge', 'ba_hets_ts'],
    answers: ['pas_pour_moi', 'pas_pour_moi', 'pas_pour_moi', 'pas_pour_moi'],
    missions: 4,
  },
  { id: 'sortie', label: 'Sortie après deux missions', likes: ['ba_heia_archi', 'ba_heia_isc'], answers: ['oui', 'un_peu'], missions: 2 },
  {
    id: 'corps-sport',
    label: 'Goût du corps et du sport',
    likes: ['ba_heds_osteo', 'ba_heds_si', 'ba_hets_ts', 'ba_heia_gm'],
    answers: ['un_peu', 'oui', 'oui', 'oui'],
    missions: 4,
  },
];

const mission = (id: string) => MISSIONS_V04.find((m) => m.id === id)!;

function pick(missionId: string, likes: string[]): RoleV04 {
  const roles = mission(missionId).scene.choices as RoleV04[];
  for (const p of likes) {
    const r = roles.find((x) => x.programmeId === p);
    if (r) return r;
  }
  // Aucun rôle préféré : le premier de la même école, sinon le premier rôle.
  const schools = new Set(likes.map((p) => PROGRAMMES[p].school));
  return roles.find((x) => schools.has(PROGRAMMES[x.programmeId].school)) ?? roles[0];
}

export function feedbackFor(missionId: string, role: RoleV04, feedback: FeedbackValue): ActivityFeedback {
  return {
    missionId,
    missionTitle: mission(missionId).title,
    choiceId: role.id,
    activityLabel: role.label,
    tags: role.tags ?? [],
    trackId: role.trackId,
    feedback,
    consequenceShown: '',
    timestamp: '2026-12-01T10:00:00.000Z',
  };
}

/** Joue le sentier : deux missions d'ouverture, puis les deux missions choisies par la règle du parcours. */
export function play(p: JourneyProfile): ActivityFeedback[] {
  const feedbacks = OPENING_MISSION_IDS.map((id, i) => feedbackFor(id, pick(id, p.likes), p.answers[i]));
  if (p.missions === 2) return feedbacks;
  followUpMissions(feedbacks).forEach((id, i) => feedbacks.push(feedbackFor(id, pick(id, p.likes), p.answers[i + 2])));
  return feedbacks;
}
