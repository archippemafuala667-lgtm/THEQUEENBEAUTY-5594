# The Queen — Rapport final (15/11/2026)

Lint : 0 erreur · Typecheck (web + mobile + desktop) : 0 erreur · Build OK.

## 1. Fait et vérifié
- **Accueil** : héros « Bienvenue dans The Queen » avec portrait réaliste d'une femme noire, galerie de diversité, 4 boutons (Découvrir les produits, Explorer les vendeurs, Devenir vendeur/vendeuse, Créer un compte — ce dernier masqué si connecté), palette noir/ivoire/champagne/doré/rose poudré/bordeaux, mobile-first.
- **Animations** : révélations, parallaxe, carrousels, survols, modales, états de chargement, bouton « Animations : activées/désactivées » en pied de page + respect de `prefers-reduced-motion`.
- **Thèmes saisonniers** (Noël, Saint-Valentin, Halloween, etc.) : légers, activables par l'admin (Paramètres) ; lisibilité vérifiée sur les pages clés.
- **Inscription en 7 cartes** : validation, barre de progression, e-mail de vérification, récupération de mot de passe (sans énumération), Google si configuré, aucun mot de passe en clair. Page `/bienvenue` avec 6 accès.
- **Marketplace** : catégories, recherche insensible aux accents, filtres, favoris (testés), panier, fiche produit (variantes, couleurs, stock affiché, rupture bloquante), avis (testés), infos vendeuse, livraison.
- **Espace vendeuse** : profil, logo, identifiant unique, téléphone, e-mail, zone, statut de vérification, création de produits (photo, prix, stock, tailles/variantes, couleurs), commandes, revenus, commission 10 %, paiement net. Testé en navigateur et par API.
- **Paiement Mobile Money manuel** : un numéro officiel par catégorie (pâtisserie, parfum, haut normal, haut en pagne, accessoires/maquillage) ; un panier mixte se règle en **un seul transfert** au numéro centralisé +243 83 50 55 784. Le client saisit son numéro d'envoi ou l'ID de transaction ; la commande passe « en attente de vérification » et l'admin confirme ou refuse (stock rendu). Numéros modifiables dans Paramètres. Prix recalculés côté serveur, stock atomique, anti-doublon.
- **Guide « ? »** : bouton d'aide flottant (commander, payer avec les numéros à jour, livraison, compte, vendre). Contenu statique, sans IA.
- **2FA** : activation dans Compte › Sécurité (QR code, codes de secours), code demandé à la connexion, **obligatoire pour accéder à l'admin**, session admin 12 h max.
- **Espace admin privé** : 14 onglets (stats, utilisateurs, vendeuses, produits, commandes, transactions, remboursements, avis, signalements, promotions, bannières, notifications, journal d'audit, paramètres/thèmes), permissions strictes testées (anonyme 401 / acheteur 403 / admin 200).
- **Audit de sécurité** : voir `AUDIT-SECURITE.md` (15 domaines, sévérité / risque / correction / statut). Correctifs notables : rôle à l'inscription, commandes publiques, prix client, CSRF, brute force, better-auth mis à jour (faille critique), zod mis à jour.
- **Données de test supprimées** : base propre (33 produits du catalogue, 1 compte admin).

## 2. En test (fonctionne, mais pas en production réelle)
- **Paiements** : vérification 100 % manuelle par l'admin (un client peut déclarer une fausse référence : comparer avec le vrai reçu Mobile Money avant de confirmer ; les doublons de référence sont signalés).
- **E-mails** : sans clé d'envoi, les liens de vérification / reset apparaissent seulement dans la console serveur.
- **Pages légales** : textes d'exemple à faire relire.
- **Taux CDF/USD** : fixé à 2400 (`src/web/lib/currency.ts`).
- **Photos produits** : placeholders « Photo à venir ».

## 3. Nécessite une configuration externe
| Élément | Action |
|---|---|
| Paiement automatisé (option) | Agrégateur Mobile Money avec webhook signé pour remplacer la vérification manuelle |
| E-mails | `RESEND_API_KEY` est configurée, mais sans domaine vérifié Resend n'envoie qu'à l'adresse du propriétaire du compte : vérifier un domaine |
| Premier admin | Créer le compte sur `/inscription`, puis depuis `packages/web` : `bun --env-file=../../.env scripts/make-admin.ts votre@email.com`. Supprimer le compte de test `admin@thequeen.test` ou changer son mot de passe. |
| Google | Configurer l'OAuth si souhaité |
| 2FA admin | Fait. Le compte admin doit activer sa 2FA (Compte › Sécurité) avant d'accéder à /admin |
| En-têtes de sécurité et CORS | Fait (couche `withSecurity` + CSP en balise meta). Domaine personnalisé : ajouter `ALLOWED_ORIGINS` (liste séparée par des virgules) si besoin |
| Sauvegardes de la base | Fait : quotidiennes, chiffrées, dans le bucket (`backups/`), carte « Sauvegardes » dans l'admin. **Garder une copie de `BETTER_AUTH_SECRET` (ou `BACKUP_ENCRYPTION_KEY`)** sinon illisibles. Restauration : `bun --env-file=../../.env scripts/restore-backup.ts latest --apply` (sans `--apply` : simple inspection) |
| Photos réelles | Téléverser via l'admin / les vendeuses |
| Textes légaux | Validation juridique (CGV, confidentialité, mentions) |
| Taux de change officiel | Mettre à jour |
| Publication / domaine | Via l'interface Runable |

## 4. Limites connues
- Après connexion, la redirection va vers `/compte` (même pour l'admin).
- Le formulaire de commande n'est pas pré-rempli depuis le profil.
- Avis réservés aux acheteurs (chemin « acheteur réel » non testé) ; prix non remodérés après approbation.
- CSP livrée par balise meta : pas de `frame-ancestors` sur les pages HTML.
- Desktop passé à Electron 42 / Vite 6 : non testé.
- `bun audit` : 278 → 35 avis, tous sur l'outillage (electron-builder, expo, tar, pm2), absents du serveur de production.
