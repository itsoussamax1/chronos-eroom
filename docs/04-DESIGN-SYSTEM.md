# Direction artistique
Fond #080D16 ; surface #101B2B ; temps #54E6E7 ; mémoire #E9C77B ; avenir #50C99A ; texte #F4F5F7 ; secondaire #94A3B8 ; anomalie #F87171. Space Grotesk titres, Inter texte, IBM Plex Mono dates. Vérifier disponibilité, licences et contraste effectif.
Style muséal éditorial, asymétrique, images cinématographiques, espaces généreux. Éviter dashboard SaaS, gradients violets, glassmorphism excessif, cartes répétitives et néons décoratifs. Couleur jamais seule porteuse de sens. Navigation constante, focus visible, boutons et titres explicites.
Signature : fragments dorés → portail cyan → musée vert lumineux. États 0–24/25–49/50–74/75–99/100 %. Les animations de restauration n'interrompent pas la lecture. Prévoir images responsives, placeholders stables, chargement différé, alternative statique. Comparer v0 et Stitch en navigateur avant arbitrage visuel ; conserver tokens et composants cohérents.
Salles : GAÏA vert, ENERGIA ambre, VITA turquoise, NEXUS bleu, HUMANIA terracotta, AQUA cyan. Ne pas introduire de bibliothèque d'animation si CSS suffit.

## Couleurs des salles (v1.1, décision du 2026-12-02)
Les couleurs sémantiques ne sont pas réutilisées par les salles : mémoire #E9C77B, temps #54E6E7, avenir #50C99A, anomalie #F87171. Valeurs initiales :

| Salle | Couleur | Contraste sur #080D16 / #101B2B |
|---|---|---|
| GAÏA | #86C26B | 9,21 / 8,19 |
| ENERGIA | #F2A541 | 9,48 / 8,43 |
| VITA | #2EC4B6 | 8,97 / 7,98 |
| NEXUS | #6EA8FE | 8,05 / 7,16 |
| HUMANIA | #C8734A | 5,56 / 4,95 |
| AQUA | #3FA7D6 | 7,14 / 6,35 |

Les contrastes ont été calculés par formule WCAG ; ils doivent encore être validés en navigateur (T01b, T05a). VITA reste proche du vert avenir, et AQUA du bleu NEXUS. Le nom de la salle accompagne donc toujours la couleur.

## Illustrations
Toute image générée ou artistique porte une mention **visible** : « Illustration artistique » ou « Illustration générée », et non une mention réservée aux lecteurs d'écran. Une personne réelle n'est jamais représentée par une image générée présentée comme un portrait. Origine et licence de chaque image sont consignées dans docs/SOURCES.md.

## Coordonnées
Format unique `DD.DD°N|S · DD.DD°E|O` : valeur absolue et hémisphère, jamais de signe négatif combiné à N, S, E ou O. Toujours en IBM Plex Mono avec `tabular-nums`.
