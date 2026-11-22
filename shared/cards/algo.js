// Collection « Algorithmique ». syntax = complexité ou idée en une ligne, args = étapes ou variantes.
const x = String.raw;
export default [
  // ---------------------------------------------------------------- communes
  { id: 'linear_search', name: 'Recherche linéaire', r: 'C', cat: 'recherche', glyph: '→→→',
    desc: 'Regarder chaque élément un par un jusqu’à trouver le bon.', use: 'Le plus simple, parfait pour une petite liste non triée.',
    syntax: 'O(n)', args: [['Pire cas', 'l’élément est à la fin, ou absent']], ret: 'L’indice trouvé, ou -1.',
    ex: x`for (int i = 0; i < n; i++)
    if (tab[i] == key)
        return (i);
return (-1);` },
  { id: 'bubble_sort', name: 'Tri à bulles', r: 'C', cat: 'tri', glyph: '°o○',
    desc: 'Échanger les voisins mal rangés, encore et encore : les grands éléments remontent comme des bulles.', use: 'Le premier tri qu’on apprend. Lent, mais très simple.',
    syntax: 'O(n²)', args: [['Passe', 'compare tab[i] et tab[i+1]'], ['Arrêt', 'quand une passe n’échange plus rien']], ret: 'Le tableau trié sur place.',
    ex: x`for (i = 0; i < n - 1; i++)
    for (j = 0; j < n - 1 - i; j++)
        if (t[j] > t[j + 1])
            swap(&t[j], &t[j + 1]);` },
  { id: 'selection_sort', name: 'Tri par sélection', r: 'C', cat: 'tri', glyph: 'min',
    desc: 'Chercher le plus petit élément restant et le mettre à sa place, puis recommencer.', use: 'Peu d’échanges : utile quand écrire coûte cher.',
    syntax: 'O(n²)', args: [['Étape', 'trouver le min de la partie non triée']], ret: 'Le tableau trié.',
    ex: x`for (i = 0; i < n - 1; i++)
{
    m = i;
    for (j = i + 1; j < n; j++)
        if (t[j] < t[m])
            m = j;
    swap(&t[i], &t[m]);
}` },
  { id: 'insertion_sort', name: 'Tri par insertion', r: 'C', cat: 'tri', glyph: '↧',
    desc: 'Prendre chaque élément et l’insérer à sa place parmi ceux déjà triés, comme des cartes en main.', use: 'Très rapide sur une liste presque triée.',
    syntax: 'O(n²), O(n) si presque trié', args: [['Étape', 'décaler les plus grands vers la droite']], ret: 'Le tableau trié.',
    ex: x`for (i = 1; i < n; i++)
{
    k = t[i];
    for (j = i - 1; j >= 0 && t[j] > k; j--)
        t[j + 1] = t[j];
    t[j + 1] = k;
}` },
  { id: 'stack', name: 'Pile', r: 'C', cat: 'structure', glyph: '▤↥',
    desc: 'Le dernier entré est le premier sorti (LIFO), comme une pile d’assiettes.', use: 'Annuler une action, évaluer une expression, push_swap.',
    syntax: 'push / pop / top : O(1)', args: [['push', 'pose au sommet'], ['pop', 'retire le sommet']], ret: '-',
    ex: x`push(s, 1); push(s, 2);
pop(s); // 2` },
  { id: 'queue', name: 'File', r: 'C', cat: 'structure', glyph: '⇶',
    desc: 'Le premier entré est le premier sorti (FIFO), comme une file d’attente.', use: 'Traiter des tâches dans l’ordre, le parcours en largeur.',
    syntax: 'enqueue / dequeue : O(1)', args: [['enqueue', 'ajoute à la fin'], ['dequeue', 'retire le premier']], ret: '-',
    ex: x`enqueue(q, a); enqueue(q, b);
dequeue(q); // a` },
  { id: 'array', name: 'Tableau', r: 'C', cat: 'structure', glyph: '[0][1]',
    desc: 'Des cases côte à côte en mémoire, toutes du même type, accessibles par leur indice.', use: 'La structure de base : rapide à lire, coûteuse à agrandir.',
    syntax: 'accès O(1), insertion O(n)', args: [['Indice', 'commence à 0'], ['Taille', 'fixe en C']], ret: '-',
    ex: x`int t[5] = {4, 2, 0, 4, 2};
t[2] = 42;   // *(t + 2) = 42` },
  { id: 'swap', name: 'Swap', r: 'C', cat: 'base', glyph: 'a⇄b',
    desc: 'Échanger deux valeurs grâce à une variable temporaire.', use: 'La brique de presque tous les tris. Le célèbre ft_swap.',
    syntax: 'O(1)', args: [['tmp', 'garde la première valeur']], ret: 'Les deux valeurs échangées.',
    ex: x`void ft_swap(int *a, int *b)
{
    int tmp = *a;
    *a = *b;
    *b = tmp;
}` },
  // ---------------------------------------------------------------- peu communes
  { id: 'binary_search', name: 'Recherche dichotomique', r: 'U', cat: 'recherche', glyph: '½',
    desc: 'Dans une liste triée, regarder le milieu et éliminer la moitié à chaque coup.', use: 'Trouver parmi un milliard d’éléments en 30 étapes.',
    syntax: 'O(log n)', args: [['Condition', 'la liste doit être triée']], ret: 'L’indice trouvé, ou -1.',
    ex: x`while (lo <= hi)
{
    mid = lo + (hi - lo) / 2;
    if (t[mid] == k) return (mid);
    if (t[mid] < k) lo = mid + 1;
    else hi = mid - 1;
}` },
  { id: 'linked_list', name: 'Liste chaînée', r: 'U', cat: 'structure', glyph: '□→□→',
    desc: 'Des maillons éparpillés en mémoire, chacun pointant vers le suivant.', use: 'Ajouter ou retirer sans tout décaler. Le t_list de la Libft.',
    syntax: 'insertion O(1), accès O(n)', args: [['content', 'la donnée'], ['next', 'le maillon suivant, NULL à la fin']], ret: '-',
    ex: x`typedef struct s_list
{
    void          *content;
    struct s_list *next;
}   t_list;` },
  { id: 'merge_sort', name: 'Tri fusion', r: 'U', cat: 'tri', glyph: '⋔',
    desc: 'Couper en deux, trier chaque moitié, puis fusionner les deux moitiés triées.', use: 'Toujours rapide, même dans le pire cas, et stable.',
    syntax: 'O(n log n)', args: [['Diviser', 'jusqu’à des listes d’un élément'], ['Fusionner', 'prendre le plus petit des deux têtes']], ret: 'Le tableau trié.',
    ex: x`void merge_sort(int *t, int n)
{
    if (n < 2) return;
    merge_sort(t, n / 2);
    merge_sort(t + n / 2, n - n / 2);
    merge(t, n / 2, n);
}` },
  { id: 'two_pointers', name: 'Deux pointeurs', r: 'U', cat: 'technique', glyph: '↦↤',
    desc: 'Deux indices qui avancent l’un vers l’autre (ou à des vitesses différentes) dans un tableau.', use: 'Inverser une chaîne, trouver une paire qui fait une somme.',
    syntax: 'O(n)', args: [['Début', 'i = 0'], ['Fin', 'j = n - 1']], ret: '-',
    ex: x`for (i = 0, j = len - 1; i < j; i++, j--)
    swap(&s[i], &s[j]);` },
  { id: 'hash', name: 'Fonction de hachage', r: 'U', cat: 'technique', glyph: '#→7',
    desc: 'Transformer une donnée en un nombre de taille fixe, toujours le même pour la même entrée.', use: 'Ranger dans une table, vérifier qu’un fichier n’a pas changé.',
    syntax: 'h(x) → [0, N[', args: [['Collision', 'deux entrées, même résultat']], ret: 'Un entier.',
    ex: x`unsigned long djb2(const char *s)
{
    unsigned long h = 5381;
    while (*s)
        h = h * 33 + *s++;
    return (h);
}` },
  { id: 'gcd', name: 'Algorithme d’Euclide', r: 'U', cat: 'maths', glyph: 'pgcd',
    desc: 'Le plus grand diviseur commun de deux nombres : remplacer (a, b) par (b, a mod b) jusqu’à b = 0.', use: 'Simplifier une fraction. Un des plus vieux algorithmes du monde.',
    syntax: 'O(log min(a, b))', args: [['a, b', 'deux entiers positifs']], ret: 'Le PGCD.',
    ex: x`int gcd(int a, int b)
{
    return (b ? gcd(b, a % b) : a);
}` },
  { id: 'flood_fill', name: 'Flood fill', r: 'U', cat: 'graphe', glyph: '▦',
    desc: 'Remplir une zone de proche en proche, comme le pot de peinture d’un logiciel de dessin.', use: 'Vérifier qu’une map de so_long a un chemin valide.',
    syntax: 'O(cases)', args: [['Voisins', 'haut, bas, gauche, droite']], ret: 'La zone remplie.',
    ex: x`void fill(char **m, int x, int y)
{
    if (m[y][x] == '1' || m[y][x] == 'F') return;
    m[y][x] = 'F';
    fill(m, x + 1, y); fill(m, x - 1, y);
    fill(m, x, y + 1); fill(m, x, y - 1);
}` },
  // ---------------------------------------------------------------- rares
  { id: 'quicksort', name: 'Quicksort', r: 'R', cat: 'tri', glyph: '<p>',
    desc: 'Choisir un pivot, ranger les plus petits à gauche et les plus grands à droite, puis recommencer de chaque côté.', use: 'Le tri le plus utilisé en pratique.',
    syntax: 'O(n log n) en moyenne, O(n²) au pire', args: [['Pivot', 'son choix fait tout'], ['Partition', 'Lomuto ou Hoare']], ret: 'Le tableau trié sur place.',
    ex: x`void qs(int *t, int lo, int hi)
{
    if (lo >= hi) return;
    int p = partition(t, lo, hi);
    qs(t, lo, p - 1);
    qs(t, p + 1, hi);
}` },
  { id: 'hash_table', name: 'Table de hachage', r: 'R', cat: 'structure', glyph: '{k:v}',
    desc: 'Ranger des paires clé/valeur dans un tableau, à la case donnée par le hachage de la clé.', use: 'Retrouver n’importe quelle valeur presque instantanément.',
    syntax: 'O(1) en moyenne', args: [['Collisions', 'listes chaînées ou sondage'], ['Facteur de charge', 'agrandir quand c’est trop plein']], ret: '-',
    ex: x`int i = hash(key) % SIZE;
node->next = table[i];
table[i] = node;` },
  { id: 'bfs', name: 'Parcours en largeur', r: 'R', cat: 'graphe', glyph: '◎',
    desc: 'Explorer un graphe par cercles : d’abord les voisins, puis les voisins des voisins, avec une file.', use: 'Le plus court chemin quand tous les pas se valent.',
    syntax: 'O(V + E)', args: [['File', 'les sommets à visiter'], ['Visités', 'ne pas repasser']], ret: 'Les distances depuis le départ.',
    ex: x`enqueue(q, start);
while (!empty(q))
    for (each v of neighbors(dequeue(q)))
        if (!seen[v]) { seen[v] = 1; enqueue(q, v); }` },
  { id: 'dfs', name: 'Parcours en profondeur', r: 'R', cat: 'graphe', glyph: '↓↓',
    desc: 'Explorer un graphe en allant le plus loin possible avant de revenir en arrière.', use: 'Détecter des cycles, résoudre un labyrinthe.',
    syntax: 'O(V + E)', args: [['Pile', 'ou la récursion'], ['Visités', 'marquer chaque sommet']], ret: '-',
    ex: x`void dfs(int u)
{
    seen[u] = 1;
    for (each v of neighbors(u))
        if (!seen[v])
            dfs(v);
}` },
  { id: 'bst', name: 'Arbre binaire de recherche', r: 'R', cat: 'structure', glyph: '⋀',
    desc: 'Chaque nœud a au plus deux enfants : les plus petits à gauche, les plus grands à droite.', use: 'Chercher, insérer et parcourir dans l’ordre.',
    syntax: 'O(log n) si équilibré, O(n) sinon', args: [['Parcours', 'préfixe, infixe, suffixe']], ret: '-',
    ex: x`t_node *find(t_node *n, int k)
{
    while (n && n->k != k)
        n = k < n->k ? n->left : n->right;
    return (n);
}` },
  // ---------------------------------------------------------------- épiques
  { id: 'dijkstra', name: 'Dijkstra', r: 'E', cat: 'graphe', glyph: '⟿',
    desc: 'Trouver le plus court chemin dans un graphe aux distances positives, en avançant toujours vers le sommet le plus proche.', use: 'Le GPS, le routage des paquets sur Internet.',
    syntax: 'O((V + E) log V) avec un tas', args: [['Tas', 'le prochain sommet le plus proche'], ['Relâchement', 'garder la meilleure distance']], ret: 'Les distances minimales.',
    ex: x`dist[s] = 0;
while (heap not empty)
{
    u = pop_min(heap);
    for (each (v, w) of edges(u))
        if (dist[u] + w < dist[v])
            dist[v] = dist[u] + w, push(heap, v);
}` },
  { id: 'dynamic_programming', name: 'Programmation dynamique', r: 'E', cat: 'technique', glyph: '▦→',
    desc: 'Découper un problème en sous-problèmes qui se répètent et retenir leurs réponses pour ne jamais les recalculer.', use: 'Le plus grand carré de BSQ, le sac à dos, la distance entre deux mots.',
    syntax: 'mémoïsation ou tableau', args: [['Sous-problème', 'la bonne formule de récurrence'], ['Ordre', 'du plus petit au plus grand']], ret: '-',
    ex: x`// BSQ
sq[i][j] = map[i][j] == '.'
    ? 1 + min3(sq[i-1][j], sq[i][j-1], sq[i-1][j-1])
    : 0;` },
  { id: 'radix_sort', name: 'Tri radix', r: 'E', cat: 'tri', glyph: '01',
    desc: 'Trier les nombres chiffre par chiffre (ou bit par bit), sans jamais les comparer entre eux.', use: 'Une solution classique de push_swap pour 500 nombres.',
    syntax: 'O(n · k)', args: [['Bits', 'du moins au plus significatif'], ['Stable', 'chaque passe garde l’ordre précédent']], ret: 'Les nombres triés.',
    ex: x`for (bit = 0; bit < max_bits; bit++)
    for (i = 0; i < size; i++)
        ((top(a) >> bit) & 1) ? ra() : pb();
    // puis tout repasser dans a` },
  // ---------------------------------------------------------------- légendaires
  { id: 'recursion', name: 'Récursivité', r: 'L', cat: 'base', glyph: 'f(f)',
    desc: 'Une fonction qui s’appelle elle-même sur un problème plus petit, jusqu’à un cas de base.', use: 'Les arbres, les fractales, les tris rapides. Pour comprendre la récursivité, il faut d’abord comprendre la récursivité.',
    syntax: 'cas de base + appel plus petit', args: [['Cas de base', 'sinon : stack overflow'], ['Pile', 'chaque appel a son propre cadre']], ret: '-',
    ex: x`int fact(int n)
{
    if (n <= 1)
        return (1);
    return (n * fact(n - 1));
}`,
    art: x`
   ┌───────────────────┐
   │ ┌───────────────┐ │
   │ │ ┌───────────┐ │ │
   │ │ │ ┌───────┐ │ │ │
   │ │ │ │  f(0) │ │ │ │
   │ │ │ └───────┘ │ │ │
   │ │ └── f(1) ───┘ │ │
   │ └──── f(2) ─────┘ │
   └────── f(3) ───────┘` },
  { id: 'big_o', name: 'Grand O', r: 'L', cat: 'complexité', glyph: 'O(n)',
    desc: 'La notation qui dit comment le temps (ou la mémoire) grandit quand les données grandissent.', use: 'Choisir entre deux algorithmes avant même de les coder.',
    syntax: 'O(1) < O(log n) < O(n) < O(n log n) < O(n²) < O(2ⁿ)', args: [['O(1)', 'constant'], ['O(n²)', 'deux boucles imbriquées'], ['O(2ⁿ)', 'à fuir']], ret: '-',
    ex: x`n = 1 000 000
O(log n) ≈ 20 étapes
O(n²)    ≈ 1 000 000 000 000`,
    art: x`
   t │              ╱ n²
     │            ╱
     │          ╱     ╱ n log n
     │       ╱    ╱
     │    ╱   ╱ ─── n
     │ ╱ ╱──────── log n
     │╱═══════════ 1
     └──────────────────▶ n` },
  // ---------------------------------------------------------------- mythique
  { id: 'p_vs_np', name: 'P = NP ?', r: 'M', cat: 'problème ouvert', glyph: 'P≟NP',
    desc: 'Si une solution se vérifie vite, peut-on aussi toujours la trouver vite ? Personne ne le sait. Un million de dollars attend qui le prouvera.', use: 'La plus grande question ouverte de l’informatique. La sécurité de presque tout Internet repose sur la réponse.',
    syntax: 'P ⊆ NP. Et l’inverse ?', args: [['P', 'résolu en temps polynomial'], ['NP', 'vérifié en temps polynomial'], ['NP-complet', 'sudoku géant, voyageur de commerce…']], ret: 'Inconnu.',
    ex: x`vérifier un sudoku : facile
le résoudre : ... ?`,
    art: x`
          ╭───── NP ─────╮
        ╱                  ╲
       │    ╭── P ──╮       │
       │    │ ✦ tri │  ?    │
       │    │ ✦ pgcd│ sudoku│
       │    ╰───────╯       │
        ╲    voyageur ?    ╱
          ╰───────────────╯` },
];
