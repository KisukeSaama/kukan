# KŪKAN

KŪKAN est un éditeur local de plans de logement. Dessine des murs ou un rectangle, déplace leurs sommets et modifie les cotes dans l’inspecteur.

## Démarrer

Prérequis de ce dépôt sur Windows, Node.js 24 LTS et pnpm 12.31.0. Le dépôt a été vérifié avec Node.js 24.20.0.

```powershell
pnpm.cmd install --frozen-lockfile
pnpm.cmd dev
```

Ouvre [l’éditeur local](http://127.0.0.1:5173/). Les commandes utilisent `pnpm.cmd` pour fonctionner aussi lorsque PowerShell bloque `pnpm.ps1`. Sur les autres shells, utilise `pnpm`.

## Dessiner

| Action                                      | Commande                                                                                       |
| ------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Sélectionner un mur                         | **V**, puis cliquer sur un mur                                                                 |
| Tracer des murs en continu                  | **W**, puis cliquer sur les sommets. Refermer sur le premier sommet ou terminer avec **Échap** |
| Dessiner un rectangle                       | **R**, puis glisser d’un coin à l’autre                                                        |
| Tracer un mur horizontal ou vertical        | Maintenir **Maj** pendant le tracé                                                             |
| Afficher ou masquer la grille et sa capture | **G**                                                                                          |
| Zoomer ou déplacer la vue                   | Molette sous le pointeur, bouton du milieu glissé ou **Espace** + glisser                      |
| Recentrer                                   | **F**                                                                                          |

## Modifier le plan

En mode Sélection, glisse un sommet ou sélectionne un mur et modifie ses champs dans l’inspecteur. **Entrée** ou un changement de champ valide la saisie. **Échap** l’abandonne. **Suppr** ou **Retour arrière** supprime le mur sélectionné. Les boutons d’historique, **Ctrl/Cmd+Z**, **Ctrl/Cmd+Maj+Z** et **Ctrl+Y** permettent d’annuler et de rétablir les modifications.

## Vérifier

```powershell
pnpm.cmd check
pnpm.cmd exec playwright install chromium
pnpm.cmd test:e2e
```

Playwright démarre son propre serveur local sur le port 4173. Pour ouvrir le build, exécute `pnpm.cmd build`, puis `pnpm.cmd preview` après les tests et ouvre l’adresse affichée.

Le plan et son historique sont en mémoire et se réinitialisent au rechargement. La sauvegarde suit la [roadmap](docs/ROADMAP.md).

Consulte [l’état vérifié](docs/STATUS.md), [les contrôles](docs/TESTING.md) et [le guide de développement](KUKAN-CODEX.md).
