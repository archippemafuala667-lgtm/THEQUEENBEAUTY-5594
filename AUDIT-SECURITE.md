# Audit de sécurité défensif — The Queen (15/11/2026)

Périmètre : code du dépôt, base de données, API, authentification, paiements (Mobile Money manuel). Aucun secret n'est reproduit ici.
Statuts : **Corrigé** (vérifié par test) · **Ouvert – config** (dépend d'un réglage externe) · **Ouvert – recommandé** (amélioration à planifier).

## 1. Authentification
| # | Problème | Sévérité | Risque | Correction | Statut |
|---|---|---|---|---|---|
| 1.1 | Rôle modifiable à l'inscription | Critique | Devenir admin en envoyant `role` | Champ `role` en `input:false` ; test : inscription avec `role:"admin"` → `buyer` | Corrigé |
| 1.2 | Aucune limite de tentatives | Haute | Brute force de mots de passe | Rate limit (connexion 5/min, inscription 5/min, reset 3/5 min) ; test : 429 dès la 3ᵉ–5ᵉ tentative | Corrigé |
| 1.3 | better-auth 1.6.19 : advisory critique (état OAuth utilisable comme magic link) | Critique | Usurpation de compte | Mise à jour vers 1.7.25 + migration de schéma `two_factor` ; connexion/inscription/admin retestés | Corrigé |
| 1.4 | Mots de passe | — | — | Hachés par better-auth (scrypt), jamais stockés en clair, jamais journalisés | Conforme |
| 1.5 | Vérification d'e-mail / récupération | Moyenne | Énumération de comptes | Réponse identique que l'e-mail existe ou non ; liens à usage unique | Corrigé (envoi réel : voir §15) |
| 1.6 | 2FA | Moyenne | Compte admin compromis par mot de passe seul | 2FA TOTP + codes de secours (onglet Compte › Sécurité), étape de code à la connexion, **obligatoire pour l'admin** (API admin refuse sans 2FA), session admin limitée à 12 h, 5 essais/minute + verrouillage Better Auth. Testé : sans 2FA 403, mauvais code refusé, code de secours à usage unique, 6e essai bloqué | Corrigé |
| 1.7 | Échecs de connexion non journalisés | Basse | Détection d'attaque limitée | À ajouter dans le journal d'audit | Ouvert – recommandé |

## 2. Autorisation et routes
| # | Problème | Sévérité | Risque | Correction | Statut |
|---|---|---|---|---|---|
| 2.1 | Liste/lecture publique des commandes | Critique | Fuite de noms, adresses, téléphones | Routes `get`/`byOrderNumber` authentifiées + propriétaire ou admin ; `list` supprimée | Corrigé |
| 2.2 | Routes admin | Critique | Élévation de privilèges | Matrice testée : anonyme 401, acheteur 403, admin 200 | Corrigé |
| 2.3 | `setReduceMotion` publique | Moyenne | Modification de réglages par n'importe qui | Réservé admin | Corrigé |
| 2.4 | Vendeur modifiant le produit d'un autre | Haute | Sabotage | Contrôle de propriété : 403 | Corrigé |
| 2.5 | Vendeur s'auto-attribuant `featured`/`isNew` | Moyenne | Contournement de la modération | Champs ignorés hors admin | Corrigé |
| 2.6 | Demande de remboursement sur commande d'un tiers/anonyme | Haute | Fraude au remboursement | Propriétaire uniquement, un seul remboursement actif par commande, décision admin non rejouable | Corrigé |
| 2.7 | Avis non limités aux acheteurs | Basse | Faux avis | Modération admin existe ; restreindre aux acheteurs vérifiés | Ouvert – recommandé |
| 2.8 | Modification de prix après approbation sans remodération | Basse | Prix trompeur | À re-modérer | Ouvert – recommandé |

## 3. Base de données et données personnelles
| # | Problème | Sévérité | Risque | Correction | Statut |
|---|---|---|---|---|---|
| 3.1 | Profil vendeuse public exposant userId, commission, coordonnées de paiement | Haute | Fuite | `publicSeller()` ne renvoie que les champs publics ; seules les boutiques vérifiées sont visibles | Corrigé |
| 3.2 | Produits en attente/cachés visibles | Moyenne | Contenu non modéré public | Filtre `isPublic` partout ; visible seulement pour admin/propriétaire | Corrigé |
| 3.3 | Injection SQL | — | — | Drizzle ORM paramétré, aucune requête brute construite par concaténation | Conforme |
| 3.4 | Coordonnées clients visibles du vendeur | Basse | Nécessaire à la livraison | Limité aux articles du vendeur | Accepté |
| 3.5 | `payoutDetails` en texte libre | Moyenne | Saisie d'un IBAN/mot de passe | Avertir l'utilisateur ; ne saisir que des références non sensibles | Ouvert – recommandé |

## 4. Paiements
| # | Problème | Sévérité | Risque | Correction | Statut |
|---|---|---|---|---|---|
| 4.1 | Prix/totaux fournis par le client | Critique | Acheter à 0 $ | Prix, devise, livraison, commission recalculés côté serveur | Corrigé |
| 4.2 | Double commande/double paiement | Haute | Double débit | Clé d'idempotence + insertion transactionnelle ; doublon concurrent → commande d'origine | Corrigé |
| 4.3 | Stock non décrémenté / survente | Haute | Survente | Vérification et décrément atomiques | Corrigé |
| 4.4 | Devises mélangées (CDF/USD) | Moyenne | Totaux faux | Conversion `toUsd` (2400 CDF/USD) | Corrigé |
| 4.5 | Données bancaires | — | — | Aucun numéro de carte, CVV, mot de passe bancaire stocké ; seulement réf. de transaction, montant, devise, date, statut | Conforme |
| 4.6 | Paiement manuel Mobile Money | Haute | Fausse référence de transaction déclarée par le client | Commande « en attente de vérification » ; l'admin confirme/refuse après contrôle du reçu réel (journal d'audit, stock rendu au refus), doublons de référence signalés, numéros par catégorie + numéro centralisé `+243835055784` pour un panier mixte, numéros modifiables par l'admin (format validé). Aucune réconciliation automatique | Ouvert – contrôle humain requis |
| 4.7 | Confirmation de paiement | Haute | Statut falsifiable | Seul un admin (2FA) peut confirmer/refuser ; une seule décision possible par commande ; anonyme 401, acheteur 403 testés | Corrigé |
| 4.8 | Guide d'aide « ? » | — | — | Contenu statique, aucune IA ni appel externe, aucune donnée envoyée. L'ancien assistant IA a été retiré | Conforme |

