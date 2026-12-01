// Parcours v0.4 : deux missions d'ouverture, puis deux missions choisies selon les réponses (V4-56).
// Le jeune ne voit pas le tri : les deux missions suivantes apparaissent sur le sentier.
import { MISSIONS } from '../data/missions';
import { MISSIONS_V04, OPENING_MISSION_IDS, ROLES_V04, type MissionV04 } from '../data/missions-v04';
import type { ActivityFeedback, Choice, Mission } from '../types';
import { PROGRAMMES } from './data';
import { FEEDBACK_VALUES } from './policy';

export const JOURNEY_LENGTH = 4;
/** Après deux missions, le panneau peut déjà s'ouvrir (V4-37). */
export const EARLY_EXIT_AFTER = 2;

/** Toutes les missions jouables : celles de la v0.4, puis celles de la v0.3.1 pour « Essayer d'autres rôles ». */
export const ALL_MISSIONS: Mission[] = [...MISSIONS_V04, ...MISSIONS];

export const findMission = (id: string): Mission | undefined => ALL_MISSIONS.find((m) => m.id === id);
export const isJourneyMission = (id: string): boolean => MISSIONS_V04.some((m) => m.id === id);

/** Bachelor visé par chaque rôle de la v0.4. */
export const ROLE_PROGRAMME: Record<string, string> = Object.fromEntries(ROLES_V04.map((r) => [r.id, r.programmeId]));

export function findRole(missionId: string, choiceId: string): Choice | undefined {
  return findMission(missionId)?.scene.choices.find((c) => c.id === choiceId);
}

const schoolOf = (programmeId: string): string => PROGRAMMES[programmeId]?.school ?? '';
const missionSchools = (m: MissionV04): Set<string> => new Set(m.scene.choices.map((r) => schoolOf(r.programmeId)));

/** Dernier retour donné dans une mission (la personne peut rejouer une mission). */
export function lastFeedback(feedbacks: ActivityFeedback[], missionId: string): ActivityFeedback | undefined {
  return [...feedbacks].reverse().find((f) => f.missionId === missionId);
}

const FOLLOW_UPS = MISSIONS_V04.filter((m) => m.kind === 'approfondissement');
const DEFAULT_PAIR = ['ecole', 'skatepark'];
const MIN_SCHOOLS = 3;

/**
 * Choix des missions 3 et 4 (section 6.2 de la v3).
 * Score d'une mission : somme des réponses aux rôles d'ouverture, comptées pleinement si un de ses rôles vise
 * le même Bachelor, à moitié s'il vise la même école. La paire doit toucher au moins trois écoles.
 * Égalité : la mission qui montre le plus les écoles les moins vues pendant l'ouverture, puis l'ordre fixe.
 * Tout « Pas pour moi » : coin repas et skatepark.
 */
export function followUpMissions(feedbacks: ActivityFeedback[]): string[] {
  const opening = OPENING_MISSION_IDS.map((id) => lastFeedback(feedbacks, id)).filter((f): f is ActivityFeedback => !!f);
  const liked = opening
    .map((f) => ({ programmeId: ROLE_PROGRAMME[f.choiceId], value: (FEEDBACK_VALUES[f.feedback] ?? 0) / 3 }))
    .filter((x) => x.programmeId && x.value > 0);
  if (!liked.length) return [...DEFAULT_PAIR];

  // Écoles les moins vues pendant l'ouverture (nombre de rôles proposés par école).
  const seen: Record<string, number> = {};
  for (const id of OPENING_MISSION_IDS) {
    for (const r of MISSIONS_V04.find((m) => m.id === id)!.scene.choices) seen[schoolOf(r.programmeId)] = (seen[schoolOf(r.programmeId)] ?? 0) + 1;
  }
  const allSchools = new Set<string>(Object.values(PROGRAMMES).map((p) => p.school as string));
  const minSeen = Math.min(...[...allSchools].map((s) => seen[s] ?? 0));
  const rare = new Set([...allSchools].filter((s) => (seen[s] ?? 0) === minSeen));

  const scored = FOLLOW_UPS.map((m, order) => {
    let score = 0;
    for (const l of liked) {
      const targets = m.scene.choices.map((r) => r.programmeId);
      if (targets.includes(l.programmeId)) score += l.value;
      else if (targets.some((p) => schoolOf(p) === schoolOf(l.programmeId))) score += l.value / 2;
    }
    const rareRoles = m.scene.choices.filter((r) => rare.has(schoolOf(r.programmeId))).length;
    return { m, score, rareRoles, order };
  }).sort((a, b) => b.score - a.score || b.rareRoles - a.rareRoles || a.order - b.order);

  const first = scored[0].m;
  const second =
    scored.slice(1).find(({ m }) => new Set([...missionSchools(first), ...missionSchools(m)]).size >= MIN_SCHOOLS)?.m ?? scored[1].m;
  return [first.id, second.id];
}

