import React, { useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Bridge,
  ChartLine,
  Cog,
  FlaskConical,
  Hand,
  HandHeart,
  Heart,
  House,
  MapPin,
  Monitor,
  QrCode as QrIcon,
  RotateCcw,
  X,
  Zap,
} from "lucide-react";
import type { AppApi } from "../appApi";
import { AvatarIcon } from "../components/Avatars";
import { ConfirmButton, FrenchOnlyNote } from "../components/Chrome";
import { SchoolChip, schoolVars } from "../components/Signpost";
import {
  DESTINATIONS,
  PANEL_TEXT as T,
  standInvitation,
  startLine,
} from "../data/destinations";
import { PROGRAMMES } from "../domain/data";
import { findRole, JOURNEY_LENGTH, ROLE_PROGRAMME } from "../domain/journey";
import { signpostOf, type Arrow } from "../domain/signpost";
import { programmeName, schoolCode, cardShort } from "../i18n/labels";
import { StaffTable } from "./Panel";

/** Pictogrammes des dix Bachelors (annexe C). */
export const PROGRAMME_ICONS: Record<string, React.ElementType> = {
  ba_heia_archi: House,
  ba_heia_chimie: FlaskConical,
  ba_heia_gc: Bridge,
  ba_heia_ge: Zap,
  ba_heia_gm: Cog,
  ba_heia_isc: Monitor,
  ba_heg_ee: ChartLine,
  ba_heds_si: Heart,
  ba_heds_osteo: Hand,
  ba_hets_ts: HandHeart,
};

/** Espace insécable avant « ? », « ! » et « : », comme en typographie suisse romande. */
export const nbsp = (s: string) => s.replace(/ ([?!:;])/g, '\u202f$1');

/** Texte de la raison sous une flèche : « Parce que tu as choisi : [rôle] (mission N) ». */
export function reasonText(a: Arrow): string | null {
  const r = a.reason;
  if (!r) return null;
  if (r.kind === "card") return `${T.becauseCard} ${cardShort(r.id, "fr")}`;
  const role = r.missionId ? findRole(r.missionId, r.id) : undefined;
  if (!role) return null;
  // Raison directe si le rôle vise cette formation ; sinon le rôle le plus proche, dit comme tel.
  const direct = ROLE_PROGRAMME[r.id] === a.programmeId;
  return `${direct ? T.because : T.becauseNear} ${role.activityLabel}${r.missionNo ? `\u00a0(mission\u00a0${r.missionNo})` : ""}`;
}

