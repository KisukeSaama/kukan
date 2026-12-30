# État du projet

## Mission 03 · 30 décembre 2026 · Validée

L’inspecteur édite la position du départ, la longueur sur axe, l’angle, l’épaisseur et la hauteur. Il accepte la virgule décimale et signale les opérations refusées. Le déplacement d’un sommet se propage aux murs liés. Dans le test de référence, allonger le mur de 5,00 à 5,50 m conserve son départ et donne 4,031 m au mur voisin.

Fichiers clés. [Commandes métier](../packages/core/src/commands.ts), [historique](../packages/core/src/history.ts), [inspecteur](../apps/web/src/WallInspector.tsx), [glisser](../packages/editor-2d/src/Editor2D.tsx) et [parcours navigateur](../tests/e2e/editing.spec.ts).

| Commande exécutée                    | Résultat                                                                                           |
| ------------------------------------ | -------------------------------------------------------------------------------------------------- |
| `pnpm.cmd test history measurements` | 15 tests ciblés réussis                                                                            |
| `pnpm.cmd test:e2e editing`          | 6 tests d’édition réussis                                                                          |
| `pnpm.cmd check`                     | Typage, lint, 54 tests unitaires et build Vite réussis                                             |
| `pnpm.cmd test:e2e`                  | 16 tests réussis à 1280 × 720 et 1920 × 1080. Captures inspectées et console de Chromium contrôlée |

Un glisser enregistre une transaction au relâchement. L’historique conserve 100 transactions et garde la caméra et la sélection hors du document. La tentative de déplacer un sommet sur son voisin a été refusée, et les vérifications couvrent la double annulation, le rétablissement par les raccourcis et l’effacement de la branche de rétablissement après une nouvelle modification.

Les coordonnées sont arrondies au millimètre à l’enregistrement. La longueur et l’angle affichés sont dérivés des coordonnées obtenues. Le plan et son historique restent en mémoire. Vite maintient un avertissement sur le fichier JavaScript minifié de 593,39 kB.

### Vérification manuelle

1. Lance `pnpm.cmd dev` et ouvre http://127.0.0.1:5173/. Trace un rectangle avec **R**, puis sélectionne un mur avec **V**.
2. Saisis `5,5` dans la longueur sur axe d’un mur de 5 m et valide avec **Entrée**. Vérifie que le départ reste en place et que le mur voisin suit le sommet déplacé.
3. En mode Sélection, glisse un sommet, puis supprime un mur avec **Suppr** ou **Retour arrière**. Annule deux fois et rétablis avec **Ctrl/Cmd+Maj+Z** ou **Ctrl+Y**.
4. Réessaie de modifier une dimension en provoquant une intersection et vérifie que le plan et l’historique restent intacts.

Prochaine action, sur demande de la mission 04. Détecter les contours fermés sur le document et vérifier les surfaces sur axes et intérieures avant d’ajouter la scène 3D orbitale.

## Mission 02 · 30 décembre 2026 · Validée

L’éditeur 2D dessine des murs continus ou un rectangle par glisser. Les deux parcours du rectangle de référence produisent quatre murs uniques de 5,00 m et 4,00 m alternés, avec quatre sommets partagés. Le parcours au glisser a été vérifié après zoom. L’inspecteur affiche les mesures du mur sélectionné et Échap abandonne l’aperçu en cours.

Fichiers clés. [Interactions 2D](../packages/editor-2d/src/Editor2D.tsx), [rendu](../packages/editor-2d/src/PlanCanvas.tsx), [commandes de tracé](../packages/editor-2d/src/drawing.ts) et [parcours navigateur](../tests/e2e/drawing.spec.ts).

| Commande exécutée                    | Résultat                                                                                            |
| ------------------------------------ | --------------------------------------------------------------------------------------------------- |
| `pnpm.cmd install --frozen-lockfile` | Dépendances et verrouillage vérifiés                                                                |
| `pnpm.cmd test packages/editor-2d`   | 3 tests de la géométrie et du tracé réussis                                                         |
| `pnpm.cmd test:e2e drawing`          | 6 tests de dessin réussis                                                                           |
| `pnpm.cmd check`                     | Typage, lint, 39 tests unitaires et build Vite réussis                                              |
| `pnpm.cmd test:e2e`                  | 10 tests réussis, à 1280 × 720 et 1920 × 1080. Captures inspectées et console de Chromium contrôlée |

