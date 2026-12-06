# MOVEO — Sources de lecture : refonte UX (Phase 5)

Date: 2026-12-05 UTC

## Audit avant changement

Le lecteur existant est `components/VideoPlayer.tsx`; le registre unique et les builders sont dans `lib/providers.ts`; la disponibilité, le cache TTL 5 min, la déduplication, l'abandon à 4,5 s et les adaptateurs sont dans `lib/providerAvailability.ts`; le classement existe dans `lib/providerRanking.ts`; le choix/fallback est dans `lib/playerState.ts` et `lib/playerStrategy.ts`. Les iframes sont activées uniquement pour le lecteur sélectionné. Les badges linguistiques sont des signaux par contenu et restent prudents pour les fournisseurs sans API vérifiée.

Problèmes d'interface confirmés par lecture du code: le sélecteur affichait toutes les sources immédiatement en grandes sections colorées, classées en quatre catégories linguistiques; chaque bouton portait plusieurs badges et métadonnées; les options Sibnet indisponibles restaient visibles; le titre était « Sources Alternatives » et aucune synthèse du lecteur courant n'existait. Le code avait un classement mais la préférence était figée sur `fr` dans l'appel UI; la vitesse reste non mesurée. Les états techniques et linguistiques étaient présentés au même niveau.

## Changements

- Dans le même `VideoPlayer` existant, ajout d'un résumé compact du lecteur actif et d'un panneau repliable « Sources de lecture ».
- Ajout d'une commande de langue de préférence VF / VOSTFR / VO reliée à `rankProviders`; elle ne déclare aucune compatibilité et n'ajoute aucune piste au contenu.
- Présentation des options en trois groupes maximum: Recommandé, Autres sources disponibles, Langue non vérifiée. La recommandation nécessite maintenant disponibilité exacte `AVAILABLE` et un signal linguistique positif pour la préférence, au lieu de compter `UNKNOWN` comme suffisant.
- Les fournisseurs connus `UNAVAILABLE` sont omis de la liste publique de groupes; les inconnus restent disponibles manuellement, sous groupe distinct.
- Le panneau reste compact sur desktop et utilise des cibles tactiles d'au moins 40–44 px, wrap responsive et focus visible sur mobile/clavier.
- Pas de second player, pas de nouvel iframe concurrent, pas de nouvelle dépendance. Sélection et fallback existants conservés.

## Limites visuelles/test

Validations exécutées après les changements: `npx tsc --noEmit` passe; ESLint ciblé sur `components/VideoPlayer.tsx` passe; `npm test` passe (710 tests, 0 échec); `npm run build` passe. `npm run lint` global a été tenté mais le processus a été tué par manque mémoire (OOM en analysant le bundle généré dans `.open-next`); ce n'est pas un diagnostic lint négatif. Playwright/Puppeteer n'est pas présent parmi les dépendances ou dans `node_modules`; aucun navigateur/capture desktop/mobile n'a été exécuté. Aucun test visuel réel ne peut donc être revendiqué. Aucun lecteur externe n'a été chargé ou lu pendant ce travail.
