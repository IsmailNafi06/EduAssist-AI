# EduAssist AI

Mini-projet de stage professionnel d’Ismail Nafi. Le backend gère l’authentification, les cours et leurs PDF, le dialogue pédagogique, les résumés, les QCM individuels et les tableaux de bord. Le frontend React propose les espaces étudiant et enseignant en français, avec authentification JWT, cours, IA, QCM, résultats et tableaux de bord. Voir [docs/FRONTEND.md](docs/FRONTEND.md).

**[Préparer la démonstration](docs/DEMO.md)** · [Présentation](docs/PROJECT_OVERVIEW.md) · [Tests exécutés](docs/TEST_REPORT.md) · [Sécurité](docs/SECURITY.md)

![Espace étudiant avec les données de démonstration](docs/screenshots/etudiant-tableau-de-bord.png)

## Démarrer sous Windows

Ce poste utilise Java 21, Node.js 24 avec npm et XAMPP avec MariaDB. Le dépôt contient Maven Wrapper. Utiliser deux terminaux PowerShell.

### 1. Base locale

Dans le panneau XAMPP, démarrer **MySQL** s’il est arrêté. Le serveur installé est MariaDB. La base existe déjà sur ce poste. Cette commande permet de la vérifier.

```powershell
& C:\xampp\mysql\bin\mysql.exe --protocol=tcp --host=localhost --port=3306 --user=root --skip-password --database=eduassist_db -e "SELECT DATABASE(), VERSION(), CURRENT_USER(); SHOW TABLES;"
```

Sur un poste vierge, créer la base au préalable avec cette commande.

```powershell
& C:\xampp\mysql\bin\mysql.exe --protocol=tcp --host=localhost --port=3306 --user=root --skip-password -e "CREATE DATABASE IF NOT EXISTS eduassist_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
```

Si le compte local a un mot de passe, remplacer `--skip-password` par `-p` pour le saisir et définir `DB_PASSWORD` dans l’environnement du backend.

### 2. Backend dans le premier terminal

```powershell
Set-Location C:\Users\LENOVO\EduAssist-AI\backend
.\mvnw.cmd verify
if ($LASTEXITCODE -eq 0) { java -jar target\eduassist-0.2.0.jar --spring.profiles.active=dev }
```

Pour démarrer directement depuis les sources, utiliser `.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=dev"` depuis `backend`.

