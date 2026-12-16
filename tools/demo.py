"""Génère les supports et le manifeste de démonstration, sans connexion réseau."""
import json
from pathlib import Path
from textwrap import dedent

from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas
from reportlab.platypus import Paragraph

OUT = Path(__file__).resolve().parents[1] / "output" / "pdf"
OUT.mkdir(parents=True, exist_ok=True)
fonts = Path("C:/Windows/Fonts")
for name, file in [("Body", "segoeui.ttf"), ("Bold", "segoeuib.ttf"), ("Mono", "consola.ttf")]:
    pdfmetrics.registerFont(TTFont(name, str(fonts / file)))

W, H = A4
INK, INDIGO, MUTED, LINE = "#18223D", "#4840CF", "#48566E", "#DDE2F3"
lessons = []


def text(pdf, x, y, value, size, color=INK, font="Body"):
    if pdfmetrics.stringWidth(value, font, size) > W - x - 32:
        raise ValueError(value)
    pdf.setFillColor(HexColor(color))
    pdf.setFont(font, size)
    pdf.drawString(x, H - y, value)


def box(pdf, x, y, width, height, color):
    pdf.setFillColor(HexColor(color))
    pdf.roundRect(x, H - y - height, width, height, 9, fill=1, stroke=0)


def paragraph(pdf, y, value, x=48, width=W-96):
    style = ParagraphStyle("cours", fontName="Body", fontSize=11.4, leading=16.8, textColor=HexColor(MUTED))
    p = Paragraph(value, style)
    _, height = p.wrap(width, H)
    p.drawOn(pdf, x, H - y - height)
    return y + height


def lesson(slug, title, subject, description, days, choices, pages, exercises):
    pdf = canvas.Canvas(str(OUT / (slug + ".pdf")), pagesize=A4, invariant=1)
    pdf.setTitle(title)
    pdf.setAuthor("EduAssist AI")
    for number, (heading, intro, sections, code, exercise, solution) in enumerate(pages, 1):
        box(pdf, 46, 34, 30, 30, INDIGO)
        text(pdf, 53, 54, "EA", 10, "#FFFFFF", "Bold")
        text(pdf, 86, 54, "EduAssist AI", 14, INK, "Bold")
        text(pdf, 357, 53, f"SUPPORT DE DÉMONSTRATION    /    0{len(lessons)+1}", 8.6, INDIGO, "Bold")
        text(pdf, 48, 100, subject.upper(), 10, INDIGO, "Bold")
        text(pdf, 48, 136, heading, 24, INK, "Bold")
        y = paragraph(pdf, 151, intro) + 8
        for i, (subtitle, body) in enumerate(sections, 1):
            text(pdf, 48, y+23, f"0{i}", 11, INDIGO, "Bold")
            text(pdf, 74, y+23, subtitle, 14, INK, "Bold")
            y = paragraph(pdf, y+32, body) + 3
        lines = dedent(code).strip().splitlines()
        height = 26 + len(lines) * 15
        box(pdf, 48, y+12, W-96, height, INK)
        for i, line in enumerate(lines):
            text(pdf, 64, y+34+i*15, line, 10.3, "#F5F6FF", "Mono")
        y += height + 34
        text(pdf, 48, y+10, "À vous de jouer", 14, INDIGO, "Bold")
        y = paragraph(pdf, y+20, exercise) + 14
        box(pdf, 48, y, W-96, 85, "#EEF0FF")
        text(pdf, 63, y+21, "CORRIGÉ", 9, INDIGO, "Bold")
        bottom = paragraph(pdf, y+29, solution, 63, W-126)
        assert bottom <= y+82 and y+85 < 778, (slug, number, bottom, y)
        pdf.setStrokeColor(HexColor(LINE))
        pdf.line(48, 53, W-48, 53)
        text(pdf, 48, 810, title, 9, MUTED)
        text(pdf, 512, 810, f"{number} / 2", 10, INDIGO, "Bold")
        pdf.showPage()
    pdf.save()
    lessons.append(dict(slug=slug, title=title, subject=subject, description=description, daysAgo=days,
                        choices=choices, exercises=[dict(text=q, options=o.split("|"), correct=k, explanation=e)
                                                    for q, o, k, e in exercises]))