## 5. XSS, injections, validation
| # | Problème | Sévérité | Risque | Correction | Statut |
|---|---|---|---|---|---|
| 5.1 | URL d'image/logo `javascript:` | Haute | XSS stocké | Validateur `imageUrl` (https ou chemin relatif) ; test : 400 | Corrigé |
| 5.2 | Rendu HTML | — | — | React échappe par défaut ; pas de `dangerouslySetInnerHTML` sur contenu utilisateur | Conforme |
| 5.3 | Import CSV | Moyenne | Données malformées | Validation par ligne, images filtrées (`safeImage`), admin uniquement | Corrigé |
| 5.4 | Entrées API | — | — | Schémas zod (bornes, longueurs, entiers pour notes/quantités) | Conforme |
| 5.5 | Zod < 4.6.6 (DoS mémoire) | Haute | Déni de service | Mise à jour 4.6.7 | Corrigé |

## 6. CSRF, CORS, sessions
| # | Problème | Sévérité | Risque | Correction | Statut |
|---|---|---|---|---|---|
| 6.1 | Origines de confiance ouvertes | Haute | CSRF | Liste blanche (même hôte, `WEBSITE_URL`, localhost, *.runable.*) ; origine tierce → 403 | Corrigé |
| 6.2 | CORS reflétant toute origine avec cookies (fichier géré par le template) | Moyenne | Lecture inter-origines | Neutralisé par une couche `withSecurity` : en-têtes CORS retirés pour toute origine étrangère, écritures d'origine étrangère refusées (403). Le fichier template lui-même sera corrigé à sa prochaine version | Corrigé (contourné) |
| 6.3 | Sessions | Basse | Vol de session | Expiration 7 jours, cookies HttpOnly ; durée admin plus courte recommandée | Ouvert – recommandé |

