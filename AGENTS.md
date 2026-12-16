# EduAssist AI

Projet de stage d’Ismail Nafi. Préserver un monolithe modulaire simple et une interface en français. Lire README.md et docs/API.md avant de modifier le contrat REST.

## Architecture

- Backend Java 21 et Spring Boot sous `backend/src/main/java/com/eduassist`. Conserver les packages config, security, entity, repository, service, controller, dto, exception et enums.
- Les contrôleurs valident les DTO et délèguent aux services. Utiliser l’injection par constructeur et les transactions de service. Garder les requêtes JPA dans les dépôts.
- MariaDB XAMPP sur localhost:3306, base eduassist_db, Connector/J MariaDB et MariaDBDialect. Les identifiants viennent de l’environnement. Seul dev autorise la mise à jour automatique du schéma et les comptes de démonstration. Maintenir docs/schema.sql pour les installations vierges.
- Frontend React et TypeScript strict avec Vite, Tailwind, composants shadcn/ui locaux, Lucide, Axios, React Router et Recharts. Utiliser `@/` pour les imports depuis src.
- Le backend inclut les cours, le chat, les résumés, les QCM individuels et les statistiques. Consulter docs/AI_ARCHITECTURE.md et docs/API.md pour construire les écrans métier lors de la prochaine mission.
- Réutiliser AiProperties et OpenAiProvider avec Spring AI. Garder l’IA désactivée par défaut. Ne jamais envoyer la clé au frontend, journaliser les en-têtes ou intégrer la clé au prompt. Simuler le fournisseur dans les tests ordinaires. Réserver LiveOpenAiIT aux essais réels explicitement demandés.

## Règles de travail

- Vérifier l’identité, le rôle et la propriété des cours côté serveur. Un étudiant consulte le catalogue. Un enseignant gère uniquement ses cours.
- Garder les mots de passe sous forme de hachages BCrypt. Ne jamais sérialiser les entités, divulguer des secrets ou exposer les solutions et explications de QCM avant soumission.
- Vérifier les PDF avec PDFBox, limiter à 10 Mio et utiliser des noms générés. Préserver la cohérence entre le disque et la transaction de base de données.
- Ne pas versionner de secrets, supports, journaux ni sorties de compilation. Ne pas supprimer de données existantes sans justification.
- Tester dans une base locale de développement. Depuis backend, exécuter `.\mvnw.cmd verify`. Depuis frontend, exécuter `npm.cmd ci` puis `npm.cmd run build`. Vérifier les scénarios concernés et documenter les changements d’API. Indiquer les tests réellement exécutés et les limites restantes.
