// Collection « Projets 42 ». Pour ces cartes : syntax = utilisation, args = notions, ret = ce qu’on rend,
// project = fiche du projet. Les cercles suivent le tronc commun classique (ils varient selon les versions du cursus).
const x = String.raw;
const piscine = (id, name, glyph, desc, notions, ex) => ({ id, name, r: 'C', cat: 'Piscine C', glyph, desc,
  use: 'Un des modules de la Piscine, le mois de sélection de 42.', syntax: 'norminette && cc -Wall -Wextra -Werror', args: notions,
  ret: 'Une série d’exercices corrigés par la Moulinette.', ex, project: { cercle: 'Piscine', lang: 'C', team: 'Solo', time: '1 jour' } });
export default [
  // ---------------------------------------------------------------- communes : la Piscine
  { id: 'shell00', name: 'Shell 00', r: 'C', cat: 'Piscine', glyph: '$_', desc: 'Les premiers pas dans le terminal : fichiers, droits, archives, git.',
    use: 'Apprendre à vivre dans un terminal.', syntax: 'ls -l, chmod, tar, git', args: [['Droits', 'rwx et chmod'], ['Git', 'premiers commits']],
    ret: 'Des fichiers avec les bons droits et les bonnes dates.', ex: x`$ ls -l
-rw-r--r--  1 mimi  42  40 Jun  1 23:42 testShell00`, project: { cercle: 'Piscine', lang: 'Shell', team: 'Solo', time: '1 jour' } },
  { id: 'shell01', name: 'Shell 01', r: 'C', cat: 'Piscine', glyph: '|', desc: 'Pipes, variables d’environnement et petits scripts.',
    use: 'Combiner des commandes entre elles.', syntax: 'cmd1 | cmd2', args: [['Pipes', 'enchaîner des commandes'], ['Variables', '$FT_USER, $PATH']],
    ret: 'Des scripts d’une ligne.', ex: x`$ cat /etc/passwd | grep -v '^#' | awk -F: '{print $1}'`, project: { cercle: 'Piscine', lang: 'Shell', team: 'Solo', time: '1 jour' } },
  piscine('c00', 'C 00', 'c', 'Le tout premier module de C : write, boucles, ft_putchar.', [['write', 'afficher un caractère'], ['Boucles', 'while et conditions']], x`void ft_print_alphabet(void);`),
  piscine('c01', 'C 01', '*p', 'Les pointeurs entrent en scène : ft_swap, ft_div_mod.', [['Pointeurs', '*, &'], ['Tableaux', 'parcours']], x`void ft_swap(int *a, int *b);`),
  piscine('c02', 'C 02', '"…"', 'Les chaînes de caractères : copier, tester, transformer.', [['Chaînes', '\\0 final'], ['ASCII', 'tests de caractères']], x`char *ft_strcpy(char *dest, char *src);`),
  piscine('c03', 'C 03', 'cmp', 'Comparer et concaténer des chaînes : strcmp, strcat, strstr.', [['Comparaison', 'ordre ASCII'], ['Concaténation', 'taille des buffers']], x`int ft_strcmp(char *s1, char *s2);`),
  piscine('c04', 'C 04', '10→2', 'Conversions entre nombres et chaînes, dans toutes les bases.', [['Bases', 'binaire, hexa'], ['atoi', 'signes et espaces']], x`void ft_putnbr_base(int nbr, char *base);`),
  piscine('c05', 'C 05', 'f(f)', 'La récursivité : factorielle, puissance, Fibonacci, les huit dames.', [['Récursivité', 'cas de base'], ['Backtracking', 'ten queens']], x`int ft_recursive_factorial(int nb);`),
  piscine('c06', 'C 06', 'argv', 'Les arguments du programme : argc, argv, et les trier.', [['main', 'argc / argv'], ['Tri', 'trier des chaînes']], x`$ ./a.out zz aa mm`),
  piscine('c07', 'C 07', 'malloc', 'La première rencontre avec malloc : ft_strdup, ft_range, ft_split.', [['malloc', 'allocation dynamique'], ['ft_split', 'découpage']], x`char **ft_split(char *str, char *charset);`),
  { id: 'rush00', name: 'Rush 00', r: 'C', cat: 'Piscine · rush', glyph: 'o--o', desc: 'Le premier projet en groupe : dessiner des rectangles en caractères.',
    use: 'Apprendre à coder à plusieurs, en un week-end.', syntax: 'rush(5, 3);', args: [['Groupe', 'se répartir le travail'], ['Boucles', 'lignes et colonnes']],
    ret: 'Un rectangle parfait, sinon gare à la soutenance.', ex: x`o---o
|   |
o---o`, project: { cercle: 'Piscine', lang: 'C', team: '2 à 3', time: '1 week-end' } },
  { id: 'rush01', name: 'Rush 01', r: 'C', cat: 'Piscine · rush', glyph: '4×4', desc: 'Résoudre un puzzle de gratte-ciels sur une grille de 4×4.',
    use: 'Un premier vrai algorithme de recherche, en équipe.', syntax: './rush-01 "4 3 2 1 1 2 2 2 4 3 2 1 1 2 2 2"', args: [['Backtracking', 'essayer, revenir'], ['Contraintes', 'vues des gratte-ciels']],
    ret: 'La grille résolue, ou « Error ».', ex: x`1 2 3 4
2 3 4 1
3 4 1 2
4 1 2 3`, project: { cercle: 'Piscine', lang: 'C', team: '2 à 3', time: '1 week-end' } },
  // ---------------------------------------------------------------- peu communes
  { id: 'born2beroot', name: 'Born2beroot', r: 'U', cat: 'Système', glyph: '⛁', desc: 'Installer et sécuriser une machine virtuelle Debian ou Rocky : partitions chiffrées, sudo strict, SSH sur le port 4242, pare-feu.',
    use: 'Découvrir l’administration système.', syntax: 'VirtualBox + Debian', args: [['LVM', 'partitions chiffrées'], ['Sécurité', 'sudo, ufw, politique de mots de passe'], ['cron', 'monitoring.sh toutes les 10 minutes']],
    ret: 'La signature de ta VM (signature.txt).', ex: x`$ lsblk
$ sudo ufw status
$ ssh mimi@localhost -p 4242`, project: { cercle: '1', lang: 'Système', team: 'Solo', time: '~2 semaines' } },
  { id: 'netpractice', name: 'NetPractice', r: 'U', cat: 'Réseau', glyph: '⊶', desc: 'Dix exercices pour configurer de petits réseaux : adresses IP, masques, passerelles.',
    use: 'Comprendre comment les machines se parlent.', syntax: 'Interface web d’exercices', args: [['IP', 'adresses et masques /24, /30…'], ['Routage', 'passerelles et routes']],
    ret: 'Les 10 niveaux réussis.', ex: x`192.168.1.1/24
masque 255.255.255.0
254 machines possibles`, project: { cercle: '4', lang: 'Réseau', team: 'Solo', time: '~1 semaine' } },
  { id: 'fdf', name: 'FdF', r: 'U', cat: 'Graphisme', glyph: '◇', desc: 'Afficher une carte de hauteurs en fil de fer, en projection isométrique.',
    use: 'Un premier programme graphique avec la MiniLibX.', syntax: './fdf maps/42.fdf', args: [['MiniLibX', 'fenêtre et pixels'], ['Bresenham', 'tracer des lignes'], ['Projection', 'isométrique']],
    ret: 'Une fenêtre avec la carte en 3D.', ex: x`0  0  0  0
0 10 10  0
0  0  0  0`, project: { cercle: '2', lang: 'C', team: 'Solo', time: '~2 semaines' } },
  { id: 'fractol', name: 'fract-ol', r: 'U', cat: 'Graphisme', glyph: '❁', desc: 'Explorer les fractales de Mandelbrot et de Julia, avec zoom à la molette.',
    use: 'Faire des maths très jolies.', syntax: './fractol mandelbrot', args: [['Complexes', 'z = z² + c'], ['Couleurs', 'nombre d’itérations']],
    ret: 'Une fractale navigable.', ex: x`z = 0
repeat: z = z*z + c
until |z| > 2`, project: { cercle: '2', lang: 'C', team: 'Solo', time: '~2 semaines' } },
  { id: 'so_long', name: 'so_long', r: 'U', cat: 'Graphisme', glyph: 'P→E', desc: 'Un petit jeu 2D : ramasser tous les objets et rejoindre la sortie.',
    use: 'Coder son premier jeu.', syntax: './so_long maps/map.ber', args: [['Map', 'murs 1, sol 0, P, C, E'], ['Validation', 'un chemin doit exister (flood fill)']],
    ret: 'Un jeu jouable au clavier.', ex: x`1111111
1P0C0E1
1111111`, project: { cercle: '2', lang: 'C', team: 'Solo', time: '~2 semaines' } },
  { id: 'pipex', name: 'pipex', r: 'U', cat: 'Unix', glyph: '<|>', desc: 'Reproduire « < infile cmd1 | cmd2 > outfile » avec pipe, fork, dup2 et execve.',
    use: 'Comprendre les pipes et les processus.', syntax: './pipex infile "ls -l" "wc -l" outfile', args: [['Processus', 'fork et waitpid'], ['Redirections', 'dup2'], ['PATH', 'trouver les commandes']],
    ret: 'Le même résultat que le shell.', ex: x`$ ./pipex in "grep a" "wc -l" out
# comme : < in grep a | wc -l > out`, project: { cercle: '2', lang: 'C', team: 'Solo', time: '~1 semaine' } },
  { id: 'minitalk', name: 'minitalk', r: 'U', cat: 'Unix', glyph: '⟟·⟟', desc: 'Envoyer un message d’un programme à un autre avec seulement deux signaux, SIGUSR1 et SIGUSR2.',
    use: 'Comprendre les signaux, bit par bit.', syntax: './server\n./client <PID> "message"', args: [['Signaux', 'SIGUSR1 = 0, SIGUSR2 = 1'], ['Bits', 'décaler et masquer']],
    ret: 'Le message affiché par le serveur.', ex: x`$ ./server
PID: 4242
$ ./client 4242 "coucou"`, project: { cercle: '2', lang: 'C', team: 'Solo', time: '~1 semaine' } },
  { id: 'exam02', name: 'Exam Rank 02', r: 'U', cat: 'Examen', glyph: '⏳', desc: 'Le premier examen du cursus : des exercices au hasard, sans internet, avec la Moulinette.',
    use: 'Prouver qu’on sait coder seul·e sous pression.', syntax: 'examshell', args: [['Niveaux', 'de plus en plus durs'], ['Temps', 'limité']],
    ret: 'Une note sur 100.', ex: x`$ examshell
=> ft_strrev
grademe`, project: { cercle: '2', lang: 'C', team: 'Solo', time: 'quelques heures' } },
  { id: 'cpp00', name: 'CPP Module 00', r: 'U', cat: 'C++', glyph: '::', desc: 'Premiers pas en C++ : classes, espaces de noms, flux d’entrée et de sortie.',
    use: 'Passer du C à la programmation orientée objet.', syntax: 'c++ -Wall -Wextra -Werror -std=c++98', args: [['Classes', 'membres et méthodes'], ['iostream', 'std::cout, std::cin']],
    ret: 'Un répertoire téléphonique et quelques classes.', ex: x`std::cout << "Hello" << std::endl;`, project: { cercle: '4', lang: 'C++', team: 'Solo', time: '~1 semaine' } },
  // ---------------------------------------------------------------- rares
  { id: 'get_next_line', name: 'get_next_line', r: 'R', cat: 'Fonctions', glyph: '↵', desc: 'Une fonction qui lit un fichier ligne par ligne, quelle que soit la taille du buffer.',
    use: 'Maîtriser read et les variables statiques.', syntax: 'char *get_next_line(int fd);', args: [['static', 'garder le reste entre deux appels'], ['BUFFER_SIZE', 'doit marcher de 1 à 10 000 000']],
    ret: 'La ligne lue avec son \\n, ou NULL à la fin.', ex: x`char *line;
while ((line = get_next_line(fd)))
{
    printf("%s", line);
    free(line);
}`, project: { cercle: '1', lang: 'C', team: 'Solo', time: '~1 semaine' } },
  { id: 'ft_printf', name: 'ft_printf', r: 'R', cat: 'Fonctions', glyph: '%%', desc: 'Recoder printf : %c %s %p %d %i %u %x %X %%.',
    use: 'Comprendre les fonctions variadiques.', syntax: 'int ft_printf(const char *, ...);', args: [['stdarg', 'va_start, va_arg, va_end'], ['Bases', 'hexadécimal']],
    ret: 'Une libftprintf.a.', ex: x`ft_printf("%s a %d octets\n", name, n);`, project: { cercle: '1', lang: 'C', team: 'Solo', time: '~1 semaine' } },
  { id: 'philosophers', name: 'Philosophers', r: 'R', cat: 'Concurrence', glyph: 'Ψ', desc: 'Des philosophes autour d’une table mangent, dorment et pensent, avec une fourchette entre chaque. Aucun ne doit mourir de faim.',
    use: 'Découvrir les threads, les mutex et les data races.', syntax: './philo 5 800 200 200 [7]', args: [['Threads', 'un par philosophe'], ['Mutex', 'une par fourchette'], ['Timing', 'à la milliseconde']],
    ret: 'Une simulation sans mort et sans data race.', ex: x`0 1 has taken a fork
0 1 is eating
200 1 is sleeping`, project: { cercle: '3', lang: 'C', team: 'Solo', time: '~2 semaines' } },
  { id: 'inception', name: 'Inception', r: 'R', cat: 'DevOps', glyph: '⊞', desc: 'Monter une petite infrastructure avec Docker Compose : NGINX en TLS, WordPress et MariaDB, chacun dans son conteneur.',
    use: 'Apprendre Docker et l’administration de services.', syntax: 'make && docker compose up', args: [['Docker', 'Dockerfiles faits main'], ['TLS', 'TLSv1.2 / 1.3'], ['Volumes', 'données persistantes']],
    ret: 'Un site WordPress sur https://login.42.fr.', ex: x`services:
  nginx:
    build: requirements/nginx
    ports: ["443:443"]`, project: { cercle: '5', lang: 'Docker', team: 'Solo', time: '~3 semaines' } },
  { id: 'bsq', name: 'BSQ', r: 'R', cat: 'Piscine · final', glyph: '■□', desc: 'Le projet final de la Piscine : trouver le plus grand carré vide sur une carte.',
    use: 'Un premier vrai algorithme optimisé, en binôme.', syntax: './bsq map.txt', args: [['Programmation dynamique', 'min des trois voisins + 1'], ['Lecture', 'gros fichiers']],
    ret: 'La carte avec le carré rempli.', ex: x`.....      xxx..
..o..  ⟹  xxo..
.....      xxx..`, project: { cercle: 'Piscine', lang: 'C', team: '2', time: '~4 jours' } },
  { id: 'cpp09', name: 'CPP Module 09', r: 'R', cat: 'C++', glyph: '<T>', desc: 'Le dernier module de C++ : les conteneurs de la STL, et le tri de Ford-Johnson.',
    use: 'Choisir le bon conteneur pour chaque problème.', syntax: './PmergeMe 3 5 9 7 4', args: [['STL', 'map, vector, deque, stack'], ['Algorithmes', 'merge-insert']],
    ret: 'Trois programmes : bitcoin, RPN et PmergeMe.', ex: x`$ ./RPN "8 9 * 9 - 9 - 9 - 4 - 1 +"
42`, project: { cercle: '5', lang: 'C++', team: 'Solo', time: '~2 semaines' } },
  { id: 'exam_final', name: 'Exam Final', r: 'R', cat: 'Piscine · examen', glyph: '⏱8h', desc: 'L’examen de fin de Piscine : huit heures, exercices tirés au sort.',
    use: 'Le dernier boss du mois de Piscine.', syntax: 'examshell', args: [['Endurance', '8 heures'], ['Révisions', 'tous les modules']],
    ret: 'Une note, et beaucoup de fatigue.', ex: x`=> ft_split
=> sort_list
=> ...`, project: { cercle: 'Piscine', lang: 'C', team: 'Solo', time: '8 heures' } },
  // ---------------------------------------------------------------- épiques
  { id: 'cub3d', name: 'cub3D', r: 'E', cat: 'Graphisme', glyph: '◫', desc: 'Un labyrinthe en vue subjective, comme les premiers jeux de tir des années 90, grâce au raycasting.',
    use: 'Faire de la 3D avec de la 2D et un peu de trigonométrie.', syntax: './cub3D maps/map.cub', args: [['Raycasting', 'un rayon par colonne'], ['DDA', 'trouver le mur'], ['Textures', 'nord, sud, est, ouest']],
    ret: 'Un monde 3D où l’on se promène.', ex: x`NO ./textures/north.xpm
F 220,100,0
111111
1N0001
111111`, project: { cercle: '4', lang: 'C', team: '2', time: '~1 mois' } },
  { id: 'minirt', name: 'miniRT', r: 'E', cat: 'Graphisme', glyph: '◉', desc: 'Un petit lancer de rayons : sphères, plans et cylindres éclairés de façon réaliste.',
    use: 'Comprendre la lumière et la géométrie dans l’espace.', syntax: './miniRT scenes/scene.rt', args: [['Vecteurs', 'produits scalaire et vectoriel'], ['Lumière', 'ambiante, diffuse, ombres']],
    ret: 'Une image calculée rayon par rayon.', ex: x`C  0,0,-20  0,0,1  70
L  -40,50,0  0.6
sp 0,0,0  12.6  10,0,255`, project: { cercle: '4', lang: 'C', team: '2', time: '~1 mois' } },
  { id: 'webserv', name: 'webserv', r: 'E', cat: 'Réseau', glyph: '⇄HTTP', desc: 'Écrire son propre serveur HTTP, compatible avec un vrai navigateur.',
    use: 'Comprendre ce qui se passe quand on charge une page web.', syntax: './webserv config.conf', args: [['HTTP/1.1', 'GET, POST, DELETE'], ['poll', 'des milliers de clients sans bloquer'], ['CGI', 'lancer des scripts']],
    ret: 'Un serveur qui ne plante jamais.', ex: x`server {
    listen 8080;
    root /var/www;
}`, project: { cercle: '5', lang: 'C++', team: '2 à 3', time: '~1 mois' } },
  { id: 'ft_irc', name: 'ft_irc', r: 'E', cat: 'Réseau', glyph: '#chan', desc: 'Un serveur de discussion IRC, utilisable avec un vrai client.',
    use: 'Gérer des sockets, des canaux et des utilisateurs en parallèle.', syntax: './ircserv <port> <password>', args: [['Sockets', 'TCP non bloquant'], ['Protocole', 'NICK, JOIN, PRIVMSG, KICK…']],
    ret: 'Un serveur où discuter avec ses ami·es.', ex: x`/connect localhost 6667
/join #42
/msg mimi coucou`, project: { cercle: '5', lang: 'C++', team: '2 à 3', time: '~3 semaines' } },
  // ---------------------------------------------------------------- légendaires
  { id: 'libft', name: 'Libft', r: 'L', cat: 'Bibliothèque', glyph: 'ft_', desc: 'Le premier projet du cursus : recoder une partie de la bibliothèque C, puis l’enrichir de ses propres fonctions et listes chaînées.',
    use: 'Ta boîte à outils pour tout le reste du cursus.', syntax: 'make && cc main.c libft.a', args: [['Partie 1', 'strlen, memset, atoi… à l’identique'], ['Partie 2', 'ft_split, ft_itoa, ft_strjoin'], ['Bonus', 'listes chaînées t_list']],
    ret: 'Une bibliothèque libft.a.', ex: x`char **words = ft_split("42 est cool", ' ');
t_list *l = ft_lstnew(words[0]);`, project: { cercle: '0', lang: 'C', team: 'Solo', time: '~2 semaines' },
    art: x`
     ╔══════ libft.a ══════╗
     ║ ft_strlen  ft_atoi  ║
     ║ ft_split   ft_itoa  ║
     ║ ft_memcpy  ft_bzero ║
     ║ ft_lstnew  ft_lstmap║
     ╚═════════╤═══════════╝
       ar rcs libft.a *.o` },
  { id: 'minishell', name: 'Minishell', r: 'L', cat: 'Unix', glyph: '>_', desc: 'Écrire son propre petit bash : prompt, pipes, redirections, variables, heredoc, signaux et builtins.',
    use: 'Le projet qui fait vraiment comprendre Unix, en binôme.', syntax: './minishell', args: [['Parsing', 'guillemets, $VAR, $?'], ['Exécution', 'fork, pipe, dup2, execve'], ['Builtins', 'echo, cd, pwd, export, unset, env, exit']],
    ret: 'Un shell qui se comporte comme bash.', ex: x`minishell$ cat << EOF | grep 42 > out
> hello 42
> EOF
minishell$ echo $?
0`, project: { cercle: '3', lang: 'C', team: '2', time: '~1 mois' },
    art: x`
   ┌─ minishell ──────────────┐
   │ $ ls | grep .c > out     │
   │ $ cat << EOF             │
   │ > 42                     │
   │ > EOF                    │
   │ $ echo $?                │
   │ 0                        │
   │ $ ▌                      │
   └──────────────────────────┘` },
  { id: 'push_swap', name: 'Push_swap', r: 'L', cat: 'Algorithmique', glyph: 'a|b', desc: 'Trier une pile de nombres avec deux piles et onze opérations, en le moins de coups possible.',
    use: 'Choisir et optimiser un algorithme de tri.', syntax: './push_swap 3 1 4 1 5', args: [['Opérations', 'sa, sb, pa, pb, ra, rb, rra, rrb…'], ['Objectif', '100 nombres en moins de 700 coups'], ['Bonus', 'le checker']],
    ret: 'La liste des opérations, une par ligne.', ex: x`$ ./push_swap 2 1 3 | ./checker 2 1 3
OK`, project: { cercle: '2', lang: 'C', team: 'Solo', time: '~2 semaines' },
    art: x`
     a          b
    ┌─┐
    │3│   pb   ┌─┐
    │1│ ═════▶ │5│
    │4│ ◀═════ │2│
    │1│   pa   └─┘
    └─┘   sa ra rra
     > OK  (612 coups)` },
  // ---------------------------------------------------------------- mythique
  { id: 'ft_transcendence', name: 'ft_transcendence', r: 'M', cat: 'Web', glyph: '⚑∞', desc: 'Le dernier projet du tronc commun : un site web complet, en équipe, avec un jeu de Pong en ligne, des comptes, des tournois et des modules au choix.',
    use: 'Tout réunir : web, sécurité, temps réel, travail d’équipe.', syntax: 'docker compose up --build', args: [['Équipe', 'jusqu’à 5 personnes'], ['Modules', 'temps réel, 2FA, IA, blockchain…'], ['Sécurité', 'HTTPS, mots de passe hachés, injections']],
    ret: 'Une application web en une seule commande.', ex: x`$ make
→ https://localhost:8443
▌      ●       ▌`, project: { cercle: '6', lang: 'Web (TypeScript…)', team: '3 à 5', time: '~2 mois' },
    art: x`
   ╔═════ ft_transcendence ═════╗
   ║ ▌                        ▐ ║
   ║ ▌          ●             ▐ ║
   ║ █                        ▐ ║
   ║ ▌        · · ·           █ ║
   ║       mimi  11 : 9  you    ║
   ╚════════════════════════════╝
        ✦ fin du tronc commun ✦` },
];
