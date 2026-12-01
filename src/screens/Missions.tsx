import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  Coins,
  Compass,
  FlaskConical,
  Hand,
  HeartPulse,
  PenTool,
  Signpost,
  Smartphone,
  Users,
  Wrench,
  Zap,
} from 'lucide-react';
import type { AppApi } from '../appApi';
import { AvatarIcon } from '../components/Avatars';
import { FrenchOnlyNote } from '../components/Chrome';
import { MISSION_ACCENTS, MissionScene } from '../components/Illustrations';
import { ALL_MISSIONS, EARLY_EXIT_AFTER, JOURNEY_LENGTH, ROLE_PROGRAMME, findMission, isJourneyMission, lastFeedback } from '../domain/journey';
import type { Mission } from '../types';

/** Pictogramme du rôle, d'après le Bachelor visé. */
const ROLE_ICONS: Record<string, React.ElementType> = {
  ba_heia_ge: Zap,
  ba_heia_archi: PenTool,
  ba_heia_gc: Building2,
  ba_heia_isc: Smartphone,
  ba_heia_gm: Wrench,
  ba_heia_chimie: FlaskConical,
  ba_heg_ee: Coins,
  ba_hets_ts: Users,
  ba_heds_si: HeartPulse,
  ba_heds_osteo: Hand,
};
const roleIcon = (choiceId: string): React.ElementType => ROLE_ICONS[ROLE_PROGRAMME[choiceId]] ?? Compass;

/* ---------- Tes missions (le parcours de quatre missions) ---------- */

