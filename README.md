# EduAssist AI

Mini-projet de stage professionnel d’Ismail Nafi. Cette première mission fournit le socle REST, l’authentification et la gestion des cours et de leurs supports PDF. Le frontend affiche une page d’accueil technique en français. Les écrans métier, l’assistant, les résumés, la génération de QCM et les statistiques restent à développer.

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
if ($LASTEXITCODE -eq 0) { java -jar target\eduassist-0.1.0.jar --spring.profiles.active=dev }
```

Pour démarrer directement depuis les sources, utiliser `.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=dev"` depuis `backend`.

- [Swagger UI](http://localhost:8081/swagger-ui/index.html) et [OpenAPI JSON](http://localhost:8081/v3/api-docs) en développement.
- [Contrat des neuf opérations REST](docs/API.md) et [compte rendu de vérification](docs/VALIDATION.md).

### 3. Frontend dans le second terminal

```powershell
Set-Location C:\Users\LENOVO\EduAssist-AI\frontend
npm.cmd ci
npm.cmd run dev
```

Ouvrir [EduAssist AI](http://localhost:5173). Vite exige le port 5173. Arrêter les serveurs lancés en terminal avec Ctrl+C avant de les relancer.

## Comptes de démonstration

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
| `VITE_API_URL` | `http://localhost:8081/api` | URL publique du client Axios |

En l’absence de clé fixe en développement, redémarrer invalide les jetons émis. CORS autorise les origines locales `localhost` et `127.0.0.1` sur le port 5173 en HTTP.

### Production

Utiliser une base vide dédiée, séparée des données de démonstration. Appliquer [docs/schema.sql](docs/schema.sql) une fois avec un compte d’administration. Le profil `prod` valide le schéma au démarrage et désactive Swagger. Seul `dev` utilise `ddl-auto=update`. Ne pas activer les deux profils ensemble.

Fournir au processus un compte MariaDB à privilèges limités, son mot de passe, une clé JWT stable via le gestionnaire de secrets et un répertoire persistant privé pour les PDF. Configurer HTTPS et servir l’API et le frontend sous la même origine. Aucun compte n’est créé automatiquement en production.

## Tests

- Depuis `backend`, `.\mvnw.cmd test` active le profil `dev` et utilise une base MariaDB réelle. Les tests supposent les identifiants de démonstration initiaux. Ils annulent leurs transactions et isolent les PDF sous `target/test-uploads`. Le schéma et les comptes de démonstration persistent. Ne jamais cibler une base de production.
- Depuis `frontend`, `npm.cmd run build` vérifie TypeScript et génère `dist/`.

## Organisation

Le monolithe Spring Boot suit le chemin contrôleur → service → dépôt JPA. Les DTO définissent le contrat public. Les cinq entités sont `User`, `Course`, `Quiz`, `Question` et `QuizResult`. L’index de la bonne réponse va de 0 à 3 et le score est un pourcentage de 0 à 100. Les trois entités de QCM préparent la suite du projet. Aucun endpoint de QCM ou d’IA n’est exposé.
