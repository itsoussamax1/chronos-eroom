# Exigences fonctionnelles
| ID | Priorité | Fonction | Acceptation minimale |
|---|---|---|---|
| CHR-01 | P0 | Portail | Intro ≤15 s hors attente volontaire, passer immédiatement, alternative statique |
| CHR-02 | P0 | Hall | Six salles accessibles clavier/mobile, progression visible |
| CHR-03 | P0 | Salles | Au moins 1 archive réelle et 1 fiction par salle, objectif 24 au total |
| CHR-04 | P0 | Exposition | Problème, solution, mécanisme, bâtisseurs, impact, actions, sources réelles, restauration unique |
| CHR-05 | P0 | Timeline | 2006–2046, filtres thème/type, liens valides, passé/futur distincts |
| CHR-06 | P0 | Future Lab | Une mission complète, 100 points, résultats déterministes, comparaisons expliquées |
| CHR-07 | P0 | Living Museum | Cinq états visuels, progression persistante et bornée |
| CHR-08 | P1 | Terre | Carte ou globe, liste alternative, comparaison fictive 2026/2046 |
| CHR-09 | P1 | Archives humaines | Histoires reliées aux expositions, fiction étiquetée |
| CHR-10 | P1 | Capsule | Enregistrement local, partage facultatif contrôlé |
| CHR-11 | P1 | Passeport | Tampons, archives, missions, reset confirmé |
| CHR-12 | P1 | Final | Conclusion courte accessible à tous, complète à 100 % |
| CHR-13 | P1 | Visite guidée | Étapes navigables, sortie libre |
| CHR-14 | P2 | Guide IA | Optionnel, sources, limites et coûts contrôlés |
| CHR-15 | P2 | Galerie | Consentement et modération préalable |
| CHR-16 | P0 | Memory Challenge | Restauration seulement après un défi éducatif réussi ; au moins un défi par archive ; explication constructive ; nouvel essai sans blocage ; clavier, lecteur d'écran, mouvement réduit |
| CHR-17 | P1 | Mode démonstration jury | Explicitement signalé et isolé (clé de stockage distincte) ; n'écrit jamais dans la progression normale ni dans des statistiques ; sortie en un geste |
P0 inclut accessibilité, contenu vérifié, compilation et déploiement. Si le temps manque : 12 archives minimum, une simulation, une expérience 2D. Ne pas sacrifier un parcours complet pour le nombre de pages.

## Décisions v1.1 (2026-12-02)
Ces précisions s'ajoutent au tableau ci-dessus sans le remplacer.
- CHR-01 : séquence automatique ≤ 15 s au total. Pause et passage disponibles à tout moment. Les nombres qui défilent ne sont pas annoncés par les lecteurs d'écran.
- CHR-03 : les 20 archives existantes sont conservées, sous réserve de vérification ; minimum 12 ; objectif 24 si le temps le permet. Les totaux sont toujours calculés à partir des données.
- CHR-04 : le bouton de restauration en un clic est remplacé par CHR-16.
- CHR-06 : chaque allocation va de 0 à 100 et la somme doit valoir exactement 100. Il n'y a pas de score global unique ; on affiche plusieurs indicateurs pédagogiques avec leurs compromis expliqués (docs/08). La mission lab est validée seulement après qu'une simulation valide a été enregistrée.
- CHR-12 : un épilogue court est accessible à tout visiteur, quelle que soit sa progression. La restauration complète (100 %) débloque en plus l'épilogue complet, présenté comme un accomplissement supplémentaire.
- Firebase et l'API (docs/09) restent différés tant que le cœur frontend n'a pas passé la porte G5.

## Signatures : critères d'acceptation
Chaque signature combine une interaction significative, un récit, une finition visuelle professionnelle et une alternative accessible. Sont exclus : tableaux de bord génériques, cartes répétitives, glassmorphism excessif, dégradés et effets sans signification.

| Signature | Interaction et récit | Alternative accessible | Acceptation |
|---|---|---|---|
| Portail temporel (CHR-01) | Signal → voyage → arrivée en 2046 → anomalie → mission ; le visiteur active lui-même le portail | Version statique lisible ; mouvement réduit ; passer et pause | ≤ 15 s automatiques mesurées ; passer fonctionne immédiatement au clavier ; aucune annonce répétée ; visite de retour dirigée vers le hall, intro rejouable |
| Musée vivant (CHR-07) | Le musée passe de la pénombre fragmentée à la lumière ; chaque restauration rallume visiblement une salle et le portail | État exprimé aussi en texte (palier et pourcentage) ; jamais par la couleur seule | 5 paliers 0–24 / 25–49 / 50–74 / 75–99 / 100 % ; progression persistée, bornée, sans doublon ; compteurs exacts par salle |
| Future Lab (CHR-06) | Répartir 100 ressources, observer un monde simulé, comprendre les compromis, comparer deux futurs | Valeurs et budget restant affichés en texte ; contrôles natifs au clavier ; description textuelle du monde simulé | Moteur pur, déterministe et versionné ; somme = 100 exigée ; pas de score global unique ; comparaison expliquée ; avertissement « simulation pédagogique » visible |
| Memory Challenge (CHR-16) | Restaurer un fragment en relevant un défi lié à l'archive : fait ou fiction, connexion temporelle, fragment manquant, décision responsable, compréhension d'une innovation | Contrôles natifs ; résultat annoncé poliment ; aucune limite de temps ; animation non bloquante | Au moins un défi par archive ; explication après chaque réponse ; nouvel essai illimité ; restauration unique ; tests unitaires et e2e |
