# EduAssist AI · Architecture du module IA

## Du document à la réponse

Le backend Java 21 reste un monolithe Spring Boot 3.5.16. Spring Security vérifie la signature et l’expiration du JWT. `AuthService` relit l’utilisateur et son rôle. Les services s’appuient sur l’identifiant issu du jeton pour charger les ressources. Un étudiant consulte le catalogue. Un enseignant peut interroger uniquement ses propres cours.

```mermaid
flowchart TD
    P[PDF importé par le propriétaire] --> B[PDFBox]
    B --> M[(MariaDB)]
    P --> D[Stockage local privé]
    A[Requête authentifiée] --> C[CourseService]
    C --> M
    C --> X[CourseContext]
    X --> S[AiService]
    S --> O[OpenAiProvider via Spring AI]
    O --> G[OpenAI Chat Completions]
    G --> V[Validation JSON et contraintes métier]
    V --> R[Réponse ou résumé Markdown]
    V --> Q[Quiz et questions]
    Q --> M
    U[Soumission] --> L[Correction locale sous verrou]
    L --> M
    M --> T[Historiques et tableaux de bord]
```

À l’import, `PdfStorage` vérifie la taille (10 Mio), la signature et la lisibilité du document. PDFBox extrait le texte, sans OCR. Un fichier vide, protégé, corrompu ou sans texte utilisable est refusé. Un nom UUID remplace le nom d’origine. Le texte va dans `courses.extracted_content`, le binaire reste dans `UPLOAD_DIR`. Les suppressions de fichiers suivent la validation ou l’annulation de la transaction.

Le service limite le texte à deux millions de caractères puis contrôle sa longueur UTF-8 avec une marge de 1 024 octets face à `@@session.max_allowed_packet` (1 048 576 octets sur le poste testé). Aucune modification du serveur XAMPP n’est requise. Les questions sont enregistrées individuellement. Chaque énoncé est limité à 2 000 caractères, chaque proposition à 1 000 et chaque explication à 3 000. Ces lignes restent très inférieures à 1 Mio.

## Sélection des passages

`CourseContext` segmente le texte en passages d’au plus 1 500 caractères Java, en privilégiant une coupure sur un espace. Tant que le document tient dans douze passages, tout le texte est utilisé. Au-delà, le budget reste de douze passages, soit au plus 18 000 caractères de support par appel avant sérialisation JSON.

- **Chat.** La recherche compare les termes distincts de la question avec ceux de chaque passage après normalisation de la casse et des accents et retrait de quelques mots fréquents. Les meilleurs passages sont remis dans l’ordre du document. Sans recoupement lexical, le service utilise un échantillon réparti sur le document. La question et les six messages récents facultatifs sont transmis séparément des instructions système.
- **Résumé.** Un échantillon régulièrement réparti inclut la première et la dernière section. Un seul appel synthétise les sections sélectionnées. Les six rubriques sont assemblées en Markdown par le serveur. Le texte et les métadonnées signalent explicitement une couverture partielle.
- **QCM.** La même sélection répartie donne au modèle un aperçu des différentes parties du cours. Le niveau et le nombre de questions sont contrôlés avant l’appel. Un quiz n’est pas une évaluation exhaustive d’un support long.

La recherche lexicale peut manquer des synonymes, des notions dispersées ou une référence implicite à un message précédent. La couverture est calculée sur le texte extrait. Les figures et pages scannées sans couche textuelle ne sont pas comprises.

## Intégration et protection des données

`AiProperties` lit les variables Windows au démarrage. `AI_ENABLED` vaut `false` par défaut et `OPENAI_MODEL` vaut `gpt-4o-mini`. Sans clé, `OpenAiProvider` ne crée pas de client. L’API continue de fonctionner pour les opérations indépendantes du modèle. Les trois opérations de génération sur support valide signalent l’indisponibilité par HTTP 503.

Le module Maven `spring-ai-openai` 1.1.8 fournit `OpenAiChatModel`. La construction explicite permet d’éviter l’initialisation d’un fournisseur sans configuration. Le modèle choisi doit accepter Chat Completions, le mode JSON et les schémas JSON stricts. L’option `store` est désactivée. Cela ne constitue pas une garantie de rétention nulle chez le fournisseur.

Les consignes système sont fixes, sauf les paramètres validés de longueur, de niveau et de quantité. Le support, la question et l’historique sont sérialisés comme données dans un unique message utilisateur. Aucun rôle système libre n’est autorisé. L’IA n’a ni outils, ni accès au disque, ni accès à la base, ni accès aux variables d’environnement. La clé sert à authentifier le client HTTP. Aucun PDF binaire, identifiant JWT ou compte utilisateur n’est ajouté au prompt. Les passages de cours peuvent néanmoins contenir des données personnelles. L’établissement doit autoriser leur traitement externe avant activation.

Les messages du modèle sont des données non fiables. Le prompt demande de distinguer les explications du cours des compléments. Quand le modèle indique que la réponse est absente, le serveur injecte une mention explicite. Ce mécanisme réduit les risques d’injection de consignes sans garantir l’exactitude pédagogique. Le client rend les titres, listes et blocs de code avec React Markdown. Le HTML brut est ignoré, les balises d’image et les liens sont exclus. Le chat autorise du Markdown à l’intérieur de la chaîne JSON de réponse. Les six derniers messages au maximum sont transmis dans l’historique, chacun limité à 1 000 caractères.