Un rectangle a aussi été tracé dans Chromium avec `pnpm.cmd dev` sur le port 5173 et `pnpm.cmd preview --port 4174 --strictPort` sur le port 4174.

Après le passage aux imports ciblés de Konva, Vite a chargé deux instances de React lors d’un essai de démarrage. La résolution commune de React et le préassemblage explicite des dépendances du canvas ont corrigé ce démarrage. Les dix tests navigateur ont ensuite réussi.

Le build réussit avec un avertissement Vite sur la taille du fichier JavaScript. L’import ciblé des deux formes Konva utilisées ramène sa taille minifiée de 662,27 à environ 586 kB. Le plan reste en mémoire. Les croisements et jonctions qui nécessitent un découpage sont refusés. Les dimensions sont consultables dans l’inspecteur, et leur édition arrive en mission 03.

### Vérification manuelle

1. Lance `pnpm.cmd dev` puis ouvre http://127.0.0.1:5173/. Appuie sur **W**, clique quatre coins puis referme sur le premier sommet. Vérifie le nombre de murs dans le panneau Projet.
2. Sur un nouveau plan, appuie sur **R** et glisse jusqu’au coin opposé. Pour le rectangle de référence, utilise les cotes d’aperçu de 5,00 m et 4,00 m.
3. Zoome à la molette, déplace la vue avec le bouton du milieu ou **Espace** + glisser, puis recentre avec **F**. En mode **V**, vérifie les mesures du mur dans l’inspecteur.
4. Commence un tracé **W**, déplace le pointeur et appuie sur **Échap**. Vérifie que le segment provisoire disparaît et que le nombre de murs reste identique.

Prochaine action, sur demande de la mission 03. Ajouter la modification des dimensions et le glisser des sommets, puis l’historique transactionnel borné avec annulation et rétablissement.

## Mission 01 · 30 décembre 2026 · Validée

Le document de version 1 est sérialisable et validé par Zod. Les commandes manipulent les murs et les sommets partagés de façon atomique. Le rectangle synthétique donne quatre sommets, quatre murs de 150 mm et de 2 500 mm de hauteur, 18 m de périmètre et 20 m² sur axes. Le sommet `(5000, 4000)` donne `(5, 0, 4)` dans la scène.

Fichiers clés. [Schéma](../packages/core/src/document.ts), [commandes](../packages/core/src/commands.ts), [géométrie](../packages/geometry/src/index.ts), [rectangle](../packages/core/src/fixtures.ts) et [tests du rectangle et du domaine](../packages/core/src/core.test.ts).

| Commande exécutée                                                  | Résultat                                                                                         |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------ |
| `pnpm.cmd install --frozen-lockfile`                               | Dépendances et verrouillage vérifiés                                                             |
| `pnpm.cmd test packages`                                           | 33 tests ciblés réussis                                                                          |
| `pnpm.cmd check`                                                   | Typage strict dans les trois packages, lint, 36 tests unitaires et build Vite réussis            |
| `pnpm.cmd test:e2e`                                                | 4 tests Chromium de non-régression réussis à 1280 × 720 et 1920 × 1080                           |
| `pnpm.cmd --filter @kukan/core exec node --input-type=module -e …` | Imports des packages sous Node.js et aller-retour JSON vérifiés, mesures du rectangle confirmées |

Le contrôle topologique traite les axes par niveau et refuse les contacts non raccordés, croisements et recouvrements. Le dessin interactif et le traitement des faces aux jonctions restent planifiés. Le rendu de la mission 00 demeure le parcours navigateur disponible.

### Vérification manuelle

1. Depuis la racine, exécute `pnpm.cmd test packages/core/src/core.test.ts -t "Rectangle de référence" --reporter=verbose`.
2. Vérifie que le test passe. Il compare le nombre de murs et de sommets, leurs dimensions, le périmètre, l’aire et la conversion 3D.
3. Lance `pnpm.cmd test packages` pour rejouer aussi les cas de déplacement, de suppression et d’intersections refusées.

