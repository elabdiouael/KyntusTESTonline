'use client';

import * as m from 'framer-motion/m';
import { AppWindow, CircleStop, KeyboardOff, Maximize, TimerReset } from 'lucide-react';
import type { CSSProperties } from 'react';
import { SceneAnchor } from '@/components/scene/SceneAnchor';
import { KineticText } from '@/components/ui/KineticText';
import { SolidGlyph } from '@/components/ui/SolidGlyph';
import { TiltCard } from '@/components/ui/TiltCard';
import { Wordmark } from '@/components/ui/Wordmark';
import { EXAM_CONFIG, TIERS } from '@/config/exam';
import { useScrollMorph } from '@/hooks/useMorphInput';
import type { EngageResult } from '@/hooks/useExamLockdown';
import { StartForm } from './StartForm';
import { SystemCheck } from './SystemCheck';
import { useSystemStatus } from './useSystemStatus';
import styles from './Briefing.module.css';

interface BriefingProps {
  readonly initialName: string;
  readonly onStart: (candidate: string) => Promise<EngageResult>;
}

const RULES = [
  {
    icon: Maximize,
    title: 'Le test occupe tout l’écran',
    text: 'Il s’ouvre en plein écran et y reste. Si vous en sortez, les questions sont masquées jusqu’à votre retour, et le chronomètre continue de tourner.',
  },
  {
    icon: AppWindow,
    title: 'Chaque sortie est enregistrée',
    text: 'Quitter le plein écran, changer d’onglet ou d’application, recharger la page : chacun de ces gestes compte comme une violation, avec son heure et la question affichée.',
  },
  {
    icon: CircleStop,
    title: `Après ${EXAM_CONFIG.maxViolations} violations, le test s’arrête`,
    text: 'Vos réponses sont alors notées en l’état, sans retour possible.',
  },
  {
    icon: KeyboardOff,
    title: 'Certains raccourcis sont désactivés',
    text: 'Copier, coller, clic droit, actualisation et outils de développement ne répondent plus. Les essais sont comptés à part et ne sont pas des violations.',
  },
  {
    icon: TimerReset,
    title: 'Deux façons normales de finir',
    text: 'Cliquer sur « Fin de test », ou laisser le chronomètre atteindre 00:00. Dans les deux cas, la correction complète s’affiche aussitôt.',
  },
] as const;

const EASE_OUT = [0.23, 1, 0.32, 1] as const;

export function Briefing({ initialName, onStart }: BriefingProps) {
  const system = useSystemStatus();
  useScrollMorph();

  return (
    <m.main
      className={styles.page}
      initial={false}
      exit={{ opacity: 0, transition: { duration: 0.22 } }}
    >
      <section className={styles.hero}>
        <header className={styles.brand}>
          <Wordmark />
        </header>
        <m.div
          className={styles.pitch}
          initial={{ opacity: 0, transform: 'translateY(20px)' }}
          animate={{ opacity: 1, transform: 'translateY(0px)' }}
          transition={{ duration: 0.7, ease: EASE_OUT }}
        >
          <h1 className={styles.title}>
            <span>
              <KineticText text="25 questions." />
            </span>
            <span>
              <KineticText text={`${EXAM_CONFIG.durationMinutes} minutes.`} />
            </span>
            <span>
              <KineticText text="Un seul écran." />
            </span>
          </h1>
          <p className={styles.lead} data-morph="text">
            20 questions d’algorithmique Java, de plus en plus dures, puis 5 questions de frontend.
            Quatre réponses proposées, une seule est juste.
          </p>
          <StartForm
            initialName={initialName}
            fullscreenAvailable={system?.fullscreen ?? true}
            onStart={onStart}
          />
        </m.div>
        <SceneAnchor className={styles.anchor} />
      </section>

      <section className={styles.section} aria-labelledby="paliers">
        <h2 id="paliers" className={styles.sectionTitle}>
          <KineticText text="Cinq paliers de cinq questions" />
        </h2>
        <p className={styles.sectionLead} data-morph="text">
          En Java, plus le solide a de faces, plus la question est difficile. Le frontend a le sien,
          l’icosaèdre. Vous pouvez répondre dans l’ordre de votre choix et revenir en arrière.
        </p>
        <ol className={styles.stairs}>
          {TIERS.map((tier, index) => {
            const isFrontend = tier.difficulty === 'Frontend';
            const rise = { '--rise': isFrontend ? 0 : index } as CSSProperties;
            return (
              <li key={tier.difficulty} className={isFrontend ? styles.stepFrontend : styles.stepItem}>
                <TiltCard className={styles.step} style={rise} scrollMorph>
                  <SolidGlyph solid={tier.solid} size={isFrontend ? 76 : 60 + index * 18} />
                  <h3 className={styles.stepName}>{tier.difficulty}</h3>
                  <p className={styles.stepRange}>
                    Questions {tier.from} à {tier.to}
                  </p>
                  <p className={styles.stepSummary}>{tier.summary}</p>
                </TiltCard>
              </li>
            );
          })}
        </ol>
      </section>

      <section
        id="regles"
        className={`${styles.section} ${styles.lockdown}`}
        aria-labelledby="titre-regles"
      >
        <div>
          <h2 id="titre-regles" className={styles.sectionTitle}>
            <KineticText text="Ce que fait le mode verrouillé" />
          </h2>
          <ul className={styles.rules}>
            {RULES.map(({ icon: Icon, title, text }) => (
              <li key={title} className={styles.rule} data-morph="" data-morph-scroll="">
                <span className={styles.ruleIcon}>
                  <Icon size={20} aria-hidden="true" />
                </span>
                <div>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <SystemCheck system={system} />
      </section>
    </m.main>
  );
}
