import React from 'react';
import { ArrowRight } from 'lucide-react';
import type { AppApi } from '../appApi';
import { HeroLandscape } from '../components/Illustrations';
import { useI18n } from '../i18n';

/**
 * Accueil v0.4 (V4-27) : une accroche et une seule action, « Créer mon personnage ».
 * En mode stand, le même écran sert d'écran d'appel et revient après chaque visiteur.
 */
export const HomeScreen: React.FC<{ app: AppApi }> = ({ app }) => {
  const { lang, setLang, t } = useI18n();
  const started = !app.isStand && !app.isDemo && app.journey.done > 0;
  const start = () => {
    if (app.isStand) {
      // Chaque visiteur repart d'un carnet vide ; la langue choisie sur cet écran est conservée.
      app.standReset();
      setLang(lang);
    }
    app.go('character');
  };
  return (
    <div className={`home home-v4${app.isStand ? ' attract' : ''}`}>
      <section className="hero">
        <div className="hero-copy">
          <h1 className="hero-title hero-title-v4">{t('home.v4.title')}</h1>
          <p className="hero-lead">{t('home.v4.lead')}</p>
          <div className="action-row">
            {started ? (
              <button type="button" className="btn btn-primary btn-lg" onClick={() => app.go('hub')}>
                {t('home.v4.resume')} <ArrowRight size={20} aria-hidden="true" />
              </button>
            ) : (
              <button type="button" className={`btn btn-primary btn-lg${app.isStand ? ' attract-cta' : ''}`} onClick={start}>
                {t('home.v4.cta')} <ArrowRight size={20} aria-hidden="true" />
              </button>
            )}
          </div>
          {!app.isStand && <p className="hero-meta">{t('home.meta')}</p>}
        </div>
        <div className="hero-art">
          <HeroLandscape />
        </div>
      </section>
    </div>
  );
};
