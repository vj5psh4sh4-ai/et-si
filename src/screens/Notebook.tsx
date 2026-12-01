import React, { useMemo, useState } from 'react';
import { ArrowRight, Copy, Pencil, Printer, Signpost, Trash2, X } from 'lucide-react';
import type { AppApi } from '../appApi';
import { AvatarIcon } from '../components/Avatars';
import { ConfirmButton, FrenchOnlyNote } from '../components/Chrome';
import { SchoolChip, schoolVars } from '../components/Signpost';
import { DESTINATIONS, NOTEBOOK_TEXT as N, PANEL_TEXT } from '../data/destinations';
import { FEEDBACK_SHORT } from '../data/ui';
import { cfcByKey } from '../domain/cfc';
import { PROGRAMMES } from '../domain/data';
import { JOURNEY_LENGTH, findMission, lastFeedback } from '../domain/journey';
import { ITEM_IDS } from '../domain/profile';
import { signpostOf } from '../domain/signpost';
import { colon, translate, useI18n, type Key } from '../i18n';
import { LANGS } from '../i18n/lang';
import { cardShort, programmeName, schoolCode } from '../i18n/labels';
import { situationLabel } from '../ui/helpers';
import { PROGRAMME_ICONS, nbsp, reasonText } from './MyPanel';

const NEXT_KEYS: Key[] = ['nb.next.1', 'nb.next.2', 'nb.next.3', 'nb.next.4'];

/**
 * Carnet v0.4 (V4-31) : il se remplit seul pendant le parcours. Personnage, point de départ,
 * les quatre missions avec le rôle joué et la réponse, puis le panneau (recalculé à chaque ouverture).
 * En mode stand, rien n'est enregistré : le carnet rappelle ce que « Emporter » permet de garder.
 */
