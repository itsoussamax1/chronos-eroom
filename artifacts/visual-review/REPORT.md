# Revue visuelle finale — CHRONOS 2046

Date : 2 décembre 2026  
Périmètre : build de production local, Chromium, desktop 1440 px et mobile 390 px.

## Preuves disponibles

- 34 captures de pages majeures : 17 routes en desktop et mobile.
- 10 captures du Musée vivant : progression 0 %, 25 %, 50 %, 75 % et 100 % dans les deux formats.
- 4 captures du Future Lab : avant et après simulation dans les deux formats.
- 18 captures du Memory Challenge : état initial, réponse incorrecte et restauration réussie pour les trois familles d'interface représentatives, dans les deux formats.
- Total : **66 captures** dans les dossiers `desktop/` et `mobile/`.

## Verdict créatif

L'application possède une identité professionnelle, cinématographique et cohérente. Le noir bleuté, la typographie éditoriale, les accents propres aux salles et les motifs scientifiques forment un langage de musée numérique reconnaissable. La revue ne révèle ni glassmorphism excessif, ni gradients décoratifs sans fonction, ni prolifération de cartes génériques.

Les environnements des six salles sont bien différenciés par leur image, leur couleur, leur motif et leur rythme éditorial. Les faits historiques, scénarios fictifs et témoignages fictifs sont visuellement séparés. Les illustrations générées sont étiquetées.

## Expériences les plus fortes

1. **Living Museum / Hall** — meilleure composition d'ensemble ; le portail, les six portes et les cinq paliers de restauration racontent réellement la progression.
2. **Salles et expositions** — très bonne monumentalité des héros, hiérarchie claire et environnements distincts ; AQUA, GAÏA et VITA sont particulièrement convaincantes.
3. **Temporal Portal** — mise en scène forte, contrôles accessibles visibles et rythme cohérent avec l'identité du musée.
4. **Memory Challenge** — les interfaces ne ressemblent pas à un quiz générique ; les états incorrect et réussi restent lisibles et pédagogiques.

## Pages plus faibles ou denses

- **Terre 2046 mobile** : la liste accessible complète rend la page très longue. Elle reste utilisable, mais une divulgation progressive par continent serait une amélioration P1 à étudier sans masquer l'alternative au globe.
- **Future Lab mobile** : la simulation et les six explications produisent un parcours vertical long. Les indicateurs ont été simplifiés en une liste éditoriale à séparateurs, ce qui réduit l'effet « tableau de bord à cartes » ; une synthèse repliable après simulation pourrait encore améliorer le rythme.
- **Passeport** : distinctif et informatif, mais dense lorsque beaucoup d'archives sont restaurées. La hiérarchie pourrait être encore resserrée en P1.
- **Capsule** : volontairement sobre et claire, donc moins spectaculaire que les signatures. Ce contraste est acceptable pour une action intime et locale.

## Revue page par page

| Page | Évaluation |
|---|---|
| Introduction | Portail temporel mémorable ; actions et échappatoire textuelle bien visibles. |
| Hall / Musée vivant | Signature la plus aboutie ; progression visuelle clairement perceptible à chaque palier. |
| GAÏA | Organique, ample et immédiatement identifiable. |
| ENERGIA | Accent chaud et structure industrielle distincte. |
| VITA | Univers clinique sans devenir froid ou générique. |
| NEXUS | Lecture technologique cohérente, contrastée et spécifique. |
| HUMANIA | Traitement plus humain et éditorial, bien différencié. |
| AQUA | Reflets, lignes d'eau et photographie composent un environnement singulier. |
| Exposition | Grand numéro désormais contrasté ; séparation fait/scénario/témoignage explicite. |
| Timeline | Bonne lecture chronologique et filtres clairs ; longueur assumée. |
| Future Lab | Identité propre, globe efficace, compromis lisibles ; encore long sur mobile. |
| Terre 2046 | Très forte en desktop ; alternative accessible exhaustive mais dense sur mobile. |
| Archives humaines | Claire et sensible ; répétition de cartes modérée mais acceptable. |
| Capsule | Formulaire honnête et lisible ; mise en scène plus utilitaire. |
| Passeport | Riche et cohérent ; densité à surveiller en fin de visite. |
| Épilogue | Conclusion forte, adaptée à l'état de progression. |
| 404 | Entièrement intégrée à l'univers, avec sorties utiles. |

## Changements issus de la revue

