# Moveo Admin — audit technique & priorités

Date : 19 décembre 2026. Audit du dépôt local, sans accès à une base de production, à ses secrets, ni à un navigateur connecté avec un compte administrateur. Aucune donnée réelle de production n'a été lue.

## Constat vérifié dans le code

| Domaine | État constaté | Impact |
|---|---|---|
| Navigation admin | Sections locales dans `app/admin/page.tsx`; la section active n'est ni dans l'URL ni partageable. Contrôle d'accès initial côté client, mais API protégées par `checkAdminAccess`. | Navigation non partageable; les données ne doivent jamais dépendre du seul garde client. |
| Présence | `PingTracker` envoie `/api/ping` à l'ouverture et toutes les 30 s, avec cookie `session_id` 24 h. `online_users` expire au bout de 2 min dans la lecture. | Polling, pas push temps réel; fermeture brutale détectée avec retard. Identifiant cookie = navigateur/session, pas personne physique. |
| Comptes multi-onglets/appareils | Un index unique `online_users(user_id)` et le heartbeat remplacent la session d'un compte par la dernière session; les onglets authentifiés sont donc dédupliqués, mais plusieurs appareils ne sont pas comptés séparément et un ping peut remplacer la session affichée. | Impossible de présenter en même temps un total par appareil et un total par membre fiable avec ce schéma. |
| Lecture observée | `/api/ping` n'est pas appelé avec les paramètres du lecteur par `PingTracker`. Le champ `current_movie_title` est généralement vide. `WatchTimer` écrit par pas d'une minute sur observation du signal de lecture, avec périodes d'inactivité/visibilité. | La présence ne prouve pas une lecture; `watch_history.minutes_watched` est une mesure agrégée estimée, pas une télémétrie seconde par seconde. Les iframes sont explicitement limitées. |
| Historique audience | Aucune table d'événements de présence/arrivée/départ ou d'échantillons simultanés retrouvée. `watch_history` conserve une ligne cumulée par compte/titre; l'anonyme a une table séparée. | Pas de DAU/WAU/MAU par événements, rétention, moyenne/maximum simultanés historiques, conversion, sessions ni courbes historiques. Ces métriques ne peuvent pas être reconstituées depuis l'état courant. |
| Stats existantes | `/api/admin/stats` totalise comptes, minutes cumulées (hors crédits admin), titres cumulés, inscriptions sur 7 jours et top contenus; il récupère les métadonnées TMDB à chaque requête et calcule les rangs pour tous les comptes. | Ce ne sont pas les métriques quotidiennes demandées; appels externes et parcours des users peuvent devenir coûteux. |
| Présence admin | `/api/admin/online` faisait `SELECT o.*` avec des champs IP/géolocalisation/pages et un sous-select de temps regardé pour chaque ligne. | Exposition et surcoût inutiles. Remplacé dans ce travail par une sélection explicite et un masque des données identifiantes si `view_users` manque. |
| Permissions | `checkAdminAccess` impose d'abord `access_admin_panel`, puis la permission requise. Les handlers stats/présence ajoutent leurs permissions. La visibilité UI n'est pas une mesure de sécurité. | Le masquage d'informations personnelles doit également être dans le handler — c'est ajouté pour le flux de présence. |
| Infra | PostgreSQL via `pg`, configuré pour Hyperdrive/Workers OpenNext; pas de Durable Objects/WebSocket actuellement. | Polling HTTP est le choix sans nouvelle infra pour l'état à court terme. Les événements historiques exigent migration/collecte planifiée. |

## Plan priorisé

1. Sécurité des réponses live, données d'état honnêtes et interface mobile lisible — faisable sans migration destructive.
2. Mettre le dashboard en état de distinguer présence observée, sessions et lecture confirmée; ne pas inventer une moyenne historique.
3. Concevoir puis déployer une migration additive pour des événements/session playback idempotents et agrégats (avec période de chauffe annoncée), après validation DB et politique de conservation.
4. Calculer les analytics à partir de cette collecte nouvelle; vérifier les formules par jeux de tests, signaler les périodes non observées.
5. Dans une phase ultérieure, intégrer l'état réel du lecteur via ses API officielles; n'afficher une lecture comme confirmée que lorsqu'un événement de lecture vérifiable existe.
6. Ajouter URLs de section/filtres et détails utilisateur derrière permissions distinctes, après audit des handlers existants.

## Limites de cet audit

- Les fichiers décrivent le modèle; ce checkout ne contient ni `DATABASE_URL` de production, ni instantané des données, ni compte admin de test. La structure déployée ne peut donc pas être certifiée au-delà des migrations/scripts trouvés.
- Aucun accès navigateur authentifié n'est disponible; captures avant/après ou assertions UI sur les données réelles seraient fabriquées. La validation visuelle exige un environnement de prévisualisation et une session de test.
- Une recherche web des marques d'inspiration n'a pas été menée dans cet environnement; le présent travail privilégie les conventions UI déjà dans le projet.
- Aucune migration DB, collecte historique, ni déploiement n'est exécuté dans le cadre de l'audit.
