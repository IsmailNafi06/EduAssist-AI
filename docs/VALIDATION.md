# Compte rendu de la mission 1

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
- Les écrans métier, les fonctions d’IA, la passation des QCM et les statistiques sont réservés aux prochaines missions.
