// Lien à emporter : le code QR contient les réponses, pas un identifiant. Rien ne passe par un serveur.
// Format : #p=<base64url> ; suite de bits décrite ci-dessous.
// Version 1 (v0.3.1) : retours rangés par position des 13 rôles. Version 2 (v0.4) : liste de couples
// mission et rôle, par leur position dans ROLE_REGISTRY (ajout en fin de liste seulement).
import type { ActivityFeedback, CardChoice, FeedbackValue, SavedNotebook, SituationId } from '../types';
import type { Lang } from '../i18n/lang';
import { ROLE_REGISTRY, findMission, findRole } from './journey';

const findMissionTitle = (id: string): string => findMission(id)?.title ?? '';
import { BACHELOR_IDS } from './data';
import { DEFAULT_PROFILE, freshNotebook } from './notebook';
import { ITEM_IDS, LEGACY_ACTIVITY_IDS, QUALITY_ITEM_IDS } from './profile';
import { ALL_VARIANTS } from './routes';

const VERSION = 2;
const LEGACY_MISSION_OF: Record<string, string> = Object.fromEntries(
  ROLE_REGISTRY.filter(([, c]) => LEGACY_ACTIVITY_IDS.includes(c)).map(([m, c]) => [c, m]),
);
const SITUATIONS: SituationId[] = ['non_precise', 'co', 'apprentissage', 'college', 'ecg', 'autre'];
const LANG_CODES: Lang[] = ['fr', 'de', 'en'];
const CLASS_TYPES = [null, 'eb', 'g', 'pg'] as const;
const FEEDBACKS: (FeedbackValue | null)[] = [null, 'refaire', 'en_vrai', 'autre_chose', 'ne_sais_pas', 'oui', 'un_peu', 'pas_pour_moi'];
const MAX_FEEDBACKS = 63;
const VARIANTS = ['auto', ...ALL_VARIANTS];
const MAX_NAME_BYTES = 31;

class BitWriter {
  private bytes: number[] = [];
  private cur = 0;
  private n = 0;
  write(value: number, bits: number) {
    for (let i = bits - 1; i >= 0; i--) {
      this.cur = (this.cur << 1) | ((value >> i) & 1);
      if (++this.n === 8) {
        this.bytes.push(this.cur);
        this.cur = 0;
        this.n = 0;
      }
    }
  }
  finish(): Uint8Array {
    if (this.n) this.bytes.push(this.cur << (8 - this.n));
    return Uint8Array.from(this.bytes);
  }
}

class BitReader {
  private pos = 0;
  constructor(private bytes: Uint8Array) {}
  read(bits: number): number {
    let v = 0;
    for (let i = 0; i < bits; i++) {
      const byte = this.bytes[this.pos >> 3];
      if (byte === undefined) throw new Error('lien tronqué');
      v = (v << 1) | ((byte >> (7 - (this.pos & 7))) & 1);
      this.pos++;
    }
    return v;
  }
}

