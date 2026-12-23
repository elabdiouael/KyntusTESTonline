import { CircleCheck, CircleDashed, TriangleAlert } from 'lucide-react';
import { TiltCard } from '@/components/ui/TiltCard';
import type { SystemStatus } from './useSystemStatus';
import styles from './Briefing.module.css';

type Status = 'pending' | 'ok' | 'limited';

interface CheckItem {
  readonly name: string;
  readonly status: Status;
  readonly detail: string;
}

function describe(system: SystemStatus | null): readonly CheckItem[] {
  if (!system) {
    return ['Plein écran', 'Touche Échap', 'Taille de l’écran'].map((name) => ({
      name,
      status: 'pending',
      detail: 'Vérification en cours',
    }));
  }
  return [
    {
      name: 'Plein écran',
      status: system.fullscreen ? 'ok' : 'limited',
      detail: system.fullscreen
        ? 'Disponible. Le test l’activera au démarrage.'
        : 'Indisponible sur ce navigateur. Le test se déroulera dans la fenêtre, et les changements d’onglet restent enregistrés.',
    },
    {
      name: 'Touche Échap',
      status: !system.fullscreen || system.keyboardLock ? 'ok' : 'limited',
      detail: !system.fullscreen
        ? 'Sans effet ici, puisque le test ne passe pas en plein écran.'
        : system.keyboardLock
          ? 'Elle sera neutralisée. Si le navigateur demande l’autorisation, acceptez-la.'
          : 'Ce navigateur ne permet pas de la neutraliser : n’y touchez pas, elle ferait quitter le plein écran.',
    },
    {
      name: 'Taille de l’écran',
      status: system.wideScreen ? 'ok' : 'limited',
      detail: system.wideScreen
        ? 'Le code et les réponses tiennent côte à côte.'
        : 'Le test fonctionne, mais un ordinateur est plus confortable pour lire le code.',
    },
  ];
}

const ICONS = { pending: CircleDashed, ok: CircleCheck, limited: TriangleAlert } as const;
const STATUS_TEXT = { pending: 'en cours', ok: 'prêt', limited: 'limité' } as const;

export function SystemCheck({ system }: { readonly system: SystemStatus | null }) {
  return (
    <TiltCard as="aside" className={styles.check} maxDegrees={2.5} aria-labelledby="verification">
      <h3 id="verification">Votre poste</h3>
      <ul className={styles.checkList}>
        {describe(system).map((item) => {
          const Icon = ICONS[item.status];
          return (
            <li key={item.name} className={styles.checkItem} data-morph="" data-morph-scroll="" data-status={item.status}>
              <Icon size={20} aria-hidden="true" />
              <div>
                <strong>
                  {item.name}
                  <span className="visually-hidden"> ({STATUS_TEXT[item.status]})</span>
                </strong>
                <span>{item.detail}</span>
              </div>
            </li>
          );
        })}
      </ul>
      <p className={styles.privacy} data-morph="text">
        Pendant le test, votre nom, vos réponses et le journal des sorties sont transmis au
        recruteur, qui peut les consulter ensuite.
      </p>
    </TiltCard>
  );
}
