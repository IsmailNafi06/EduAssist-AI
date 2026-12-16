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
| 422 | PDF corrompu, protégé ou sans texte extractible |
| 500 | Erreur interne, par exemple un stockage inaccessible |

Les erreurs du contrôleur utilisent `application/problem+json`. Une erreur de validation contient `fields`, la liste des champs concernés. Spring Security peut renvoyer un corps vide avant le contrôleur. Le client doit traiter le statut HTTP avant de décoder le corps.

## Essai PowerShell

```powershell
$base = 'http://localhost:8081/api'
$credentials = @{ email = 'teacher@eduassist.ma'; password = 'Teacher123!' } | ConvertTo-Json
$login = Invoke-RestMethod -Method Post -Uri "$base/auth/login" -ContentType 'application/json' -Body $credentials
$headers = @{ Authorization = "Bearer $($login.accessToken)" }
Invoke-RestMethod -Uri "$base/auth/me" -Headers $headers
Invoke-RestMethod -Uri "$base/courses" -Headers $headers
```