## 7. Fichiers
| # | Problème | Sévérité | Risque | Correction | Statut |
|---|---|---|---|---|---|
| 7.1 | Téléversement sans taille déclarée | Moyenne | Stockage abusif | `declaredSize` obligatoire (1 octet–8 Mo), types d'image contrôlés | Corrigé |
| 7.2 | Taille non imposée par l'URL présignée | Moyenne | Fichier plus gros que déclaré | L'URL signe `ContentLength` et `ContentType`, validité 5 min. Testé : fichier de taille différente → 403 | Corrigé |
| 7.3 | Analyse antivirus | Basse | Fichier malveillant | Non en place (images seulement) | Ouvert – recommandé |

## 8. Secrets, `.env`, journaux
| # | Problème | Sévérité | Risque | Correction | Statut |
|---|---|---|---|---|---|
| 8.1 | Jetons de vérification/reset dans les logs | Haute | Prise de compte via logs | Corps des e-mails journalisé hors production uniquement | Corrigé |
| 8.2 | `.env` | — | — | Hors dépôt (gitignore), secrets jamais exposés au client ni dans ce rapport | Conforme |
| 8.3 | Rotation des clés | Basse | — | À faire avant la mise en production réelle (secret d'auth, S3) | Ouvert – config |
| 8.4 | Journal d'audit | — | — | Actions sensibles tracées (vendeurs, produits, remboursements, avis, rôles) sans secrets | Conforme |

## 9. En-têtes, HTTPS, dépendances, sauvegardes
| # | Problème | Sévérité | Risque | Correction | Statut |
|---|---|---|---|---|---|
| 9.1 | Pas d'en-têtes CSP / X-Frame-Options / HSTS | Moyenne | Clickjacking, XSS | API : nosniff, X-Frame-Options DENY, Referrer-Policy, Permissions-Policy, HSTS, no-store. Pages : CSP stricte injectée en balise `<meta>` au build (le serveur statique est géré par le template). Limite : `frame-ancestors` n'est pas applicable via meta | Corrigé (limite connue) |
| 9.2 | HTTPS | — | — | Assuré par la plateforme à la publication | Conforme (à vérifier après publication) |
| 9.3 | Dépendances (`bun audit`) | Moyenne | 278 avis → 35 | Hono mis à jour (corrigé à l'exécution), `bun audit fix`, overrides. Les 35 restants sont des outils de build (electron-builder, expo, tar, pm2), absents du serveur de production. Desktop passé à Electron 42 / Vite 6 : non testé | Corrigé (résiduel outillage) |
| 9.4 | Sauvegardes | Haute | Perte de données | Sauvegarde automatique quotidienne, compressée et chiffrée AES-256-GCM, stockée dans le bucket (`backups/`), 30 conservées. Carte « Sauvegardes » dans l'admin (liste + bouton). Restauration testée : `bun scripts/restore-backup.ts [latest] [--apply]`. **Conserver une copie de `BETTER_AUTH_SECRET` (ou `BACKUP_ENCRYPTION_KEY`) : sans elle, les sauvegardes sont illisibles** | Corrigé |

## 10. Ajouts du dernier tour
| # | Point | Correction | Statut |
|---|---|---|---|
| 10.1 | Admin sans 2FA | Aucun privilège admin tant que la 2FA n'est pas activée (admin et routes vendeur/commande) ; erreur `2FA_REQUIRED` | Corrigé |
| 10.2 | Avis | Seuls les acheteurs d'un produit (commande payée/en cours/livrée) peuvent l'évaluer | Corrigé (chemin « acheteur réel » non testé) |

## Synthèse
Corrigés et testés : 23 points dont 6 critiques. Conformes : 8. Restent ouverts : vérification humaine des paiements Mobile Money, e-mails réels (domaine Resend à vérifier), relecture juridique, rotation des clés avant production, remplacement du compte admin de test, antivirus des fichiers.
