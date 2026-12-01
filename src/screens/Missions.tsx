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
import { MicroActivityWidget } from '../components/MicroActivityWidget';
import { MISSION_ACCENTS, MissionScene } from '../components/Illustrations';
import { FEEDBACK_OPTIONS, FEEDBACK_QUESTION } from '../data/ui';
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

/* ---------- Le sentier des missions ---------- */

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
        <h1 className="page-title">{finished ? 'Ton panneau est prêt' : j.done === 0 ? 'Ton sentier' : `Encore ${JOURNEY_LENGTH - j.done} mission${JOURNEY_LENGTH - j.done > 1 ? 's' : ''}`}</h1>
      </header>

      <ol className="trail" aria-label={`${j.done} mission${j.done > 1 ? 's' : ''} terminée${j.done > 1 ? 's' : ''} sur ${JOURNEY_LENGTH}`}>
        {steps.map((id, i) => {
          const m = id ? findMission(id) : null;
          const done = !!id && !!lastFeedback(app.notebook.feedbacks, id);
          const here = id !== null && id === j.nextId;
          const accent = m ? MISSION_ACCENTS[m.illustrationId].accent : undefined;
          return (
            <li key={i} className={`trail-step ${done ? 'done' : ''} ${here ? 'here' : ''} ${m ? '' : 'hidden-step'}`} style={accent ? { ['--m-accent' as string]: accent } : undefined}>
              <span className="trail-dot" aria-hidden="true">
                {done ? <Check size={18} strokeWidth={3} /> : i + 1}
              </span>
              <span className="trail-label">
                <small>Mission {i + 1}</small>
                <strong>{m ? m.title : 'À découvrir'}</strong>
              </span>
              {here && (
                <span className="trail-player" aria-hidden="true">
                  <AvatarIcon avatarId={p.avatarId} color={p.color} size={44} decorative />
                </span>
              )}
            </li>
          );
        })}
        {finished && (
          <li className="trail-step trail-end here">
            <span className="trail-dot" aria-hidden="true">
              <Signpost size={18} />
            </span>
            <span className="trail-label">
              <strong>Ton panneau</strong>
            </span>
            <span className="trail-player" aria-hidden="true">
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

/* ---------- Une mission, trois temps ---------- */

const TEMPS = ['Choisis ton rôle', 'À toi de jouer', 'Pour de vrai ?'];

export const MissionPlay: React.FC<{ app: AppApi }> = ({ app }) => {
  const m = app.currentMission;
  const inJourney = app.missionMode === 'journey';
  const accent = MISSION_ACCENTS[m.illustrationId].accent;
  const temps = app.missionStep === 'role' ? 0 : app.missionStep === 'activity' ? 1 : 2;
  const position = app.journey.missionIds.indexOf(m.id);
  const stageRef = React.useRef<HTMLDivElement>(null);
  const firstRender = React.useRef(true);
  React.useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const el = stageRef.current;
    if (el && el.getBoundingClientRect().top < 0) {
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    }
  }, [app.missionStep, app.activeChoice?.id]);
  // Après la réponse : sur le sentier, la mission suivante ; hors sentier, retour à la liste.
  const lastOfJourney = inJourney && app.journey.done >= JOURNEY_LENGTH;

  return (
    <section className="page mission-page v4" lang="fr" style={{ ['--m-accent' as string]: accent }}>
      <FrenchOnlyNote k="note.frenchOnly.missions" />
      <button type="button" className="back-link" onClick={() => app.go(inJourney ? 'hub' : 'roles')}>
        <ArrowLeft size={18} aria-hidden="true" /> {inJourney ? 'Le sentier' : 'Tous les rôles'}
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

      <div className="stage" ref={stageRef}>
        <ol className="stage-steps" aria-label={`Étape ${temps + 1} sur 3 : ${TEMPS[temps]}`}>
          {TEMPS.map((label, i) => (
            <li key={label} className={i < temps ? 'done' : i === temps ? 'current' : ''}>
              <span className="ss-dot">{i < temps ? <Check size={12} strokeWidth={3} /> : i + 1}</span>
              <span className="ss-label">{label}</span>
            </li>
          ))}
        </ol>

        {app.missionStep === 'role' && (
          <div className="stage-body">
            <h2 className="stage-title">Choisis ton rôle</h2>
            <div className="role-grid role-grid-v4">
              {m.scene.choices.map((ch) => {
                const Icon = roleIcon(ch.id);
                return (
                  <button key={ch.id} type="button" className="role-card role-card-v4" onClick={() => app.pickRole(ch)}>
                    <span className="role-icon" aria-hidden="true">
                      <Icon size={26} />
                    </span>
                    <strong>{ch.label}</strong>
                    {ch.description && !isJourneyMission(m.id) && <span className="role-desc">{ch.description}</span>}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {app.missionStep === 'activity' && app.activeChoice && (
          <div className="stage-body">
            <div className="role-banner">
              <span>
                Ton rôle : <strong>{app.activeChoice.label}</strong>
              </span>
              <button type="button" className="btn-link" onClick={app.backToRoles}>
                Changer de rôle
              </button>
            </div>
            <MicroActivityWidget key={app.activeChoice.id} activity={app.activeChoice.microActivity} onComplete={app.completeActivity} />
          </div>
        )}

        {app.missionStep === 'debrief' && app.activeChoice && app.consequenceText && (
          <div className="stage-body">
            <div className="consequence-card">
              <p className="consequence-text">{app.consequenceText}</p>
            </div>
            <fieldset className="fieldset feedback-set">
              <legend className="stage-title">{FEEDBACK_QUESTION}</legend>
              <div className="feedback-grid feedback-grid-v4">
                {FEEDBACK_OPTIONS.map((fb) => {
                  const on = app.feedbackGiven === fb.id;
                  return (
                    <button
                      key={fb.id}
                      type="button"
                      className={`feedback-btn ${on ? 'selected' : ''}`}
                      aria-pressed={on}
                      onClick={() => app.giveFeedback(fb.id)}
                    >
                      <strong>{fb.label}</strong>
                    </button>
                  );
                })}
              </div>
            </fieldset>
            <div className="action-row">
              {inJourney ? (
                lastOfJourney ? (
                  <button type="button" className="btn btn-primary btn-lg" disabled={!app.feedbackGiven} onClick={() => app.go('panel')}>
                    <Signpost size={20} aria-hidden="true" /> Voir mon panneau
                  </button>
                ) : (
                  <button type="button" className="btn btn-primary btn-lg" disabled={!app.feedbackGiven} onClick={() => app.go('hub')}>
                    Mission suivante <ArrowRight size={20} aria-hidden="true" />
                  </button>
                )
              ) : (
                <>
                  <button type="button" className="btn btn-primary" disabled={!app.feedbackGiven} onClick={app.backToRoles}>
                    Essayer un autre rôle
                  </button>
                  <button type="button" className="btn btn-ghost" disabled={!app.feedbackGiven} onClick={() => app.go('roles')}>
                    Autre mission
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
