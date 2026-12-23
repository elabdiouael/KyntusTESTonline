# Kyntus, test technique en ligne

Application Next.js qui fait passer un test technique en plein écran verrouillé : 20 questions d'algorithmique Java, 5 questions frontend, 35 minutes, correction complète à la fin. Le recruteur retrouve chaque test dans `/admin`.

## Démarrer

Il faut Node.js 20.9 ou plus récent.

```bash
npm install
```

```bash
npm run dev
```

L'application s'ouvre sur <http://localhost:3000>.

| Commande | Rôle |
| --- | --- |
| `npm run dev` | Serveur de développement |
| `npm run build` | Compilation de production |
| `npm run start` | Sert la version compilée |
| `npm run typecheck` | Vérifie les types TypeScript |

Au survol, les surfaces se taillent en facettes. Tout part d'une variable CSS, `--on` (0 au repos, 1 au survol), posée par l'attribut `data-morph`. Au doigt, le contact et le passage au centre de l'écran la remplacent (`src/hooks/useMorphInput.ts`).

Le plein écran et le verrouillage du clavier exigent une page servie en HTTPS (ou `localhost`).

## Espace recruteur

`/admin` liste les candidats avec leur score, leur durée et leurs violations, puis montre chaque réponse. L'identifiant est `admin` ; le mot de passe initial n'est pas dans le dépôt, seule son empreinte y est. Pour en choisir un autre, définissez `ADMIN_PASSWORD` (et `ADMIN_USERNAME` si besoin) dans Vercel, puis redéployez.

Les tests sont enregistrés dans PostgreSQL. Sur Vercel, reliez une base Neon ou Prisma Postgres au projet : elle fournit `DATABASE_URL`, et les tables se créent seules dans le schéma `kyntus`, à l'écart de celles d'un autre projet. En local, sans cette variable, tout va dans `.data/store.json`.

Le navigateur du candidat envoie l'avancement pendant le test, puis le résultat final. Un test terminé ne peut plus être modifié. La note est calculée par le serveur à partir des réponses.

Si un test n'a pas pu être transmis, « Ajouter un résultat » permet de recopier le score par palier. Ces lignes portent la mention « Résultat saisi à la main ».

## Régler le test

Tout est dans `src/config/exam.ts` : durée, nombre de violations avant l'arrêt automatique, seuils de couleur du chronomètre, nom de la marque.

Les questions sont dans `src/data/questions.ts`. Chacune porte son énoncé, son code éventuel, ses quatre choix, l'indice de la bonne réponse (`correctIndex`, à partir de 0) et son explication. Dans les textes, les accents graves encadrent le code : `` `poll()` ``.

## Structure

```
src/
├── app/            page, mise en page, jetons de design (globals.css), icône
├── config/         réglages du test et des cinq paliers
├── data/           les 25 questions, les solides en 2D
├── types/          types partagés
├── hooks/
│   ├── useExamLockdown.ts   plein écran, surveillance, blocages, libération
│   ├── useExamSession.ts    réponses, chronomètre, sauvegarde, reprise
│   └── …                    compte à rebours, inclinaison 3D, bouton magnétique
├── lib/            API plein écran, coloration syntaxique, score, stockage
│   └── server/     base de données, connexion du recruteur
├── styles/         surfaces de verre partagées
└── components/
    ├── ExamApp.tsx enchaîne briefing, test et résultats
    ├── scene/      la scène Three.js, unique et persistante
    ├── briefing/   accueil, formulaire, vérification du poste
    ├── arena/      le test
    ├── admin/      espace recruteur
    ├── results/    résultats, rapport d'intégrité, correction
    └── ui/         bouton, fenêtre, bloc de code, etc.
```

La scène 3D montre 25 cristaux, un par question. Chaque palier a son solide de Platon. Sans WebGL, l'application reste complète et affiche les solides en 2D.

## Le mode verrouillé

Une **violation** est comptée quand le candidat quitte le plein écran, change d'onglet ou de fenêtre, ou recharge la page. Les questions sont alors retirées de l'écran jusqu'au retour en plein écran. À la troisième, le test s'arrête. Un même départ ne compte qu'une fois.

Le clic droit, la copie, le collage, le glisser-déposer et les raccourcis d'inspection ou d'actualisation sont **bloqués** sans compter comme violations. Le rapport d'intégrité en donne le nombre.

Le chronomètre continue pendant une interruption. Après un rechargement, le test reprend avec ses réponses et le temps réellement restant.

Comportement attendu selon le navigateur. Seul Chromium a été testé jusqu'ici, sous Linux.

| Navigateur | Comportement |
| --- | --- |
| Chrome, Edge (ordinateur) | Verrouillage complet, `Échap` compris |
| Firefox, Safari (ordinateur) | `Échap` quitte le plein écran : la sortie est détectée et comptée |
| Safari sur iPhone | Plein écran indisponible : le test démarre sans, la surveillance des onglets reste active |

## Limites à connaître

- **Les bonnes réponses sont dans le code envoyé au navigateur.** Un candidat à l'aise avec les outils de développement peut les lire avant de commencer. Pour un recrutement à enjeu, il faut corriger côté serveur.
- **Un candidat peut refaire le test.** Chaque passage apparaît séparément dans `/admin`.
- **Les réponses reçues sont déclarées par le navigateur.** Un candidat très technique pourrait en envoyer de fausses.
- **Un navigateur ne verrouille pas l'ordinateur.** Un téléphone, un second appareil ou une capture d'écran du système restent hors de portée.