- Les six résultats du Future Lab utilisent désormais une composition éditoriale à séparateurs plutôt que six conteneurs de type carte.
- Les preuves du Memory Challenge masquent l'en-tête fixe pendant les gros plans afin de documenter sans recouvrement les états initial et incorrect.
- Les captures ont été régénérées sur le build final après ces ajustements.

## Nature des vérifications

- **Automatisé** : dimensions desktop/mobile, absence de débordement horizontal dans les parcours testés, axe, navigation clavier, mouvement réduit, états applicatifs et captures reproductibles.
- **Inspection visuelle** : lecture des 66 captures, comparaison des cinq paliers, des états avant/après et des états du challenge.
- **Non réalisé manuellement** : lecteur d'écran réel, zoom natif du navigateur à 200 %, appareils physiques, Firefox et WebKit. Le test automatisé d'agrandissement du texte à 200 % ne remplace pas ces contrôles.

## Recommandations P1

1. Tester avec une personne utilisant NVDA, JAWS ou VoiceOver, en priorité le Memory Challenge et ses annonces dynamiques.
2. Effectuer une session navigateur réelle à 200 % de zoom et documenter les résultats.
3. Explorer une divulgation progressive accessible pour Terre 2046 et les résultats du Future Lab sur mobile.
4. Alléger le JavaScript initial de Terre 2046 (`d3-geo` et `world-atlas`) si le budget de performance mobile simulé devient une exigence stricte.

## Passe d’excellence créative — 3 décembre 2026

Les recommandations prioritaires ci-dessus ont été mises en œuvre sans remplacer l’architecture ni les identités approuvées.

- **Portail temporel** : canevas cinématographique léger, fragments temporels, six scènes distinctes et transition vers le hall ; durée automatique mesurée à 13,6–13,7 s, toujours sous 15 s.
- **Musée vivant** : séquence finale en cinq temps, six salles éclairées successivement, portail scellé, transition vers l’épilogue ; elle reste non modale, sautable, rejouable volontairement et isolée du mode démo.
- **Future Lab** : diorama SVG en couches, gains/pertes lisibles, détails repliables sur mobile et quatre missions facultatives. Le caractère fictif et non prédictif reste visible.
- **Memory Challenge** : cinq langages d’interaction distincts (scanner, archive lacunaire, reconnexion temporelle, schéma d’innovation, conseil du futur) et restauration courte avec équivalent statique.
- **Capsule** : parcours émotionnel en cinq temps — écriture, assemblage, scellement, transmission symbolique et confirmation personnalisée — sans requête réseau ni promesse de livraison réelle.
- **Terre 2046** : globe différé, géométrie mémoïsée, texte immédiatement disponible et liste mobile par continent. Le JS initial propre à la route passe de 62 006 à 7 866 octets gzip ; le coût d’un pas de lentille mesuré passe de 170 à 14 ms.
- **Catalogue** : nouvelle route éditoriale `/catalogue`, recherche, tris et filtres, états restauré/à restaurer, rendu serveur complet et distinction textuelle fait/fiction.

### Inspection du rendu final

Les nouvelles compositions restent dans le langage CHRONOS : fonds sombres, lignes fines, typographie éditoriale et accents fonctionnels. Le diorama du Lab apporte une scène sans imiter une interface SaaS ; le scanner du Memory Challenge fonctionne comme un instrument de musée ; la Capsule utilise le vide et l’échelle pour donner du poids au scellement. Le catalogue est dense mais hiérarchisé, sans grille de cartes génériques.

Terre 2046 mobile reste la page la plus longue, mais sa divulgation par continent réduit presque de moitié sa hauteur initiale et conserve tout le contenu dans le HTML. Le Future Lab reste volontairement riche en desktop ; son résumé précède désormais les explications détaillées.

### Inventaire avant / après

- `before/` : **66 captures** de la version approuvée avant cette passe.
- `after/general/` : **48 captures** générales desktop/mobile, dont les cinq paliers du musée et le Lab avant/après.
- `after/challenge/` : **18 captures** des états initial, incorrect et restauré.
- `after/capsule/` et `after/catalogue/` : **30 captures** d’étapes, d’états et de filtres.
- Total après : **96 captures**.

### Limites de validation

- Chromium desktop/mobile : suite complète réussie.
- Firefox : 14 parcours critiques réussis.
- WebKit : navigateur présent mais impossible à lancer, car les bibliothèques système manquent ; l’installation requiert une authentification `sudo` indisponible. Aucun échec WebKit n’est attribué au produit.
- Aucun lecteur d’écran réel ni zoom natif du navigateur à 200 % n’a été exécuté. Les contrôles ARIA, axe et reflow automatisé ne les remplacent pas.

