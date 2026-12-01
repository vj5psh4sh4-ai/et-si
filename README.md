# Et si…

Prototype d'exploration autour des quatre hautes écoles de la HES-SO Fribourg (HEIA-FR, HEG-FR, HEdS-FR, HETS-FR). Le visiteur crée son personnage, choisit un rôle dans chacune de quatre missions, puis un panneau indicateur montre trois formations et une piste « Et si… », avec la raison de chacune. Public visé : 12 à 16 ans, cœur de cible 12 ans.

Ce n'est ni un test d'orientation ni un outil d'admission. Aucune note, aucun pourcentage et aucun classement ne sont montrés au visiteur.

Version en ligne : https://et-si-bkmt.onrender.com

## Lancer en local

```bash
npm install
npm run dev        # développement
npm run validate   # contrôle du référentiel (données et profils)
npm test           # tests unitaires (vitest)
npm run build      # validation, puis build de production (dist/)
npm run preview    # aperçu du build
```

`npm run build` lance d'abord `npm run validate`. Si le référentiel est incohérent, le build s'arrête.

## v0.4.2 : ce qui change

- Panneau : titre « Des pistes à creuser », sous-titre « Découvre les quatre Hautes écoles sur notre stand ! ».
- Chaque flèche affiche en gras la filière et l'école (« Génie électrique · HEIA-FR »), puis la raison (« Parce que tu as choisi : … »). Si le rôle le plus proche vise une autre formation : « Proche de ce que tu as choisi : … ».
- Coin repas : l'ostéopathie et le repérage des élèves absents sont remplacés par « Vérifier que les repas sont sûrs » (Chimie) et « Faire du coin repas un lieu pour tout le monde » (Travail social). L'ostéopathie reste dans la mission de Léa ; les rôles qui lui conviennent seront décidés avec les écoles.
- Les liens déjà émis restent lisibles : les rôles retirés gardent leur place dans le registre, les nouveaux s'ajoutent à la fin.

## v0.4.1 : ce qui change

- Missions calquées sur les versions longues de la v0.3.1 : une intro qui pose la situation, quatre rôles avec une courte description. On choisit un rôle, c'est tout.
- Plus d'activité à faire ni de question « Est-ce que tu aimerais faire ça pour de vrai ? ». Le panneau se base sur les rôles choisis (un choix compte comme « Oui »).
- L'écran du parcours s'appelle « Tes missions ».
- Correctif : le graphique « Le chemin » de la fiche formation est de nouveau lisible (conflit de style avec le parcours des missions).

## v0.4.0 : ce qui change

- Accueil à une seule action : « Créer mon personnage ». Les autres entrées passent dans le menu du bas « Autres façons d'explorer ».
- Un seul écran pour le personnage et le point de départ. Pour le CO, sous-question 9H, 10H ou 11H, sans type de classe. L'option « en réflexion » est retirée.
- Sentier de quatre missions tirées parmi six (24 rôles, quatre par mission). Les six filières de la HEIA-FR sont représentées, ainsi que la HEG-FR, la HEdS-FR (soins infirmiers et ostéopathie distingués) et la HETS-FR.
- Chaque rôle est une activité concrète, suivie de la question « Est-ce que tu aimerais faire ça pour de vrai ? » : Oui, Un peu, Pas pour moi.
- Panneau final : trois flèches et une flèche « Et si… » vers une autre école. Chaque flèche montre la formation et la raison, sans durée ni « années de marche ». Carte destination avec l'invitation à la zone de l'école au stand ou à l'îlot central.
- Soins infirmiers et ostéopathie n'apparaissent ensemble que si un rôle de chaque a été aimé (piste B).
- Carnet automatique : personnage, missions jouées et leurs réponses, panneau, questions à poser. Rien à remplir.
- Carte A6 sans durées. Démo « Alex » reconstruite sur le parcours en missions.
- Le panneau détaillé de la v0.3.1 (temps de marche, variantes, portes) reste accessible sous « Les chemins en détail ».
- Contenus nouveaux en français seulement. Les écrans déjà traduits restent en allemand et en anglais, avec une mention sur les parties en français.

## v0.3.1 : ce qui change