lesson("java", "Programmation orientée objet en Java", "Java",
       "Modéliser une médiathèque avec des classes, protéger leur état et utiliser le polymorphisme.",
       12, [0, 2, 1, 2, 3], [
    ("Classes, objets et encapsulation", "Une médiathèque prête des livres. Son application doit empêcher deux lecteurs d’emprunter simultanément le même exemplaire.", [
        ("Classer les responsabilités", "La classe Livre définit la structure et le comportement communs. Chaque objet représente un exemplaire concret. Deux instances du même titre peuvent avoir des disponibilités différentes."),
        ("Construire un objet valide", "Le constructeur reçoit le titre et initialise les champs. Le mot-clé this désigne l’instance courante. Un attribut final ne peut être réaffecté après son initialisation."),
        ("Protéger l’état", "Un champ private est inaccessible directement depuis un autre objet extérieur à la classe. La méthode emprunter contrôle la transition et retourne false si le livre est déjà prêté.")
    ], """
        class Livre {
            private boolean disponible = true;
            boolean emprunter() {
                if (!disponible) return false;
                disponible = false;
                return true;
            }
        }
    """, "On crée deux objets a et b. On appelle a.emprunter() deux fois, puis b.emprunter(). Quelles valeurs obtient-on ?",
     "On obtient true, false puis true. La première opération modifie uniquement a. Le second appel échoue car a est déjà prêté. L’objet b reste indépendant."),
    ("Interfaces et polymorphisme", "La médiathèque propose aussi des films. Les durées diffèrent selon le support, mais le service de prêt doit les consulter de manière uniforme.", [
        ("Définir un contrat", "L’interface Support annonce une méthode dureeJours. Une classe concrète qui implémente ce contrat fournit son propre calcul. Un film est prêté 7 jours et un roman 21 jours."),
        ("Sélectionner le comportement", "Une variable de type Support peut référencer un Film ou un Roman. Java choisit la méthode redéfinie selon l’objet réel à l’exécution. Ce mécanisme est le polymorphisme."),
        ("Choisir la relation adaptée", "L’héritage exprime une spécialisation. La composition exprime la possession : une bibliothèque contient des supports. Il serait incohérent de faire hériter Bibliotheque de Film.")
    ], """
        interface Support { int dureeJours(); }
        class Film implements Support {
            public int dureeJours() { return 7; }
        }
        class Roman implements Support {
            public int dureeJours() { return 21; }
        }
    """, "Un panier contient deux films et un roman. Calculez la somme des durées de prêt et expliquez comment ajouter un magazine.",
     "La somme vaut 7 + 7 + 21 = 35 jours. Magazine implémente Support et définit sa durée. La boucle qui interroge chaque support reste inchangée.")
], [
    ("Que représente une instance de Livre ?", "Un exemplaire|Une table|Un package|Une requête", 0, "Un objet porte son propre état."),
    ("Quel mot protège le champ disponible ?", "static|public|private|return", 2, "private réserve l’accès direct à la classe."),
    ("Que renvoie le second emprunt sans retour ?", "true|0|7|false", 3, "Le premier appel a déjà rendu le livre indisponible."),
    ("Quel contrat définit dureeJours ?", "Roman|Film|Support|Panier", 2, "Support est l’interface commune."),
    ("Quelle est la durée de prêt d’un film ?", "7 jours|21 jours|35 jours|12 jours", 0, "Film redéfinit dureeJours avec la valeur 7.")
])

