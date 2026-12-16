# Validations EduAssist AI

## Intégration P04 et P05

Consulter [les essais d’intégration et leurs limites](TEST_REPORT.md), [le scénario reproductible](DEMO.md) et [les contrôles de sécurité](SECURITY.md). Les résultats des missions précédentes sont archivés ci-dessous. Les contrôles actuels se font avec le frontend complet et une base de développement isolée.

## Archives de la mission 2 · Backend 0.2.0

Vérifications réalisées le 16 décembre 2026 sous Windows, sur MariaDB XAMPP 10.4.32 et Java 21. Spring Boot 3.5.16 utilise le module `spring-ai-openai` 1.1.8. Le frontend est inchangé.

### Suite sans appels externes au modèle

Depuis `backend`, `.\mvnw.cmd verify` a produit le JAR exécutable `target/eduassist-0.2.0.jar`. Les 16 tests ont réussi, sans échec, erreur ou test ignoré.

| Classe | Tests | Périmètre |
| --- | ---: | --- |
| ApiIntegrationTest | 5 | Connexion, JWT, droits, CRUD, import et restitution de PDF, démarrage sans clé et réponse 503 sur les trois routes IA |
| AiPropertiesTest | 3 | Variables, activation facultative, modèle par défaut, clé absente des représentations JSON et texte |
| LearningApiTest | 5 | Fournisseur simulé, droits sur les cours et les quiz, recherche lexicale, résumé partiel, validation JSON, régénération bornée, correction, persistance et statistiques |
| OpenAiProviderTest | 3 | Désactivation sans appel, distinction quota/débit, erreur du fournisseur, panne réseau et délai dépassé |

Les tests utilisent la base locale et des transactions annulées. Les réponses de fournisseur invalides sont simulées, notamment les objets malformés, les quantités erronées, les propositions dupliquées, les mauvais types, les questions répétées et les explications manquantes. Le test de correction vide le contexte JPA avant relecture. Les statistiques testent deux enseignants et plusieurs étudiants, ainsi que le cas sans résultat.

Depuis une copie temporaire du frontend, `npm.cmd ci` puis `npm.cmd run build` ont réussi (TypeScript et Vite). Aucun écran métier n’a été ajouté.

### Essai OpenAI facultatif

Le test `LiveOpenAiIT` est séparé de `verify`. Il utilise MockMvc pour traverser les contrôleurs Spring, un vrai fichier PDF créé avec PDFBox, les deux comptes de développement, la base locale et le client Spring AI réel. Le modèle est appelé sur un support pédagogique de test consacré aux fractions. Les écritures sont annulées et les fichiers temporaires supprimés.

Lancer uniquement pour un essai autorisé, facturé sur le compte du projet. Fermer le terminal dédié après le test. La clé doit déjà être définie dans l’environnement utilisateur.

```powershell
Set-Location C:\Users\LENOVO\EduAssist-AI\backend
$env:AI_ENABLED = 'true'
$env:OPENAI_MODEL = 'gpt-4o-mini'
$env:EDUASSIST_LIVE_TEST = 'true'
.\mvnw.cmd test "-Dtest=LiveOpenAiIT"
```

Pour cibler un seul scénario, utiliser par exemple `"-Dtest=LiveOpenAiIT#summary"`. Le fournisseur est sollicité une fois pour le chat et une fois pour le résumé. La génération du QCM peut solliciter une seconde réponse si le JSON initial ne passe pas les contrôles.

| Vérification réelle avec gpt-4o-mini | Résultat observé côté EduAssist |
| --- | --- |
| Chat sur le numérateur | HTTP 200, réponse rattachée au support |
| Résumé SHORT | Premier essai HTTP 502. Après ajout d’un schéma JSON strict et ajustement du budget de sortie, HTTP 200 avec contenu sur les fractions, rubriques Markdown et couverture complète |
| QCM EASY | HTTP 201, cinq questions, aucune bonne réponse ni explication dans le DTO |

Après le premier essai, seuls le résumé et le QCM ont été lancés. Les codes ci-dessus sont ceux des routes EduAssist, pas une mesure du solde OpenAI. Les contrôles de forme ne constituent pas une expertise du contenu pédagogique.

### Vérifications sur le serveur local

- Le JAR 0.2.0 a démarré sur le port 8081 sans clé et sans IA. Le document OpenAPI expose 20 opérations. Les deux connexions de démonstration ont fonctionné.
- Dans une fixture SQL temporaire de cinq questions, deux requêtes HTTP concurrentes ont soumis le même quiz. Une réponse 200 et une réponse 409 ont été reçues. Une requête SQL distincte a confirmé un seul résultat et cinq choix enregistrés. Trois bonnes réponses ont produit 60/100.
- Une nouvelle requête a relu la correction. Les deux historiques et les deux tableaux de bord contenaient le résultat attendu. La fixture a été supprimée.
- La colonne `selected_answer_index`, le contrôle de sa plage et l’index unique `uk_result_quiz` ont été vérifiés sur la base existante. La limite `max_allowed_packet` demeure à 1 048 576 octets. Aucune configuration globale XAMPP modifiée.

