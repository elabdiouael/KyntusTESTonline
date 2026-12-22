import type { Question } from '@/types/exam';

/**
 * 25 questions : 20 d'algorithmique Java (Facile → Expert) puis 5 de frontend.
 * Dans les textes, les segments entre `accents graves` sont rendus en police de code.
 */
export const QUESTIONS: readonly Question[] = [
  /* ───────────────────────────── Java · Facile ───────────────────────────── */
  {
    id: 1,
    category: 'Java',
    difficulty: 'Facile',
    topic: 'Parcours de tableau',
    prompt: 'Qu’affiche ce programme ?',
    codeSnippet: {
      language: 'java',
      filename: 'Releves.java',
      code: `public class Releves {
    static int mystere(int[] valeurs) {
        int resultat = valeurs[0];
        for (int i = 1; i < valeurs.length; i++) {
            if (valeurs[i] > resultat) {
                resultat = valeurs[i];
            }
        }
        return resultat;
    }

    public static void main(String[] args) {
        int[] temperatures = {-7, -3, -12, -5};
        System.out.println(mystere(temperatures));
    }
}`,
    },
    options: ['`0`', '`-12`', '`-3`', '`-7`'],
    correctIndex: 2,
    explanation:
      'La méthode renvoie le maximum du tableau, soit `-3`. Le détail qui compte est l’initialisation avec `valeurs[0]` : si `resultat` partait de `0`, aucun relevé négatif ne le dépasserait et la méthode renverrait `0`, une valeur absente du tableau. Comme le premier élément est déjà pris en compte, la boucle peut commencer à l’indice 1. Coût : un seul parcours, donc O(n) en temps et O(1) en mémoire.',
  },
  {
    id: 2,
    category: 'Java',
    difficulty: 'Facile',
    topic: 'Boucles imbriquées',
    prompt: 'Quelle valeur est affichée à la fin de l’exécution ?',
    codeSnippet: {
      language: 'java',
      filename: 'Compteur.java',
      code: `public class Compteur {
    public static void main(String[] args) {
        int compteur = 0;
        for (int i = 0; i < 4; i++) {
            for (int j = i; j < 4; j++) {
                compteur++;
            }
        }
        System.out.println(compteur);
    }
}`,
    },
    options: ['`10`', '`16`', '`6`', '`12`'],
    correctIndex: 0,
    explanation:
      'La boucle interne démarre à `j = i`, pas à 0. Elle fait donc 4 tours, puis 3, puis 2, puis 1 : 4 + 3 + 2 + 1 = 10. C’est la formule n(n + 1) / 2 avec n = 4. On obtiendrait 16 avec `j = 0`, et 6 avec `j = i + 1`, qui énumère les paires d’indices distincts. Dans les trois cas, la croissance reste en O(n²).',
  },
  {
    id: 3,
    category: 'Java',
    difficulty: 'Facile',
    topic: 'Manipulation de chaînes',
    prompt: 'Que renvoie `transformer("ALGORITHME")` ?',
    codeSnippet: {
      language: 'java',
      filename: 'Texte.java',
      code: `static String transformer(String texte) {
    StringBuilder sb = new StringBuilder();
    for (int i = texte.length() - 1; i >= 0; i -= 2) {
        sb.append(texte.charAt(i));
    }
    return sb.toString();
}`,
    },
    options: ['`"EMHTIROGLA"`', '`"MTRGA"`', '`"LOIHE"`', '`"EHIOL"`'],
    correctIndex: 3,
    explanation:
      'Le mot compte 10 lettres, donc `i` part de 9 et recule de 2 en 2 : indices 9, 7, 5, 3, 1, soit E, H, I, O, L. La réponse `"MTRGA"` correspondrait à un départ à l’indice 8, `"LOIHE"` à un parcours de gauche à droite, et `"EMHTIROGLA"` à un pas de 1. `StringBuilder` évite de créer une nouvelle chaîne à chaque ajout, ce que ferait une concaténation avec `+=`.',
  },
  {
    id: 4,
    category: 'Java',
    difficulty: 'Facile',
    topic: 'Trace d’une récursion',
    prompt: 'Que renvoie l’appel `f(7)` ?',
    codeSnippet: {
      language: 'java',
      filename: 'Recursion.java',
      code: `static int f(int n) {
    if (n <= 1) {
        return 1;
    }
    return n + f(n - 2);
}`,
    },
    options: ['`28`', '`16`', '`15`', '`12`'],
    correctIndex: 1,
    explanation:
      'On déroule les appels : f(7) = 7 + f(5), f(5) = 5 + f(3), f(3) = 3 + f(1), et f(1) = 1 grâce au cas de base. En remontant : 3 + 1 = 4, puis 5 + 4 = 9, puis 7 + 9 = 16. La valeur 28 serait la somme de tous les entiers de 1 à 7, donc avec `f(n - 1)`. La valeur 15 oublie le `1` renvoyé par le cas de base.',
  },
  {
    id: 5,
    category: 'Java',
    difficulty: 'Facile',
    topic: 'Division et modulo',
    prompt: 'Que renvoie `mystere(4072)`, et en combien de tours de boucle ?',
    codeSnippet: {
      language: 'java',
      filename: 'Chiffres.java',
      code: `static int mystere(int n) {
    int total = 0;
    while (n > 0) {
        total += n % 10;
        n /= 10;
    }
    return total;
}`,
    },
    options: ['`13`, en 3 tours', '`2704`, en 4 tours', '`13`, en 4 tours', '`4`, en 4 tours'],
    correctIndex: 2,
    explanation:
      '`n % 10` lit le dernier chiffre et `n /= 10` le retire. On additionne donc 2, 7, 0 et 4, soit 13. Le chiffre 0 ne change pas la somme mais consomme bien un tour : `n` passe de 4072 à 407, 40, 4, puis 0. Le nombre de tours est le nombre de chiffres, donc O(log₁₀ n). Pour obtenir l’entier inversé 2704, il faudrait écrire `total = total * 10 + n % 10`.',
  },

  /* ────────────────────────── Java · Intermédiaire ────────────────────────── */
  {
    id: 6,
    category: 'Java',
    difficulty: 'Intermédiaire',
    topic: 'Deux pointeurs',
    prompt:
      'Le tableau `tri` est trié par ordre croissant. Par quoi remplacer les lignes A et B pour que la méthode soit correcte en O(n) ?',
    codeSnippet: {
      language: 'java',
      filename: 'Paires.java',
      code: `static boolean paireExiste(int[] tri, int cible) {
    int gauche = 0;
    int droite = tri.length - 1;
    while (gauche < droite) {
        int somme = tri[gauche] + tri[droite];
        if (somme == cible) {
            return true;
        }
        if (somme < cible) {
            /* ligne A */
        } else {
            /* ligne B */
        }
    }
    return false;
}`,
    },
    options: [
      'A : `gauche++;`  B : `droite--;`',
      'A : `droite--;`  B : `gauche++;`',
      'A : `gauche++;`  B : `gauche = 0;`',
      'A : `droite++;`  B : `gauche--;`',
    ],
    correctIndex: 0,
    explanation:
      'Si la somme est trop petite, `tri[gauche]` est déjà associé au plus grand partenaire encore disponible : aucune paire ne peut le sauver, on l’écarte avec `gauche++`. Si elle est trop grande, le raisonnement symétrique écarte `tri[droite]` avec `droite--`. Chaque tour élimine un élément, d’où O(n) en temps et O(1) en mémoire. Les autres propositions s’éloignent de la cible, bouclent sans fin ou sortent du tableau.',
  },
  {
    id: 7,
    category: 'Java',
    difficulty: 'Intermédiaire',
    topic: 'Fréquences avec HashMap',
    prompt: 'Que renvoie `mystere(new int[] {1, 5, 3, 3, 3, 2}, 6)` ?',
    codeSnippet: {
      language: 'java',
      filename: 'Complements.java',
      code: `static int mystere(int[] nums, int k) {
    Map<Integer, Integer> vus = new HashMap<>();
    int total = 0;
    for (int n : nums) {
        total += vus.getOrDefault(k - n, 0);
        vus.merge(n, 1, Integer::sum);
    }
    return total;
}`,
    },
    options: ['`2`', '`3`', '`6`', '`4`'],
    correctIndex: 3,
    explanation:
      'La méthode compte les paires d’indices dont la somme vaut `k`. Pour chaque `n`, elle ajoute le nombre de compléments `k - n` déjà rencontrés. Le 5 trouve un 1 (+1). Le deuxième 3 trouve un 3 (+1), le troisième en trouve deux (+2). Le 2 cherche un 4, absent. Total : 4. Lire la table avant d’y ajouter `n` évite de former une paire d’un élément avec lui-même. Coût : O(n) en moyenne, contre O(n²) pour la double boucle.',
  },
  {
    id: 8,
    category: 'Java',
    difficulty: 'Intermédiaire',
    topic: 'Recherche binaire',
    prompt:
      'Sur le tableau `{2, 4, 6, 8, 10}`, cette recherche renvoie `-1` pour `4` et pour `10`, pourtant présents. Quelle correction règle le problème ?',
    codeSnippet: {
      language: 'java',
      filename: 'Recherche.java',
      code: `static int rechercher(int[] tri, int cible) {
    int bas = 0;
    int haut = tri.length - 1;
    while (bas < haut) {
        int milieu = bas + (haut - bas) / 2;
        if (tri[milieu] == cible) {
            return milieu;
        }
        if (tri[milieu] < cible) {
            bas = milieu + 1;
        } else {
            haut = milieu - 1;
        }
    }
    return -1;
}`,
    },
    options: [
      'Calculer le milieu avec `(bas + haut) / 2`',
      'Écrire la condition `while (bas <= haut)`',
      'Initialiser `haut` à `tri.length`',
      'Remplacer `haut = milieu - 1` par `haut = milieu`',
    ],
    correctIndex: 1,
    explanation:
      'L’intervalle de recherche est `[bas, haut]`, bornes incluses. Quand `bas == haut`, il reste un candidat à examiner, mais `bas < haut` arrête la boucle juste avant. C’est ce qui arrive pour 4 (indice 1) et 10 (indice 4). Avec `<=`, l’intervalle est vide seulement quand `bas > haut`. La forme `(bas + haut) / 2` ne change rien ici et peut déborder pour de très grands indices. `haut = milieu` répare le cas 4, mais pas le cas 10.',
  },
  {
    id: 9,
    category: 'Java',
    difficulty: 'Intermédiaire',
    topic: 'Simulation d’une pile',
    prompt: 'Que renvoie `evaluer("5 1 2 + 4 * + 3 -".split(" "))` ?',
    codeSnippet: {
      language: 'java',
      filename: 'Postfixe.java',
      code: `static int evaluer(String[] jetons) {
    Deque<Integer> pile = new ArrayDeque<>();
    for (String jeton : jetons) {
        switch (jeton) {
            case "+" -> pile.push(pile.pop() + pile.pop());
            case "*" -> pile.push(pile.pop() * pile.pop());
            case "-" -> {
                int b = pile.pop();
                int a = pile.pop();
                pile.push(a - b);
            }
            default -> pile.push(Integer.parseInt(jeton));
        }
    }
    return pile.pop();
}`,
    },
    options: ['`-14`', '`29`', '`14`', '`11`'],
    correctIndex: 2,
    explanation:
      'État de la pile, sommet à droite : 5 1 2, puis `+` donne 5 3, puis 5 3 4, puis `*` donne 5 12, puis `+` donne 17, puis 17 3, et enfin `-` calcule 17 − 3 = 14. Pour une opération non commutative, l’ordre des `pop()` est décisif : le premier élément dépilé est l’opérande de droite. En l’inversant, on obtiendrait −14.',
  },
  {
    id: 10,
    category: 'Java',
    difficulty: 'Intermédiaire',
    topic: 'Tri et complexité',
    prompt:
      'Quelles sont les complexités de cette méthode, en temps et en mémoire supplémentaire, pour un tableau de taille n ?',
    codeSnippet: {
      language: 'java',
      filename: 'Doublons.java',
      code: `static boolean contientDoublon(int[] nums) {
    int[] copie = nums.clone();
    Arrays.sort(copie);
    for (int i = 1; i < copie.length; i++) {
        if (copie[i] == copie[i - 1]) {
            return true;
        }
    }
    return false;
}`,
    },
    options: [
      'Temps O(n log n), mémoire O(1)',
      'Temps O(n), mémoire O(n)',
      'Temps O(n²), mémoire O(n)',
      'Temps O(n log n), mémoire O(n)',
    ],
    correctIndex: 3,
    explanation:
      'Le tri domine : O(n log n). La boucle qui suit ajoute O(n), absorbé par le terme dominant. Côté mémoire, `nums.clone()` alloue un tableau de n entiers, donc O(n). Trier `nums` directement économiserait cette copie, mais modifierait le tableau de l’appelant. Avec un `HashSet`, on descendrait à O(n) en temps moyen, toujours pour O(n) de mémoire.',
  },

  /* ───────────────────────────── Java · Avancé ───────────────────────────── */
  {
    id: 11,
    category: 'Java',
    difficulty: 'Avancé',
    topic: 'Fenêtre glissante',
    prompt:
      'Cette méthode doit renvoyer la longueur de la plus longue sous-chaîne sans caractère répété. Pour quelle entrée son résultat est-il faux ?',
    codeSnippet: {
      language: 'java',
      filename: 'Fenetre.java',
      code: `static int plusLongue(String s) {
    Map<Character, Integer> dernier = new HashMap<>();
    int debut = 0;
    int max = 0;
    for (int fin = 0; fin < s.length(); fin++) {
        char c = s.charAt(fin);
        if (dernier.containsKey(c)) {
            debut = dernier.get(c) + 1;
        }
        dernier.put(c, fin);
        max = Math.max(max, fin - debut + 1);
    }
    return max;
}`,
    },
    options: ['`"abba"`', '`"abcabc"`', '`"bbbb"`', '`"abcd"`'],
    correctIndex: 0,
    explanation:
      'Sur `"abba"`, le second b place `debut` à 2. Le dernier a a été vu à l’indice 0, donc `debut` revient à 1 : la fenêtre recule et englobe à nouveau les deux b. La méthode renvoie 3 au lieu de 2. Une occurrence située avant la fenêtre doit être ignorée : `debut = Math.max(debut, dernier.get(c) + 1)`. Les deux bornes n’avancent alors que vers la droite, ce qui garantit aussi le O(n).',
  },
  {
    id: 12,
    category: 'Java',
    difficulty: 'Avancé',
    topic: 'Pointeurs de liste chaînée',
    prompt:
      'Cette version de l’inversion de liste a été « simplifiée ». Que contient la liste renvoyée pour `1 → 2 → 3` ?',
    codeSnippet: {
      language: 'java',
      filename: 'Liste.java',
      code: `static class Noeud {
    int valeur;
    Noeud suivant;
    Noeud(int valeur, Noeud suivant) {
        this.valeur = valeur;
        this.suivant = suivant;
    }
}

static Noeud inverser(Noeud tete) {
    Noeud precedent = null;
    Noeud courant = tete;
    while (courant != null) {
        courant.suivant = precedent;
        precedent = courant;
        courant = courant.suivant;
    }
    return precedent;
}`,
    },
    options: [
      '`3 → 2 → 1`',
      '`1`',
      'Rien : une `NullPointerException` est levée',
      'Rien : la boucle ne se termine jamais',
    ],
    correctIndex: 1,
    explanation:
      'Au premier tour, `courant.suivant` est écrasé par `null`. La dernière instruction lit ce même champ, donc `courant` devient `null` et la boucle s’arrête. On renvoie le nœud 1, seul, et les nœuds 2 et 3 ne sont plus accessibles. Il faut sauvegarder le lien avant de l’écraser : `Noeud suivant = courant.suivant;` en début de boucle, puis `courant = suivant;` à la fin.',
  },
  {
    id: 13,
    category: 'Java',
    difficulty: 'Avancé',
    topic: 'Parcours d’un arbre binaire de recherche',
    prompt:
      'On insère 8, 3, 10, 1, 6 puis 14 dans un arbre binaire de recherche vide. Que renvoie `parcourir(racine)` ?',
    codeSnippet: {
      language: 'java',
      filename: 'Arbre.java',
      code: `static List<Integer> parcourir(Noeud racine) {
    List<Integer> sortie = new ArrayList<>();
    Deque<Noeud> pile = new ArrayDeque<>();
    Noeud n = racine;
    while (n != null || !pile.isEmpty()) {
        while (n != null) {
            pile.push(n);
            n = n.droite;
        }
        n = pile.pop();
        sortie.add(n.valeur);
        n = n.gauche;
    }
    return sortie;
}`,
    },
    options: [
      '`[1, 3, 6, 8, 10, 14]`',
      '`[8, 10, 14, 3, 6, 1]`',
      '`[14, 10, 6, 1, 3, 8]`',
      '`[14, 10, 8, 6, 3, 1]`',
    ],
    correctIndex: 3,
    explanation:
      'C’est un parcours infixe en miroir : tout le sous-arbre droit, puis le nœud, puis le sous-arbre gauche. Dans un arbre binaire de recherche, l’infixe classique donne l’ordre croissant, donc le miroir donne l’ordre décroissant. S’arrêter au k-ième élément produit la k-ième plus grande valeur en O(h + k), sans trier. La pile contient au plus h nœuds, h étant la hauteur de l’arbre.',
  },
  {
    id: 14,
    category: 'Java',
    difficulty: 'Avancé',
    topic: 'Cache Integer, immuabilité, passage de référence',
    prompt: 'Avec les réglages par défaut de la JVM, qu’affiche ce programme ?',
    codeSnippet: {
      language: 'java',
      filename: 'Pieges.java',
      code: `public class Pieges {
    static void modifier(String s, StringBuilder sb, int[] t) {
        s = s.concat("!");
        sb.append("!");
        t = new int[] {9};
    }

    public static void main(String[] args) {
        Integer a = 127, b = 127;
        Integer c = 1000, d = 1000;
        String s = "ok";
        StringBuilder sb = new StringBuilder("ok");
        int[] t = {1};
        modifier(s, sb, t);
        System.out.println((a == b) + " " + (c == d)
            + " " + s + " " + sb + " " + t[0]);
    }
}`,
    },
    options: [
      '`true true ok ok! 1`',
      '`true false ok ok! 1`',
      '`true false ok! ok! 9`',
      '`false false ok ok! 9`',
    ],
    correctIndex: 1,
    explanation:
      'L’autoboxing passe par `Integer.valueOf`, qui met en cache les valeurs de −128 à 127 : `a` et `b` désignent le même objet, `c` et `d` deux objets distincts. On compare donc des `Integer` avec `equals`. Pour les paramètres, Java copie la référence. `concat` crée une nouvelle chaîne que seule la variable locale reçoit, et `t = new int[] {9}` ne réaffecte que la copie. En revanche, `sb.append` modifie l’objet partagé, et l’appelant le voit.',
  },
  {
    id: 15,
    category: 'Java',
    difficulty: 'Avancé',
    topic: 'Complexité amortie',
    prompt:
      'Quel est le coût total de n appels successifs à `ajouter`, et que devient-il si l’on double la capacité au lieu d’ajouter 100 ?',
    codeSnippet: {
      language: 'java',
      filename: 'TableauDynamique.java',
      code: `class TableauDynamique {
    private int[] donnees = new int[100];
    private int taille = 0;

    void ajouter(int valeur) {
        if (taille == donnees.length) {
            donnees = Arrays.copyOf(
                donnees, donnees.length + 100);
        }
        donnees[taille++] = valeur;
    }
}`,
    },
    options: [
      'O(n²), puis O(n) en doublant',
      'O(n), et toujours O(n) en doublant',
      'O(n log n), puis O(n) en doublant',
      'O(n²), puis O(n log n) en doublant',
    ],
    correctIndex: 0,
    explanation:
      'Avec un pas fixe, on recopie 100, puis 200, puis 300 éléments, et ainsi de suite. Il y a n / 100 recopies dont la somme croît en n² / 200, donc O(n²). La constante 100 retarde le problème sans changer la classe de complexité. En doublant, les recopies forment une série géométrique, 100 + 200 + 400 + …, inférieure à 2n : le total est O(n), soit O(1) amorti par ajout. `ArrayList` suit ce principe avec un facteur 1,5.',
  },

  /* ───────────────────────────── Java · Expert ───────────────────────────── */
  {
    id: 16,
    category: 'Java',
    difficulty: 'Expert',
    topic: 'Programmation dynamique : ordre des états',
    prompt:
      'Que renvoie `facons(new int[] {1, 2, 5}, 5)`, et que renverrait la méthode si l’on plaçait la boucle sur `m` (de 1 à `montant`) à l’extérieur et celle sur les pièces à l’intérieur ?',
    codeSnippet: {
      language: 'java',
      filename: 'Monnaie.java',
      code: `static int facons(int[] pieces, int montant) {
    int[] dp = new int[montant + 1];
    dp[0] = 1;
    for (int p : pieces) {
        for (int m = p; m <= montant; m++) {
            dp[m] += dp[m - p];
        }
    }
    return dp[montant];
}`,
    },
    options: ['`4`, puis `4`', '`9`, puis `4`', '`4`, puis `9`', '`5`, puis `8`'],
    correctIndex: 2,
    explanation:
      'Avec les pièces à l’extérieur, `dp[m]` compte les combinaisons utilisant les pièces déjà traitées : 5, 2+2+1, 2+1+1+1 et 1+1+1+1+1, soit 4. Avec les montants à l’extérieur, chaque `dp[m]` envisage toutes les pièces comme dernière pièce posée : 1+2+2, 2+1+2 et 2+2+1 deviennent trois solutions différentes, et l’on compte 9 séquences ordonnées. La récurrence semble identique, mais l’ordre des boucles change la définition de l’état.',
  },
  {
    id: 17,
    category: 'Java',
    difficulty: 'Expert',
    topic: 'Mémoïsation et valeur sentinelle',
    prompt:
      'Cette méthode compte les chemins entre la case (0, 0) et la case (l, c) d’une grille où 1 est un obstacle. Les résultats sont justes, mais le temps explose sur certaines grilles. Pourquoi ?',
    codeSnippet: {
      language: 'java',
      filename: 'Chemins.java',
      code: `static int[][] memo; // initialisé à la taille de la grille

static int chemins(int[][] grille, int l, int c) {
    if (l < 0 || c < 0 || grille[l][c] == 1) {
        return 0;
    }
    if (l == 0 && c == 0) {
        return 1;
    }
    if (memo[l][c] != 0) {
        return memo[l][c];
    }
    memo[l][c] = chemins(grille, l - 1, c)
               + chemins(grille, l, c - 1);
    return memo[l][c];
}`,
    },
    options: [
      'Le test d’obstacle passe avant la lecture du mémo, ce qui neutralise la mise en cache.',
      'Une récursion descendante ne profite pas d’un mémo : seule la version itérative est polynomiale.',
      '`memo` est statique, donc chaque appel récursif travaille sur sa propre copie du tableau.',
      '`0` signifie à la fois « non calculé » et « aucun chemin » : ces cases sont sans cesse recalculées.',
    ],
    correctIndex: 3,
    explanation:
      'Un mémo doit distinguer « pas encore calculé » de tout résultat possible. Ici, si des obstacles isolent le départ, toutes les cases valent légitimement 0, donc `memo[l][c] != 0` n’est jamais vrai et l’on retombe sur la récursion naïve, exponentielle. Il suffit de remplir `memo` avec `-1` et de tester `memo[l][c] != -1` pour garantir O(lignes × colonnes) sur toutes les grilles.',
  },
  {
    id: 18,
    category: 'Java',
    difficulty: 'Expert',
    topic: 'Dijkstra et suppression paresseuse',
    prompt:
      'Les poids sont positifs. À quoi sert la ligne marquée `// (*)`, et que se passe-t-il si on la supprime ?',
    codeSnippet: {
      language: 'java',
      filename: 'Dijkstra.java',
      code: `static int[] dijkstra(List<List<int[]>> graphe, int source) {
    int[] dist = new int[graphe.size()];
    Arrays.fill(dist, Integer.MAX_VALUE);
    dist[source] = 0;
    PriorityQueue<int[]> file =
        new PriorityQueue<>(Comparator.comparingInt(a -> a[1]));
    file.add(new int[] {source, 0});
    while (!file.isEmpty()) {
        int[] tete = file.poll();
        int u = tete[0];
        if (tete[1] > dist[u]) continue; // (*)
        for (int[] arete : graphe.get(u)) {
            int candidat = dist[u] + arete[1];
            if (candidat < dist[arete[0]]) {
                dist[arete[0]] = candidat;
                file.add(new int[] {arete[0], candidat});
            }
        }
    }
    return dist;
}`,
    },
    options: [
      'Elle coupe les cycles : sans elle, l’algorithme boucle à l’infini sur un graphe cyclique.',
      'Elle ignore les entrées périmées : sans elle, le résultat reste juste, avec du travail inutile.',
      'Elle écarte les poids négatifs : sans elle, certaines distances renvoyées sont fausses.',
      'Elle maintient l’ordre de la file : sans elle, `poll()` peut renvoyer un sommet non minimal.',
    ],
    correctIndex: 1,
    explanation:
      '`PriorityQueue` ne sait pas diminuer une priorité efficacement. On réinsère donc un sommet à chaque amélioration, et les anciennes entrées restent dans la file. La ligne (*) les saute quand elles sortent. Sans elle, on rebalaie les arêtes d’un sommet déjà traité, mais `candidat < dist[…]` échoue partout : le résultat est identique, pour un coût qui peut se dégrader nettement sur un graphe dense. Cette même comparaison stricte garantit la terminaison en présence de cycles.',
  },
  {
    id: 19,
    category: 'Java',
    difficulty: 'Expert',
    topic: 'Élagage en backtracking',
    prompt:
      'Avec `c = {1, 1, 2, 5, 6, 7, 10}` (trié) et `cible = 8`, quel est l’effet de remplacer `i > debut` par `i > 0` ?',
    codeSnippet: {
      language: 'java',
      filename: 'Combinaisons.java',
      code: `static void combiner(int[] c, int cible, int debut,
        Deque<Integer> choix, List<List<Integer>> res) {
    if (cible == 0) {
        res.add(new ArrayList<>(choix));
        return;
    }
    for (int i = debut; i < c.length; i++) {
        if (i > debut && c[i] == c[i - 1]) continue;
        if (c[i] > cible) break;
        choix.addLast(c[i]);
        combiner(c, cible - c[i], i + 1, choix, res);
        choix.removeLast();
    }
}`,
    },
    options: [
      'On perd `[1, 1, 6]`, car le second 1 n’est plus jamais choisi.',
      'Aucun : sur un tableau trié, les deux conditions sont équivalentes.',
      '`[1, 7]` et `[1, 2, 5]` apparaissent chacune en double.',
      'On perd `[2, 6]`, car la boucle s’arrête avant d’atteindre le 2.',
    ],
    correctIndex: 0,
    explanation:
      'La version correcte trouve quatre combinaisons : [1, 1, 6], [1, 2, 5], [1, 7] et [2, 6]. La condition `i > debut` interdit de reprendre une même valeur au même niveau de l’arbre, ce qui supprime les doublons, mais l’autorise au niveau suivant, où `i == debut`. Avec `i > 0`, le second 1 est écarté à toute profondeur et [1, 1, 6] disparaît. L’autre élagage, `break`, n’est valable que parce que le tableau est trié.',
  },
  {
    id: 20,
    category: 'Java',
    difficulty: 'Expert',
    topic: 'Compromis temps-mémoire',
    prompt:
      'Cette méthode renvoie le plus petit entier strictement positif absent du tableau. Quelle est sa complexité dans le pire cas ?',
    codeSnippet: {
      language: 'java',
      filename: 'PremierManquant.java',
      code: `static int premierManquant(int[] a) {
    int n = a.length;
    for (int i = 0; i < n; i++) {
        while (a[i] > 0 && a[i] <= n && a[a[i] - 1] != a[i]) {
            int cible = a[i] - 1;
            int tmp = a[cible];
            a[cible] = a[i];
            a[i] = tmp;
        }
    }
    for (int i = 0; i < n; i++) {
        if (a[i] != i + 1) {
            return i + 1;
        }
    }
    return n + 1;
}`,
    },
    options: [
      'Temps O(n²), mémoire O(1) : la boucle `while` peut refaire n échanges pour chaque i.',
      'Temps O(n log n), mémoire O(1) : ces échanges équivalent à un tri par comparaison.',
      'Temps O(n), mémoire O(1) : chaque échange place définitivement une valeur.',
      'Temps O(n), mémoire O(n) : le tableau joue le rôle d’une table de hachage annexe.',
    ],
    correctIndex: 2,
    explanation:
      'Les boucles imbriquées suggèrent O(n²), mais il faut compter les échanges au total. Chacun range la valeur v à l’indice v − 1, d’où elle ne bougera plus : il y en a donc au plus n sur toute l’exécution. Le temps est O(n) et la mémoire supplémentaire O(1), car le tableau d’entrée sert lui-même d’index. Le prix à payer est la modification de ce tableau. Un `HashSet` éviterait cet effet de bord, en échange de O(n) de mémoire.',
  },

  /* ─────────────────────────────── Frontend ─────────────────────────────── */
  {
    id: 21,
    category: 'Frontend',
    difficulty: 'Frontend',
    topic: 'Event loop : microtâches et macrotâches',
    prompt: 'Dans quel ordre les lettres s’affichent-elles dans la console ?',
    codeSnippet: {
      language: 'javascript',
      filename: 'event-loop.js',
      code: `console.log('A');

setTimeout(() => console.log('B'), 0);

Promise.resolve()
  .then(() => {
    console.log('C');
    setTimeout(() => console.log('D'), 0);
  })
  .then(() => console.log('E'));

queueMicrotask(() => console.log('F'));

console.log('G');`,
    },
    options: ['`A G C E F B D`', '`A G B C F E D`', '`A C E F G B D`', '`A G C F E B D`'],
    correctIndex: 3,
    explanation:
      'Le code synchrone passe d’abord : A, G. La file de microtâches est ensuite vidée entièrement avant toute macrotâche. Elle contient C puis F. Le second `.then` n’y entre qu’une fois le premier résolu, donc E arrive après F. Viennent enfin les minuteries, dans l’ordre où elles ont été programmées : B, puis D, créée pendant l’exécution de C. Conséquence pratique : une chaîne de microtâches trop longue bloque l’affichage autant qu’une boucle synchrone.',
  },
  {
    id: 22,
    category: 'Frontend',
    difficulty: 'Frontend',
    topic: 'React : clés et fermetures dans les hooks',
    prompt:
      'Le parent affiche `<Compteur key={userId} />`. Que voit-on après 5 secondes, puis juste après un changement de `userId` ?',
    codeSnippet: {
      language: 'tsx',
      filename: 'Compteur.tsx',
      code: `function Compteur() {
  const [n, setN] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setN(n + 1);
    }, 1000);
    return () => clearInterval(id);
  }, []);

  return <p>{n}</p>;
}`,
    },
    options: [
      '`5`, puis le compteur repart de `0`',
      '`1`, puis le compteur repart de `0`',
      '`1`, puis le compteur reste à `1`',
      '`5`, puis le compteur continue vers `6`',
    ],
    correctIndex: 1,
    explanation:
      'Le tableau de dépendances vide fige l’effet sur le premier rendu : la fonction de l’intervalle a capturé `n = 0` et appelle `setN(1)` chaque seconde. L’affichage reste donc à 1. La forme `setN((v) => v + 1)` lit la valeur courante et corrige le problème. Quant à `key`, elle porte l’identité du composant pour la réconciliation : une clé différente démonte l’ancienne instance, nettoie son intervalle et en monte une nouvelle, dont l’état repart de 0.',
  },
  {
    id: 23,
    category: 'Frontend',
    difficulty: 'Frontend',
    topic: 'CSS : reflow, repaint et composition',
    prompt:
      'Pour animer l’ouverture d’un panneau, on remplace la version 1 par la version 2. Quelle affirmation est exacte ?',
    codeSnippet: {
      language: 'css',
      filename: 'panneau.css',
      code: `/* Version 1 */
.panneau {
  position: relative;
  left: 0;
  transition: left 240ms ease-out;
}
.panneau.ouvert {
  left: 320px;
}

/* Version 2 */
.panneau {
  transition: transform 240ms ease-out;
}
.panneau.ouvert {
  transform: translateX(320px);
}`,
    },
    options: [
      'La version 2 évite layout et paint à chaque image, mais crée un contexte d’empilement.',
      'La version 2 évite le layout, mais repeint le panneau à chaque image de l’animation.',
      'Elles se valent : `position: relative` suffit à placer le panneau sur son calque GPU.',
      'La version 2 provoque un reflow des voisins, car `transform` les déplace dans le flux.',
    ],
    correctIndex: 0,
    explanation:
      'Animer `left` relance layout, paint et composition à chaque image, sur le thread principal. `transform` et `opacity` peuvent être traités par le compositeur seul : le panneau est peint une fois, puis le GPU déplace son calque. L’élément garde sa place dans le flux, donc les voisins ne bougent pas. L’effet secondaire à connaître : un `transform` différent de `none` crée un contexte d’empilement, si bien que le `z-index` des enfants ne se compare plus à celui du reste de la page.',
  },
  {
    id: 24,
    category: 'Frontend',
    difficulty: 'Frontend',
    topic: 'Next.js : frontière serveur-client',
    prompt:
      '`Onglets` est un Client Component. `Rapport` est un Server Component asynchrone qui lit une base de données. Que se passe-t-il pour `Rapport` ?',
    codeSnippet: {
      language: 'tsx',
      filename: 'app/page.tsx',
      code: `import { Onglets } from './onglets'; // 'use client'
import { Rapport } from './rapport'; // async, sans directive

export default function Page() {
  return (
    <Onglets>
      <Rapport />
    </Onglets>
  );
}`,
    },
    options: [
      'Il devient un Client Component, puisqu’il est rendu à l’intérieur de `Onglets`.',
      'Next.js signale une erreur : un Client Component ne peut pas contenir de Server Component.',
      'Il s’exécute sur le serveur, et `Onglets` reçoit son rendu sans son code JavaScript.',
      'Il s’exécute sur le serveur, puis il est hydraté dans le navigateur comme `Onglets`.',
    ],
    correctIndex: 2,
    explanation:
      'La directive `\'use client\'` agit sur les imports, pas sur l’imbrication JSX. C’est `Page`, un Server Component, qui importe et crée `<Rapport />`. Son résultat est sérialisé dans la charge utile RSC et transmis à `Onglets` par la prop `children`, comme un contenu déjà rendu. Son code n’est ni envoyé ni hydraté. Si `onglets.tsx` importait lui-même `Rapport`, celui-ci basculerait dans le bundle client, et son accès à la base échouerait.',
  },
  {
    id: 25,
    category: 'Frontend',
    difficulty: 'Frontend',
    topic: 'Délégation d’événements, INP et accessibilité',
    prompt:
      'Une liste affiche 5 000 commandes, chacune avec ses vrais `<button>`. Que change cette délégation par rapport à un écouteur par bouton ?',
    codeSnippet: {
      language: 'javascript',
      filename: 'commandes.js',
      code: `const liste = document.querySelector('#commandes');

liste.addEventListener('click', (event) => {
  const bouton = event.target.closest('button[data-action]');
  if (!bouton || !liste.contains(bouton)) return;
  traiter(bouton.dataset.action, bouton.dataset.id);
});`,
    },
    options: [
      'Elle corrige le CLS, car les boutons ne réservent plus d’espace avant l’hydratation.',
      'Elle couvre aussi les lignes ajoutées plus tard, et le clavier fonctionne toujours.',
      'Elle casse l’accès au clavier : Entrée sur un bouton n’émet pas de `click` qui remonte.',
      'Elle ne couvre que les lignes présentes au moment de l’appel à `addEventListener`.',
    ],
    correctIndex: 1,
    explanation:
      'L’événement `click` remonte jusqu’à la liste : un seul écouteur traite les lignes actuelles et futures, sans 5 000 fonctions à attacher et à garder en mémoire. Un `<button>` natif émet aussi `click` avec Entrée et Espace, donc le clavier et les lecteurs d’écran sont servis, ce qui ne serait pas le cas avec des `<div>`. Pour les Core Web Vitals, moins de travail au chargement aide la réactivité (INP), à condition que `traiter` reste court. Le CLS mesure les décalages visuels et n’est pas concerné.',
  },
];

export const TOTAL_QUESTIONS = QUESTIONS.length;
