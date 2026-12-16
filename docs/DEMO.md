# Démonstration locale EduAssist AI

## Préparation

Le scénario de démonstration est réservé au profil `dev` et à la base locale `eduassist_db`. Il ne doit pas être exécuté avec le profil `prod`.

Depuis la racine du dépôt, générer les quatre supports PDF et le manifeste JSON sans connexion réseau :

```powershell
python tools/demo.py
```

Le script écrit les fichiers sous `output/pdf/`, qui est exclu de Git. Les fichiers couvrent Java, SQL, React et l’IA. Ils sont des données pédagogiques de démonstration, pas des ressources éditoriales distribuées avec le dépôt.

Démarrer le backend avec les données de démonstration :

```powershell
Set-Location C:\Users\LENOVO\EduAssist-AI\backend
$env:AI_ENABLED = 'false'
.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=dev" "-Dspring-boot.run.arguments=--app.demo.directory=../output/pdf"
```

Démarrer le frontend dans un second terminal :

```powershell
Set-Location C:\Users\LENOVO\EduAssist-AI\frontend
npm.cmd ci
npm.cmd run dev
```

Ouvrir `http://localhost:5173`.

## Comptes

| Rôle | Adresse email | Mot de passe |
| --- | --- | --- |
| Enseignant | teacher@eduassist.ma | Teacher123! |
| Étudiant | student@eduassist.ma | Student123! |

Les comptes sont créés uniquement en développement et ne sont pas écrasés lors des redémarrages.

## Ordre conseillé

1. Se connecter comme enseignant.
2. Vérifier les cours de démonstration et ouvrir leur PDF.
3. Remplacer ou importer un PDF sur un cours créé pour l’essai.
4. Se connecter comme étudiant.
5. Consulter les cours, tableaux de bord et résultats.
6. Reprendre ou consulter les QCM de démonstration.
7. Exécuter le parcours E2E local :

```powershell
Set-Location C:\Users\LENOVO\EduAssist-AI\frontend
npm.cmd run test:e2e
```

Le parcours crée temporairement un cours et vérifie les PDF. Il supprime ensuite le cours créé. Il ne déclenche aucune génération IA lorsqu’`EDUASSIST_LIVE_TEST` n’est pas positionné à `true`.

## Idempotence

`DemoAccounts` crée les deux comptes uniquement lorsqu’ils n’existent pas. `DemoData` vérifie l’identifiant de démonstration `Démo · <matière>` pour chaque étudiant/cours/enseignant attendu. Un redémarrage ne duplique ni les cours, ni les quiz, ni leurs résultats.

Les PDF sont réinjectés seulement si le quiz de référence n’existe pas. Les données existantes ne sont donc pas écrasées ni supprimées par cette initialisation.

## Agrégation SQL

La leçon SQL explique que dans une jointure `LEFT JOIN` :

- `COUNT(*)` compte aussi la ligne sans correspondance produite pour les lecteurs sans prêt ;
- `COUNT(p.id)` compte uniquement les lignes dont la clé primaire `p.id` existe.

Pour les données du club Atlas, `COUNT(p.id)` donne trois prêts pour Salma, deux pour Yassine et zéro pour Inès. `COUNT(*)` attribuerait à tort une valeur égale à un à Inès.
