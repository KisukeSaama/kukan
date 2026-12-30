# Modèle de données

Le schéma Zod `planDocumentSchema` valide le document JSON de version 1. Le document contient un identifiant, un nom et les listes de niveaux, de sommets, de murs et de matériaux. L’interface édite le nom de ce document, qui vit en mémoire.

- Chaque niveau porte un identifiant, un nom et son altitude en millimètres. Chaque sommet porte un identifiant, un niveau et deux coordonnées en millimètres entiers.
- Un mur référence deux sommets du même niveau et un matériau par face. Sa hauteur et son épaisseur sont des millimètres entiers positifs, chacun associé à une provenance mesurée, indiquée, déduite ou par défaut.
- Les matériaux sont des ressources partagées à l’échelle du document, définies par un identifiant, un nom et une couleur hexadécimale. Les identifiants sont uniques dans chaque collection.

`applyCommands` renomme le document, ajoute, translate, redimensionne, inverse ou supprime des murs, ou déplace un sommet. La transaction valide l’état final et retourne un nouveau document ou une erreur structurée. Les déplacements conservent les identifiants et affectent les murs voisins par leurs références communes. La suppression retire uniquement les extrémités qui perdent leur dernière référence. Une épaisseur ou hauteur modifiée prend la provenance indiquée.

L’historique de session conserve au plus 100 transactions, indépendamment du document exportable. Une nouvelle transaction valide après annulation remplace la branche de rétablissement. Une opération invalide ou sans changement conserve l’historique existant.

Les contours calculés restent distincts des noms et matériaux futurs des pièces. La persistance et le point d’entrée des migrations arrivent en mission 05.
