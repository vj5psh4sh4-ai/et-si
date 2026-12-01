import { DISCOVERY_CARDS, IDEA_ANGLES, MISSIONS, OBJECTIVE_OPTIONS } from '../data/missions';
import { MISSIONS_V04 } from '../data/missions-v04';
import type { ActivityFeedback, ActivityTag, FeedbackValue, Mission, PlayerProfile, SavedNotebook } from '../types';
import { DEFAULT_PROFILE, freshNotebook } from '../domain/notebook';

export function getInitialPreferredTags(profile: PlayerProfile): ActivityTag[] {
  const tags: ActivityTag[] = [];
  if (profile.entryMode === 'decouvre') {
    for (const id of profile.selectedDiscoveryCards) {
      const card = DISCOVERY_CARDS.find((c) => c.id === id);
      if (card) tags.push(...card.tags);
    }
  } else if (profile.entryMode === 'objectif' && profile.selectedObjective) {
    const obj = OBJECTIVE_OPTIONS.find((o) => o.id === profile.selectedObjective);
    if (obj) tags.push(...obj.tags);
  } else if (profile.entryMode === 'idee' && profile.ideaAngle) {
    const angle = IDEA_ANGLES.find((a) => a.id === profile.ideaAngle);
    if (angle) tags.push(...angle.tags);
  }
  return tags;
}

/**
 * Les préférences initiales servent uniquement à ordonner les missions.
 */
export function getOrderedMissions(profile: PlayerProfile): Mission[] {
  const preferredTags = getInitialPreferredTags(profile);
  if (preferredTags.length === 0) return MISSIONS;

  return [...MISSIONS].sort((a, b) => {
    const scoreA = a.tags.filter((t) => preferredTags.includes(t)).length;
    const scoreB = b.tags.filter((t) => preferredTags.includes(t)).length;
    return scoreB - scoreA;
  });
}

/**
 * Démo v0.4 (V4-48) : carnet fictif d'« Alex », élève de 10H, qui a joué les quatre missions du sentier.
 * Profil mixte : le décor de la fête et l'écoute des jeunes, puis le soin du dos et l'entourage de Léa.
 * Le panneau est calculé comme pour un vrai visiteur ; il montre trois écoles.
 */
export const DEMO_JOURNEY: [missionId: string, roleId: string, feedback: FeedbackValue][] = [
  ['evenement', 'evt-scene', 'oui'],
  ['lieu', 'lieu-jeunes', 'oui'],
  ['ecole', 'ecole-posture', 'oui'],
  ['autonomie', 'auto-entourage', 'un_peu'],
];

export function createDemoNotebook(questions: string[] = [], nextAction = ''): SavedNotebook {
  const now = new Date().toISOString();
  const feedbacks: ActivityFeedback[] = DEMO_JOURNEY.map(([missionId, roleId, feedback]) => {
    const mission = MISSIONS_V04.find((m) => m.id === missionId)!;
    const role = mission.scene.choices.find((c) => c.id === roleId)!;
    return {
      missionId,
      missionTitle: mission.title,
      choiceId: role.id,
      activityLabel: role.activityLabel,
      tags: role.tags,
      trackId: role.trackId,
      feedback,
      consequenceShown: role.consequences.default,
      timestamp: now,
    };
  });
  return {
    ...freshNotebook({ ...DEFAULT_PROFILE, avatarId: 'boussole', nickname: 'Alex', situation: 'co', schoolYear: 10 }, questions),
    feedbacks,
    nextAction,
  };
}