export const NotebookScreen: React.FC<{ app: AppApi }> = ({ app }) => {
  const { lang, t } = useI18n();
  const { notebook, panel, situation, journey } = app;
  const { profile, feedbacks, questionsToCheck, nextAction } = notebook;
  const [newQuestion, setNewQuestion] = useState('');
  const [copyStatus, setCopyStatus] = useState('');

  const sign = useMemo(() => signpostOf(panel, feedbacks, journey.missionIds), [panel, feedbacks, journey.missionIds]);

  // Les quatre étapes du sentier : missions connues, puis « À découvrir » tant que l'ouverture n'est pas finie.
  const steps = Array.from({ length: JOURNEY_LENGTH }, (_, i) => {
    const id = journey.missionIds[i] ?? null;
    const mission = id ? findMission(id) : undefined;
    const fb = id ? lastFeedback(feedbacks, id) : undefined;
    return { no: i + 1, id, mission, fb };
  });
  const shownKeys = new Set(steps.filter((s) => s.fb).map((s) => `${s.fb!.missionId}-${s.fb!.choiceId}`));
  const others = feedbacks.filter((f) => !shownKeys.has(`${f.missionId}-${f.choiceId}`));

  const likedCards = ITEM_IDS.filter((id) => notebook.answers[id] === 2);
  const answered = Object.keys(notebook.answers).length;
  const saved = notebook.savedProgrammeIds.filter((id) => PROGRAMMES[id]);
  const savedCfc = notebook.savedCfc.map((k) => cfcByKey(k)).filter((e) => !!e);

  // La prochaine action est enregistrée en toutes lettres : on la reconnaît dans les trois langues.
  const plain = (s: string) => s.replace(/\u00a0/g, ' ');
  const nextIndex = NEXT_KEYS.findIndex((k) => LANGS.some((l) => plain(translate(l, k)) === plain(nextAction)));
  const nextLabel = nextIndex >= 0 ? t(NEXT_KEYS[nextIndex]) : nextAction || t('nb.next.none');

  const official = (id: string) => `${programmeName(id, lang)}, ${schoolCode(PROGRAMMES[id].school, lang)}`;

  const buildSummary = () => {
    const block = (title: string, items: string[]) => (items.length ? ['', `${title}${colon(lang).trimEnd()}`, ...items.map((i) => `- ${i}`)] : []);
    const missionLines = steps
      .filter((s) => s.mission)
      .map((s) => `${N.missionNo(s.no)}, ${s.mission!.title}${colon('fr')}${s.fb ? `${s.fb.activityLabel}${s.fb.feedback !== 'oui' ? ` (${FEEDBACK_SHORT[s.fb.feedback]})` : ''}` : N.toPlay}`);
    const panelLines = sign.arrows.map((a) => {
      const reason = reasonText(a);
      return `${a.aside ? `${PANEL_TEXT.asideKicker} ` : ''}${DESTINATIONS[a.programmeId].simple} (${official(a.programmeId)})${reason ? `. ${reason}` : ''}`;
    });
    return [
      t('nb.summary.title'),
      `${t('nb.summary.name')}${colon(lang)}${profile.nickname.trim() || t('nb.summary.anonymous')}`,
      `${t('nb.summary.start')}${colon(lang)}${situationLabel(situation, lang, t)}`,
      ...block(N.missions, missionLines),
      ...block(t('nb.panel.title'), panelLines),
      ...block(t('nb.saved.title'), saved.map(official)),
      ...block(t('nb.cfc.title'), savedCfc.map((e) => e.label)),
      ...block(t('nb.questions.title'), questionsToCheck),
      '',
      `${t('nb.next.title')}${colon(lang)}${nextLabel}`,
      '',
      t('nb.summary.disclaimer'),
    ].join('\n');
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(buildSummary());
      setCopyStatus(t('nb.copied'));
    } catch {
      setCopyStatus(t('nb.copy.error'));
    }
    window.setTimeout(() => setCopyStatus(''), 4000);
  };

  const addQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    const q = newQuestion.trim();
    if (!q) return;
    app.addQuestions([q]);
    setNewQuestion('');
  };

  const removeQuestion = (idx: number) =>
    app.updateNotebook((prev) => ({ ...prev, questionsToCheck: prev.questionsToCheck.filter((_, i) => i !== idx) }));

  return (
    <section className="page notebook">
      <FrenchOnlyNote k="note.frenchOnly.missions" />
      <header className="nb-head" style={{ ['--player' as string]: profile.color }}>
        <AvatarIcon avatarId={profile.avatarId} color={profile.color} size={72} />
        <div className="nb-head-text">
          <p className="eyebrow">{t('nb.eyebrow')}</p>
          <h1 className="page-title">{profile.nickname || t('nb.title.default')}</h1>
          <p className="nb-meta">
            <span>{situationLabel(situation, lang, t)}</span>
            {answered > 0 && <span>{t('nb.answers.count', { n: answered, total: ITEM_IDS.length })}</span>}
          </p>
        </div>
        {!app.isDemo && (
          <button type="button" className="btn btn-ghost btn-small no-print" onClick={() => app.go('character')} lang="fr">
            <Pencil size={16} aria-hidden="true" /> {N.edit}
          </button>
        )}
      </header>

      <p className={`nb-auto${app.isStand ? ' nb-stand' : ''}`} lang="fr">
        {app.isStand ? N.stand : N.auto}
      </p>

      <div className="nb-grid">
        <div className="nb-col">
          <section className="nb-section" lang="fr">
            <h2>
              {N.missions} <span className="count">{journey.done}/{JOURNEY_LENGTH}</span>
            </h2>
            <ol className="nb-list nb-missions">
              {steps.map((s) => (
                <li key={s.no} className={s.fb ? 'done' : ''}>
                  <span className="nb-mno" aria-hidden="true">{s.no}</span>
                  <div>
                    <span className="muted small">
                      {N.missionNo(s.no)} · {s.mission ? s.mission.title : N.toDiscover}
                    </span>
                    <strong>{s.fb ? s.fb.activityLabel : s.mission ? N.toPlay : N.toDiscover}</strong>
                  </div>
                  {s.fb && s.fb.feedback !== 'oui' && <span className={`fb-pill fb-${s.fb.feedback}`}>{FEEDBACK_SHORT[s.fb.feedback]}</span>}
                </li>
              ))}
            </ol>
            {journey.nextId && !app.isDemo && (
              <button type="button" className="btn btn-primary btn-small no-print" onClick={() => app.go('hub')}>
                {N.continue} <ArrowRight size={16} aria-hidden="true" />
              </button>
            )}
            {others.length > 0 && (
              <>
                <span className="h-mini">{N.others}</span>
                <ul className="nb-list">
                  {others.map((fb) => (
                    <li key={`${fb.missionId}-${fb.choiceId}`}>
                      <div>
                        <strong>{fb.activityLabel}</strong>
                        <span className="muted small">{fb.missionTitle}</span>
                      </div>
                      {fb.feedback !== 'oui' && <span className={`fb-pill fb-${fb.feedback}`}>{FEEDBACK_SHORT[fb.feedback]}</span>}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>

          <section className="nb-section">
            <h2>{t('nb.panel.title')}</h2>
            {sign.arrows.length === 0 ? (
              <p className="muted" lang="fr">
                {journey.done > 0 ? PANEL_TEXT.empty : N.panelEmpty}
              </p>
            ) : (
              <>
                <ul className="nb-list nb-blades">
                  {sign.arrows.map((a) => {
                    const Icon = PROGRAMME_ICONS[a.programmeId];
                    const reason = reasonText(a);
                    return (
                      <li key={a.programmeId} className="nb-track" style={schoolVars(a.programmeId)}>
                        <button type="button" className="nb-open" onClick={() => app.openSheet(a.programmeId, 'notebook')}>
                          <Icon size={22} aria-hidden="true" className="nb-picto" />
                          <span className="nb-open-text">
                            {a.aside && (
                              <span className="h-mini" lang="fr">
                                {PANEL_TEXT.asideKicker} {PANEL_TEXT.asideNote.toLowerCase()}
                              </span>
                            )}
                            <strong lang="fr">{DESTINATIONS[a.programmeId].simple}</strong>
                            <span className="muted small">{official(a.programmeId)}</span>
                            {reason && (
                              <span className="small nb-reason" lang="fr">
                                {nbsp(reason)}
                              </span>
                            )}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
                <p className="small muted">{t('nb.panel.recomputed')}</p>
                <button type="button" className="btn btn-secondary btn-small no-print" onClick={() => app.go('panel')}>
                  <Signpost size={16} aria-hidden="true" /> {t('nb.panel.open')}
                </button>
              </>
            )}
          </section>

          {saved.length > 0 && (
            <section className="nb-section">
              <h2>
                {t('nb.saved.title')} <span className="count">{saved.length}</span>
              </h2>
              <ul className="nb-list">
                {saved.map((id) => (
                  <li key={id} className="nb-track" style={schoolVars(id)}>
                    <button type="button" className="nb-open" onClick={() => app.openSheet(id, 'notebook')}>
                      <span className="nb-open-text">
                        <strong>{programmeName(id, lang)}</strong>
                      </span>
                      <SchoolChip programmeId={id} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn no-print"
                      aria-label={`${t('sheet.unsave')}${colon(lang)}${programmeName(id, lang)}`}
                      onClick={() => app.toggleSaveProgramme(id)}
                    >
                      <X size={16} aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {savedCfc.length > 0 && (
            <section className="nb-section">
              <h2>
                {t('nb.cfc.title')} <span className="count">{savedCfc.length}</span>
              </h2>
              <ul className="nb-list" lang="fr">
                {savedCfc.map((e) => (
                  <li key={e.key}>
                    <button
                      type="button"
                      className="nb-open"
                      onClick={() => {
                        app.setCfcKey(e.key);
                        app.go('cfc');
                      }}
                    >
                      <span className="nb-open-text">
                        <strong>{e.label}</strong>
                      </span>
                      <ArrowRight size={16} aria-hidden="true" />
                    </button>
                    <button type="button" className="icon-btn no-print" aria-label={`${t('sheet.unsave')}${colon(lang)}${e.label}`} onClick={() => app.toggleSaveCfc(e.key)}>
                      <X size={16} aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <div className="nb-col">
          {likedCards.length > 0 && (
            <section className="nb-section">
              <h2 lang="fr">{N.cards}</h2>
              <ul className="like-chips">
                {likedCards.map((id) => (
                  <li key={id}>{cardShort(id, lang)}</li>
                ))}
              </ul>
            </section>
          )}

          <section className="nb-section">
            <h2>{t('nb.questions.title')}</h2>
            <ul className="nb-list q-list">
              {questionsToCheck.map((q, i) => (
                <li key={`${i}-${q}`}>
                  <span>{q}</span>
                  <button type="button" className="icon-btn no-print" aria-label={`${t('nb.questions.remove')}${colon(lang)}${q}`} onClick={() => removeQuestion(i)}>
                    <X size={16} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
            <form onSubmit={addQuestion} className="inline-form no-print">
              <input
                type="text"
                value={newQuestion}
                maxLength={200}
                onChange={(e) => setNewQuestion(e.target.value)}
                placeholder={t('nb.questions.placeholder')}
                aria-label={t('nb.questions.add')}
              />
              <button type="submit" className="btn btn-secondary">
                {t('nb.questions.add')}
              </button>
            </form>
          </section>

          <section className="nb-section">
            <h2>{t('nb.next.title')}</h2>
            <div className="action-options no-print" role="group" aria-label={t('nb.next.title')}>
              {NEXT_KEYS.map((k, i) => {
                const on = nextIndex === i;
                return (
                  <button
                    key={k}
                    type="button"
                    className={`choice-btn ${on ? 'selected' : ''}`}
                    aria-pressed={on}
                    onClick={() => app.updateNotebook((prev) => ({ ...prev, nextAction: on ? '' : t(k) }))}
                  >
                    <span className="radio-dot" aria-hidden="true" />
                    {t(k)}
                  </button>
                );
              })}
            </div>
            <p className="print-only">{nextLabel}</p>
          </section>
        </div>
      </div>

      <div className="nb-actions no-print">
        <div className="action-row">
          {panel.status === 'ready' && (
            <button type="button" className="btn btn-primary" onClick={() => app.go('share')}>
              {t('panel.take')}
            </button>
          )}
          <button type="button" className="btn btn-secondary" onClick={copy}>
            <Copy size={18} aria-hidden="true" /> {t('nb.copy')}
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => window.print()}>
            <Printer size={18} aria-hidden="true" /> {t('nb.print')}
          </button>
        </div>
        {!app.isDemo && !app.isStand && (
          <div className="action-row">
            <ConfirmButton label={t('nb.restart')} warning={t('nb.restart.warning')} confirmLabel={t('nb.restart.confirm')} onConfirm={app.restartExploration} />
            <ConfirmButton
              label={
                <>
                  <Trash2 size={16} aria-hidden="true" /> {t('nb.delete')}
                </>
              }
              className="btn btn-ghost btn-danger-text"
              warning={t('nb.delete.warning')}
              confirmLabel={t('nb.delete.confirm')}
              onConfirm={app.deleteLocalData}
            />
          </div>
        )}
        <p className="status-msg" role="status">
          {copyStatus}
        </p>
        <p className="disclaimer-text">{t('nb.summary.disclaimer')}</p>
      </div>
    </section>
  );
};