Prochaine action, sur demande de la mission 02. Relier un éditeur React Konva au document et aux commandes pour dessiner un rectangle à l’échelle avec les outils Mur et Rectangle.

## Mission 00 · 30 décembre 2026 · Validée

L’éditeur plein écran s’ouvre sur un plan vide. Le nom est modifiable et les panneaux Projet et Inspecteur se replient indépendamment. La grille s’étend dans l’espace libéré et la barre d’état reste visible.

Fichiers clés. [Scripts du workspace](../package.json), [verrouillage](../pnpm-lock.yaml), [interface](../apps/web/src/App.tsx), [styles](../apps/web/src/styles.css), [tests navigateur](../tests/e2e/editor.spec.ts) et [conventions de reprise](../AGENTS.md).

| Commande exécutée                                       | Résultat                                                                                                                                 |
| ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `git --version`, `node --version`, `pnpm.cmd --version` | Git 2.55.0, Node.js 24.20.0 et pnpm 12.31.0 sous Windows                                                                                 |
| `pnpm.cmd install --frozen-lockfile`                    | Installation et contrôle du verrouillage réussis                                                                                         |
| `pnpm.cmd dev`                                          | HTTP 200 sur http://127.0.0.1:5173/                                                                                                      |
| `pnpm.cmd check`                                        | Typage, lint, 3 tests unitaires et build réussis                                                                                         |
| `pnpm.cmd exec playwright install chromium`             | Chromium installé                                                                                                                        |
| `pnpm.cmd test:e2e`                                     | 4 tests réussis, deux parcours à chacune des résolutions 1280 × 720 et 1920 × 1080. Captures inspectées et console de Chromium contrôlée |
| `pnpm.cmd preview`                                      | Build ouvert dans Chromium sur http://127.0.0.1:4173/, HTTP 200 et zone de travail visible                                               |

`pnpm.cmd format` a mis les fichiers en forme et `pnpm.cmd exec prettier --check .` a confirmé le résultat. `git diff --check` n’a relevé aucun défaut d’espacement dans les fichiers créés. Le SHA-256 du guide est identique à celui du début de mission.

PowerShell bloque `pnpm.ps1`. Les vérifications utilisent `pnpm.cmd`. Le premier essai Playwright concurrent a rencontré le verrou de Vite. Les tests ont réussi avec un mode et un cache dédiés. Node a émis un avertissement de terminal sur `NO_COLOR` et `FORCE_COLOR` pendant Playwright.

Le nom et l’état des panneaux sont en mémoire. Le dessin, la géométrie métier et la sauvegarde sont planifiés. Le rendu a été vérifié sur Chromium aux deux tailles demandées.

Le renommage a été ajusté dans [ProjectName.tsx](../apps/web/src/ProjectName.tsx). Les nouveaux parcours vérifient la fermeture du champ après un clic sur la coche ou Entrée, le retour du focus au bouton de renommage et l’annulation par Échap. `pnpm.cmd check` et les quatre tests navigateur ont réussi après l’ajustement. Les captures du champ en cours d’édition ont été inspectées aux deux résolutions.

### Vérification manuelle

1. Lance `pnpm.cmd dev` puis ouvre http://127.0.0.1:5173/.
2. Clique sur le nom à côté de KŪKAN, saisis un nouveau nom, puis valide avec la coche ou Entrée. Vérifie que le champ se ferme. Rouvre-le, modifie le nom et appuie sur Échap pour vérifier que le nom validé est conservé.
3. Replie puis déplie chaque panneau par son bouton. Au clavier, utilise Tab puis Espace. Vérifie que le plan et la barre d’état restent visibles.
4. Répète à 1280 × 720 et 1920 × 1080 dans les outils du navigateur.

Prochaine action, sur demande de la mission 01. Créer `@kukan/core` et `@kukan/geometry` sans dépendance React, puis établir et tester le rectangle entre axes de 5 000 × 4 000 mm.
