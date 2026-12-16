# Sécurité EduAssist AI

## Authentification

Les routes non publiques exigent un JWT Bearer HS256. Le backend vérifie le jeton, relit l’utilisateur et contrôle son rôle. Les cours appartiennent à leur enseignant : un autre enseignant ne peut ni lire ni modifier leur gestion.

Le frontend stocke le jeton dans `sessionStorage`, uniquement pour l’onglet courant. Il l’ajoute aux requêtes Axios et retire la session lors d’une expiration 401. Cette protection améliore l’expérience, mais ne remplace jamais les contrôles serveur.

Les comptes de démonstration utilisent des mots de passe BCrypt. Ils sont réservés au profil `dev`.

## Secrets

Les variables suivantes restent côté serveur ou dans l’environnement utilisateur :

- `DB_PASSWORD`
- `JWT_SECRET`
- `OPENAI_API_KEY`

Le frontend ne reçoit aucune clé OpenAI. Les variables `VITE_*` sont publiques et ne doivent contenir aucun secret.

Les fichiers `.env`, certificats, clés privées, comptes rendus locaux, journaux et répertoires de supports sont exclus par `.gitignore`. Aucun secret n’a été ajouté aux sources ou aux documents.

## Autorisations et propriété

Un étudiant peut consulter le catalogue, ses quiz et ses résultats. Un enseignant peut gérer uniquement les cours dont il est propriétaire et consulter les résultats de ces cours.

Les soumissions de QCM exigent une réponse par question, des identifiants appartenant au quiz, des index uniques entre 0 et 3 et aucun identifiant étudiant fourni par le client.

## PDF

Les imports sont limités à 10 485 760 octets. Le backend vérifie la signature PDF, PDFBox extrait le texte et les fichiers actifs ou intégrés sont refusés. Un nom UUID remplace le nom fourni par le navigateur.

Le stockage sur disque est lié à la transaction SQL :

- annulation de transaction : suppression du fichier nouvellement écrit ;
- remplacement validé : suppression de l’ancien fichier après commit ;
- suppression du cours : suppression du document après commit.

L’OCR n’est pas intégré. Un document scanné sans texte extractible est refusé.

## IA

L’IA est désactivée par défaut. Le support est limité aux passages sélectionnés et la clé n’est jamais intégrée au prompt ni envoyée au frontend.

Les réponses du fournisseur sont considérées comme non fiables :

- JSON strict et champs inattendus refusés ;
- HTML brut ignoré côté frontend ;
- images et liens externes retirés du rendu Markdown ;
- solutions des QCM masquées jusqu’à soumission ;
- aucune réponse de secours IA utilisée pour les données de démonstration ;
- une seule régénération autorisée pour un QCM invalide.

## Fiabilité des QCM générés

La validation technique vérifie la forme, les champs, les doublons, les options, les quantités et les index. Elle ne vérifie pas la vérité scientifique ou pédagogique de chaque question.

Les QCM générés peuvent contenir :

- une bonne réponse contraire au support ;
- une proposition plausible mais hors sujet ;
- une explication insuffisante ou ambiguë ;
- une difficulté mal calibrée ;
- des erreurs lors de documents longs dont seuls les passages sélectionnés sont transmis.

Le modèle ne corrige jamais la soumission : les choix sont enregistrés puis comparés aux index produits pendant la génération. Les résultats doivent être relus par un enseignant avant toute utilisation normative.
