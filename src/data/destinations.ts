// Panneau v0.4 (V4-42, V4-45, V4-59) : ce que dit chaque destination, en mots simples.
// Statut : à relire par Ugo et les écoles. Français seulement pour la v0.4.
// Règles : phrases de 12 mots au plus, aucune durée, aucun chemin, aucun diplôme sur la carte.
import type { SituationId } from '../types';

export interface Destination {
  /** Nom simple, cinq mots au plus (annexe C). */
  simple: string;
  /** « Ce que tu ferais » : deux phrases courtes. */
  doing: string;
  /** Une question simple à poser sur le stand. */
  question: string;
  /** Précision pour la fiche détaillée (niveau 2), quand il faut lever une confusion. */
  sheetNote?: string;
}

export const DESTINATIONS: Record<string, Destination> = {
  ba_heia_archi: {
    simple: 'Dessiner des bâtiments',
    doing: 'Tu imagines des maisons, des écoles et des quartiers. Tu dessines des plans et des maquettes.',
    question: 'Faut-il savoir bien dessiner pour commencer ?',
  },
  ba_heia_chimie: {
    simple: 'Inventer avec la chimie',
    doing: 'Tu fais des expériences au laboratoire. Tu inventes des matières et des produits plus propres.',
    question: 'À quoi ressemble une journée au laboratoire ?',
  },
  ba_heia_gc: {
    simple: 'Construire ponts et routes',
    doing: 'Tu calcules des ponts, des routes et des bâtiments solides. Tu suis les chantiers.',
    question: 'Sur quels chantiers vont les étudiantes et les étudiants ?',
  },
  ba_heia_ge: {
    simple: "Faire marcher l'énergie",
    doing: "Tu fais circuler l'électricité, du panneau solaire jusqu'à la machine. Tu programmes des systèmes.",
    question: "Qu'est-ce qu'on construit soi-même pendant la formation ?",
  },
  ba_heia_gm: {
    simple: 'Concevoir des machines',
    doing: 'Tu conçois des machines et des robots. Tu les dessines, puis tu les testes.',
    question: 'Est-ce qu’on fabrique de vraies machines pendant les cours ?',
  },
  ba_heia_isc: {
    simple: "Créer avec l'informatique",
    doing: 'Tu crées des applis, des réseaux et des objets connectés. Tu protèges les données.',
    question: 'Faut-il déjà savoir programmer pour commencer ?',
  },
  ba_heg_ee: {
    simple: 'Faire vivre une entreprise',
    doing: 'Tu aides une entreprise à avancer : budget, clients, projets. Tu travailles avec beaucoup de monde.',
    question: 'Quels métiers peut-on faire après ?',
  },
  ba_heds_si: {
    simple: 'Soigner les gens',
    doing: "Tu soignes des patients à l'hôpital, à domicile ou dans un home. Tu travailles en équipe avec les médecins.",
    question: "Comment se passent les stages à l'hôpital ?",
    sheetNote:
      "L'infirmière et l'infirmier travaillent en équipe. Ils soignent selon le plan prévu avec le médecin. À confirmer avec la HEdS-FR.",
  },
  ba_heds_osteo: {
    simple: 'Soulager le corps',
    doing: 'Tu soignes uniquement avec tes mains. Tu agis sur les structures du corps pour lui rendre son équilibre.',
    question: 'Combien de temps faut-il pour devenir ostéopathe ?',
    sheetNote:
      "Pour exercer comme ostéopathe, il faut au moins cinq ans : le Bachelor, puis le Master. Le Bachelor seul ne permet pas d'exercer. À confirmer avec la HEdS-FR.",
  },
  ba_hets_ts: {
    simple: 'Aider les autres à avancer',
    doing: 'Tu accompagnes des enfants, des jeunes ou des familles. Tu les aides à trouver leur place.',
    question: 'Dans quels lieux travaille-t-on ?',
  },
};

/** Invitation vers le stand (D-V4-20) : la zone de l'école, ou l'îlot central. */
export const standInvitation = (schoolCode: string): string => `Va voir la zone ${schoolCode} du stand, ou demande à l'îlot central.`;

const FROM: Partial<Record<SituationId, string>> = {
  co: 'Depuis le CO',
  apprentissage: 'Depuis un apprentissage',
  college: 'Depuis le collège',
  ecg: "Depuis l'ECG",
};

/** Phrase adaptée au point de départ et à l'année, sans chemin ni durée. */
export function startLine(situation: SituationId, schoolYear: number | null): string {
  const from = FROM[situation];
  const head = from ? `${from}, plusieurs chemins mènent ici.` : 'Plusieurs chemins mènent ici.';
  const year =
    situation === 'co' && schoolYear === 9
      ? 'Tu es en 9H : tu as le temps de choisir. '
      : situation === 'co' && schoolYear === 11
        ? "Tu es en 11H : c'est le bon moment pour en parler. "
        : '';
  return `${year}${head} On te les montre sur le stand.`;
}

export const PANEL_TEXT = {
  title: 'Des pistes à creuser',
  hint: 'Découvre les quatre Hautes écoles sur notre stand !',
  because: 'Parce que tu as choisi :',
  becauseNear: 'Proche de ce que tu as choisi :',
  becauseCard: 'Parce que tu as dit aimer :',
  asideKicker: 'Et si…',
  asideNote: 'Une autre école',
  doing: 'Ce que tu ferais',
  ask: 'Une question à poser',
  more: 'En savoir plus sur cette formation',
  take: 'Emporter mon panneau',
  replay: 'Rejouer les missions',
  replayWarning: 'Tes choix de rôles seront effacés. Ton personnage reste.',
  replayConfirm: 'Oui, rejouer',
  finish: 'Terminer',
  continueMissions: (n: number) => `Encore ${n} mission${n > 1 ? 's' : ''} pour compléter ton panneau`,
  empty: "Tu n'as pas encore trouvé ta voie, c'est normal. Viens en parler avec nous, ou essaie d'autres rôles.",
  emptyRoles: "Essayer d'autres rôles",
  note: "Ce panneau ouvre la discussion. Ce n'est ni un test ni une admission.",
};

/** Carnet v0.4 (V4-31) : textes en français seulement, comme les missions (V4-58). */
export const NOTEBOOK_TEXT = {
  edit: 'Modifier mon personnage',
  missions: 'Mes missions',
  missionNo: (n: number) => `Mission ${n}`,
  toDiscover: 'À découvrir',
  toPlay: 'À jouer',
  continue: 'Continuer mes missions',
  others: 'Autres rôles essayés',
  panel: 'Mon panneau',
  panelEmpty: 'Ton panneau apparaît après tes premières missions.',
  open: 'Ouvrir mon panneau',
  auto: 'Ton carnet se remplit tout seul pendant les missions.',
  stand: "Ici, au stand, rien n'est enregistré. Pour garder ton panneau, touche « Emporter mon panneau ».",
  cards: 'Cartes que j’ai aimées',
};
