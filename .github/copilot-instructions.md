# EduAssist AI

Suivre AGENTS.md et docs/API.md. Ce mini-projet de stage d’Ismail Nafi privilégie un code simple et une interface française.

- Conserver le monolithe Java 21 Spring Boot et les couches de com.eduassist. Utiliser des DTO validés, l’injection par constructeur, des services transactionnels et Spring Data JPA.
- Utiliser MariaDB XAMPP, eduassist_db sur localhost:3306, le pilote MariaDB JDBC et MariaDBDialect. Lire les paramètres de connexion depuis l’environnement. Réserver ddl-auto=update et les comptes de démonstration au profil dev.
- Protéger les routes avec Spring Security et JWT. Contrôler le rôle et la propriété des cours sur le serveur. Ne jamais exposer mot de passe, empreinte BCrypt, clé ou solution d’un QCM avant soumission.
- Analyser les PDF avec PDFBox, contrôler le contenu et la limite de 10 Mio, utiliser un nom local aléatoire.
- Côté client, utiliser React, TypeScript strict, Vite, Tailwind, shadcn/ui, Lucide, React Router, Axios et Recharts. Garder les textes en français. Développer les écrans métier et l’IA seulement lors des missions correspondantes.
- Mettre à jour le contrat REST et tester avec `.\mvnw.cmd verify` depuis backend et `npm.cmd run build` depuis frontend.