Le navigateur attend au plus 80 secondes pour une fiche ou un dialogue, 150 secondes pour une génération de QCM. Il ne répète pas une opération payante sur un délai dépassé. Vérifier l’historique avant toute nouvelle tentative. Les QCM « Démo · » sont rédigés dans le générateur local, indépendamment du fournisseur. Le service de génération n’utilise jamais ces exercices comme réponses de secours.

La connexion est limitée à 8 secondes et la lecture à 60 secondes par tentative. Les réponses 401/403 du fournisseur sont converties en indisponibilité du service, les quotas et limites de débit en 429, les dépassements de délai en 504 et les autres réponses invalides en 502. Le corps des erreurs du fournisseur ne doit pas être transmis au client. Les relances automatiques du client Spring AI sont désactivées.

## Génération et correction des QCM

1. Le serveur vérifie l’accès au support et appelle le modèle hors transaction d’écriture. `AiFormat` impose un schéma de sortie au résumé et au QCM. Le chat utilise le mode objet JSON.
2. `AiService` rejette le JSON malformé, les champs inattendus, les propriétés répétées, les types incorrects, les questions ou options dupliquées, les champs blancs, les index hors limites et les quantités incorrectes. En cas de réponse de quiz invalide, une seule régénération est autorisée. Aucune nouvelle tentative sur une erreur réseau ou de quota.
3. `QuizService` verrouille le cours et vérifie que le PDF n’a pas été remplacé pendant la génération. La transaction écrit le quiz et les questions ensemble. Les DTO de lecture ne contiennent ni solution ni explication. La validation structurelle ne vérifie pas la vérité de chaque solution produite par le modèle.
4. Une soumission verrouille le quiz du seul étudiant propriétaire. Le serveur exige exactement une sélection de 0 à 3 pour chaque identifiant de question. Il écrit les choix et le résultat dans la même transaction. L’index unique sur le quiz assure une seconde protection contre les doubles soumissions.
5. La note vaut `100 × bonnes réponses / nombre de questions`, arrondie au centième, moitié supérieure. Le modèle n’intervient jamais dans la correction. Le résultat détaillé est relu depuis MariaDB, même si l’IA est désactivée.

Le stockage du choix dans chaque question convient au modèle actuel, où le quiz appartient à un seul étudiant et n’admet qu’une tentative. Pour des quiz partagés ou des tentatives multiples, les choix devront être rattachés à une tentative distincte.

### Limites de fiabilité pédagogique

Le backend garantit uniquement la forme du QCM : nombre de questions, quatre options, index valable, énoncés distincts, propositions distinctes et explication non vide. Il ne peut pas garantir que la bonne réponse soit correcte, que les distractions soient pertinentes ou que l’explication soit scientifiquement exacte.

Le modèle reçoit seulement les passages sélectionnés du cours. Sur un document long, certains faits peuvent être absents de son contexte. Les figures, tableaux mal extractés, pages scannées et connaissances implicites peuvent aussi conduire à des erreurs.

Les solutions produites doivent être considérées comme une proposition d’exercice à relire par l’enseignant. La correction automatique compare ensuite les réponses sélectionnées aux index enregistrés ; elle ne réévalue jamais le fond après soumission.

## Statistiques

Les projections JPA sélectionnent exclusivement les résultats de l’étudiant connecté ou des cours de l’enseignant connecté. Elles évitent de charger le texte du support et les solutions. Le service agrège les notes en Java et compte les étudiants distincts par identifiant. Une moyenne absente vaut `null`, ce qui permet de distinguer l’absence de résultat d’une note de zéro. Les matières à revoir ont une moyenne inférieure à 60/100. Les résultats récents sont limités aux cinq derniers.

Les historiques complets sont chargés en mémoire pour ce mini-projet. Une pagination et des agrégats SQL deviendront utiles si le volume augmente. Les regroupements utilisent la matière et le titre actuels du cours. Les clés étrangères empêchent de supprimer un cours référencé par un quiz.

## Migration MariaDB

Pour une base vide, utiliser [schema.sql](schema.sql). En développement, Hibernate ajoute la colonne et l’index lors de la mise à jour automatique. Pour une base de mission 1 existante, contrôler les doublons puis appliquer les changements absents avant d’activer le profil de production. La vérification initiale doit retourner zéro ligne. Ne pas supprimer d’historique pour résoudre un conflit.

```sql
SELECT quiz_id, COUNT(*) FROM quiz_results GROUP BY quiz_id HAVING COUNT(*) > 1;

ALTER TABLE questions ADD COLUMN IF NOT EXISTS selected_answer_index INT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uk_result_quiz ON quiz_results (quiz_id);
SHOW CREATE TABLE questions;
```

Si le contrôle de plage sur `selected_answer_index` n’existe pas encore, ajouter cette contrainte une seule fois. Hibernate ne recrée pas systématiquement les contraintes CHECK lors d’une mise à jour.

```sql
ALTER TABLE questions ADD CONSTRAINT ck_selected_answer
  CHECK (selected_answer_index BETWEEN 0 AND 3);
```

Les anciennes questions restent à `NULL` avant soumission. La mission 1 ne produisait pas de résultats. Un jeu de données importé contenant des résultats historiques sans choix individuels nécessiterait une reprise de ces choix avant d’afficher les corrections.