- [Swagger UI](http://localhost:8081/swagger-ui/index.html) et [OpenAPI JSON](http://localhost:8081/v3/api-docs) en développement.
- [Contrat des 20 opérations REST](docs/API.md), [architecture IA](docs/AI_ARCHITECTURE.md) et [compte rendu de vérification](docs/VALIDATION.md).

### 3. Frontend dans le second terminal

```powershell
Set-Location C:\Users\LENOVO\EduAssist-AI\frontend
npm.cmd ci
npm.cmd run dev
```

Ouvrir [EduAssist AI](http://localhost:5173). Vite exige le port 5173. Arrêter les serveurs lancés en terminal avec Ctrl+C avant de les relancer.

## Comptes de démonstration

Le démarrage simple crée les comptes. Pour installer les quatre cours, leurs PDF, les QCM et les résultats, suivre [le guide de démonstration](docs/DEMO.md). Les PDF sont générés localement. Les données persistent entre redémarrages.

| Profil | E-mail | Mot de passe local |
| --- | --- | --- |
| Enseignant | teacher@eduassist.ma | Teacher123! |
| Étudiant | student@eduassist.ma | Student123! |

Le profil `dev` crée les comptes manquants et conserve les comptes existants. Le backend lie le serveur de développement à la boucle locale. Les identifiants ci-dessus sont réservés à cette base de développement.

## Configuration

[.env.example](.env.example) recense les variables. Spring Boot lit l’environnement du processus. Il ne charge pas automatiquement ce fichier. Dans PowerShell, utiliser par exemple `$env:DB_USERNAME = 'root'` avant de démarrer.

| Variable | Valeur en développement | Usage |
| --- | --- | --- |
| `SPRING_PROFILES_ACTIVE` | choisir `dev` explicitement | Profil par défaut `prod` |
| `DB_HOST`, `DB_PORT`, `DB_NAME` | `localhost`, `3306`, `eduassist_db` | Connexion MariaDB via Connector/J |
| `DB_USERNAME`, `DB_PASSWORD` | `root`, chaîne vide | Valeurs à fournir en production |
| `JWT_SECRET` | clé aléatoire en mémoire si absente | Au moins 32 octets aléatoires encodés en Base64 |
| `UPLOAD_DIR` | `./uploads` | Chemin relatif au répertoire de lancement du backend ou chemin absolu |
| `AI_ENABLED` | `false` | Active les trois routes utilisant OpenAI |
| `OPENAI_API_KEY` | vide | Clé privée requise uniquement pour les appels au fournisseur |
| `OPENAI_MODEL` | `gpt-4o-mini` | Modèle compatible Chat Completions et sortie JSON |
| `VITE_API_URL` | `http://localhost:8081/api` | URL publique du client Axios |

En l’absence de clé fixe en développement, redémarrer invalide les jetons émis. CORS autorise les origines locales `localhost` et `127.0.0.1` sur le port 5173 en HTTP.

### Préparer OpenAI sous Windows

1. Appuyer sur **Win + R**, saisir `sysdm.cpl` et valider. Dans **Paramètres système avancés**, ouvrir **Variables d’environnement**.
2. Dans **Variables utilisateur**, sélectionner `OPENAI_API_KEY` puis **Modifier** si elle existe. Sinon, choisir **Nouvelle**. Coller la clé uniquement dans **Valeur de la variable**, sans guillemets. Valider les fenêtres avec **OK**.
3. Fermer complètement VS Code et les terminaux, puis les rouvrir. Un processus déjà démarré conserve ses anciennes variables. Ni `.env` ni `.env.example` ne sont chargés automatiquement.

Pour vérifier la présence de la clé sans afficher son contenu, exécuter dans le nouveau terminal PowerShell

```powershell
-not [string]::IsNullOrWhiteSpace($env:OPENAI_API_KEY)
```

`True` indique qu’une valeur non vide est disponible dans ce terminal. Les processus lancés par cette session peuvent hériter de cette variable. Ne jamais la copier dans le code, dans un fichier suivi par Git, dans une variable `VITE_*` ou dans les journaux.

Pour activer l’IA uniquement dans le terminal du backend, lancer les commandes suivantes à la place du démarrage standard. Libérer le port 8081 si une instance est déjà active.

```powershell
Set-Location C:\Users\LENOVO\EduAssist-AI\backend
$env:AI_ENABLED = 'true'
$env:OPENAI_MODEL = 'gpt-4o-mini'
.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=dev"
```

Les deux profils Spring lient ces variables à `app.ai` au démarrage. Sans clé ou si l’IA est désactivée, le serveur démarre et renvoie 503 pour les demandes de génération sur un support valide. Le catalogue, les quiz enregistrés, la correction et les statistiques restent utilisables. Fermer ce terminal pour abandonner ses réglages temporaires.

Le chat, les résumés et les QCM transmettent des passages du support à OpenAI et peuvent entraîner des frais. Utiliser uniquement des documents autorisés. Le chat transmet aussi la question et l’historique fourni. Aucune requête IA au démarrage.

### Production

Utiliser une base vide dédiée, séparée des données de démonstration. Appliquer [docs/schema.sql](docs/schema.sql) une fois avec un compte d’administration. Le profil `prod` valide le schéma au démarrage et désactive Swagger. Seul `dev` utilise `ddl-auto=update`. Ne pas activer les deux profils ensemble.

Pour une base de mission 1 existante, suivre la [migration additive](docs/AI_ARCHITECTURE.md#migration-mariadb). Fournir au processus un compte MariaDB à privilèges limités, son mot de passe, une clé JWT stable via le gestionnaire de secrets et un répertoire persistant privé pour les PDF. Configurer HTTPS et servir l’API et le frontend sous la même origine. Le démarrage en production refuse une base contenant les adresses des comptes de démonstration. Les boutons de connexion rapide sont exclus du build Vite.

## Tests

- Depuis `backend`, `.\mvnw.cmd clean verify` active les tests profilés et utilise une base MariaDB réelle. Les tests supposent les identifiants de démonstration initiaux. Ils annulent leurs transactions et isolent les PDF sous `target/test-uploads`. Le schéma et les comptes de démonstration persistent. Ne jamais cibler une base de production.
- Depuis `frontend`, `npm.cmd ci`, `npm.cmd run typecheck` puis `npm.cmd run build` vérifient TypeScript et génèrent `dist/`.
- La suite `.\mvnw.cmd verify` utilise des simulations pour le fournisseur. Le [test réel facultatif](docs/VALIDATION.md#essai-openai-facultatif) doit être demandé séparément.

- Avec la démonstration en cours sur 5173 et 8081, `npm.cmd run test:e2e` depuis `frontend` teste les deux rôles dans Edge. Par défaut, il ne déclenche aucune génération IA.

## Organisation

Le monolithe Spring Boot suit le chemin contrôleur → service → dépôt JPA. Les DTO définissent le contrat public. Les cinq entités sont `User`, `Course`, `Quiz`, `Question` et `QuizResult`. Les index vont de 0 à 3 et le score est un pourcentage de 0 à 100. Chaque QCM est individuel et admet une seule soumission.
