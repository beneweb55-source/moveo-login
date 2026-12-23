# Code porté depuis Movix

Les fichiers de ce dossier (et `tests/movix-*.test.ts`, `tests/seekThumbnailFixtures.ts`)
sont copiés depuis **Movix** — https://github.com/movixstream/MovixOpenSource —
© les auteurs de Movix, sous licence **Creative Commons Attribution-NonCommercial 4.0**
(texte complet : [LICENSE](./LICENSE)).

Obligations qui en découlent pour Moveo :

- **Attribution** : conserver les en-têtes de fichier et ce document ; le lecteur
  affiche aussi le crédit en bas de l’onglet « Lecture » des réglages.
- **Usage non commercial uniquement** : pas de publicité, d'abonnement ni de vente
  tant que ce code est distribué. Sinon, retirer ces fichiers ou obtenir un accord.
- **Modifications signalées** : seuls les chemins d'import (et les remplacements
  listés dans `scripts/port-movix.py`) diffèrent de l'original.

Mise à jour : `python3 scripts/port-movix.py <checkout Movix>` puis `npm test`.

Aucun extracteur de source, proxy, contournement de DRM ni serveur privé de Movix
n'a été repris.