export interface JourneyState {
  /** Missions du sentier : deux d'ouverture, puis les deux choisies dès que l'ouverture est terminée. */
  missionIds: string[];
  /** Nombre de missions du sentier terminées (une réponse donnée). */
  done: number;
  /** Prochaine mission à jouer, ou null si le sentier est terminé. */
  nextId: string | null;
  /** Vrai si les missions 3 et 4 sont connues. */
  followUpsKnown: boolean;
}

export function journeyState(feedbacks: ActivityFeedback[]): JourneyState {
  const openingDone = OPENING_MISSION_IDS.every((id) => lastFeedback(feedbacks, id));
  const missionIds = openingDone ? [...OPENING_MISSION_IDS, ...followUpMissions(feedbacks)] : [...OPENING_MISSION_IDS];
  const done = missionIds.filter((id) => lastFeedback(feedbacks, id)).length;
  const nextId = missionIds.find((id) => !lastFeedback(feedbacks, id)) ?? null;
  return { missionIds, done, nextId, followUpsKnown: openingDone };
}

/**
 * Registre des rôles pour les liens à emporter (format 2). Ajout en fin de liste seulement :
 * la position d'un couple mission et rôle ne doit jamais changer. Les rôles retirés gardent leur place
 * (un ancien lien les ignore), les nouveaux rôles s'ajoutent à la fin.
 */
const REGISTRY_V040: [string, string][] = [
  ['evenement', 'evt-lumiere'], ['evenement', 'evt-scene'], ['evenement', 'evt-coord'], ['evenement', 'evt-liens'],
  ['lieu', 'lieu-solide'], ['lieu', 'lieu-appli'], ['lieu', 'lieu-soins'], ['lieu', 'lieu-jeunes'],
  ['ecole', 'ecole-espace'], ['ecole', 'campus-modele'], ['ecole', 'ecole-posture'], ['ecole', 'campus-inclusion'], // deux derniers retirés en v0.4.2
  ['autonomie', 'auto-technique'], ['autonomie', 'auto-pansement'], ['autonomie', 'auto-equilibre'], ['autonomie', 'auto-entourage'],
  ['skatepark', 'skate-rampe'], ['skatepark', 'skate-pieces'], ['skatepark', 'skate-sol'], ['skatepark', 'skate-argent'],
  ['energie', 'nrj-solaire'], ['energie', 'nrj-air'], ['energie', 'nrj-capteurs'], ['energie', 'nrj-economies'],
];
const REGISTRY_ADDED: [string, string][] = [
  ['ecole', 'ecole-hygiene'], // v0.4.2
  ['ecole', 'ecole-accueil'], // v0.4.2
];
export const ROLE_REGISTRY: [string, string][] = [
  ...MISSIONS.flatMap((m) => m.scene.choices.map((c) => [m.id, c.id] as [string, string])),
  ...REGISTRY_V040,
  ...REGISTRY_ADDED,
];
