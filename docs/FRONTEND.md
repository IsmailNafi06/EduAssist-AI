# Frontend EduAssist AI

## Architecture

Le frontend est une application React 19 avec TypeScript strict et Vite. React Router gère les routes, Axios communique avec l’API Spring Boot et Recharts affiche les statistiques. Lucide fournit les icônes et Sonner les notifications.

Les sources métier sont organisées dans `frontend/src` :

- `context/` : authentification JWT et utilisateur courant ;
- `layouts/` : navigation commune selon le rôle ;
- `pages/auth/` : connexion ;
- `pages/student/` : tableau de bord, cours, assistant IA, fiches, quiz et résultats ;
- `pages/teacher/` : tableau de bord, gestion des cours et résultats ;
- `types/` : contrats TypeScript correspondant aux DTO du backend ;
- `lib/api.ts` : instance Axios, jeton Bearer et messages d’erreur.

## Routes

Routes étudiant : `/etudiant/tableau-de-bord`, `/etudiant/cours`, `/etudiant/cours/:id`, `/etudiant/assistant`, `/etudiant/fiches`, `/etudiant/quiz` et `/etudiant/resultats`.

Routes enseignant : `/enseignant/tableau-de-bord`, `/enseignant/cours` et `/enseignant/resultats`.

Toutes les routes métier sont protégées côté client et restent contrôlées par Spring Security côté serveur.

## Configuration

Configurer l’URL publique avec `VITE_API_URL`. La valeur locale par défaut est `http://localhost:8081/api`.

Depuis `frontend` :

```powershell
npm.cmd ci
npm.cmd run dev
```

Depuis `backend` :

```powershell
.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=dev"
```

## Sécurité

Le JWT reste dans `sessionStorage` pour la durée de l’onglet. Axios ajoute le Bearer aux requêtes authentifiées. Un 401 concernant le jeton courant invalide la session. Déconnexion et expiration ramènent à la connexion. Les raccourcis de démonstration sont conditionnés par `import.meta.env.DEV`. Toute variable Vite est publique.

Le composant Markdown ignore le HTML et enlève les images et liens. Les corrections proviennent du serveur après soumission. L’aperçu PDF charge PDF.js et son worker à la demande et dessine une page à la fois.

## Comportement des écrans

Les pages sont chargées par route. `useResource` distingue la requête en cours, l’échec et une réponse vide. Les tableaux de bord et résultats se rechargent à la reprise du focus et avec le bouton d’actualisation. Les indicateurs, séries datées et barres par matière ou cours utilisent les DTO serveur. Une moyenne absente est affichée par un tiret.

Depuis un cours, `?courseId=` présélectionne le support du dialogue, de la fiche ou du QCM. La page des résultats étudiant rouvre la correction via `?result=`. La navigation latérale se replie sur mobile. Les tableaux larges défilent dans leur propre conteneur.

## Validation

Exécuter `npm.cmd run typecheck`, `npm.cmd run build`, puis [le parcours Playwright](TEST_REPORT.md) sur les serveurs de développement. Les [captures](screenshots/) montrent uniquement la démonstration.