export const MissionTrail: React.FC<{ app: AppApi }> = ({ app }) => {
  const p = app.notebook.profile;
  const j = app.journey;
  const steps = Array.from({ length: JOURNEY_LENGTH }, (_, i) => j.missionIds[i] ?? null);
  const next = j.nextId ? findMission(j.nextId) : null;
  const finished = !next;
  return (
    <section className="page trail-page" lang="fr">
      <FrenchOnlyNote k="note.frenchOnly.missions" />
      <header className="page-head">
        <h1 className="page-title">Tes missions</h1>
        <p className="page-lead">
          {finished
            ? 'Ton panneau est prêt.'
            : j.done === 0
              ? 'Dans chaque mission, choisis le rôle qui te plaît le plus.'
              : `Encore ${JOURNEY_LENGTH - j.done} mission${JOURNEY_LENGTH - j.done > 1 ? 's' : ''}.`}
        </p>
      </header>

      <ol className="mtrail" aria-label={`${j.done} mission${j.done > 1 ? 's' : ''} terminée${j.done > 1 ? 's' : ''} sur ${JOURNEY_LENGTH}`}>
        {steps.map((id, i) => {
          const m = id ? findMission(id) : null;
          const done = !!id && !!lastFeedback(app.notebook.feedbacks, id);
          const here = id !== null && id === j.nextId;
          const accent = m ? MISSION_ACCENTS[m.illustrationId].accent : undefined;
          return (
            <li key={i} className={`mtrail-step ${done ? 'done' : ''} ${here ? 'here' : ''} ${m ? '' : 'hidden-step'}`} style={accent ? { ['--m-accent' as string]: accent } : undefined}>
              <span className="mtrail-dot" aria-hidden="true">
                {done ? <Check size={18} strokeWidth={3} /> : i + 1}
              </span>
              <span className="mtrail-label">
                <small>Mission {i + 1}</small>
                <strong>{m ? m.title : 'À découvrir'}</strong>
              </span>
              {here && (
                <span className="mtrail-player" aria-hidden="true">
                  <AvatarIcon avatarId={p.avatarId} color={p.color} size={44} decorative />
                </span>
              )}
            </li>
          );
        })}
        {finished && (
          <li className="mtrail-step mtrail-end here">
            <span className="mtrail-dot" aria-hidden="true">
              <Signpost size={18} />
            </span>
            <span className="mtrail-label">
              <strong>Ton panneau</strong>
            </span>
            <span className="mtrail-player" aria-hidden="true">
              <AvatarIcon avatarId={p.avatarId} color={p.color} size={44} decorative />
            </span>
          </li>
        )}
      </ol>

      {next ? (
        <div className="trail-next" style={{ ['--m-accent' as string]: MISSION_ACCENTS[next.illustrationId].accent }}>
          <div className="trail-next-art">
            <MissionScene id={next.illustrationId} />
          </div>
          <div className="trail-next-body">
            <h2>{next.title}</h2>
            <p>{next.intro}</p>
            <button type="button" className="btn btn-primary btn-lg" onClick={() => app.openMission(next.id, 'journey')}>
              {j.done === 0 ? 'Commencer' : 'Partir'} <ArrowRight size={20} aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : (
        <div className="action-row">
          <button type="button" className="btn btn-primary btn-lg" onClick={() => app.go('panel')}>
            <Signpost size={20} aria-hidden="true" /> Voir mon panneau
          </button>
        </div>
      )}

      {next && j.done >= EARLY_EXIT_AFTER && (
        <p className="trail-early">
          <button type="button" className="btn-link" onClick={() => app.go('panel')}>
            Voir mon panneau maintenant
          </button>
        </p>
      )}
    </section>
  );
};

/* ---------- Essayer d'autres rôles ---------- */

export const RolesExplorer: React.FC<{ app: AppApi }> = ({ app }) => (
  <section className="page" lang="fr">
    <FrenchOnlyNote k="note.frenchOnly.missions" />
    <header className="page-head">
      <h1 className="page-title">Essayer d’autres rôles</h1>
      <p className="page-lead">Toutes les missions, y compris celles de la version précédente. Joue autant de rôles que tu veux.</p>
    </header>
    <div className="mission-grid">
      {ALL_MISSIONS.map((m) => (
        <MissionCard key={m.id} app={app} mission={m} />
      ))}
    </div>
  </section>
);

const MissionCard: React.FC<{ app: AppApi; mission: Mission }> = ({ app, mission }) => {
  const tried = new Set(app.notebook.feedbacks.filter((f) => f.missionId === mission.id).map((f) => f.choiceId));
  const total = mission.scene.choices.length;
  const accent = MISSION_ACCENTS[mission.illustrationId].accent;
  return (
    <article className="mission-card" style={{ ['--m-accent' as string]: accent }}>
      <div className="mission-card-art">
        <MissionScene id={mission.illustrationId} />
        {!isJourneyMission(mission.id) && <span className="pill pill-soft">Version longue</span>}
      </div>
      <div className="mission-card-body">
        <h2>{mission.title}</h2>
        <p>{mission.intro}</p>
        <div className="mission-progress" aria-label={`${tried.size} rôle(s) essayé(s) sur ${total}`}>
          <span className="role-dots" aria-hidden="true">
            {mission.scene.choices.map((c) => (
              <span key={c.id} className={tried.has(c.id) ? 'on' : ''} />
            ))}
          </span>
          <span>{tried.size === 0 ? `${total} rôles` : `${tried.size} / ${total} rôles essayés`}</span>
        </div>
        <button type="button" className="btn btn-primary btn-block" onClick={() => app.openMission(mission.id, 'free')}>
          Jouer <ArrowRight size={18} aria-hidden="true" />
        </button>
      </div>
    </article>
  );
};

/* ---------- Une mission : choisir un rôle (v0.4.1) ---------- */

export const MissionPlay: React.FC<{ app: AppApi }> = ({ app }) => {
  const m = app.currentMission;
  const inJourney = app.missionMode === 'journey';
  const accent = MISSION_ACCENTS[m.illustrationId].accent;
  const position = app.journey.missionIds.indexOf(m.id);
  const feedbacks = app.notebook.feedbacks;
  const previous = inJourney ? lastFeedback(feedbacks, m.id)?.choiceId ?? null : null;
  const [selected, setSelected] = React.useState<string | null>(previous);
  React.useEffect(() => setSelected(previous), [m.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const actionsRef = React.useRef<HTMLDivElement>(null);
  const choice = m.scene.choices.find((c) => c.id === selected) ?? null;
  const tried = new Set(feedbacks.filter((f) => f.missionId === m.id).map((f) => f.choiceId));
  // Dernière mission du parcours : les missions 3 et 4 sont connues et toutes les autres sont faites.
  const lastOfJourney =
    inJourney && app.journey.followUpsKnown && app.journey.missionIds.every((id) => id === m.id || !!lastFeedback(feedbacks, id));

  const pick = (id: string) => {
    setSelected(id);
    // Sur un petit écran, le bouton de validation peut être hors de vue : on le rapproche.
    requestAnimationFrame(() => {
      const el = actionsRef.current;
      if (el && el.getBoundingClientRect().bottom > window.innerHeight) {
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'nearest' });
      }
    });
  };

  const confirm = () => {
    if (!choice) return;
    app.chooseRole(choice, inJourney ? 'journey' : 'free');
    app.go(inJourney ? (lastOfJourney ? 'panel' : 'hub') : 'roles');
  };

  return (
    <section className="page mission-page v4" lang="fr" style={{ ['--m-accent' as string]: accent }}>
      <FrenchOnlyNote k="note.frenchOnly.missions" />
      <button type="button" className="back-link" onClick={() => app.go(inJourney ? 'hub' : 'roles')}>
        <ArrowLeft size={18} aria-hidden="true" /> {inJourney ? 'Tes missions' : 'Tous les rôles'}
      </button>

      <div className="mission-head">
        <div className="mission-head-art">
          <MissionScene id={m.illustrationId} />
        </div>
        <div className="mission-head-body">
          {inJourney && position >= 0 && (
            <p className="eyebrow">
              Mission {position + 1} sur {JOURNEY_LENGTH}
            </p>
          )}
          <h1 className="mission-title">{m.title}</h1>
          <p className="mission-intro">{m.intro}</p>
        </div>
      </div>

      <div className="stage">
        <fieldset className="stage-body fieldset">
          <legend className="stage-title">Quel rôle prends-tu ?</legend>
          <div className="role-grid role-grid-v4">
            {m.scene.choices.map((ch) => {
              const Icon = roleIcon(ch.id);
              const on = selected === ch.id;
              return (
                <button
                  key={ch.id}
                  type="button"
                  className={`role-card role-card-v4${on ? ' selected' : ''}`}
                  aria-pressed={on}
                  onClick={() => pick(ch.id)}
                >
                  <span className="role-icon" aria-hidden="true">
                    {on ? <Check size={26} strokeWidth={3} /> : <Icon size={26} />}
                  </span>
                  <strong>{ch.label}</strong>
                  {ch.description && <span className="role-desc">{ch.description}</span>}
                  {!inJourney && tried.has(ch.id) && <span className="pill pill-soft">Déjà dans ton carnet</span>}
                </button>
              );
            })}
          </div>
        </fieldset>
        <div className="action-row" ref={actionsRef}>
          {inJourney ? (
            <button type="button" className="btn btn-primary btn-lg" disabled={!choice} onClick={confirm}>
              {lastOfJourney ? (
                <>
                  <Signpost size={20} aria-hidden="true" /> Voir mon panneau
                </>
              ) : (
                <>
                  Mission suivante <ArrowRight size={20} aria-hidden="true" />
                </>
              )}
            </button>
          ) : (
            <>
              <button type="button" className="btn btn-primary" disabled={!choice} onClick={confirm}>
                Garder ce rôle
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => app.go('roles')}>
                Autre mission
              </button>
            </>
          )}
        </div>
      </div>
    </section>
  );
};
