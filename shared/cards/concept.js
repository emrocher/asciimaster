// Collection « Concepts informatiques ». syntax = la définition en une ligne, args = mots-clés.
const x = String.raw;
export default [
  // ---------------------------------------------------------------- communes
  { id: 'bit', name: 'Bit', r: 'C', cat: 'données', glyph: '0|1',
    desc: 'La plus petite information possible : 0 ou 1.', use: 'Tout ce qu’un ordinateur stocke est fait de bits.',
    syntax: '1 bit = 2 valeurs', args: [['Opérateurs', '& | ^ ~ << >>']], ret: '-',
    ex: x`int is_odd = n & 1;
int x8 = n << 3;` },
  { id: 'octet', name: 'Octet', r: 'C', cat: 'données', glyph: '8b',
    desc: 'Huit bits, soit 256 valeurs (0 à 255). C’est aussi la monnaie de ce jeu.', use: 'L’unité de mesure de la mémoire. Un char fait un octet.',
    syntax: '1 octet = 8 bits = 0x00 à 0xFF', args: [['Ko, Mo, Go', 'multiples de 1000 (ou 1024 pour Kio, Mio…)']], ret: '-',
    ex: x`sizeof(char) == 1
0b00101010 == 42 == 0x2A` },
  { id: 'variable', name: 'Variable', r: 'C', cat: 'base', glyph: 'x=',
    desc: 'Un nom donné à une case mémoire qui contient une valeur d’un certain type.', use: 'Retenir une information pendant que le programme tourne.',
    syntax: 'type nom = valeur;', args: [['Portée', 'où elle existe'], ['Type', 'int, char, double…']], ret: '-',
    ex: x`int age = 21;
char initiale = 'M';` },
  { id: 'loop', name: 'Boucle', r: 'C', cat: 'base', glyph: '↻',
    desc: 'Répéter des instructions tant qu’une condition est vraie.', use: 'Parcourir un tableau, attendre un événement. Gare aux boucles infinies.',
    syntax: 'while (condition) { … }', args: [['while', 'la seule autorisée par la Norme'], ['for', 'pour compter']], ret: '-',
    ex: x`int i = 0;
while (i < 10)
    i++;` },
  { id: 'function', name: 'Fonction', r: 'C', cat: 'base', glyph: 'f()',
    desc: 'Un bloc de code nommé, qui prend des paramètres et peut renvoyer une valeur.', use: 'Découper un programme en petits morceaux lisibles (25 lignes max à 42).',
    syntax: 'type nom(paramètres) { … }', args: [['Prototype', 'déclaration dans le .h'], ['return', 'la valeur rendue']], ret: '-',
    ex: x`int add(int a, int b)
{
    return (a + b);
}` },
  { id: 'boolean', name: 'Booléen', r: 'C', cat: 'données', glyph: 'T/F',
    desc: 'Une valeur vraie ou fausse. En C, 0 est faux et tout le reste est vrai.', use: 'Toutes les conditions des if et des while.',
    syntax: '&& || !', args: [['&&', 'et (s’arrête au premier faux)'], ['||', 'ou (s’arrête au premier vrai)']], ret: '-',
    ex: x`if (ptr && *ptr)
    use(ptr);` },
  { id: 'compiler', name: 'Compilateur', r: 'C', cat: 'outils', glyph: '.c→⚙',
    desc: 'Le programme qui traduit ton code source en langage machine.', use: 'cc transforme tes .c en exécutable ; les flags -Wall -Wextra -Werror traquent les erreurs.',
    syntax: 'cc -Wall -Wextra -Werror *.c -o prog', args: [['Étapes', 'préprocesseur, compilation, assemblage, édition de liens'], ['-g', 'infos de debug'], ['-fsanitize=address', 'détecte les erreurs mémoire']], ret: 'Un exécutable, ou des erreurs.',
    ex: x`$ cc -Wall -Wextra -Werror main.c -o hello
$ ./hello` },
  { id: 'header', name: 'Fichier header', r: 'C', cat: 'outils', glyph: '.h',
    desc: 'Un fichier .h qui déclare les prototypes, structures et macros partagés entre plusieurs .c.', use: 'Que tous tes fichiers se connaissent. Protégé par des include guards.',
    syntax: '#include "libft.h"', args: [['Guards', '#ifndef / #define / #endif'], ['<> ou ""', 'système ou local']], ret: '-',
    ex: x`#ifndef LIBFT_H
# define LIBFT_H
size_t ft_strlen(const char *s);
#endif` },
  { id: 'comment', name: 'Commentaire', r: 'C', cat: 'base', glyph: '//',
    desc: 'Du texte ignoré par le compilateur, écrit pour les humains.', use: 'Expliquer pourquoi, pas comment. La Norme les interdit dans le corps des fonctions.',
    syntax: '/* … */ ou // …', args: [], ret: '-', ex: x`/* renvoie la taille sans le '\0' */` },
  { id: 'string', name: 'Chaîne de caractères', r: 'C', cat: 'données', glyph: '"\\0"',
    desc: 'En C, un tableau de char terminé par le caractère nul \'\\0\'.', use: 'Tout le texte en C. Oublier le \'\\0\', c’est lire n’importe quoi.',
    syntax: 'char s[] = "42";  // {\'4\', \'2\', \'\\0\'}', args: [['\\0', 'marque la fin'], ['Littéral', '"..." est en lecture seule']], ret: '-',
    ex: x`char s[] = "hey";
sizeof(s) == 4   // h e y \0` },
  // ---------------------------------------------------------------- peu communes
  { id: 'pointer', name: 'Pointeur', r: 'U', cat: 'mémoire', glyph: '*&',
    desc: 'Une variable qui contient l’adresse d’une autre. * pour aller voir ce qu’il y a à l’adresse, & pour prendre l’adresse.', use: 'Modifier une variable depuis une fonction, parcourir la mémoire, tout le C.',
    syntax: 'int *p = &n;', args: [['*p', 'la valeur pointée'], ['&n', 'l’adresse de n'], ['NULL', 'ne pointe vers rien']], ret: '-',
    ex: x`int n = 21;
int *p = &n;
*p = 42;   // n vaut 42` },
  { id: 'makefile', name: 'Makefile', r: 'U', cat: 'outils', glyph: 'make',
    desc: 'La recette de compilation : make ne recompile que ce qui a changé.', use: 'Obligatoire dans chaque projet : all, clean, fclean, re, $(NAME).',
    syntax: 'cible: dépendances\n\tcommande', args: [['$@', 'la cible'], ['$<', 'la première dépendance'], ['.PHONY', 'cibles qui ne sont pas des fichiers']], ret: '-',
    ex: x`NAME = libft.a
all: $(NAME)
$(NAME): $(OBJ)
	ar rcs $@ $^` },
  { id: 'fd', name: 'Descripteur de fichier', r: 'U', cat: 'unix', glyph: 'fd',
    desc: 'Un petit entier qui représente un fichier ouvert. 0 = entrée, 1 = sortie, 2 = erreurs.', use: 'Sous Unix, tout est fichier : terminaux, pipes, sockets.',
    syntax: '0 stdin · 1 stdout · 2 stderr', args: [['open', 'en donne un nouveau'], ['close', 'le rend']], ret: '-',
    ex: x`$ ./prog 2> erreurs.log
$ ls /proc/self/fd` },
  { id: 'process', name: 'Processus', r: 'U', cat: 'unix', glyph: 'PID',
    desc: 'Un programme en cours d’exécution, avec sa mémoire, ses fichiers ouverts et son numéro (PID).', use: 'Chaque commande lancée dans un shell devient un processus.',
    syntax: 'parent → fork → enfant', args: [['PID', 'son identifiant'], ['PPID', 'celui de son parent']], ret: '-',
    ex: x`$ ps -o pid,ppid,comm
  PID  PPID COMM
 4242  4241 minishell` },
  { id: 'stack_mem', name: 'Pile d’exécution', r: 'U', cat: 'mémoire', glyph: '▤▤',
    desc: 'La mémoire automatique des fonctions : variables locales, paramètres, adresses de retour. Libérée au retour.', use: 'Rapide, mais petite : trop de récursion et c’est le stack overflow.',
    syntax: 'environ 8 Mo par thread', args: [['Cadre', 'un par appel de fonction'], ['Durée', 'jusqu’au return']], ret: '-',
    ex: x`char *bad(void)
{
    char s[] = "oups";
    return (s); // adresse sur la pile : invalide !
}` },
  { id: 'heap', name: 'Tas', r: 'U', cat: 'mémoire', glyph: '▒▒',
    desc: 'La mémoire qu’on réserve soi-même avec malloc et qu’on rend avec free.', use: 'Les données qui doivent survivre à la fonction qui les crée.',
    syntax: 'malloc → … → free', args: [['Durée', 'jusqu’au free'], ['Taille', 'beaucoup plus grande que la pile']], ret: '-',
    ex: x`char *ok(void)
{
    return (strdup("ça marche"));
}` },
  { id: 'struct', name: 'Structure', r: 'U', cat: 'données', glyph: '{ }',
    desc: 'Un type qui regroupe plusieurs champs de types différents sous un seul nom.', use: 'Représenter un philosophe, un joueur, un pixel.',
    syntax: 'typedef struct s_x { … } t_x;', args: [['.', 'accès direct'], ['->', 'accès via un pointeur']], ret: '-',
    ex: x`typedef struct s_philo
{
    int  id;
    long last_meal;
}   t_philo;` },
  { id: 'ascii', name: 'ASCII', r: 'U', cat: 'données', glyph: 'A=65',
    desc: 'La table qui associe 128 caractères à des nombres : \'A\' = 65, \'a\' = 97, \'0\' = 48.', use: 'Convertir un chiffre en caractère, passer en majuscules. Et dessiner des poissons.',
    syntax: 'char c = 65;  // \'A\'', args: [['32', 'l’espace'], ['127', 'DEL'], ['0–31', 'caractères de contrôle']], ret: '-',
    ex: x`'7' - '0' == 7
'a' - 32 == 'A'` },
  // ---------------------------------------------------------------- rares
  { id: 'thread', name: 'Thread', r: 'R', cat: 'concurrence', glyph: '≋',
    desc: 'Un fil d’exécution à l’intérieur d’un processus. Les threads d’un même processus partagent sa mémoire.', use: 'Faire plusieurs choses en même temps : un thread par philosophe.',
    syntax: 'pthread_create / pthread_join', args: [['Partage', 'même mémoire, attention aux conflits'], ['join', 'attendre la fin']], ret: '-',
    ex: x`pthread_t t;
pthread_create(&t, NULL, routine, &philo);
pthread_join(t, NULL);` },
  { id: 'mutex', name: 'Mutex', r: 'R', cat: 'concurrence', glyph: '[⊸]',
    desc: 'Un verrou : un seul thread à la fois peut entrer dans la zone protégée.', use: 'Protéger une fourchette, un compteur partagé, un affichage.',
    syntax: 'lock → section critique → unlock', args: [['lock', 'attend que le verrou soit libre'], ['unlock', 'le libère']], ret: '-',
    ex: x`pthread_mutex_lock(&fork[i]);
eat(philo);
pthread_mutex_unlock(&fork[i]);` },
  { id: 'memory_leak', name: 'Fuite mémoire', r: 'R', cat: 'mémoire', glyph: '▒→?',
    desc: 'De la mémoire allouée qu’on ne libère jamais et dont on a perdu l’adresse.', use: 'L’ennemie de chaque correction. À traquer avec valgrind ou leaks.',
    syntax: 'malloc sans free', args: [['valgrind', '--leak-check=full'], ['leaks', 'sur macOS']], ret: '-',
    ex: x`$ valgrind --leak-check=full ./prog
definitely lost: 42 bytes in 1 blocks` },
  { id: 'norminette', name: 'Norminette', r: 'R', cat: '42', glyph: 'OK!',
    desc: 'L’outil qui vérifie que ton code respecte la Norme de 42 : 25 lignes par fonction, 5 fonctions par fichier, pas de for…', use: 'Le premier test de chaque correction. Une erreur, et c’est 0.',
    syntax: 'norminette [fichiers]', args: [['25', 'lignes max par fonction'], ['80', 'colonnes max'], ['4', 'paramètres max']], ret: 'OK! ou Error!',
    ex: x`$ norminette ft_strlen.c
ft_strlen.c: OK!` },
  { id: 'undefined_behavior', name: 'Comportement indéfini', r: 'R', cat: 'C', glyph: '¿?',
    desc: 'Ce que le standard C ne définit pas : lire hors d’un tableau, déborder un int signé… Tout peut arriver, même que ça marche.', use: 'Comprendre pourquoi ça plante chez le correcteur et pas chez toi.',
    syntax: 'UB', args: [['Exemples', 'pointeur NULL, variable non initialisée'], ['Outil', '-fsanitize=undefined']], ret: '-',
    ex: x`int t[3];
t[3] = 42;   // UB
int i = INT_MAX + 1; // UB` },
  { id: 'tcp_ip', name: 'TCP/IP', r: 'R', cat: 'réseau', glyph: '⇄',
    desc: 'Les protocoles d’Internet : IP achemine les paquets d’une adresse à l’autre, TCP garantit qu’ils arrivent tous et dans l’ordre.', use: 'Le web, ssh, IRC : tout passe par là.',
    syntax: 'IP:port', args: [['Handshake', 'SYN, SYN-ACK, ACK'], ['UDP', 'plus rapide, sans garantie']], ret: '-',
    ex: x`127.0.0.1:8080
192.168.1.42:6667` },
  // ---------------------------------------------------------------- épiques
  { id: 'race_condition', name: 'Data race', r: 'E', cat: 'concurrence', glyph: '⚡≋',
    desc: 'Deux threads accèdent à la même donnée en même temps, dont au moins un écrit, sans verrou. Le résultat dépend du hasard.', use: 'Le bug le plus vicieux de Philosophers. Se traque avec -fsanitize=thread ou helgrind.',
    syntax: 'lecture + écriture simultanées', args: [['Solution', 'mutex autour de l’accès'], ['Outil', 'valgrind --tool=helgrind']], ret: '-',
    ex: x`// deux threads :
counter++;  // lire, ajouter, écrire
// 1 000 000 × 2 = 1 347 852 ?!` },
  { id: 'deadlock', name: 'Interblocage', r: 'E', cat: 'concurrence', glyph: '⟲⟳',
    desc: 'Chaque thread attend un verrou tenu par l’autre. Plus personne n’avance, pour toujours.', use: 'Le dîner des philosophes tourne au drame si tout le monde prend sa fourchette gauche en même temps.',
    syntax: 'A attend B, B attend A', args: [['Solution', 'toujours prendre les verrous dans le même ordre'], ['Astuce', 'les pairs commencent par la droite']], ret: '-',
    ex: x`// thread 1        // thread 2
lock(a);            lock(b);
lock(b); // ⏳      lock(a); // ⏳` },
  { id: 'zombie', name: 'Processus zombie', r: 'E', cat: 'unix', glyph: '☠',
    desc: 'Un processus enfant terminé que son parent n’a pas encore attendu avec wait. Il ne fait plus rien, mais occupe toujours une place.', use: 'Toujours faire un waitpid sur ses enfants.',
    syntax: 'état Z dans ps', args: [['Orphelin', 'adopté par init si le parent meurt'], ['Solution', 'wait / waitpid']], ret: '-',
    ex: x`$ ps aux | grep Z
mimi  4243  0.0  0.0  0  0  Z  <defunct>` },
  // ---------------------------------------------------------------- légendaires
  { id: 'kernel', name: 'Noyau', r: 'L', cat: 'système', glyph: '◉',
    desc: 'Le cœur du système d’exploitation : il partage le processeur, la mémoire et les périphériques entre tous les programmes.', use: 'Chaque appel système (read, write, fork…) est une demande faite au noyau.',
    syntax: 'espace utilisateur ⇄ syscall ⇄ noyau', args: [['Linux', 'créé par Linus Torvalds en 1991'], ['Ring 0', 'tous les droits sur la machine']], ret: '-',
    ex: x`$ uname -r
6.1.0-42-amd64`,
    art: x`
        ┌──── programmes ────┐
        │  bash  vim  minishell
        └─────────┬──────────┘
            syscall│
          ╔════════▼════════╗
          ║     KERNEL      ║
          ╚═══╤════╤════╤═══╝
             CPU  RAM  disque` },
  { id: 'turing_machine', name: 'Machine de Turing', r: 'L', cat: 'théorie', glyph: '▢▣▢',
    desc: 'Un ruban infini, une tête qui lit et écrit, une table de règles. Alan Turing a montré en 1936 que cela suffit pour calculer tout ce qui est calculable.', use: 'La définition même de l’ordinateur. Un langage est « Turing-complet » s’il peut tout calculer.',
    syntax: '(état, symbole) → (écrire, bouger, nouvel état)', args: [['Ruban', 'la mémoire'], ['Arrêt', 'aucun programme ne peut prédire si un autre s’arrête']], ret: '-',
    ex: x`q0, 1 → 0, R, q1
q1, _ → 1, L, halt`,
    art: x`
   ┌─┬─┬─┬─┬─┬─┬─┬─┬─┬─┐
 … │ │1│0│1│1│0│ │ │ │ │ …
   └─┴─┴─┴─┴▲┴─┴─┴─┴─┴─┘
            │
          ┌─┴─┐
          │ q1│  ← →
          └───┘
        A. Turing, 1936` },
  // ---------------------------------------------------------------- mythique
  { id: 'segfault', name: 'Segmentation fault', r: 'M', cat: 'mémoire', glyph: 'SIGSEGV',
    desc: 'Le programme a touché une adresse mémoire qui ne lui appartient pas, et le noyau l’arrête net avec le signal SIGSEGV.', use: 'Le message le plus redouté de 42. Le trouver avec gdb, lldb ou -fsanitize=address.',
    syntax: 'zsh: segmentation fault  ./a.out', args: [['Causes', 'pointeur NULL, free puis lecture, débordement'], ['Signal', 'SIGSEGV (11)'], ['Code', '139 = 128 + 11']], ret: '-',
    ex: x`char *p = NULL;
*p = 'x';
// zsh: segmentation fault (core dumped)`,
    art: x`
     ▓▓▓▓▓▓▓╲  ╱▓▓▓▓▓▓▓
     ▓▓ 0x0 ▓╲╱▓▓▓▓▓▓▓▓
     ▓▓▓▓▓▓▓╱╲▓▓▓▓▓▓▓▓▓
     ▓▓▓▓▓▓╱  ╲▓▓▓▓▓▓▓▓
           ╱ ╲  ╲
    Segmentation fault
       (core dumped)` },
];
