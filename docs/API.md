# API REST EduAssist AI

L’API locale est accessible sous `http://localhost:8081/api`. Les échanges utilisent JSON, sauf l’envoi et le téléchargement des PDF. Les horodatages sont des instants ISO 8601 UTC. Les identifiants sont des entiers longs.

## Authentification

| Méthode | Chemin | Accès | Succès |
| --- | --- | --- | --- |
| POST | `/auth/login` | Public | 200, jeton et profil |
| GET | `/auth/me` | Utilisateur connecté | 200, profil |

Corps de connexion en développement

```json
{
  "email": "teacher@eduassist.ma",
  "password": "Teacher123!"
}
```

Réponse de connexion illustrative

```json
{
  "accessToken": "<jeton signé>",
  "tokenType": "Bearer",
  "expiresIn": 3600,
  "user": {
    "id": 1,
    "fullName": "Enseignant Démo",
    "email": "teacher@eduassist.ma",
    "role": "TEACHER"
  }
}
```

Envoyer `Authorization: Bearer <accessToken>` sur les autres routes. Le JWT HS256 expire après une heure. Se reconnecter après expiration. Dans [Swagger UI](http://localhost:8081/swagger-ui/index.html), utiliser **Authorize** et coller le jeton seul. `GET /auth/me` renvoie l’objet `user` directement. Le serveur refuse les mots de passe dépassant 72 octets UTF-8.

## Cours

Un étudiant peut lire tous les cours et télécharger leurs documents. Un enseignant ne voit et ne gère que ses propres cours. Le serveur détermine le propriétaire à partir du jeton.

| Méthode | Chemin | Accès | Succès |
| --- | --- | --- | --- |
| GET | `/courses` | Connecté | 200, tableau du plus récent au plus ancien |
| GET | `/courses/{id}` | Lecture | 200, cours |
| POST | `/courses` | Enseignant | 201, cours et en-tête Location |
| PUT | `/courses/{id}` | Propriétaire | 200, cours modifié |
| DELETE | `/courses/{id}` | Propriétaire | 204, corps vide |
| POST | `/courses/{id}/document` | Propriétaire | 200, métadonnées d’extraction |
| GET | `/courses/{id}/document` | Lecture | 200, contenu binaire PDF |

Pour POST et PUT, les trois chaînes sont obligatoires et non blanches. Limites de 180 caractères pour le titre, 100 pour la matière et 5 000 pour la description. Un PUT conserve le document associé.

```json
{
  "title": "Les matrices",
  "subject": "Mathématiques",
  "description": "Addition et multiplication de matrices."
}
```

Exemple de cours renvoyé

```json
{
  "id": 7,
  "title": "Les matrices",
  "subject": "Mathématiques",
  "description": "Addition et multiplication de matrices.",
  "teacherId": 1,
  "teacherName": "Enseignant Démo",
  "hasDocument": false,
  "createdAt": "2026-12-16T18:00:00Z",
  "updatedAt": "2026-12-16T18:00:00Z"
}
```

## Supports pédagogiques

Envoyer une requête `multipart/form-data` avec un champ binaire `file` de 10 Mio maximum (10 485 760 octets). L’API vérifie la signature et analyse le contenu avec PDFBox. Le nom fourni par le navigateur est ignoré. L’API renvoie par exemple `{"courseId":7,"extractedCharacters":1250}`.

Le téléchargement renvoie `application/pdf` avec `Content-Disposition: attachment`. Les chemins locaux et le texte extrait restent internes. Le remplacement et la suppression du cours déclenchent le nettoyage de l’ancien fichier après validation de la transaction.

L’extraction est limitée à 2 000 000 de caractères. Le texte UTF-8 et une marge de 1 024 octets doivent aussi tenir dans `max_allowed_packet` de la session MariaDB. Cette seconde borne vaut 1 Mio sur le serveur XAMPP vérifié. Un document scanné sans couche texte nécessite un OCR externe.

## Erreurs

| HTTP | Cas |
| --- | --- |
| 400 | JSON ou champ invalide, partie manquante, fichier vide |
| 401 | Identifiants erronés, jeton absent, altéré ou expiré |
| 403 | Rôle insuffisant ou cours d’un autre enseignant |
| 404 | Cours ou document introuvable |
| 409 | Contrainte d’intégrité, par exemple un cours référencé par un QCM |
| 413 | Fichier, requête multipart ou texte extrait trop volumineux |
| 415 | Type de requête incompatible ou signature PDF absente |
| 422 | PDF corrompu, protégé, sans texte extractible ou contenant une action JavaScript, un lancement externe ou une pièce jointe détectée |
| 500 | Erreur interne, par exemple un stockage inaccessible |

Les erreurs du contrôleur utilisent `application/problem+json`. Une erreur de validation contient `fields`, la liste des champs concernés. Spring Security peut renvoyer un corps vide avant le contrôleur. Le client doit traiter le statut HTTP avant de décoder le corps.

### Intégration navigateur

L’aperçu et le téléchargement utilisent le même GET authentifié. Le client rend les pages dans un canevas PDF.js. Le remplacement emploie le POST du cours ciblé et renvoie le nouveau nombre de caractères. Un catalogue sans cours renvoie HTTP 200 avec `[]`. Un cours sans document reste consultable avec `hasDocument=false`.

Les comptes et données de démonstration sont initialisés au démarrage local. Aucune route publique de peuplement n’existe. Le paramètre `result` de la page React référence un **quizId**, utilisé pour lire sa correction.

## Essai PowerShell

```powershell
$base = 'http://localhost:8081/api'
$credentials = @{ email = 'teacher@eduassist.ma'; password = 'Teacher123!' } | ConvertTo-Json
$login = Invoke-RestMethod -Method Post -Uri "$base/auth/login" -ContentType 'application/json' -Body $credentials
$headers = @{ Authorization = "Bearer $($login.accessToken)" }
Invoke-RestMethod -Uri "$base/auth/me" -Headers $headers
Invoke-RestMethod -Uri "$base/courses" -Headers $headers
```

## Assistance pédagogique et évaluations

Les chemins ci-dessous sont relatifs à `/api`. Toutes les routes exigent un jeton Bearer. Les exemples JSON décrivent le contrat pour le frontend. Les identifiants et les contenus illustratifs ne constituent pas des données préchargées.

| Méthode | Chemin | Rôle | Succès |
| --- | --- | --- | --- |
| POST | `/ai/chat` | Étudiant ou enseignant propriétaire du cours | 200 |
| POST | `/ai/summary` | Étudiant ou enseignant propriétaire du cours | 200 |
| POST | `/quizzes/generate` | Étudiant | 201, en-tête Location |
| GET | `/quizzes` | Étudiant | 200, ses quiz |
| GET | `/quizzes/{id}` | Étudiant propriétaire | 200 |
| POST | `/quizzes/{id}/submit` | Étudiant propriétaire | 200, correction |
| GET | `/quizzes/{id}/result` | Étudiant propriétaire | 200, correction enregistrée |
| GET | `/results/me` | Étudiant | 200, ses résultats |
| GET | `/results/teacher` | Enseignant | 200, résultats sur ses cours |
| GET | `/dashboard/student` | Étudiant | 200 |
| GET | `/dashboard/teacher` | Enseignant | 200 |

### POST /ai/chat

Envoyer une question non vide de 1 500 caractères maximum. L’historique est facultatif, du plus ancien au plus récent, avec au maximum six messages de 1 000 caractères chacun. Seuls les rôles `USER` et `ASSISTANT` sont acceptés. Le backend ne stocke pas les conversations.

```json
{
  "courseId": 7,
  "question": "Que représente le numérateur ?",
  "history": [
    {"role":"USER","content":"Comment lire 2/3 ?"},
    {"role":"ASSISTANT","content":"Deux tiers."}
  ]
}
```

Réponse

```json
{
  "courseId": 7,
  "answer": "Le numérateur indique le nombre de parts prises.",
  "foundInCourse": true,
  "additionalKnowledge": "",
  "partialCoverage": false
}
```

Afficher `additionalKnowledge` séparément comme complément hors support s’il est non vide. Si `foundInCourse` est faux, `answer` indique que les passages consultés ne contiennent pas la réponse. `partialCoverage` signale un sous-ensemble des sections. Ces champs ne certifient pas la véracité d’une réponse générée.

### POST /ai/summary

Envoyer `{"courseId":7,"detailLevel":"SHORT"}`. Les valeurs `SHORT`, `STANDARD` et `DETAILED` visent respectivement 120, 300 et 650 mots. Les longueurs peuvent varier.

```json
{
  "courseId": 7,
  "detailLevel": "SHORT",
  "markdown": "## Présentation générale\nLes fractions…\n\n## Concepts essentiels\n…\n\n## Définitions importantes\n…\n\n## Explications synthétiques\n…\n\n## Exemples\n…\n\n## À retenir pour l’examen\n…",
  "partialCoverage": false,
  "sectionsUsed": 1,
  "totalSections": 1
}
```

Un résumé partiel commence par un avertissement. Afficher les nombres de sections consultées et disponibles. Traiter tout contenu généré comme non fiable, désactiver le HTML brut, filtrer les URL et ne pas charger d’images externes lors du rendu Markdown.

### POST /quizzes/generate et GET /quizzes/{id}

Pour la génération, envoyer `{"courseId":7,"questionCount":5,"difficulty":"EASY"}`. Le nombre doit être un entier de 5 à 15 inclus. Les niveaux possibles sont `EASY`, `MEDIUM` et `HARD`. Le GET n’a pas de corps. Les deux routes renvoient la même forme. L’exemple montre uniquement la première question sur cinq.

```json
{
  "id": 42,
  "title": "Les fractions",
  "courseId": 7,
  "createdAt": "2026-12-16T18:10:00Z",
  "completed": false,
  "questions": [
    {"id":101,"statement":"Quelle fraction vaut une moitié ?","options":["1/3","1/2","2/3","1/4"]}
  ]
}
```

Conserver l’ordre des options. La solution et l’explication sont absentes, même en relisant le quiz terminé. La correction dispose d’une route distincte.

### GET /quizzes

Tableau du plus récent au plus ancien, y compris les quiz non soumis.

```json
[
  {"id":42,"title":"Les fractions","courseId":7,"createdAt":"2026-12-16T18:10:00Z","questionCount":5,"completed":false}
]
```

### POST /quizzes/{id}/submit et GET /quizzes/{id}/result

Le POST exige une réponse par question, sans doublon. Chaque index va de 0 à 3. L’ordre des questions dans la soumission est libre. Le client ne fournit ni le score ni l’identité de l’étudiant.

```json
{
  "answers": [
    {"questionId":101,"selectedAnswerIndex":1},
    {"questionId":102,"selectedAnswerIndex":0},
    {"questionId":103,"selectedAnswerIndex":3},
    {"questionId":104,"selectedAnswerIndex":0},
    {"questionId":105,"selectedAnswerIndex":2}
  ]
}
```

Les deux routes renvoient la correction complète. Seule la première entrée du tableau est reproduite ici.

```json
{
  "id": 12,
  "quizId": 42,
  "score": 80.00,
  "totalQuestions": 5,
  "correctAnswers": 4,
  "completedAt": "2026-12-16T18:15:00Z",
  "corrections": [
    {
      "questionId":101,
      "statement":"Quelle fraction vaut une moitié ?",
      "options":["1/3","1/2","2/3","1/4"],
      "selectedAnswerIndex":1,
      "correctAnswerIndex":1,
      "correct":true,
      "explanation":"Une moitié représente une part sur deux."
    }
  ]
}
```

Une seconde soumission renvoie 409. Si la connexion est interrompue après l’envoi, consulter le résultat avant de réessayer. La correction n’utilise pas l’IA.

### GET /results/me et GET /results/teacher

Ces routes retournent un tableau de résultats, trié par date décroissante puis par identifiant décroissant. La première route filtre par étudiant connecté, la seconde par propriétaire du cours. Aucun paramètre d’identité n’est accepté pour élargir ce périmètre.

```json
[
  {
    "id":12,"quizId":42,"quizTitle":"Les fractions","courseId":7,
    "courseTitle":"Calcul","subject":"Mathématiques","studentId":2,
    "studentName":"Étudiant Démo","score":80.00,"correctAnswers":4,
    "totalQuestions":5,"completedAt":"2026-12-16T18:15:00Z"
  }
]
```

### GET /dashboard/student

```json
{
  "availableCourses": 3,
  "completedQuizzes": 1,
  "averageScore": 80.00,
  "bestScore": 80.00,
  "recentResults": [
    {"id":12,"quizId":42,"quizTitle":"Les fractions","courseId":7,"courseTitle":"Calcul","subject":"Mathématiques","studentId":2,"studentName":"Étudiant Démo","score":80.00,"correctAnswers":4,"totalQuestions":5,"completedAt":"2026-12-16T18:15:00Z"}
  ],
  "scoreHistory": [{"quizId":42,"completedAt":"2026-12-16T18:15:00Z","score":80.00}],
  "bySubject": [{"subject":"Mathématiques","completedQuizzes":1,"averageScore":80.00}],
  "subjectsToReview": []
}
```

`scoreHistory` va du plus ancien au plus récent. `subjectsToReview` contient les noms des matières dont la moyenne est strictement inférieure à 60/100. Les matières sans résultat ne sont pas évaluées.

### GET /dashboard/teacher

```json
{
  "ownedCourses": 1,
  "distinctStudents": 1,
  "completedQuizzes": 1,
  "averageScore": 80.00,
  "byCourse": [
    {"courseId":7,"courseTitle":"Calcul","completedQuizzes":1,"distinctStudents":1,"averageScore":80.00}
  ],
  "recentResults": [
    {"id":12,"quizId":42,"quizTitle":"Les fractions","courseId":7,"courseTitle":"Calcul","subject":"Mathématiques","studentId":2,"studentName":"Étudiant Démo","score":80.00,"correctAnswers":4,"totalQuestions":5,"completedAt":"2026-12-16T18:15:00Z"}
  ]
}
```

Chaque tableau de bord expose au plus cinq résultats récents, les plus récents en premier. Chaque quiz terminé pèse le même poids. Les scores et moyennes sont arrondis à deux décimales. Sans résultat, les compteurs de tentatives et d’étudiants valent zéro, les scores agrégés valent `null` et les historiques valent `[]`. Les cours sans résultat restent dans `byCourse`.

### Erreurs des nouvelles routes

Les erreurs suivent le format décrit plus haut. Pour le frontend, afficher le champ `detail` disponible et prévoir un message par défaut si le corps est vide.

| HTTP | Signification |
| --- | --- |
| 400 | Paramètre manquant, niveau invalide, historique trop long, index hors limites, réponse manquante, étrangère ou dupliquée |
| 401 | Session absente, expirée ou invalide |
| 403 | Rôle incorrect ou enseignant non propriétaire du cours |
| 404 | Cours absent, quiz absent ou appartenant à un tiers, résultat avant soumission |
| 409 | Quiz déjà soumis ou support remplacé pendant la génération |
| 422 | Aucun texte de cours exploitable |
| 429 | Quota OpenAI épuisé ou limite de débit atteinte |
| 502 | Fournisseur en erreur ou sortie invalide malgré les contrôles |
| 503 | IA désactivée, clé absente, autorisation fournisseur refusée ou réseau indisponible |
| 504 | Délai de réponse dépassé |

Éviter les relances automatiques des requêtes de génération, qui peuvent être facturées. Le serveur n’autorise qu’une nouvelle génération de quiz si sa première réponse est invalide.
