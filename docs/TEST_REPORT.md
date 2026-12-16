# Rapport de tests EduAssist AI

Date de la validation : 16 décembre 2026.

Ce rapport décrit uniquement les essais réellement exécutés. Aucun appel IA réel payant n’a été lancé pour cette validation.

## Backend

Commande exécutée depuis `backend` :

```powershell
.\mvnw.cmd clean verify
```

Résultat : succès.

| Classe | Tests exécutés | Échecs | Erreurs | Ignorés |
| --- | ---: | ---: | ---: | ---: |
| ApiIntegrationTest | 6 | 0 | 0 | 0 |
| AiPropertiesTest | 3 | 0 | 0 | 0 |
| LearningApiTest | 5 | 0 | 0 | 0 |
| OpenAiProviderTest | 3 | 0 | 0 | 0 |
| Total | 17 | 0 | 0 | 0 |

Le backend a construit `backend/target/eduassist-0.2.0.jar`.

Les tests couvrent notamment :

- authentification, JWT et rôles ;
- isolation des cours selon l’enseignant ;
- import, remplacement, lecture et refus des PDF ;
- PDF actif, PDF protégé, fichier vide et PDF sans texte ;
- génération simulée du chat, du résumé et des QCM ;
- validation structurée des réponses IA ;
- soumission et correction des QCM ;
- tableaux de bord et statistiques ;
- absence de clé OpenAI et réponses HTTP d’indisponibilité.

## Frontend

Commandes exécutées depuis `frontend` :

```powershell
npm.cmd ci
npm.cmd run typecheck
npm.cmd run build
```

Résultat :

- installation depuis `package-lock.json` : succès ;
- TypeScript strict : succès ;
- compilation Vite : succès ;
- génération de `frontend/dist/` : succès.

La compilation confirme le découpage des routes par chargement différé. Aucun avertissement bloquant n’a été observé.

## Parcours navigateur

Le script `frontend/tests/journey.mjs` a été lancé avec les serveurs backend sur `8081` et frontend sur `5173`, le fournisseur IA désactivé.

Résultat : succès. Le parcours a vérifié :

- connexion des deux rôles ;
- création, modification et suppression d’un cours temporaire ;
- import et remplacement de deux PDF ;
- téléchargement et aperçu PDF côté étudiant ;
- résultats, corrections et statistiques des deux rôles ;
- mises en page desktop à 1440 px et mobile à 390 px ;
- absence d’erreur console ou HTTP capturée.

L’essai a supprimé le cours temporaire en fin de scénario. Les données de démonstration existantes ont été conservées.

## Essais IA réels

Aucun appel réel à OpenAI n’a été effectué. `LiveOpenAiIT` reste séparé de `verify` et nécessite une demande explicite, une clé déjà configurée dans l’environnement du backend et `EDUASSIST_LIVE_TEST=true`.

## Limites

- Les tests ordinaires utilisent des fournisseurs simulés.
- Aucun test pédagogique humain n’a vérifié toutes les solutions produites par l’IA.
- Aucun déploiement en production n’a été effectué.
- Les captures ne sont pas prises par défaut. La variable `EDUASSIST_SCREENSHOTS=true` doit être activée séparément pour générer de nouvelles images.
