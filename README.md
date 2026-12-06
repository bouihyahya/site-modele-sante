# Modèle de site santé (FR / AR)

Un seul code pour les sites de cabinets de santé : kinésithérapeute, psychologue, orthophoniste, diététicien, médecin, etc.
Le site est généré en **français** et en **arabe** (de droite à gauche), à partir de trois fichiers de texte.

Démo : https://bouihyahya.github.io/site-modele-sante/ (version arabe : `/ar/`)

## Ce que contient le modèle

- **Une page d'accueil** : présentation, soins, le cabinet, le parcours patient, le praticien, les infos pratiques, la FAQ et la prise de rendez-vous (téléphone et WhatsApp).
- **Une page de mentions légales** conforme à la loi 09-08.
- **Des animations haut de gamme** : rideau d'ouverture, titres mot par mot, texte qui s'allume au défilement, photo qui suit la souris, parallaxe et défilement fluide.
- **Le référencement** : titre et description par langue, liens `hreflang` FR/AR, données structurées Google, `sitemap.xml` et `robots.txt`.
- **La déontologie** : pas de prix, pas d'avis de patients, pas de promesses. La carte Google Maps ne se charge que si le visiteur clique, donc aucun cookie Google sans accord.

## Les fichiers à modifier pour un client

| Fichier | Ce qu'il contient |
|---|---|
| `client.config.json` | Téléphone, WhatsApp, adresse, horaires (pour Google), couleurs, photos |
| `content/fr.json` | Tous les textes en français |
| `content/ar.json` | Tous les textes en arabe |
| `images/` | Les photos du cabinet (format `.webp`, 1600 px de large au maximum) |

**Ne modifiez pas** `index.html`, `ar/index.html` ni les mentions légales à la main : ils sont recréés à chaque génération.

## Créer le site d'un nouveau client

1. **Copier le dossier** et le renommer, par exemple `site-dr-bennani`.
2. **Modifier `client.config.json`** :
   - `site.url` : l'adresse finale du site (avec `/` à la fin) ;
   - `cabinet` : nom, téléphone (`phone` au format `+212…`, `phoneDisplay` tel qu'affiché), numéro WhatsApp sans `+`, adresse, horaires ;
   - `cabinet.schemaType` : le type pour Google (`Physiotherapy`, `Dentist`, `Psychologist`, `MedicalClinic`…) ;
   - `theme` : les couleurs (garder un bon contraste entre `ink` et `bg`) ;
   - `site.demo` : mettre `false` pour retirer la mention « site de démonstration ».
3. **Remplacer les photos** dans `images/` et mettre à jour leurs noms et tailles dans `client.config.json`. Les photos des soins (`images.services`) suivent **le même ordre** que les soins dans `content/fr.json` et `content/ar.json`.
4. **Réécrire les textes** dans `content/fr.json` et `content/ar.json` (mêmes rubriques dans les deux fichiers). Dans les titres, `<em>…</em>` met des mots en couleur.
5. **Générer le site** :

   ```
   node build.js
   ```

6. **Vérifier en local** :

   ```
   python -m http.server 4321
   ```

   puis ouvrir http://localhost:4321 et http://localhost:4321/ar/ (sur ordinateur et en format mobile).
7. **Publier** : envoyer tout le dossier sur GitHub, puis activer *Settings → Pages → Deploy from a branch → main / (root)*.
8. **Après une mise à jour** de `styles.css` ou `main.js`, augmenter `site.assetVersion` dans `client.config.json` puis relancer `node build.js`. Sinon les visiteurs gardent l'ancienne version en cache pendant 10 minutes.

## Règles de contenu (santé au Maroc)

La publicité est interdite aux médecins et aux médecins dentistes. Le site doit rester **informatif** :

- pas de prix, de promotions ni de « le meilleur » ;
- pas d'avis ou de témoignages de patients ;
- pas de photos avant/après ;
- une mention « ne remplace pas une consultation » en bas de page.

Vérifiez les règles propres à chaque profession avant de mettre un site en ligne.

## Fichiers techniques

- `build.js` : générateur (Node.js, sans dépendance).
- `styles.css` : styles, y compris l'arabe et la lecture de droite à gauche.
- `main.js` : animations, menu, FAQ, carte au clic.
