# Présentation du projet EduAssist AI

## Objectif

EduAssist AI est un mini-projet de stage destiné à assister l’apprentissage à partir de cours PDF. Il associe un monolithe Spring Boot à une interface React afin de fournir des cours, des réponses d’assistance, des fiches de révision, des QCM et des statistiques.

## Architecture

Le backend Java 21 reste organisé en monolithe avec les couches `config`, `security`, `entity`, `repository`, `service`, `controller`, `dto`, `exception` et `enums`. Spring Data JPA persiste les données dans MariaDB XAMPP. Spring Security protège les routes et les services vérifient les rôles et la propriété des cours.

Le frontend React 19 utilise TypeScript strict, Vite, Tailwind, React Router, Axios, Lucide, Recharts et PDF.js. Les écrans sont séparés selon les rôles étudiant et enseignant.

## Parcours étudiant

- tableau de bord avec statistiques réelles ;
- catalogue des cours et recherche locale ;
- détail du cours et consultation du PDF ;
- assistant pédagogique avec historique récent temporaire ;
- génération de fiches Markdown ;
- génération et passation des QCM ;
- historique des résultats et correction officielle.

## Parcours enseignant

- tableau de bord avec cours, étudiants distincts et résultats ;
- création, modification et suppression des cours ;
- import et remplacement des PDF ;
- consultation et téléchargement des PDF ;
- tableau des résultats des étudiants filtrable et triable.

## Module IA

Le backend extrait le texte des PDF, sélectionne des passages et appelle optionnellement OpenAI via Spring AI. Le fournisseur est désactivé par défaut. Les réponses sont validées avant stockage ou affichage.

Les résumés et réponses d’assistance restent indicatifs. Les QCM générés sont structurés puis soumis à la correction locale, mais leur justesse pédagogique n’est pas garantie automatiquement.

## Données de démonstration

Le profil `dev` crée les deux comptes de démonstration et peut importer quatre cours locaux avec PDF, exercices, quiz et résultats. L’initialisation vérifie les identifiants existants afin d’éviter les doublons lors des redémarrages.

Les données de démonstration sont présentes uniquement pour le développement et ne doivent pas être utilisées dans une base de production.

## Limites actuelles

- Il n’existe pas de gestion de comptes dans le frontend.
- Les conversations IA ne sont pas enregistrées en base.
- Chaque QCM étudiant conserve une seule soumission dans le modèle actuel.
- Les historiques sont chargés en mémoire pour ce mini-projet.
- Les documents longs sont représentés par un échantillon limité de passages.
- Les PDF scannés nécessitent un OCR externe.
- Une validation humaine reste nécessaire pour les résultats pédagogiques générés.

## Documentation

- [Démarrage](../README.md)
- [Contrat API](API.md)
- [Architecture frontend](FRONTEND.md)
- [Architecture IA](AI_ARCHITECTURE.md)
- [Démonstration](DEMO.md)
- [Rapport de tests](TEST_REPORT.md)
- [Sécurité](SECURITY.md)
