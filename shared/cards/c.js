// Collection « Fonctions C » : la bibliothèque standard (man 3)
const x = String.raw;
export default [
  // ---------------------------------------------------------------- communes
  { id: 'isalpha', name: 'isalpha', r: 'C', cat: '<ctype.h>', glyph: 'Aa',
    desc: 'Teste si un caractère est une lettre de l’alphabet.', use: 'Valider une saisie, découper des mots, coder ft_isalpha dans la Libft.',
    syntax: 'int isalpha(int c);', args: [['c', 'le caractère à tester, sous forme d’int (unsigned char ou EOF)']],
    ret: 'Une valeur non nulle si c est une lettre, 0 sinon.',
    ex: x`if (isalpha(s[i]))
    letters++;` },
  { id: 'isdigit', name: 'isdigit', r: 'C', cat: '<ctype.h>', glyph: '0-9',
    desc: 'Teste si un caractère est un chiffre décimal, de \'0\' à \'9\'.', use: 'Lire un nombre caractère par caractère, comme dans atoi.',
    syntax: 'int isdigit(int c);', args: [['c', 'le caractère à tester']],
    ret: 'Non nul si c est un chiffre, 0 sinon.',
    ex: x`while (isdigit(*s))
    n = n * 10 + (*s++ - '0');` },
  { id: 'toupper', name: 'toupper', r: 'C', cat: '<ctype.h>', glyph: 'a→A',
    desc: 'Convertit une lettre minuscule en majuscule.', use: 'Mettre un texte en capitales, comparer sans tenir compte de la casse.',
    syntax: 'int toupper(int c);', args: [['c', 'le caractère à convertir']],
    ret: 'La majuscule correspondante, ou c inchangé si ce n’est pas une minuscule.',
    ex: x`for (i = 0; s[i]; i++)
    s[i] = toupper(s[i]);` },
  { id: 'strchr', name: 'strchr', r: 'C', cat: '<string.h>', glyph: '→c',
    desc: 'Cherche la première occurrence d’un caractère dans une chaîne.', use: 'Trouver un séparateur, savoir si un \'\\n\' est arrivé dans get_next_line.',
    syntax: 'char *strchr(const char *s, int c);', args: [['s', 'la chaîne où chercher'], ['c', 'le caractère cherché (\'\\0\' est trouvé aussi)']],
    ret: 'Un pointeur vers le caractère trouvé, ou NULL.',
    ex: x`char *nl = strchr(buf, '\n');
if (nl)
    *nl = '\0';` },
  { id: 'strncmp', name: 'strncmp', r: 'C', cat: '<string.h>', glyph: 'a≟b',
    desc: 'Compare au plus n caractères de deux chaînes.', use: 'Vérifier un préfixe, comme "PATH=" dans l’environnement.',
    syntax: 'int strncmp(const char *s1, const char *s2, size_t n);', args: [['s1, s2', 'les chaînes à comparer'], ['n', 'nombre maximum de caractères comparés']],
    ret: '0 si égales sur n caractères, sinon la différence entre les premiers caractères différents (en unsigned char).',
    ex: x`if (strncmp(envp[i], "PATH=", 5) == 0)
    path = envp[i] + 5;` },
  { id: 'memset', name: 'memset', r: 'C', cat: '<string.h>', glyph: '■■■',
    desc: 'Remplit une zone mémoire avec un même octet.', use: 'Initialiser un tableau, remettre un buffer à zéro.',
    syntax: 'void *memset(void *b, int c, size_t len);', args: [['b', 'la zone à remplir'], ['c', 'l’octet à écrire (converti en unsigned char)'], ['len', 'nombre d’octets']],
    ret: 'Le pointeur b.',
    ex: x`int tab[64];
memset(tab, 0, sizeof(tab));` },
  { id: 'bzero', name: 'bzero', r: 'C', cat: '<strings.h>', glyph: '000',
    desc: 'Met n octets à zéro. Ancêtre de memset, toujours dans la Libft.', use: 'Nettoyer une structure avant de l’utiliser.',
    syntax: 'void bzero(void *s, size_t n);', args: [['s', 'la zone à effacer'], ['n', 'nombre d’octets']],
    ret: 'Rien (void).',
    ex: x`struct sockaddr_in addr;
bzero(&addr, sizeof(addr));` },
  { id: 'atoi', name: 'atoi', r: 'C', cat: '<stdlib.h>', glyph: '"42"',
    desc: 'Convertit le début d’une chaîne en int : espaces, un signe, puis des chiffres.', use: 'Lire les arguments de push_swap ou de Philosophers.',
    syntax: 'int atoi(const char *str);', args: [['str', 'la chaîne à convertir']],
    ret: 'L’entier lu. Aucun moyen de détecter une erreur ou un dépassement : préférer strtol.',
    ex: x`int n = atoi(argv[1]); // "  -42abc" donne -42` },
  { id: 'strlcpy', name: 'strlcpy', r: 'C', cat: '<string.h> (BSD)', glyph: '⧉',
    desc: 'Copie une chaîne dans un buffer de taille donnée, toujours terminée par \'\\0\'.', use: 'Copier sans déborder ; une fonction classique de la Libft.',
    syntax: 'size_t strlcpy(char *dst, const char *src, size_t dstsize);', args: [['dst', 'le buffer de destination'], ['src', 'la chaîne source'], ['dstsize', 'la taille totale de dst']],
    ret: 'La longueur de src. Si elle est ≥ dstsize, la copie a été tronquée.',
    ex: x`char name[16];
if (strlcpy(name, src, sizeof(name)) >= sizeof(name))
    ft_putstr("tronqué\n");` },
  { id: 'abs', name: 'abs', r: 'C', cat: '<stdlib.h>', glyph: '|n|',
    desc: 'Valeur absolue d’un entier.', use: 'Calculer une distance, un écart entre deux valeurs.',
    syntax: 'int abs(int i);', args: [['i', 'l’entier']],
    ret: 'La valeur absolue de i (indéfini pour INT_MIN).',
    ex: x`int dist = abs(x2 - x1) + abs(y2 - y1);` },
  { id: 'puts', name: 'puts', r: 'C', cat: '<stdio.h>', glyph: '¶',
    desc: 'Écrit une chaîne sur la sortie standard, suivie d’un retour à la ligne.', use: 'Afficher un message simple sans format.',
    syntax: 'int puts(const char *s);', args: [['s', 'la chaîne à afficher']],
    ret: 'Un nombre positif si tout va bien, EOF en cas d’erreur.',
    ex: x`puts("Hello, 42!");` },
  { id: 'putchar', name: 'putchar', r: 'C', cat: '<stdio.h>', glyph: "'c'",
    desc: 'Écrit un seul caractère sur la sortie standard.', use: 'La toute première fonction de la Piscine (en version ft_putchar avec write).',
    syntax: 'int putchar(int c);', args: [['c', 'le caractère à écrire']],
    ret: 'Le caractère écrit, ou EOF en cas d’erreur.',
    ex: x`putchar('4');
putchar('2');
putchar('\n');` },
  // ---------------------------------------------------------------- peu communes
  { id: 'strcmp', name: 'strcmp', r: 'U', cat: '<string.h>', glyph: '⇄',
    desc: 'Compare deux chaînes caractère par caractère, dans l’ordre ASCII.', use: 'Trier des mots, reconnaître une commande comme "exit".',
    syntax: 'int strcmp(const char *s1, const char *s2);', args: [['s1, s2', 'les chaînes à comparer']],
    ret: '0 si égales, un nombre négatif si s1 < s2, positif si s1 > s2.',
    ex: x`if (strcmp(cmd, "exit") == 0)
    return (builtin_exit(args));` },
  { id: 'strrchr', name: 'strrchr', r: 'U', cat: '<string.h>', glyph: 'c←',
    desc: 'Cherche la dernière occurrence d’un caractère dans une chaîne.', use: 'Trouver l’extension d’un fichier ou le dernier \'/\' d’un chemin.',
    syntax: 'char *strrchr(const char *s, int c);', args: [['s', 'la chaîne'], ['c', 'le caractère cherché']],
    ret: 'Un pointeur vers la dernière occurrence, ou NULL.',
    ex: x`char *ext = strrchr(file, '.');
if (!ext || strcmp(ext, ".ber"))
    error("map invalide");` },
  { id: 'memcpy', name: 'memcpy', r: 'U', cat: '<string.h>', glyph: '▤→▤',
    desc: 'Copie n octets d’une zone mémoire vers une autre. Les zones ne doivent pas se chevaucher.', use: 'Copier une structure, un tableau, un morceau de buffer.',
    syntax: 'void *memcpy(void *dst, const void *src, size_t n);', args: [['dst', 'destination'], ['src', 'source'], ['n', 'nombre d’octets']],
    ret: 'Le pointeur dst.',
    ex: x`memcpy(copy, pixels, w * h * sizeof(int));` },
  { id: 'memmove', name: 'memmove', r: 'U', cat: '<string.h>', glyph: '▤⤳',
    desc: 'Comme memcpy, mais fonctionne même si les deux zones se chevauchent.', use: 'Décaler des éléments dans le même tableau.',
    syntax: 'void *memmove(void *dst, const void *src, size_t len);', args: [['dst', 'destination'], ['src', 'source'], ['len', 'nombre d’octets']],
    ret: 'Le pointeur dst.',
    ex: x`// retire le premier élément
memmove(tab, tab + 1, (n - 1) * sizeof(*tab));` },
  { id: 'calloc', name: 'calloc', r: 'U', cat: '<stdlib.h>', glyph: '[0]×n',
    desc: 'Alloue un tableau de count éléments et le remplit de zéros.', use: 'Avoir une mémoire propre dès le départ, sans memset.',
    syntax: 'void *calloc(size_t count, size_t size);', args: [['count', 'nombre d’éléments'], ['size', 'taille d’un élément']],
    ret: 'Un pointeur vers la zone allouée, ou NULL si l’allocation échoue.',
    ex: x`int *visited = calloc(w * h, sizeof(int));
if (!visited)
    return (NULL);` },
  { id: 'strtol', name: 'strtol', r: 'U', cat: '<stdlib.h>', glyph: '0x2A',
    desc: 'Convertit une chaîne en long, dans la base de ton choix, en signalant où la lecture s’arrête.', use: 'Le atoi sérieux : détecter les erreurs et les dépassements.',
    syntax: 'long strtol(const char *str, char **endptr, int base);', args: [['str', 'la chaîne'], ['endptr', 'reçoit l’adresse du premier caractère non lu'], ['base', 'de 2 à 36, ou 0 pour deviner (0x, 0…)']],
    ret: 'La valeur lue ; LONG_MAX ou LONG_MIN avec errno = ERANGE en cas de dépassement.',
    ex: x`char *end;
long v = strtol(arg, &end, 10);
if (*end || errno == ERANGE)
    error("nombre invalide");` },
  { id: 'rand', name: 'rand', r: 'U', cat: '<stdlib.h>', glyph: '⚄',
    desc: 'Donne un entier pseudo-aléatoire. srand fixe la graine.', use: 'Mélanger des données de test, placer des ennemis au hasard.',
    syntax: 'int rand(void);\nvoid srand(unsigned seed);', args: [['seed', 'la graine passée à srand']],
    ret: 'Un entier entre 0 et RAND_MAX. Pas assez sûr pour de la cryptographie.',
    ex: x`srand(time(NULL));
int de = rand() % 6 + 1;` },
  { id: 'exit', name: 'exit', r: 'U', cat: '<stdlib.h>', glyph: '⏻',
    desc: 'Termine le programme proprement : vide les buffers, appelle les fonctions atexit, puis rend le code de sortie.', use: 'Quitter après une erreur fatale, ou depuis un processus enfant.',
    syntax: 'void exit(int status);', args: [['status', 'le code de sortie (0 = succès, EXIT_FAILURE = échec)']],
    ret: 'Ne revient jamais.',
    ex: x`if (pid == 0)
{
    run_child(cmd);
    exit(127);
}` },
  { id: 'strnstr', name: 'strnstr', r: 'U', cat: '<string.h> (BSD)', glyph: '⌕',
    desc: 'Cherche une sous-chaîne dans les len premiers caractères d’une chaîne.', use: 'Une recherche bornée, au programme de la Libft.',
    syntax: 'char *strnstr(const char *haystack, const char *needle, size_t len);', args: [['haystack', 'la botte de foin'], ['needle', 'l’aiguille'], ['len', 'nombre max de caractères explorés']],
    ret: 'Un pointeur vers le début de la sous-chaîne trouvée, haystack si needle est vide, sinon NULL.',
    ex: x`if (strnstr(line, "42", ft_strlen(line)))
    count++;` },
  // ---------------------------------------------------------------- rares
  { id: 'strdup', name: 'strdup', r: 'R', cat: '<string.h>', glyph: '"s"²',
    desc: 'Alloue une copie d’une chaîne avec malloc.', use: 'Garder une chaîne qui doit survivre à son buffer d’origine.',
    syntax: 'char *strdup(const char *s1);', args: [['s1', 'la chaîne à copier']],
    ret: 'La nouvelle chaîne (à libérer avec free), ou NULL si l’allocation échoue.',
    ex: x`char *copy = strdup(line);
if (!copy)
    return (NULL);
/* ... */
free(copy);` },
  { id: 'snprintf', name: 'snprintf', r: 'R', cat: '<stdio.h>', glyph: '%s→▯',
    desc: 'Écrit du texte formaté dans un buffer, sans dépasser sa taille.', use: 'Construire un chemin ou un message en toute sécurité.',
    syntax: 'int snprintf(char *str, size_t size, const char *format, ...);', args: [['str', 'le buffer'], ['size', 'sa taille'], ['format', 'le format, comme printf']],
    ret: 'Le nombre de caractères qui auraient été écrits sans limite (hors \'\\0\').',
    ex: x`char path[256];
snprintf(path, sizeof(path), "%s/%s", dir, cmd);` },
  { id: 'qsort', name: 'qsort', r: 'R', cat: '<stdlib.h>', glyph: '⇅',
    desc: 'Trie un tableau de n’importe quel type, avec ta fonction de comparaison.', use: 'Trier sans réécrire un tri, pour n’importe quelle structure.',
    syntax: 'void qsort(void *base, size_t nel, size_t width,\n    int (*compar)(const void *, const void *));', args: [['base', 'le tableau'], ['nel', 'nombre d’éléments'], ['width', 'taille d’un élément'], ['compar', 'renvoie <0, 0 ou >0']],
    ret: 'Rien : le tableau est trié sur place.',
    ex: x`int cmp(const void *a, const void *b)
{
    return (*(int *)a > *(int *)b) - (*(int *)a < *(int *)b);
}
qsort(tab, n, sizeof(int), cmp);` },
  { id: 'perror', name: 'perror', r: 'R', cat: '<stdio.h>', glyph: '⚠',
    desc: 'Affiche sur la sortie d’erreur ton message suivi de la description de errno.', use: 'Expliquer pourquoi un open ou un execve a échoué.',
    syntax: 'void perror(const char *s);', args: [['s', 'un préfixe, souvent le nom du programme ou du fichier']],
    ret: 'Rien.',
    ex: x`int fd = open(file, O_RDONLY);
if (fd < 0)
    perror(file); // infile: No such file or directory` },
  { id: 'strerror', name: 'strerror', r: 'R', cat: '<string.h>', glyph: 'E→"…"',
    desc: 'Traduit un numéro d’erreur en phrase lisible.', use: 'Composer tes propres messages d’erreur, façon bash.',
    syntax: 'char *strerror(int errnum);', args: [['errnum', 'le code d’erreur, souvent errno']],
    ret: 'Une chaîne décrivant l’erreur (à ne pas modifier ni libérer).',
    ex: x`ft_dprintf(2, "minishell: %s: %s\n", path, strerror(errno));` },
  { id: 'getenv', name: 'getenv', r: 'R', cat: '<stdlib.h>', glyph: '$PATH',
    desc: 'Lit la valeur d’une variable d’environnement.', use: 'Récupérer PATH, HOME ou USER.',
    syntax: 'char *getenv(const char *name);', args: [['name', 'le nom de la variable, sans le $']],
    ret: 'Un pointeur vers la valeur, ou NULL si la variable n’existe pas.',
    ex: x`char *home = getenv("HOME");
if (home)
    chdir(home);` },
  { id: 'strtok', name: 'strtok', r: 'R', cat: '<string.h>', glyph: 'a|b|c',
    desc: 'Découpe une chaîne en morceaux selon des séparateurs, en modifiant la chaîne.', use: 'Séparer des mots ; à manier avec prudence (état caché, pas réentrante).',
    syntax: 'char *strtok(char *str, const char *sep);', args: [['str', 'la chaîne au premier appel, NULL ensuite'], ['sep', 'les caractères séparateurs']],
    ret: 'Le morceau suivant, ou NULL quand il n’y en a plus.',
    ex: x`for (char *w = strtok(line, " \t"); w; w = strtok(NULL, " \t"))
    puts(w);` },
  // ---------------------------------------------------------------- épiques
  { id: 'realloc', name: 'realloc', r: 'E', cat: '<stdlib.h>', glyph: '▭⇢▭▭',
    desc: 'Change la taille d’une zone allouée, en la déplaçant si besoin et en gardant son contenu.', use: 'Faire grandir un tableau dynamique.',
    syntax: 'void *realloc(void *ptr, size_t size);', args: [['ptr', 'la zone actuelle (ou NULL)'], ['size', 'la nouvelle taille']],
    ret: 'Le nouveau pointeur, ou NULL en cas d’échec (et l’ancienne zone reste valide).',
    ex: x`int *tmp = realloc(tab, cap * 2 * sizeof(int));
if (!tmp)
    return (free(tab), NULL);
tab = tmp;
cap *= 2;` },
  { id: 'longjmp', name: 'setjmp / longjmp', r: 'E', cat: '<setjmp.h>', glyph: '↶',
    desc: 'setjmp mémorise un point du programme ; longjmp y saute depuis n’importe où, même plusieurs fonctions plus bas.', use: 'Gérer une erreur profonde d’un seul bond. Puissant et dangereux.',
    syntax: 'int setjmp(jmp_buf env);\nvoid longjmp(jmp_buf env, int val);', args: [['env', 'le point de retour mémorisé'], ['val', 'la valeur que setjmp renverra au retour']],
    ret: 'setjmp renvoie 0 la première fois, puis val après un longjmp.',
    ex: x`jmp_buf env;
if (setjmp(env) == 0)
    parse(input, env);   // peut faire longjmp(env, 1)
else
    puts("erreur de syntaxe");` },
  { id: 'va_arg', name: 'va_arg', r: 'E', cat: '<stdarg.h>', glyph: '...',
    desc: 'Lit un par un les arguments d’une fonction variadique.', use: 'Le cœur de ft_printf.',
    syntax: 'void va_start(va_list ap, last);\ntype va_arg(va_list ap, type);\nvoid va_end(va_list ap);', args: [['ap', 'le curseur sur les arguments'], ['last', 'le dernier paramètre nommé'], ['type', 'le type de l’argument suivant']],
    ret: 'va_arg renvoie l’argument suivant, du type demandé.',
    ex: x`int sum(int n, ...)
{
    va_list ap;
    int     s = 0;

    va_start(ap, n);
    while (n--)
        s += va_arg(ap, int);
    va_end(ap);
    return (s);
}` },
  { id: 'bsearch', name: 'bsearch', r: 'E', cat: '<stdlib.h>', glyph: '½½',
    desc: 'Recherche dichotomique dans un tableau trié : coupe en deux à chaque étape.', use: 'Trouver un élément parmi un million en une vingtaine de comparaisons.',
    syntax: 'void *bsearch(const void *key, const void *base, size_t nel,\n    size_t width, int (*compar)(const void *, const void *));', args: [['key', 'ce qu’on cherche'], ['base', 'le tableau trié'], ['nel, width', 'nombre et taille des éléments'], ['compar', 'la même comparaison que pour qsort']],
    ret: 'Un pointeur vers l’élément trouvé, ou NULL.',
    ex: x`int *hit = bsearch(&target, tab, n, sizeof(int), cmp);` },
  // ---------------------------------------------------------------- légendaires
  { id: 'strlen', name: 'strlen', r: 'L', cat: '<string.h>', glyph: '|s|',
    desc: 'Compte les caractères d’une chaîne jusqu’au \'\\0\' final, sans le compter.', use: 'Partout. La première fonction de la Libft, et la plus réécrite au monde.',
    syntax: 'size_t strlen(const char *s);', args: [['s', 'une chaîne terminée par \'\\0\'']],
    ret: 'Le nombre de caractères avant le \'\\0\'.',
    ex: x`size_t ft_strlen(const char *s)
{
    size_t i = 0;

    while (s[i])
        i++;
    return (i);
}`,
    art: x`
   s ──▶ ┌─┬─┬─┬─┬─┬──┐
         │4│2│ │!│?│\0│
         └─┴─┴─┴─┴─┴──┘
          1 2 3 4 5  ✦
     ═══════════════▶
       return (5);` },
  { id: 'printf', name: 'printf', r: 'L', cat: '<stdio.h>', glyph: '%d',
    desc: 'Affiche du texte formaté : %d, %s, %x, %p… remplacés par les arguments.', use: 'Afficher n’importe quoi. Recodé dans ft_printf.',
    syntax: 'int printf(const char *format, ...);', args: [['format', 'le texte avec ses conversions %'], ['...', 'une valeur par conversion']],
    ret: 'Le nombre de caractères affichés, ou un nombre négatif en cas d’erreur.',
    ex: x`printf("%s a %d ans (%#x)\n", name, age, age);
// mimi a 21 ans (0x15)`,
    art: x`
   ╭─────────────────────╮
   │ "%s %d %x %p %%"    │
   ╰──┬──┬──┬──┬─────────╯
      ▼  ▼  ▼  ▼
     hi 42 2a 0x7ff… %
   ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓
     > stdout_` },
  { id: 'free', name: 'free', r: 'L', cat: '<stdlib.h>', glyph: '∅',
    desc: 'Rend au système une zone allouée par malloc, calloc ou realloc.', use: 'Éviter les fuites mémoire. Un seul free par malloc, jamais deux.',
    syntax: 'void free(void *ptr);', args: [['ptr', 'le pointeur renvoyé par malloc (ou NULL, sans effet)']],
    ret: 'Rien. Le pointeur ne doit plus être utilisé ensuite.',
    ex: x`free(line);
line = NULL; // évite le double free`,
    art: x`
     ┌──┐ ┌──┐ ┌──┐
     │▓▓│ │▓▓│ │  │
     └──┘ └──┘ └──┘
       ·  ✧  ·  ✧
     ✧   ░░░░    ·
       ░░    ░░
     ·   free();  ✧
       · leaks: 0 ·` },
  // ---------------------------------------------------------------- mythique
  { id: 'malloc', name: 'malloc', r: 'M', cat: '<stdlib.h>', glyph: '▒▒▒',
    desc: 'Réserve size octets sur le tas et te donne leur adresse. Le contenu n’est pas initialisé.', use: 'Toute donnée dont la taille n’est connue qu’à l’exécution.',
    syntax: 'void *malloc(size_t size);', args: [['size', 'le nombre d’octets voulus']],
    ret: 'Un pointeur vers la zone, ou NULL si la mémoire manque. Toujours vérifier.',
    ex: x`char *s = malloc(len + 1);
if (!s)
    return (NULL);
s[len] = '\0';`,
    art: x`
        ╔═══ HEAP ═══╗
        ║▓▓░░▓▓▓░░░▓▓║
        ║░░▓▓▓▓░░▓▓░░║
        ║▓▓▓░░★░░▓▓▓▓║
        ║░░▓▓░░░▓▓░░▓║
        ╚══════╤═════╝
               │ 0x7ffee4…
        void *p = malloc(n);` },
];