lesson("sql", "Bases de données relationnelles et SQL", "SQL",
       "Relier des tables, écrire des jointures et calculer les indicateurs d’une bibliothèque.",
       9, [1, 0, 2, 3, 1], [
    ("Des clés pour relier les tables", "Une bibliothèque souhaite connaître les prêts de chaque lecteur. Le modèle sépare les lecteurs, les livres et les événements d’emprunt.", [
        ("Identifier une ligne", "La clé primaire identifie une ligne de façon unique et ne peut pas être nulle. Deux personnes peuvent porter le même nom. La table lecteur utilise donc un identifiant numérique."),
        ("Préserver les références", "La colonne lecteur_id de la table pret est une clé étrangère vers lecteur.id. Une contrainte empêche d’enregistrer un prêt pour un lecteur inexistant."),
        ("Extraire les prêts actifs", "SELECT choisit les colonnes. WHERE filtre les lignes avant le regroupement. Une date de retour absente se teste avec IS NULL. Une comparaison par égalité avec NULL ne convient pas.")
    ], """
        SELECT l.nom, p.livre_id
        FROM lecteur AS l
        INNER JOIN pret AS p ON p.lecteur_id = l.id
        WHERE p.date_retour IS NULL
        ORDER BY l.nom;
    """, "Rania a trois prêts dont deux rendus. Nabil n’a jamais emprunté. Combien de lignes la requête renvoie-t-elle pour chacun ?",
     "Rania apparaît une fois pour le prêt actif. Nabil est absent, car INNER JOIN exige une correspondance entre les deux tables."),
    ("Compter sans perdre de lignes", "Le club Atlas veut mesurer les prêts, y compris pour les lecteurs sans activité. Il faut distinguer les lignes de jointure des prêts réels.", [
        ("Conserver chaque lecteur", "LEFT JOIN conserve les lignes de gauche même sans correspondance. Dans ce cas les colonnes de droite valent NULL. Placer le filtre de date dans ON préserve cette propriété."),
        ("Agréger les prêts", "GROUP BY rassemble les lignes d’un lecteur. COUNT(p.id) ignore les valeurs nulles ; COUNT(*) compte toutes les lignes, même la ligne sans prêt créée par la jointure."),
        ("Filtrer les groupes", "HAVING filtre les résultats après agrégation. Au club Atlas, Salma totalise trois prêts, Yassine deux et Inès zéro. Le seuil de deux prêts retient Salma et Yassine.")
    ], """
        SELECT l.id, l.nom, COUNT(p.id) AS total
        FROM lecteur l LEFT JOIN pret p ON p.lecteur_id = l.id
        GROUP BY l.id, l.nom
        HAVING COUNT(p.id) >= 2
        ORDER BY total DESC;
    """, "Quel est le classement du club Atlas si on retire HAVING ? Que se passe-t-il si on remplace COUNT(p.id) par COUNT(*) ?",
     "Le classement donne Salma 3, Yassine 2 et Inès 0. Avec COUNT(*), la ligne de jointure d’Inès serait comptée à tort et son total deviendrait 1.")
], [
    ("Quelle clé identifie une ligne ?", "Étrangère|Primaire|Facultative|Secondaire", 1, "La clé primaire est unique et non nulle."),
    ("Quel opérateur teste une date absente ?", "IS NULL|LIKE|BETWEEN|IN", 0, "IS NULL teste une valeur absente."),
    ("Quelle jointure conserve tous les lecteurs à gauche ?", "INNER JOIN|CROSS JOIN|LEFT JOIN|UNION", 2, "LEFT JOIN préserve aussi les lecteurs sans prêt."),
    ("Quelle clause filtre les groupes ?", "HAVING|WHERE|FROM|ORDER BY", 0, "HAVING intervient après agrégation."),
    ("Combien de prêts Salma a-t-elle ?", "0|3|2|5", 1, "Le relevé du club Atlas attribue trois prêts à Salma.")
])

lesson("react", "Développement frontend avec React", "React",
       "Construire des composants réutilisables, gérer un formulaire et synchroniser les données.",
       6, [2, 1, 0, 2, 3], [
    ("Composants, props et état", "Une application de révision affiche les cours disponibles. Le composant parent porte la recherche et chaque carte présente un cours.", [
        ("Créer une vue réutilisable", "Un composant React est ici une fonction dont le nom commence par une majuscule. Il retourne du JSX qui décrit la vue. Les props sont les données reçues du parent et se lisent sans les modifier."),
        ("Gérer la saisie", "useState associe une valeur à sa fonction de mise à jour. Le champ contrôlé affiche la valeur du state et onChange transmet la nouvelle saisie. React recalcule la vue après le changement."),
        ("Dériver une liste", "La liste visible se calcule à partir des cours et de la recherche. Inutile de la dupliquer dans un autre état. Une clé stable comme course.id préserve l’identité des cartes après un tri.")
    ], """
        function Catalogue({ cours }) {
          const [mot, changer] = useState('');
          const visibles = cours.filter(c => c.titre.includes(mot));
          return <><input value={mot}
            onChange={e => changer(e.target.value)} />
            {visibles.map(c => <Carte key={c.id} cours={c} />)}
          </>;
        }
    """, "Pourquoi une clé fondée sur l’index pose-t-elle problème lorsqu’un cours est ajouté en tête de liste ?",
     "Les positions se décalent. React risque de réutiliser l’état d’une carte pour un autre cours. Un identifiant persistant suit le cours malgré le changement d’ordre."),
    ("Synchronisation avec une API", "Une vue distante peut attendre des données, échouer, recevoir une liste vide ou afficher une liste remplie. Ces états ont des significations distinctes.", [
        ("Déclencher une synchronisation", "useEffect synchronise un composant avec une ressource externe. Les dépendances indiquent quand relancer le traitement. Une fonction de nettoyage peut annuler une requête qui n’est plus utile."),
        ("Éviter les réponses obsolètes", "Si l’utilisateur change de cours, la première réponse peut arriver après la seconde. Un AbortController permet d’annuler la requête précédente et d’écarter les données obsolètes."),
        ("Terminer le chargement", "Une réponse HTTP 200 contenant une liste vide est un succès. L’interface termine son attente et propose une action utile. Une erreur affiche un message et un bouton pour réessayer.")
    ], """
        if (chargement) return <Attente />;
        if (erreur) return <Alerte />;
        if (cours.length === 0) return <CatalogueVide />;
        return <Liste cours={cours} />;
    """, "L’API renvoie un tableau vide. Pourquoi la condition cours.length === 0 ne suffit-elle pas à décider d’afficher un indicateur de chargement ?",
     "La longueur reste nulle après la réponse. Seul un état distinct permet de savoir si la requête est terminée et d’afficher le bon message.")
], [
    ("Quel hook gère un état local ?", "useEffect|useRef|useState|useId", 2, "useState fournit la valeur et le setter."),
    ("Quelle clé reste stable après un tri ?", "L’index|L’identifiant du cours|La position|Un nombre aléatoire", 1, "L’identifiant suit le cours."),
    ("Comment traiter les props ?", "En lecture seule|En les écrasant|En les supprimant|En modifiant le parent", 0, "Le parent fournit les props."),
    ("Quel objet peut annuler une requête ?", "Array|Date|Map|AbortController", 3, "AbortController transmet un signal d’annulation."),
    ("Que montrer après un succès vide ?", "Un chargement permanent|Une erreur 500|Une page blanche|Un état vide", 3, "Le serveur a terminé le traitement.")
])

