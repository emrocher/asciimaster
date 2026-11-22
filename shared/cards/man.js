// Collection « Man Pages » : appels système (man 2) et pages du manuel qu’on lit à 42
const x = String.raw;
export default [
  // ---------------------------------------------------------------- communes
  { id: 'close', name: 'close', r: 'C', cat: 'man 2 · <unistd.h>', glyph: 'fd✕',
    desc: 'Ferme un descripteur de fichier.', use: 'Libérer un fd après open ou pipe : un fd oublié, c’est une fuite.',
    syntax: 'int close(int fd);', args: [['fd', 'le descripteur à fermer']],
    ret: '0 si tout va bien, -1 et errno sinon.', ex: x`close(fd[0]);
close(fd[1]);` },
  { id: 'getpid', name: 'getpid', r: 'C', cat: 'man 2 · <unistd.h>', glyph: 'PID',
    desc: 'Donne le numéro du processus en cours.', use: 'Afficher son PID pour minitalk, distinguer parent et enfant.',
    syntax: 'pid_t getpid(void);', args: [],
    ret: 'Le PID du processus appelant. Ne peut pas échouer.', ex: x`ft_printf("PID du serveur : %d\n", getpid());` },
  { id: 'getuid', name: 'getuid', r: 'C', cat: 'man 2 · <unistd.h>', glyph: 'UID',
    desc: 'Donne l’identifiant de l’utilisateur réel qui lance le programme.', use: 'Savoir si on tourne en root (UID 0).',
    syntax: 'uid_t getuid(void);', args: [], ret: 'L’UID réel. Ne peut pas échouer.',
    ex: x`if (getuid() != 0)
    puts("lance-moi avec sudo");` },
  { id: 'chdir', name: 'chdir', r: 'C', cat: 'man 2 · <unistd.h>', glyph: 'cd',
    desc: 'Change le dossier courant du processus.', use: 'Coder le builtin cd de Minishell.',
    syntax: 'int chdir(const char *path);', args: [['path', 'le dossier de destination']],
    ret: '0 si tout va bien, -1 et errno sinon.', ex: x`if (chdir(path) == -1)
    perror("cd");` },
  { id: 'unlink', name: 'unlink', r: 'C', cat: 'man 2 · <unistd.h>', glyph: 'rm',
    desc: 'Supprime un nom de fichier. Le fichier disparaît quand plus personne ne l’a ouvert.', use: 'Effacer le fichier temporaire d’un heredoc.',
    syntax: 'int unlink(const char *path);', args: [['path', 'le fichier à supprimer']],
    ret: '0 si tout va bien, -1 et errno sinon.', ex: x`unlink("/tmp/.heredoc");` },
  { id: 'access', name: 'access', r: 'C', cat: 'man 2 · <unistd.h>', glyph: 'r?x?',
    desc: 'Vérifie si un fichier existe et si on a le droit de le lire, l’écrire ou l’exécuter.', use: 'Trouver la bonne commande dans le PATH avant execve.',
    syntax: 'int access(const char *path, int mode);', args: [['path', 'le fichier'], ['mode', 'F_OK, R_OK, W_OK, X_OK, combinables']],
    ret: '0 si l’accès est permis, -1 et errno sinon.', ex: x`if (access(full, X_OK) == 0)
    return (full);` },
  { id: 'getcwd', name: 'getcwd', r: 'C', cat: 'man 3 · <unistd.h>', glyph: 'pwd',
    desc: 'Écrit le chemin absolu du dossier courant dans un buffer.', use: 'Le builtin pwd, mettre à jour PWD après un cd.',
    syntax: 'char *getcwd(char *buf, size_t size);', args: [['buf', 'le buffer (ou NULL pour qu’il soit alloué)'], ['size', 'sa taille']],
    ret: 'buf, ou NULL en cas d’erreur.', ex: x`char cwd[PATH_MAX];
if (getcwd(cwd, sizeof(cwd)))
    puts(cwd);` },
  { id: 'umask', name: 'umask', r: 'C', cat: 'man 2 · <sys/stat.h>', glyph: '022',
    desc: 'Règle les droits retirés par défaut aux fichiers créés.', use: 'Comprendre pourquoi ton fichier est créé en 644 et pas en 666.',
    syntax: 'mode_t umask(mode_t cmask);', args: [['cmask', 'les bits de droits à retirer']],
    ret: 'L’ancien masque.', ex: x`umask(022); // 0666 & ~022 = 0644` },
  { id: 'mkdir2', name: 'mkdir', r: 'C', cat: 'man 2 · <sys/stat.h>', glyph: 'dir+',
    desc: 'Crée un dossier avec les droits demandés.', use: 'Préparer un dossier de données ou de logs.',
    syntax: 'int mkdir(const char *path, mode_t mode);', args: [['path', 'le dossier à créer'], ['mode', 'ses droits, par exemple 0755']],
    ret: '0 si tout va bien, -1 et errno sinon (EEXIST s’il existe déjà).', ex: x`mkdir("logs", 0755);` },
  { id: 'rmdir', name: 'rmdir', r: 'C', cat: 'man 2 · <unistd.h>', glyph: 'dir−',
    desc: 'Supprime un dossier vide.', use: 'Nettoyer derrière soi.',
    syntax: 'int rmdir(const char *path);', args: [['path', 'le dossier, qui doit être vide']],
    ret: '0 si tout va bien, -1 et errno sinon (ENOTEMPTY s’il reste des fichiers).', ex: x`rmdir("tmp");` },
  { id: 'lseek', name: 'lseek', r: 'C', cat: 'man 2 · <unistd.h>', glyph: '⇥',
    desc: 'Déplace la position de lecture ou d’écriture dans un fichier.', use: 'Revenir au début, connaître la taille d’un fichier.',
    syntax: 'off_t lseek(int fd, off_t offset, int whence);', args: [['fd', 'le fichier'], ['offset', 'le décalage'], ['whence', 'SEEK_SET, SEEK_CUR ou SEEK_END']],
    ret: 'La nouvelle position, ou -1.', ex: x`off_t size = lseek(fd, 0, SEEK_END);
lseek(fd, 0, SEEK_SET);` },
  { id: 'time', name: 'time', r: 'C', cat: 'man 3 · <time.h>', glyph: '⏲',
    desc: 'Donne le nombre de secondes écoulées depuis le 1er janvier 1970 (l’époque Unix).', use: 'Horodater, initialiser srand.',
    syntax: 'time_t time(time_t *tloc);', args: [['tloc', 'où écrire le résultat aussi (ou NULL)']],
    ret: 'Le temps en secondes, ou -1.', ex: x`srand(time(NULL));` },
  // ---------------------------------------------------------------- peu communes
  { id: 'open', name: 'open', r: 'U', cat: 'man 2 · <fcntl.h>', glyph: '⟦fd⟧',
    desc: 'Ouvre (ou crée) un fichier et renvoie un descripteur.', use: 'Lire une map, rediriger une sortie vers un fichier.',
    syntax: 'int open(const char *path, int oflag, ...);', args: [['path', 'le fichier'], ['oflag', 'O_RDONLY, O_WRONLY, O_CREAT, O_TRUNC, O_APPEND…'], ['mode', 'les droits si O_CREAT, par exemple 0644']],
    ret: 'Le plus petit fd libre, ou -1 et errno.', ex: x`int fd = open(out, O_WRONLY | O_CREAT | O_TRUNC, 0644);` },
  { id: 'read', name: 'read', r: 'U', cat: 'man 2 · <unistd.h>', glyph: '⇐▤',
    desc: 'Lit jusqu’à nbyte octets depuis un descripteur dans un buffer.', use: 'La base de get_next_line.',
    syntax: 'ssize_t read(int fd, void *buf, size_t nbyte);', args: [['fd', 'le descripteur'], ['buf', 'où ranger les octets'], ['nbyte', 'combien au maximum']],
    ret: 'Le nombre d’octets lus, 0 à la fin du fichier, -1 en cas d’erreur.', ex: x`ssize_t n;
while ((n = read(fd, buf, BUFFER_SIZE)) > 0)
    write(1, buf, n);` },
  { id: 'dup', name: 'dup', r: 'U', cat: 'man 2 · <unistd.h>', glyph: 'fd²',
    desc: 'Duplique un descripteur : deux numéros pointent vers le même fichier ouvert.', use: 'Sauvegarder stdin/stdout avant une redirection.',
    syntax: 'int dup(int fildes);', args: [['fildes', 'le descripteur à copier']],
    ret: 'Le nouveau descripteur, ou -1.', ex: x`int saved = dup(STDOUT_FILENO);
/* redirection... */
dup2(saved, STDOUT_FILENO);` },
  { id: 'opendir', name: 'opendir / readdir', r: 'U', cat: 'man 3 · <dirent.h>', glyph: 'dir/',
    desc: 'Ouvre un dossier puis lit ses entrées une par une.', use: 'Lister des fichiers, gérer le joker * dans un shell.',
    syntax: 'DIR *opendir(const char *name);\nstruct dirent *readdir(DIR *dirp);\nint closedir(DIR *dirp);', args: [['name', 'le dossier'], ['dirp', 'le dossier ouvert']],
    ret: 'readdir renvoie l’entrée suivante, ou NULL à la fin.', ex: x`DIR *d = opendir(".");
struct dirent *e;
while ((e = readdir(d)))
    puts(e->d_name);
closedir(d);` },
  { id: 'stat', name: 'stat', r: 'U', cat: 'man 2 · <sys/stat.h>', glyph: 'ℹ',
    desc: 'Remplit une structure avec les infos d’un fichier : taille, droits, type, dates.', use: 'Savoir si un chemin est un dossier avant de l’exécuter.',
    syntax: 'int stat(const char *path, struct stat *buf);', args: [['path', 'le fichier'], ['buf', 'la structure à remplir']],
    ret: '0 si tout va bien, -1 et errno sinon.', ex: x`struct stat st;
if (stat(path, &st) == 0 && S_ISDIR(st.st_mode))
    error("is a directory");` },
  { id: 'gettimeofday', name: 'gettimeofday', r: 'U', cat: 'man 2 · <sys/time.h>', glyph: '⏱',
    desc: 'Donne l’heure actuelle à la microseconde.', use: 'Mesurer le temps dans Philosophers.',
    syntax: 'int gettimeofday(struct timeval *tp, void *tzp);', args: [['tp', 'reçoit secondes et microsecondes'], ['tzp', 'obsolète, passer NULL']],
    ret: '0, ou -1 en cas d’erreur.', ex: x`long now_ms(void)
{
    struct timeval tv;

    gettimeofday(&tv, NULL);
    return (tv.tv_sec * 1000 + tv.tv_usec / 1000);
}` },
  { id: 'usleep', name: 'usleep', r: 'U', cat: 'man 3 · <unistd.h>', glyph: 'zᶻ',
    desc: 'Met le processus en pause pendant un nombre de microsecondes.', use: 'Faire dormir un philosophe ; attendre entre deux signaux de minitalk.',
    syntax: 'int usleep(useconds_t microseconds);', args: [['microseconds', 'la durée de la pause (au moins)']],
    ret: '0, ou -1 si interrompu.', ex: x`usleep(200 * 1000); // 200 ms` },
  // ---------------------------------------------------------------- rares
  { id: 'pipe', name: 'pipe', r: 'R', cat: 'man 2 · <unistd.h>', glyph: '═│═',
    desc: 'Crée un tuyau : ce qu’on écrit dans fd[1] ressort par fd[0].', use: 'Relier deux commandes : le | de pipex et Minishell.',
    syntax: 'int pipe(int fildes[2]);', args: [['fildes', 'reçoit fildes[0] (lecture) et fildes[1] (écriture)']],
    ret: '0 si tout va bien, -1 et errno sinon.', ex: x`int fd[2];
if (pipe(fd) == -1)
    return (perror("pipe"), 1);` },
  { id: 'dup2', name: 'dup2', r: 'R', cat: 'man 2 · <unistd.h>', glyph: 'fd⇒1',
    desc: 'Fait pointer un descripteur précis vers le même fichier qu’un autre.', use: 'Brancher stdout sur un pipe ou un fichier : toutes les redirections.',
    syntax: 'int dup2(int fildes, int fildes2);', args: [['fildes', 'le descripteur source'], ['fildes2', 'celui qui est remplacé (fermé d’abord si ouvert)']],
    ret: 'fildes2, ou -1.', ex: x`dup2(fd[1], STDOUT_FILENO);
close(fd[0]);
close(fd[1]);` },
  { id: 'wait', name: 'wait', r: 'R', cat: 'man 2 · <sys/wait.h>', glyph: '⌛',
    desc: 'Attend qu’un des processus enfants se termine.', use: 'Ne pas laisser de zombies derrière soi.',
    syntax: 'pid_t wait(int *stat_loc);', args: [['stat_loc', 'reçoit l’état de sortie (ou NULL)']],
    ret: 'Le PID de l’enfant terminé, ou -1 s’il n’y en a plus.', ex: x`while (wait(NULL) > 0)
    ;` },
  { id: 'waitpid', name: 'waitpid', r: 'R', cat: 'man 2 · <sys/wait.h>', glyph: '⌛#',
    desc: 'Attend un processus enfant précis, avec des options.', use: 'Récupérer le code de retour de la dernière commande ($?).',
    syntax: 'pid_t waitpid(pid_t pid, int *stat_loc, int options);', args: [['pid', 'l’enfant attendu, -1 pour n’importe lequel'], ['stat_loc', 'reçoit l’état'], ['options', '0, WNOHANG…']],
    ret: 'Le PID de l’enfant, 0 avec WNOHANG si rien n’est fini, ou -1.', ex: x`int status;
waitpid(last, &status, 0);
if (WIFEXITED(status))
    g_exit = WEXITSTATUS(status);` },
  { id: 'kill2', name: 'kill', r: 'R', cat: 'man 2 · <signal.h>', glyph: '⚡SIG',
    desc: 'Envoie un signal à un processus. Malgré son nom, il ne tue pas forcément.', use: 'Envoyer SIGUSR1 et SIGUSR2 bit par bit dans minitalk.',
    syntax: 'int kill(pid_t pid, int sig);', args: [['pid', 'le processus visé'], ['sig', 'le signal, par exemple SIGUSR1']],
    ret: '0 si le signal est parti, -1 et errno sinon.', ex: x`for (int b = 7; b >= 0; b--)
{
    kill(pid, (c >> b & 1) ? SIGUSR2 : SIGUSR1);
    usleep(100);
}` },
  { id: 'signal', name: 'signal', r: 'R', cat: 'man 3 · <signal.h>', glyph: '⚑',
    desc: 'Choisit ce que fait le programme quand il reçoit un signal.', use: 'Que Ctrl-C affiche une nouvelle ligne au lieu de quitter le shell.',
    syntax: 'void (*signal(int sig, void (*func)(int)))(int);', args: [['sig', 'le signal'], ['func', 'ta fonction, SIG_IGN ou SIG_DFL']],
    ret: 'L’ancien gestionnaire, ou SIG_ERR.', ex: x`signal(SIGINT, on_sigint);
signal(SIGQUIT, SIG_IGN);` },
  { id: 'ascii7', name: 'ascii', r: 'R', cat: 'man 7', glyph: '0x41',
    desc: 'La table ASCII complète, en octal, décimal et hexadécimal. Tape « man ascii ».', use: 'Savoir que \'A\' vaut 65 et \'0\' vaut 48 sans chercher.',
    syntax: 'man ascii', args: [], ret: 'Une table de 128 caractères.',
    ex: x`'A' == 65   'a' == 97   '0' == 48
'a' - 'A' == 32` },
  // ---------------------------------------------------------------- épiques
  { id: 'sigaction', name: 'sigaction', r: 'E', cat: 'man 2 · <signal.h>', glyph: '⚑+',
    desc: 'La version complète de signal : options, masque, et même le PID de l’émetteur.', use: 'Savoir qui t’envoie des signaux dans minitalk (SA_SIGINFO).',
    syntax: 'int sigaction(int sig, const struct sigaction *act,\n    struct sigaction *oact);', args: [['sig', 'le signal'], ['act', 'le nouveau comportement'], ['oact', 'reçoit l’ancien (ou NULL)']],
    ret: '0 si tout va bien, -1 sinon.', ex: x`struct sigaction sa = {0};
sa.sa_sigaction = handler;
sa.sa_flags = SA_SIGINFO;
sigaction(SIGUSR1, &sa, NULL);` },
  { id: 'socket', name: 'socket', r: 'E', cat: 'man 2 · <sys/socket.h>', glyph: '⟟⟟',
    desc: 'Crée un point de communication réseau, qu’on relie ensuite avec bind, listen, accept ou connect.', use: 'Le point de départ de ft_irc et webserv.',
    syntax: 'int socket(int domain, int type, int protocol);', args: [['domain', 'AF_INET (IPv4), AF_INET6…'], ['type', 'SOCK_STREAM (TCP) ou SOCK_DGRAM (UDP)'], ['protocol', '0 pour le choix par défaut']],
    ret: 'Un descripteur, ou -1.', ex: x`int s = socket(AF_INET, SOCK_STREAM, 0);
bind(s, (struct sockaddr *)&addr, sizeof(addr));
listen(s, 16);` },
  { id: 'ioctl', name: 'ioctl', r: 'E', cat: 'man 2 · <sys/ioctl.h>', glyph: '⚙',
    desc: 'Le couteau suisse des périphériques : chaque appareil a ses propres commandes.', use: 'Connaître la taille du terminal (TIOCGWINSZ).',
    syntax: 'int ioctl(int fildes, unsigned long request, ...);', args: [['fildes', 'le périphérique'], ['request', 'la commande'], ['...', 'ses données']],
    ret: 'Dépend de la commande ; -1 en cas d’erreur.', ex: x`struct winsize w;
ioctl(STDOUT_FILENO, TIOCGWINSZ, &w);
printf("%d colonnes\n", w.ws_col);` },
  { id: 'tcsetattr', name: 'tcsetattr', r: 'E', cat: 'man 3 · <termios.h>', glyph: 'TTY',
    desc: 'Règle le terminal : écho des touches, mode ligne par ligne, caractères spéciaux.', use: 'Masquer le ^C affiché dans Minishell.',
    syntax: 'int tcsetattr(int fildes, int optional_actions,\n    const struct termios *termios_p);', args: [['fildes', 'le terminal'], ['optional_actions', 'TCSANOW, TCSADRAIN…'], ['termios_p', 'les réglages']],
    ret: '0, ou -1.', ex: x`struct termios t;
tcgetattr(0, &t);
t.c_lflag &= ~ECHOCTL;
tcsetattr(0, TCSANOW, &t);` },
  // ---------------------------------------------------------------- légendaires
  { id: 'write', name: 'write', r: 'L', cat: 'man 2 · <unistd.h>', glyph: '▤⇒',
    desc: 'Écrit des octets bruts sur un descripteur : 1 pour la sortie, 2 pour les erreurs.', use: 'La seule fonction d’affichage autorisée en Piscine. Tout commence ici.',
    syntax: 'ssize_t write(int fildes, const void *buf, size_t nbyte);', args: [['fildes', 'le descripteur (1 = stdout, 2 = stderr)'], ['buf', 'les octets'], ['nbyte', 'combien']],
    ret: 'Le nombre d’octets écrits, ou -1 et errno.', ex: x`void ft_putchar(char c)
{
    write(1, &c, 1);
}`,
    art: x`
     ┌─────────┐   fd 1
     │ 'H''i'  │ ═══════▶ ▮ stdout
     └─────────┘
        buf        fd 2
                 ═══════▶ ▮ stderr
   ssize_t n = write(1, buf, 2);
        > Hi_` },
  { id: 'execve', name: 'execve', r: 'L', cat: 'man 2 · <unistd.h>', glyph: '⟳▶',
    desc: 'Remplace le programme du processus par un autre. S’il réussit, il ne revient jamais.', use: 'Lancer une vraie commande, après un fork, dans pipex et Minishell.',
    syntax: 'int execve(const char *path, char *const argv[],\n    char *const envp[]);', args: [['path', 'le chemin de l’exécutable'], ['argv', 'les arguments, terminés par NULL'], ['envp', 'l’environnement, terminé par NULL']],
    ret: 'Rien en cas de succès ; -1 et errno en cas d’échec.', ex: x`char *args[] = {"/bin/ls", "-la", NULL};
execve(args[0], args, envp);
perror("execve");
exit(127);`,
    art: x`
     ┌────────┐      ┌────────┐
     │ ./a.out│  ⟹   │ /bin/ls│
     │ ▒▒▒▒▒▒ │ ✦✦✦  │ ██████ │
     └────────┘      └────────┘
       PID 4242  ═══  PID 4242
     même processus, autre vie.` },
  // ---------------------------------------------------------------- mythique
  { id: 'fork', name: 'fork', r: 'M', cat: 'man 2 · <unistd.h>', glyph: '⑂',
    desc: 'Duplique le processus. Deux programmes identiques reprennent au même endroit : le parent reçoit le PID de l’enfant, l’enfant reçoit 0.', use: 'Lancer des commandes en parallèle : pipex, Minishell, et tout Unix.',
    syntax: 'pid_t fork(void);', args: [],
    ret: '0 dans l’enfant, le PID de l’enfant dans le parent, -1 en cas d’échec.', ex: x`pid_t pid = fork();
if (pid == 0)
    puts("je suis l’enfant");
else if (pid > 0)
    puts("je suis le parent");`,
    art: x`
              ●  PID 42
              │
           fork()
            ╱ ╲
          ╱     ╲
        ●         ●
     parent     enfant
   pid=4243     pid=0` },
];
