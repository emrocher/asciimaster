// Collection « Linux / Unix » : les commandes du terminal
const x = String.raw;
export default [
  // ---------------------------------------------------------------- communes
  { id: 'ls', name: 'ls', r: 'C', cat: 'commande · fichiers', glyph: '≡',
    desc: 'Liste le contenu d’un dossier.', use: 'Voir où on est et ce qu’il y a. -l pour les détails, -a pour les fichiers cachés.',
    syntax: 'ls [-alhRt] [fichier ...]', args: [['-l', 'format long : droits, taille, date'], ['-a', 'affiche aussi les fichiers qui commencent par .'], ['-t', 'trie par date']],
    ret: '0 si tout va bien, >0 en cas d’erreur.', ex: x`$ ls -la ~/42` },
  { id: 'cd', name: 'cd', r: 'C', cat: 'builtin du shell', glyph: '↳',
    desc: 'Change de dossier courant. C’est un builtin : le shell le fait lui-même.', use: 'Se déplacer. « cd - » revient au dossier précédent, « cd » seul va dans HOME.',
    syntax: 'cd [dossier]', args: [['dossier', 'destination, relative ou absolue (- pour revenir)']],
    ret: '0, ou 1 si le dossier n’existe pas.', ex: x`$ cd ~/42/minishell
$ cd ..
$ cd -` },
  { id: 'pwd', name: 'pwd', r: 'C', cat: 'builtin du shell', glyph: '⌂/',
    desc: 'Affiche le chemin du dossier courant.', use: 'Savoir exactement où on est.',
    syntax: 'pwd [-LP]', args: [['-P', 'chemin physique, liens symboliques résolus']],
    ret: '0.', ex: x`$ pwd
/home/mimi/42` },
  { id: 'echo', name: 'echo', r: 'C', cat: 'builtin du shell', glyph: '»',
    desc: 'Affiche ses arguments séparés par des espaces.', use: 'Afficher une variable, écrire dans un fichier avec >. Builtin à coder dans Minishell (avec -n).',
    syntax: 'echo [-n] [texte ...]', args: [['-n', 'pas de retour à la ligne final']],
    ret: '0.', ex: x`$ echo "Bonjour $USER"
$ echo -n "sans saut"` },
  { id: 'cat', name: 'cat', r: 'C', cat: 'commande · texte', glyph: '=^.^=',
    desc: 'Affiche le contenu de fichiers, ou les colle bout à bout.', use: 'Lire un petit fichier, ou tester un pipe avec cat tout seul.',
    syntax: 'cat [-ne] [fichier ...]', args: [['-n', 'numérote les lignes'], ['-e', 'montre les fins de ligne avec $']],
    ret: '0, >0 en cas d’erreur.', ex: x`$ cat -e Makefile
$ cat a.txt b.txt > ab.txt` },
  { id: 'mkdir', name: 'mkdir', r: 'C', cat: 'commande · fichiers', glyph: '[+]',
    desc: 'Crée des dossiers.', use: 'Ranger son projet ; -p crée toute l’arborescence d’un coup.',
    syntax: 'mkdir [-p] [-m mode] dossier ...', args: [['-p', 'crée les dossiers parents si besoin, sans erreur s’ils existent']],
    ret: '0, >0 en cas d’erreur.', ex: x`$ mkdir -p srcs/requirements/nginx` },
  { id: 'rm', name: 'rm', r: 'C', cat: 'commande · fichiers', glyph: '✕',
    desc: 'Supprime des fichiers. Pas de corbeille : c’est définitif.', use: 'Faire le ménage. Relis toujours deux fois un rm -rf.',
    syntax: 'rm [-rfi] fichier ...', args: [['-r', 'supprime les dossiers et leur contenu'], ['-f', 'ne demande rien, ignore les fichiers absents'], ['-i', 'demande confirmation']],
    ret: '0, >0 en cas d’erreur.', ex: x`$ rm -i *.o
$ rm -rf build/` },
  { id: 'cp', name: 'cp', r: 'C', cat: 'commande · fichiers', glyph: '⧉',
    desc: 'Copie des fichiers ou des dossiers.', use: 'Faire une sauvegarde avant de tout casser.',
    syntax: 'cp [-R] source ... destination', args: [['-R', 'copie récursive des dossiers']],
    ret: '0, >0 en cas d’erreur.', ex: x`$ cp main.c main.c.bak
$ cp -R libft/ ../push_swap/` },
  { id: 'mv', name: 'mv', r: 'C', cat: 'commande · fichiers', glyph: '⇢',
    desc: 'Déplace ou renomme des fichiers.', use: 'Renommer un fichier, ranger.',
    syntax: 'mv [-i] source ... destination', args: [['-i', 'demande avant d’écraser']],
    ret: '0, >0 en cas d’erreur.', ex: x`$ mv ft_strlen.c srcs/` },
  { id: 'touch', name: 'touch', r: 'C', cat: 'commande · fichiers', glyph: '☐',
    desc: 'Crée un fichier vide, ou met à jour sa date de modification.', use: 'Créer vite un fichier, forcer make à recompiler.',
    syntax: 'touch fichier ...', args: [], ret: '0, >0 en cas d’erreur.', ex: x`$ touch Makefile main.c` },
  { id: 'head', name: 'head', r: 'C', cat: 'commande · texte', glyph: '⤒',
    desc: 'Affiche le début d’un fichier (10 lignes par défaut).', use: 'Jeter un œil à un gros fichier.',
    syntax: 'head [-n lignes] [fichier ...]', args: [['-n', 'nombre de lignes']],
    ret: '0, >0 en cas d’erreur.', ex: x`$ head -n 3 /etc/passwd` },
  { id: 'man1', name: 'man', r: 'C', cat: 'commande · aide', glyph: '?',
    desc: 'Ouvre le manuel d’une commande ou d’une fonction. q pour quitter, / pour chercher.', use: 'La première chose à faire quand on ne sait pas. Section 2 = appels système, 3 = fonctions C.',
    syntax: 'man [section] nom', args: [['section', '1 commandes, 2 appels système, 3 bibliothèque C…']],
    ret: '0, ou 1 si la page n’existe pas.', ex: x`$ man 2 write
$ man 3 printf` },
  // ---------------------------------------------------------------- peu communes
  { id: 'grep', name: 'grep', r: 'U', cat: 'commande · texte', glyph: '⌕',
    desc: 'Affiche les lignes qui contiennent un motif (une expression régulière).', use: 'Trouver où une fonction est utilisée dans tout un projet.',
    syntax: 'grep [-rinvc] motif [fichier ...]', args: [['-r', 'cherche dans les dossiers'], ['-i', 'ignore la casse'], ['-n', 'numéros de ligne'], ['-v', 'inverse : les lignes qui ne correspondent pas']],
    ret: '0 si trouvé, 1 sinon, 2 en cas d’erreur.', ex: x`$ grep -rn "malloc" srcs/` },
  { id: 'chmod', name: 'chmod', r: 'U', cat: 'commande · droits', glyph: 'rwx',
    desc: 'Change les droits d’un fichier : lecture (r=4), écriture (w=2), exécution (x=1).', use: 'Rendre un script exécutable, protéger un fichier.',
    syntax: 'chmod [-R] mode fichier ...', args: [['mode', '755, u+x, go-w…'], ['-R', 'récursif']],
    ret: '0, >0 en cas d’erreur.', ex: x`$ chmod +x script.sh
$ chmod 600 ~/.ssh/id_ed25519` },
  { id: 'find', name: 'find', r: 'U', cat: 'commande · fichiers', glyph: '⌖',
    desc: 'Parcourt une arborescence et trouve les fichiers selon des critères.', use: 'Retrouver tous les .c, ou les fichiers modifiés aujourd’hui.',
    syntax: 'find dossier [expression]', args: [['-name', 'motif du nom'], ['-type', 'f fichier, d dossier'], ['-exec', 'lance une commande sur chaque résultat']],
    ret: '0, >0 en cas d’erreur.', ex: x`$ find . -name "*.c" -type f
$ find . -name "*.o" -delete` },
  { id: 'tail', name: 'tail', r: 'U', cat: 'commande · texte', glyph: '⤓',
    desc: 'Affiche la fin d’un fichier ; -f continue d’afficher ce qui s’ajoute.', use: 'Surveiller un log en direct.',
    syntax: 'tail [-f] [-n lignes] [fichier]', args: [['-f', 'suit le fichier en continu'], ['-n', 'nombre de lignes']],
    ret: '0, >0 en cas d’erreur.', ex: x`$ tail -f /var/log/syslog` },
  { id: 'wc', name: 'wc', r: 'U', cat: 'commande · texte', glyph: '#',
    desc: 'Compte les lignes, mots et octets.', use: 'Compter les résultats d’une autre commande via un pipe.',
    syntax: 'wc [-lwc] [fichier ...]', args: [['-l', 'lignes'], ['-w', 'mots'], ['-c', 'octets']],
    ret: '0, >0 en cas d’erreur.', ex: x`$ ls | wc -l
$ wc -l *.c` },
  { id: 'sort', name: 'sort', r: 'U', cat: 'commande · texte', glyph: 'A→Z',
    desc: 'Trie des lignes.', use: 'Ranger une liste, avec uniq pour retirer les doublons.',
    syntax: 'sort [-nru] [fichier ...]', args: [['-n', 'ordre numérique'], ['-r', 'ordre inverse'], ['-u', 'retire les doublons']],
    ret: '0, >0 en cas d’erreur.', ex: x`$ sort -n scores.txt | tail -3` },
  { id: 'ps', name: 'ps', r: 'U', cat: 'commande · processus', glyph: 'PID…',
    desc: 'Liste les processus en cours.', use: 'Retrouver le PID d’un programme bloqué.',
    syntax: 'ps [aux]', args: [['aux', 'tous les processus de tout le monde, en détail']],
    ret: '0.', ex: x`$ ps aux | grep minishell` },
  { id: 'kill', name: 'kill', r: 'U', cat: 'commande · processus', glyph: '☠',
    desc: 'Envoie un signal à un processus (TERM par défaut, -9 pour forcer).', use: 'Arrêter un programme qui ne répond plus.',
    syntax: 'kill [-signal] pid ...', args: [['-signal', '-9 (KILL), -15 (TERM), -USR1…'], ['pid', 'le processus']],
    ret: '0 si le signal est parti.', ex: x`$ kill -USR1 4242
$ kill -9 4242` },
  { id: 'ln', name: 'ln', r: 'U', cat: 'commande · fichiers', glyph: '⇝',
    desc: 'Crée un lien vers un fichier ; -s pour un lien symbolique.', use: 'Rendre un fichier accessible depuis un autre endroit.',
    syntax: 'ln [-s] cible nom_du_lien', args: [['-s', 'lien symbolique (un raccourci)']],
    ret: '0, >0 en cas d’erreur.', ex: x`$ ln -s ~/42/libft libft` },
  // ---------------------------------------------------------------- rares
  { id: 'sed', name: 'sed', r: 'R', cat: 'commande · texte', glyph: 's///',
    desc: 'Éditeur de flux : modifie du texte à la volée, ligne par ligne.', use: 'Remplacer un mot dans des dizaines de fichiers d’un coup.',
    syntax: 'sed [-i] \'s/motif/remplacement/g\' [fichier ...]', args: [['-i', 'modifie le fichier directement'], ['s///g', 'substitution, g = toutes les occurrences']],
    ret: '0, >0 en cas d’erreur.', ex: x`$ sed -i 's/ft_putstr/ft_putendl/g' *.c` },
  { id: 'ssh', name: 'ssh', r: 'R', cat: 'commande · réseau', glyph: '⟿key',
    desc: 'Ouvre un terminal chiffré sur une machine distante.', use: 'Se connecter à sa VM de Born2beroot, sur le port 4242.',
    syntax: 'ssh [-p port] [-i clé] utilisateur@hôte', args: [['-p', 'le port (22 par défaut)'], ['-i', 'la clé privée à utiliser']],
    ret: 'Le code de la session distante, 255 en cas d’erreur ssh.', ex: x`$ ssh mimi@localhost -p 4242` },
  { id: 'tar', name: 'tar', r: 'R', cat: 'commande · archives', glyph: '▣',
    desc: 'Crée ou extrait des archives, souvent compressées (.tar.gz).', use: 'Sauvegarder un dossier, installer une source.',
    syntax: 'tar [-cxzvf] archive [fichiers ...]', args: [['-c / -x', 'créer / extraire'], ['-z', 'compression gzip'], ['-f', 'le nom de l’archive']],
    ret: '0, >0 en cas d’erreur.', ex: x`$ tar -czf projet.tar.gz projet/
$ tar -xzf projet.tar.gz` },
  { id: 'curl', name: 'curl', r: 'R', cat: 'commande · réseau', glyph: '⇣http',
    desc: 'Envoie une requête HTTP (ou autre) et affiche la réponse.', use: 'Tester son webserv ou une API.',
    syntax: 'curl [-X méthode] [-H en-tête] [-d données] url', args: [['-X', 'GET, POST, DELETE…'], ['-i', 'affiche les en-têtes de réponse'], ['-d', 'corps de la requête']],
    ret: '0 si la requête est passée.', ex: x`$ curl -i http://localhost:8080/
$ curl -X POST -d "a=1" localhost:8080/up` },
  { id: 'top', name: 'top', r: 'R', cat: 'commande · processus', glyph: '▁▃▇',
    desc: 'Affiche en direct les processus qui consomment le plus de CPU et de mémoire.', use: 'Voir pourquoi le ventilo décolle.',
    syntax: 'top', args: [['q', 'quitter']], ret: '0.', ex: x`$ top -o mem` },
  { id: 'chown', name: 'chown', r: 'R', cat: 'commande · droits', glyph: 'usr:grp',
    desc: 'Change le propriétaire (et le groupe) d’un fichier.', use: 'Donner un dossier de site à www-data.',
    syntax: 'chown [-R] utilisateur[:groupe] fichier ...', args: [['-R', 'récursif']],
    ret: '0, >0 en cas d’erreur.', ex: x`$ sudo chown -R www-data:www-data /var/www` },
  { id: 'cron', name: 'cron', r: 'R', cat: 'service · planification', glyph: '* * *',
    desc: 'Lance des commandes à heure fixe. Cinq champs : minute, heure, jour, mois, jour de la semaine.', use: 'Le script monitoring.sh toutes les 10 minutes de Born2beroot.',
    syntax: 'crontab -e\n*/10 * * * * commande', args: [['*/10', 'toutes les 10 unités']],
    ret: '-', ex: x`*/10 * * * * /usr/local/bin/monitoring.sh | wall` },
  // ---------------------------------------------------------------- épiques
  { id: 'awk', name: 'awk', r: 'E', cat: 'langage · texte', glyph: '{$1}',
    desc: 'Un petit langage pour traiter du texte en colonnes : chaque ligne est découpée en $1, $2…', use: 'Extraire et calculer des infos à partir de sorties de commandes.',
    syntax: 'awk [-F sép] \'programme\' [fichier ...]', args: [['-F', 'le séparateur de colonnes'], ['$1, $NF', 'première, dernière colonne']],
    ret: '0, >0 en cas d’erreur.', ex: x`$ free -m | awk '/Mem/ {printf "%d/%dMB\n", $3, $2}'` },
  { id: 'xargs', name: 'xargs', r: 'E', cat: 'commande · pipes', glyph: '|→()',
    desc: 'Transforme ce qu’il lit en arguments pour une autre commande.', use: 'Appliquer une commande à une liste de fichiers trouvés.',
    syntax: 'xargs [-n max] [-I {}] commande', args: [['-n', 'nombre d’arguments par appel'], ['-I {}', 'remplace {} par chaque élément']],
    ret: 'Le code de la commande, 123 à 127 en cas d’échec.', ex: x`$ find . -name "*.c" | xargs grep -l "TODO"` },
  { id: 'ufw', name: 'ufw', r: 'E', cat: 'pare-feu', glyph: '▥▥▥',
    desc: 'Le pare-feu simple d’Ubuntu et Debian : on ouvre ou ferme des ports en une commande.', use: 'N’autoriser que le port 4242 dans Born2beroot.',
    syntax: 'ufw [enable|status|allow port|deny port]', args: [['allow', 'ouvre un port'], ['status', 'montre les règles']],
    ret: '0, >0 en cas d’erreur.', ex: x`$ sudo ufw enable
$ sudo ufw allow 4242
$ sudo ufw status numbered` },
  { id: 'docker', name: 'docker', r: 'E', cat: 'conteneurs', glyph: '⊞⊞',
    desc: 'Fait tourner des applications dans des conteneurs isolés, construits à partir d’images.', use: 'Toute l’infrastructure d’Inception.',
    syntax: 'docker [build|run|ps|exec|logs] ...', args: [['build', 'construit une image depuis un Dockerfile'], ['run', 'lance un conteneur'], ['exec -it', 'entre dans un conteneur']],
    ret: '0, >0 en cas d’erreur.', ex: x`$ docker compose up -d --build
$ docker exec -it mariadb bash` },
  // ---------------------------------------------------------------- légendaires
  { id: 'git', name: 'git', r: 'L', cat: 'gestion de versions', glyph: '⎇',
    desc: 'Garde l’historique de chaque modification du code, et permet de travailler à plusieurs.', use: 'Rendre ses projets à 42 : add, commit, push. Et revenir en arrière quand tout casse.',
    syntax: 'git [add|commit|push|log|status|branch|merge] ...', args: [['add', 'prépare des changements'], ['commit -m', 'enregistre une version'], ['push', 'envoie au dépôt distant']],
    ret: '0, >0 en cas d’erreur.', ex: x`$ git add .
$ git commit -m "ft_strlen: fix"
$ git push`,
    art: x`
    ●─●─●─────●─●  main
         ╲   ╱
          ●─●  feature
               ╲
                ●─●  fix
   $ git log --graph --oneline` },
  { id: 'vim', name: 'vim', r: 'L', cat: 'éditeur de texte', glyph: ':wq',
    desc: 'L’éditeur modal du terminal : on navigue en mode normal, on écrit en mode insertion (i).', use: 'Éditer partout, même sur un serveur sans interface. Et apprendre à en sortir : Échap puis :wq.',
    syntax: 'vim [fichier]', args: [['i', 'mode insertion'], ['Échap', 'retour au mode normal'], [':wq / :q!', 'enregistrer et quitter / quitter sans enregistrer']],
    ret: '0.', ex: x`$ vim main.c
i ... Échap :wq`,
    art: x`
   ~
   ~        VIM - Vi IMproved
   ~
   ~      tape :q pour quitter
   ~      (si tu y arrives)
   ~
   -- INSERT --          42,1` },
  // ---------------------------------------------------------------- mythique
  { id: 'sudo', name: 'sudo', r: 'M', cat: 'administration', glyph: '#',
    desc: 'Lance une commande en tant que root, l’utilisateur tout-puissant. Chaque utilisation est vérifiée et journalisée.', use: 'Installer, configurer, administrer. Born2beroot le règle finement : mot de passe, logs, tentatives.',
    syntax: 'sudo [-u utilisateur] commande', args: [['-u', 'lancer en tant qu’un autre utilisateur'], ['-i', 'ouvre un shell root']],
    ret: 'Le code de la commande, 1 si sudo refuse.', ex: x`$ sudo apt update
[sudo] password for mimi:`,
    art: x`
          ╔═══════════╗
          ║  #  root  ║
          ╚═════╤═════╝
           ▲    │    ▲
         ╱ ║ ╲  │  ╱ ║ ╲
            Avec de grands
           pouvoirs viennent
          de grandes logs.` },
];