const toBase64Url = (bytes: Uint8Array): string => {
  let bin = '';
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

const fromBase64Url = (s: string): Uint8Array => {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
};

export interface SharePayload {
  lang: Lang;
  notebook: SavedNotebook;
}

/** Encode les réponses et les choix d'un carnet. Les textes libres (idée, questions) ne voyagent pas. */
export function encodeShare(nb: SavedNotebook, lang: Lang, includeName = true): string {
  const w = new BitWriter();
  w.write(VERSION, 4);
  w.write(Math.max(0, SITUATIONS.indexOf(nb.profile.situation)), 3);
  w.write(nb.profile.schoolYear ? nb.profile.schoolYear - 8 : 0, 2);
  w.write(Math.max(0, CLASS_TYPES.indexOf(nb.profile.classType)), 2);
  w.write(Math.max(0, LANG_CODES.indexOf(lang)), 2);
  w.write(Math.max(0, VARIANTS.indexOf(nb.variant)), 4);
  w.write(ITEM_IDS.length, 6);
  for (const id of ITEM_IDS) w.write(nb.answers[id] === undefined ? 0 : nb.answers[id] + 1, 2);
  w.write(QUALITY_ITEM_IDS.length, 6);
  for (const id of QUALITY_ITEM_IDS) w.write(nb.qualityAnswers[id] === undefined ? 0 : nb.qualityAnswers[id] + 1, 2);
  // Dernier retour par couple mission et rôle, dans l'ordre où ils ont été donnés.
  const last = new Map<number, FeedbackValue>();
  for (const f of nb.feedbacks) {
    const idx = ROLE_REGISTRY.findIndex(([m, c]) => m === f.missionId && c === f.choiceId);
    const code = FEEDBACKS.indexOf(f.feedback);
    if (idx < 0 || code <= 0) continue;
    last.delete(idx);
    last.set(idx, f.feedback);
  }
  const entries = [...last.entries()].slice(-MAX_FEEDBACKS);
  w.write(entries.length, 6);
  for (const [idx, fb] of entries) {
    w.write(idx, 7);
    w.write(FEEDBACKS.indexOf(fb), 3);
  }
  w.write(BACHELOR_IDS.length, 5);
  for (const id of BACHELOR_IDS) w.write(nb.savedProgrammeIds.includes(id) ? 1 : 0, 1);
  const name = includeName ? new TextEncoder().encode(nb.profile.nickname.trim()).slice(0, MAX_NAME_BYTES) : new Uint8Array();
  w.write(name.length, 5);
  name.forEach((b) => w.write(b, 8));
  return toBase64Url(w.finish());
}

function feedbackEntry(missionId: string, choiceId: string, feedback: FeedbackValue): ActivityFeedback | null {
  const c = findRole(missionId, choiceId);
  if (c) {
    return {
      missionId,
      missionTitle: findMissionTitle(missionId),
      choiceId,
      activityLabel: c.activityLabel,
      tags: c.tags,
      trackId: c.trackId,
      feedback,
      consequenceShown: c.consequences.default,
      timestamp: new Date().toISOString(),
    };
  }
  return null;
}

/** Décode un lien. Renvoie null si le lien est illisible ou d'une version inconnue. */
export function decodeShare(code: string): SharePayload | null {
  try {
    const r = new BitReader(fromBase64Url(code.trim()));
    const version = r.read(4);
    if (version !== 1 && version !== VERSION) return null;
    const situation = SITUATIONS[r.read(3)] ?? 'non_precise';
    const year = r.read(2);
    const classType = CLASS_TYPES[r.read(2)] ?? null;
    const lang = LANG_CODES[r.read(2)] ?? 'fr';
    const variant = VARIANTS[r.read(4)] ?? 'auto';
    const answers: Record<string, CardChoice> = {};
    const nItems = r.read(6);
    for (let i = 0; i < nItems; i++) {
      const v = r.read(2);
      if (v && ITEM_IDS[i]) answers[ITEM_IDS[i]] = (v - 1) as CardChoice;
    }
    const qualityAnswers: Record<string, CardChoice> = {};
    const nQual = r.read(6);
    for (let i = 0; i < nQual; i++) {
      const v = r.read(2);
      if (v && QUALITY_ITEM_IDS[i]) qualityAnswers[QUALITY_ITEM_IDS[i]] = (v - 1) as CardChoice;
    }
    const feedbacks: ActivityFeedback[] = [];
    if (version === 1) {
      const nMissions = r.read(5);
      for (let i = 0; i < nMissions; i++) {
        const fb = FEEDBACKS[r.read(3)];
        const id = LEGACY_ACTIVITY_IDS[i];
        const entry = fb && id ? feedbackEntry(LEGACY_MISSION_OF[id], id, fb) : null;
        if (entry) feedbacks.push(entry);
      }
    } else {
      const n = r.read(6);
      for (let i = 0; i < n; i++) {
        const pair = ROLE_REGISTRY[r.read(7)];
        const fb = FEEDBACKS[r.read(3)];
        const entry = pair && fb ? feedbackEntry(pair[0], pair[1], fb) : null;
        if (entry) feedbacks.push(entry);
      }
    }
    const savedProgrammeIds: string[] = [];
    const nProg = r.read(5);
    for (let i = 0; i < nProg; i++) if (r.read(1) && BACHELOR_IDS[i]) savedProgrammeIds.push(BACHELOR_IDS[i]);
    const nameLen = r.read(5);
    const nameBytes = new Uint8Array(nameLen);
    for (let i = 0; i < nameLen; i++) nameBytes[i] = r.read(8);
    const nickname = new TextDecoder('utf-8', { fatal: false }).decode(nameBytes).replace(/[\u0000-\u001f\ufffd]/g, '').slice(0, 24);
    const notebook: SavedNotebook = {
      ...freshNotebook({
        ...DEFAULT_PROFILE,
        nickname,
        situation,
        schoolYear: year ? ((year + 8) as 9 | 10 | 11) : null,
        classType,
      }),
      answers,
      qualityAnswers,
      feedbacks,
      savedProgrammeIds,
      variant,
    };
    return { lang, notebook };
  } catch {
    return null;
  }
}

/** Lit « #p=… » dans l'adresse courante. */
export function readShareHash(hash: string): string | null {
  const m = hash.match(/[#&]p=([A-Za-z0-9_-]+)/);
  return m ? m[1] : null;
}

export function shareUrl(base: string, code: string): string {
  return `${base.replace(/[#?].*$/, '').replace(/\/+$/, '')}/#p=${code}`;
}