### Limites de la validation

Les essais réels utilisent un petit PDF textuel. La sélection des passages sur document long et les erreurs de quota sont contrôlées dans les tests sans appel réel à OpenAI. La version de production 0.2.0 n’a pas été déployée.

## Archives de la mission 1 · Backend 0.1.0

Vérification locale du 16 décembre 2026 sous Windows.

## Livrables

| Chemin | Contenu |
| --- | --- |
| `backend/pom.xml`, `mvnw`, `mvnw.cmd`, `.mvn/wrapper/` dans backend | Construction du JAR Java 21 et Wrapper Maven |
| `backend/src/main/java/com/eduassist/` | Cinq entités, dépôts, services, contrôleurs, DTO, rôles, sécurité, gestion d’erreurs, Swagger et initialisation dev |
| `backend/src/main/resources/application*.properties` | Paramètres communs et profils dev et prod |
| `backend/src/test/java/com/eduassist/ApiIntegrationTest.java` | Tests Spring Boot, MockMvc et MariaDB |
| `frontend/` | Configuration Vite, TypeScript, Tailwind, shadcn/ui, sources React, client Axios, manifeste et verrou npm |
| `README.md`, `.env.example`, `.gitignore` | Démarrage Windows, environnement et exclusions |
| `AGENTS.md`, `.github/copilot-instructions.md` | Conventions du projet |
| `docs/API.md`, `docs/schema.sql`, `docs/VALIDATION.md` | Contrat REST, schéma initial sans données et compte rendu |

## Versions vérifiées

| Composant | Version |
| --- | --- |
| Temurin JDK et javac | 21.0.12.1 |
| Maven et Maven Wrapper | 3.9.15 et 3.3.4 |
| Spring Boot, Spring Data JPA, Spring Security | 3.5.16, 3.5.13, 6.5.11 |
| Hibernate ORM, MariaDB Connector/J | 6.6.53.Final, 3.5.8 |
| MariaDB XAMPP | 10.4.32, InnoDB, utf8mb4_unicode_ci |
| Apache PDFBox, springdoc OpenAPI | 3.0.8, 2.8.17 |
| Node.js, npm, Git | 24.18.0, 11.16.0, 2.55.0.windows.3 |
| React et React DOM, TypeScript, Vite | 19.3.1, 6.0.3, 8.4.4 |
| Tailwind CSS, Lucide React, Recharts | 4.3.5, 1.93.0, 3.11.3 |
| Axios, React Router DOM | 1.22.0, 7.18.8 |

Le composant Button de style shadcn/ui est intégré aux sources du frontend. La configuration est dans `components.json`.

## Vérifications réalisées

1. Avant le développement, connexion TCP réussie avec le client XAMPP sur localhost:3306, compte root sans mot de passe. La base eduassist_db existait et ne contenait aucune table.
2. Après démarrage, contrôle des cinq tables et de leurs clés étrangères avec le client SQL. Les deux comptes de démonstration ont un hachage BCrypt. Les redémarrages n’ont créé aucun doublon.
3. `.\mvnw.cmd test` puis `.\mvnw.cmd verify` ont réussi. Les quatre tests ont couvert la connexion, le rejet d’un jeton modifié, les autorisations, les opérations sur les cours, l’isolation d’un autre enseignant, l’envoi et la récupération d’un PDF, les fichiers vides, incorrects, sans texte et trop volumineux. Aucun échec, erreur ou test ignoré.
4. Lancement du JAR sur 8081. Les 25 requêtes réelles ont vérifié les neuf opérations, Swagger UI, OpenAPI et CORS. Connexion des deux profils avec contrôle de `/auth/me`. Création, lecture, mise à jour et suppression d’un cours. Import puis remplacement du document, lecture du texte en SQL et comparaison des octets téléchargés. Les requêtes interdites, les fichiers invalides et le fichier de 10 485 761 octets ont renvoyé les erreurs attendues. Suppression des fichiers et du cours de test vérifiée.
5. Lancement temporaire en profil prod sur une adresse de boucle locale avec une clé éphémère et la base XAMPP existante. Hibernate a validé le schéma. Accès anonyme à OpenAPI refusé (401). Instance arrêtée après le contrôle. Aucun déploiement de production effectué.
6. `npm.cmd run build` a réussi, TypeScript et Vite inclus. Le serveur Vite a répondu 200 sur le port 5173 pour la page et le module App.

## Points à connaître

- Maven global était absent. Le Wrapper utilise Maven 3.9.15. Son script Windows vérifie que la propriété PowerShell Target existe avant de l’indexer.
- Le serveur XAMPP limite `max_allowed_packet` à 1 Mio. L’application conserve les fichiers sur disque et contrôle séparément le volume de texte admissible. La configuration du serveur est inchangée.
- Le schéma SQL d’installation a été extrait des tables créées par Hibernate, sans données ni compte. Il n’a pas été réimporté sur la base de développement existante.
- Les écrans métier, les fonctions d’IA, la passation des QCM et les statistiques étaient hors périmètre lors de cette première validation.