/** Mon panneau (écran 3) : trois flèches, une raison chacune, une carte par destination, deux actions. */
export const MyPanelScreen: React.FC<{ app: AppApi }> = ({ app }) => {
  const { panel, notebook, journey } = app;
  const sign = useMemo(
    () => signpostOf(panel, notebook.feedbacks, journey.missionIds),
    [panel, notebook.feedbacks, journey.missionIds],
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const p = notebook.profile;
  const left = JOURNEY_LENGTH - journey.done;

  const select = (id: string) => {
    setSelectedId(id);
    if (window.matchMedia("(max-width: 820px)").matches) {
      const reduce = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      requestAnimationFrame(() =>
        cardRef.current?.scrollIntoView({
          behavior: reduce ? "auto" : "smooth",
          block: "start",
        }),
      );
    }
  };

  const actions = (
    <div className="action-row panel4-actions">
      {sign.arrows.length > 0 && (
        <button
          type="button"
          className="btn btn-primary btn-lg"
          onClick={() => app.go("share")}
        >
          <QrIcon size={20} aria-hidden="true" /> {T.take}
        </button>
      )}
      {app.isStand ? (
        <button
          type="button"
          className="btn btn-secondary btn-lg"
          onClick={app.standReset}
        >
          <X size={20} aria-hidden="true" /> {T.finish}
        </button>
      ) : (
        <ConfirmButton
          className="btn btn-secondary btn-lg"
          label={
            <>
              <RotateCcw size={20} aria-hidden="true" /> {T.replay}
            </>
          }
          warning={T.replayWarning}
          confirmLabel={T.replayConfirm}
          onConfirm={app.replayJourney}
        />
      )}
    </div>
  );

  const continueLink =
    journey.nextId && !app.isDemo ? (
      <p className="panel4-continue">
        <button
          type="button"
          className="btn-link"
          onClick={() => app.go("hub")}
        >
          {T.continueMissions(left)} <ArrowRight size={16} aria-hidden="true" />
        </button>
      </p>
    ) : null;

  const head = (
    <header className="page-head panel4-head">
      <h1 className="page-title">{T.title}</h1>
      {sign.arrows.length > 0 && <p className="page-lead">{nbsp(T.hint)}</p>}
    </header>
  );

  if (!sign.arrows.length) {
    return (
      <section className="page panel4-page" lang="fr">
        <FrenchOnlyNote k="note.frenchOnly.missions" />
        {head}
        <div className="panel4-empty">
          <span className="panel4-empty-player" aria-hidden="true">
            <AvatarIcon
              avatarId={p.avatarId}
              color={p.color}
              size={64}
              decorative
            />
          </span>
          <p>{T.empty}</p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => app.go("roles")}
          >
            {T.emptyRoles} <ArrowRight size={18} aria-hidden="true" />
          </button>
        </div>
        {continueLink}
        {actions}
        {app.isStaff && <StaffTable app={app} />}
      </section>
    );
  }

  const selected =
    sign.arrows.find((a) => a.programmeId === selectedId) ?? sign.arrows[0];
  const sid = selected.programmeId;
  const d = DESTINATIONS[sid];
  const school = schoolCode(PROGRAMMES[sid].school, "fr");

  return (
    <section className="page panel4-page" lang="fr">
      <FrenchOnlyNote k="note.frenchOnly.missions" />
      {head}

      <div className="panel4-layout">
        <div className="panel4-sign">
          <span className="panel4-pole" aria-hidden="true" />
          <ul className="panel4-arrows" aria-label="Tes destinations">
            {sign.arrows.map((a, i) => {
              const Icon = PROGRAMME_ICONS[a.programmeId];
              const reason = reasonText(a);
              const on = a.programmeId === sid;
              return (
                <li
                  key={a.programmeId}
                  className="panel4-item"
                  style={{ ...schoolVars(a.programmeId), ["--i" as string]: i }}
                >
                  <button
                    type="button"
                    className={`arrow4${a.aside ? " arrow4-aside" : ""}${on ? " selected" : ""}`}
                    aria-pressed={on}
                    onClick={() => select(a.programmeId)}
                  >
                    <span className="arrow4-face">
                      <span className="arrow4-icon" aria-hidden="true">
                        <Icon size={24} />
                      </span>
                      <span className="arrow4-text">
                        {a.aside && (
                          <span className="arrow4-kicker">
                            {T.asideKicker} {T.asideNote.toLowerCase()}
                          </span>
                        )}
                        <strong className="arrow4-name">
                          {programmeName(a.programmeId, "fr")} ·{" "}
                          <span className="nowrap">{schoolCode(PROGRAMMES[a.programmeId].school, "fr")}</span>
                        </strong>
                        {reason && <span className="arrow4-why">{nbsp(reason)}</span>}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          <span className="panel4-foot" aria-hidden="true">
            <AvatarIcon
              avatarId={p.avatarId}
              color={p.color}
              size={52}
              decorative
            />
          </span>
        </div>

        <div
          className="dest-card"
          ref={cardRef}
          style={schoolVars(sid)}
          aria-live="polite"
        >
          <div className="dest-head">
            <SchoolChip programmeId={sid} />
            <h2 className="dest-title">{d.simple}</h2>
            <p className="dest-official">{programmeName(sid, "fr")}</p>
          </div>
          <div className="dest-block">
            <h3 className="h-mini">{T.doing}</h3>
            <p>{nbsp(d.doing)}</p>
          </div>
          <div className="dest-block">
            <h3 className="h-mini">{T.ask}</h3>
            <p className="dest-question">{`«\u00a0${nbsp(d.question)}\u00a0»`}</p>
          </div>
          <p className="dest-start">{nbsp(startLine(p.situation, p.schoolYear))}</p>
          <p className="dest-invite">
            <MapPin size={20} aria-hidden="true" />
            <strong>{standInvitation(school)}</strong>
          </p>
          <button
            type="button"
            className="btn-link dest-more"
            onClick={() => app.openSheet(sid, "panel")}
          >
            {T.more} <ArrowRight size={16} aria-hidden="true" />
          </button>
        </div>
      </div>

      {continueLink}
      {actions}
      <p className="disclaimer-text">{T.note}</p>
      {app.isStaff && <StaffTable app={app} />}
    </section>
  );
};
