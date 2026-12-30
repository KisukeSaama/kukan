# Géométrie

Le plan utilise X vers la droite et Y vers le bas. Un angle de 0° pointe à droite et les angles augmentent dans le sens horaire. Un point du plan `(x, y)` d’altitude `h`, en millimètres, devient `(x / 1000, h / 1000, y / 1000)` dans la scène 3D. Le repère écran applique une origine en pixels et une échelle en pixels par millimètre. La transformation inverse retire l’origine puis divise par l’échelle.

## Côtés et intersections

Pour un mur de vecteur `(dx, dy)` et de longueur `L`, la normale unitaire gauche vaut `(dy / L, -dx / L)`. Le côté droit est opposé. Chaque face se trouve à une demi-épaisseur de l’axe. Pour un mur tracé vers la droite, la gauche est au-dessus. L’inversion du mur échange les sommets et les matériaux gauche et droit.

La tolérance topologique est de **0 mm**. L’intersection utilise un prédicat d’orientation robuste sur les coordonnées représentées, sans fusion de points proches. Sur un même niveau, seuls les contacts sur une extrémité de même identifiant sont acceptés. Les croisements, recouvrements et contacts sans sommet partagé sont refusés. Le contrôle porte sur les axes. Le découpage et le traitement des faces aux jonctions restent prévus en mission 07.

## Capture et arrondis

- La capture reçoit un rayon en pixels, indépendant de la topologie. Elle privilégie le sommet le plus proche dans ce rayon, puis la grille si elle est active. À égalité, le premier sommet fourni l’emporte.
- La grille arrondit au multiple du pas le plus proche, avec les demi-pas en s’éloignant de zéro.
- Les conversions, projections, intersections et mesures conservent leurs fractions. À la frontière de saisie, `roundMillimeters` arrondit au millimètre le plus proche, avec les demis en s’éloignant de zéro. Les commandes et le schéma contrôlent les millimètres entiers persistés.

L’éditeur 2D commence à 0,1 pixel par millimètre, avec une grille de 100 mm. Le pas s’adapte au zoom pour maintenir au moins 10 pixels entre les traits. Le rayon de capture des sommets est de 9 pixels. **Maj** maintient la coordonnée de l’axe fixe, y compris si le sommet de départ n’est plus aligné sur le pas de grille courant.

Le rectangle synthétique mesure 5 000 × 4 000 mm entre axes. Ses quatre murs ont 150 mm d’épaisseur et 2 500 mm de hauteur. Le périmètre sur axes est de 18 m et l’aire sur axes de 20 m².

Une modification de longueur conserve le sommet de départ et suit l’axe courant. Une modification d’angle pivote autour du départ en conservant la longueur avant arrondi. On arrondit les deux coordonnées du sommet d’arrivée au millimètre à l’enregistrement. La cote sur axe affichée est recalculée sur le segment obtenu. Modifier la position du départ translate les deux sommets du mur.