lesson("ia", "Introduction à l’intelligence artificielle", "IA",
       "Distinguer entraînement et évaluation, interpréter une prédiction et analyser les erreurs.",
       3, [1, 3, 2, 0, 2], [
    ("Apprendre à partir d’exemples", "Un établissement classe les demandes d’aide entre administration et pédagogie. Le classement automatique fournit une suggestion qu’un agent peut vérifier.", [
        ("Définir la tâche", "La classification attribue une catégorie à un exemple. Dans un apprentissage supervisé, le modèle reçoit des exemples accompagnés de leur catégorie correcte, appelée étiquette."),
        ("Séparer les données", "Les exemples d’entraînement servent à apprendre des paramètres. La validation sert à choisir une configuration. Le jeu de test reste à part pour estimer la performance sur des données inédites."),
        ("Éviter les fuites", "Deux copies du même message placées dans des jeux différents faussent l’évaluation. Il faut dédupliquer les messages avant la séparation et retirer les identifiants personnels inutiles.")
    ], """
        Corpus de 1 000 demandes distinctes
        Entraînement : 700 demandes
        Validation   : 150 demandes
        Test         : 150 demandes
    """, "Une équipe essaie vingt réglages sur le jeu de test et garde le meilleur. Comment corriger sa procédure ?",
     "Comparer les réglages sur la validation puis évaluer une seule fois le choix final sur un jeu de test indépendant. Réserver un nouveau test si le précédent a guidé le choix."),
    ("Mesurer la qualité des prédictions", "Le projet Safir détecte les demandes urgentes. Sur 100 messages, 10 sont urgents. Un modèle qui répond toujours « ordinaire » semble performant mais rate toutes les urgences.", [
        ("Construire le bilan", "Un vrai positif est une urgence bien signalée. Un faux positif est une fausse alerte. Un faux négatif est une urgence oubliée. Le vrai négatif représente un message ordinaire bien classé."),
        ("Choisir une mesure", "La précision mesure la part des alertes qui sont justifiées. Le rappel mesure la part des urgences réelles détectées. Le choix de la mesure dépend du coût des erreurs."),
        ("Garder une supervision", "Abaisser le seuil peut récupérer des urgences oubliées mais augmenter les fausses alertes. Il faut examiner les cas ambigus, contrôler les écarts entre groupes et permettre une correction humaine.")
    ], """
        Safir : 8 vrais positifs, 4 faux positifs,
                2 faux négatifs et 86 vrais négatifs.
        Précision = 8 / (8 + 4) = 66,7 %
        Rappel    = 8 / (8 + 2) = 80 %
    """, "Quelle exactitude obtient le modèle qui répond toujours « ordinaire » ? Quelle est sa faiblesse dans le contexte de Safir ?",
     "Il classe correctement les 90 messages ordinaires, soit 90 % d’exactitude. Son rappel est nul pour les urgences. Une bonne exactitude globale masque ici un échec critique.")
], [
    ("Qu’apprend un classifieur ?", "Une date|Une catégorie|Un mot de passe|Un identifiant", 1, "Il attribue une catégorie aux exemples."),
    ("Sur quel jeu choisit-on les réglages ?", "Test|Production|Archives|Validation", 3, "La validation sert au choix de la configuration."),
    ("Combien de demandes servent à entraîner le modèle ?", "100|150|700|1000", 2, "Le corpus réserve 700 demandes à l’apprentissage."),
    ("Quel est le rappel de Safir ?", "80 %|66,7 %|90 %|8 %", 0, "Huit urgences sur dix sont détectées."),
    ("Qu’est-ce qu’un faux positif ?", "Un oubli|Une urgence détectée|Une fausse alerte|Une absence de réponse", 2, "Il s’agit d’une alerte injustifiée.")
])

(OUT / "demo.json").write_text(json.dumps(lessons, ensure_ascii=False, indent=2), encoding="utf-8")
print(f"{len(lessons)} supports générés dans {OUT}")