- Parcours express : point de départ (CO 9H, 10H, 11H, apprentissage, collège, ECG, adulte), douze cartes « Non / Peut-être / Oui », puis le panneau. Arrêt possible dès la neuvième carte.
- Panneau : trois lames, plus une piste « Et si… » à côté. Chaque lame affiche un temps de marche en années, jamais un pourcentage. Les raisons reprennent les mots du visiteur.
- Sentier : étapes depuis la situation du visiteur jusqu'au Bachelor, avec les métiers CFC nommés, les compléments à prévoir et, pour le CO, une année de rentrée au plus tôt.
- Variantes « Et si tu passais par… » : le plus court, l'apprentissage, une école de métiers, l'ECG, le collège.
- Portes : les dix Bachelors depuis la situation du visiteur. Aucune voie ne ferme l'accès, seul le temps de marche change.
- Partir d'un métier : recherche parmi les CFC du référentiel, puis les filières ouvertes ensuite.
- Fiche filière : durée, formes d'études, langues, chemins, débouchés, questions à poser, sources datées.
- Emporter : lien et code QR qui contiennent les réponses elles-mêmes (aucun identifiant, aucun serveur), carte A6 à imprimer, carte A6 vierge.
- Mode stand pour tablette, mode animateur pour le personnel.
- Français, allemand, anglais. Les missions, les débouchés et les noms de CFC restent en français pour l'instant.
- Les missions de la v0.2 restent disponibles et nourrissent le même panneau.

## Réglages par l'adresse

| Paramètre | Effet |
|---|---|
| `?stand=1` | Mode stand : écran d'appel, rien n'est enregistré sur la tablette, bouton « Terminer et effacer », remise à zéro après 45 secondes sans geste (avertissement de 10 secondes). |
| `?idle=NN` | Délai d'inactivité du mode stand en secondes (5 au minimum). |
| `?lang=fr` `?lang=de` `?lang=en` | Langue de départ. En mode stand, la tablette revient à cette langue après chaque visiteur. |
| `?animateur=1` | Affiche sous le panneau un tableau de travail réservé au personnel (notes internes, couverture). Ces chiffres ne sont jamais montrés aux visiteurs. |

Exemple pour une tablette germanophone : `https://et-si-bkmt.onrender.com/?stand=1&lang=de`

## Réglages au build

| Variable | Effet |
|---|---|
| `VITE_SHOW_DEMO=0` | Masque les éléments au statut « démo » (le questionnaire par cartes). Par défaut ils sont visibles avec la mention « Version de test ». |
| `VITE_PUBLIC_URL` | Adresse publique utilisée dans les liens et les codes QR. Par défaut, l'adresse de la page ouverte. |

Tant que l'adresse publique n'est pas fixée, ne pas imprimer de cartes A6 avec code QR en série : un changement d'adresse rendrait les codes illisibles. La carte vierge ne contient pas de code.

## Données

- `src/mapping/` : copie du référentiel (voies d'accès, filières, débouchés, intérêts, qualités, cartes) avec sa version dans `VERSION.json`.
- `npm run sync:mapping` : recopie le référentiel depuis les fichiers du projet (usage local).
- Statuts : « validated » s'affiche avec sa source, « to_review » avec la mention « Information à confirmer auprès de l'école », « demo » avec la mention « Version de test ».
- Pondérations (valeurs des trois réponses, poids des cartes face aux missions, liens cartes-filières) : propositions à relire avec les écoles et à tester auprès des jeunes.

## Limites connues

- Les 24 rôles, les dix destinations et les associations entre rôles et formations ne sont pas validés par les écoles.
- Équilibre du panneau sur les 256 parcours possibles (v0.4.2) : de 16,4 % (Ostéopathie, un seul rôle) à 39,1 % (Travail social) selon la formation ; chaque école apparaît dans au moins 50 % des panneaux. À revoir après les essais.
- Les textes nouveaux de la v0.4 (missions, panneau, carnet) sont en français seulement ; treize clés d'interface restent à traduire.
- Une partie des règles d'admission reste à relire. Le prototype ne vérifie aucune admission individuelle.
- Les traductions allemande et anglaise sont à relire.
- Sauvegarde uniquement dans le navigateur (localStorage), pas de compte ni de serveur.
- Pas de mode hors ligne complet : le premier chargement demande une connexion.

Voir `FLOWS.md` pour la liste des parcours à retester après chaque modification, et `state.md` pour l'état du projet.
