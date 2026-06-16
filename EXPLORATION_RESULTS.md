# Résultats d'exploration Fab.com
Date : 2026-06-15

---

## 1. Arborescence des catégories

### 3D Models (309 200 listings)
| Sous-catégorie | Slug | Compteur |
|---|---|---|
| Bâtiments et architecture | `buildings-architecture` | 39K |
| Meubles et installations | `furniture-fixtures` | 28K |
| Armes et combat | `weapons-combat` | 18K |
| Environnements | `environments` | 20K |
| Électronique et technologie | `electronics-technology` | 13K |
| Nature et plantes | `nature-plants` | ~24K |
| Personnages et créatures | `characters-creatures` | ~26K |
| Vêtements et accessoires | `clothing-accessories` | ? |
| Nourriture et boissons | `food-drink` | ? |
| Outils, objets et décor | `objects-decor` | ? |
| Véhicules et transports | `vehicles-transportation` | ? |

#### Sous-sous-catégories (niveau 3) — ex. Weapons & Combat (18K)
| Sous-catégorie | Slug niveau 3 | Compteur |
|---|---|---|
| Armes à feu / Guns | `weapons-combat--guns` | 1 800 |
| Armes de lancer / Throwing weapons | `weapons-combat--throwing-weapons` | 556 |
| Armure et boucliers / Armor & Shields | `weapons-combat--armor-shields` | 960 |
| Corps à corps / Melee | `weapons-combat--melee` | 3 000 |

> **Pattern URL** : `/category/3d-model/{sous-cat}` et `/category/3d-model/{sous-cat}--{sous-sous-cat}` (double tiret pour le niveau 3)

### Matériaux et Textures (22 000 listings)
| Sous-catégorie | Slug | Compteur |
|---|---|---|
| Bâtiment et constructions humaines | `building-human-made` | 7 300 |
| Nature et terrain | `nature-terrain` | 11 000 |
| Dégâts et salissures | `damage-grunge` | 1 100 |
| Divers | `variety` | 1 400 |
| Art et traditions | `art-traditional` | 487 |
| Tissu et vêtements | `fabric-clothing` | 680 |
| Organique | `organic` | 179 |

---

## 2. APIs internes Fab.com

### Base URL
`https://www.fab.com/i/`

### Niveau 1 — Compteurs par catégorie
```
GET /i/listings/search?aggregate_on=category_per_listing_type&count=0
```
Retourne tous les compteurs par `listing_type` (`3d-model`, `material`, etc.)
et par catégorie (UUID). Les UUIDs sont mappables aux slugs via les liens de nav dans le HTML.

Alternative plus simple : **lire directement les liens de navigation** qui affichent `slug + count` (ex: `[Armes et combat18K]`).

### Niveau 2 — Listings d'une catégorie
```
GET /i/listings/search?categories={slug}&listing_types={type}&count={n}&cursor={cursor}&sort_by=-relevance
```

**Paramètres :**
- `categories` : slug de la catégorie (ex: `weapons-combat`, `weapons-combat--guns`)
- `listing_types` : `3d-model` ou `material`
- `count` : taille de page (défaut 24, max à tester ~40)
- `cursor` : pagination cursor (ex: `bz01`, `bz05`, etc. — base64 de `n=X`)
- `sort_by` : `-relevance`, `-sort_date`, etc.

**Réponse** (champs utiles) :
```json
{
  "results": [{
    "title": "Modern Guns Bundle - Rigged & Game Ready Models",
    "uid": "eb4258b3-...",
    "category": {
      "name": "Guns",
      "path": "weapons-combat/guns",
      "slug": "weapons-combat--guns"
    },
    "tags": [
      {"name": "Revolver", "slug": "revolver"},
      {"name": "Pistol", "slug": "pistol"},
      {"name": "Sniper", "slug": "sniper"},
      ...
    ],
    "startingPrice": {
      "price": 149.99
    },
    "isFree": false,
    "ratings": {"averageRating": 5, "total": 4},
    "publishedAt": "2026-06-03T09:46:00.571409Z",
    "listingType": "3d-model",
    "user": {
      "sellerName": "Infima Games"
    }
  }],
  "next": "https://www.fab.com/i/listings/search?categories=weapons-combat&cursor=bz01&...",
  "cursors": {"next": "bz01", "previous": null}
}
```

### API Prix (pour currency conversion)
```
GET /i/listings/prices-infos?offer_ids={id1}&offer_ids={id2}...
```
Prix en devise locale (ici CHF). Le `startingPrice.price` dans les résultats search est en USD.

---

## 3. Problème Cloudflare

- **Page d'accueil** (headless) : ✅ passe sans problème
- **Navigation directe goto() vers /category/*** (headless) : ❌ bloqué ("Just a moment...")
- **Navigation SPA (click depuis home)** (headed) : ✅ fonctionne, APIs interceptées
- **Fetch direct vers /i/*** (headless, même contexte) : ❌ 403

### Solutions pour production (GitHub Actions)
1. **playwright-extra + stealth plugin** (recommandé) : bypass Cloudflare headless
2. **Xvfb** : exécuter Chromium en headed dans un display virtuel
3. **Navigation SPA uniquement** : ne jamais faire de goto(), toujours cliquer les liens dans la page

---

## 4. Tags — source pour l'analyse "types d'objets"

Chaque listing a un tableau `tags[]` avec des noms comme :
`Revolver`, `Pistol`, `Sniper`, `Handgun`, `Assault Rifle`, `Melee`, `Sword`, etc.

→ **C'est la source principale pour le clustering "types d'objets" du niveau 2.**
Approche : compter la fréquence des tags dans une catégorie → top N tags = types sur-représentés.

---

## 5. Architecture scraper recommandée

```
1. Lancer Playwright (stealth headless)
2. Naviguer home → capture automatique de :
   - /i/listings/search?aggregate_on=... → compteurs Level 1
3. Pour chaque catégorie à analyser :
   a. SPA click vers la catégorie
   b. Intercepter /i/listings/search → page 1 des listings
   c. Paginer via cursor jusqu'à N pages (ex: 5 pages × 40 = 200 listings)
4. Stocker en Supabase : listing_id, title, tags[], price, category_slug, scraped_at
5. Agrégation : compter fréquence des tags par catégorie → top/flop
6. Rapport Discord
```
