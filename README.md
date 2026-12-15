# Blog d'Emmanuel N'Goran

Site Jekyll publié sur GitHub Pages : machine learning, data engineering et finance.

## Lancer le site en local

```sh
bundle install
bundle exec jekyll serve --livereload
```

Puis ouvrir <http://localhost:4000>.

## Écrire un article

Créer un fichier `_posts/AAAA-MM-JJ-titre-court.md` :

```markdown
---
title: "Titre de l'article"
description: "Une phrase qui résume l'article (affichée sous le titre et dans la liste)."
category: Machine learning   # Machine learning, Data engineering, Finance ou Essais
linkedin: https://www.linkedin.com/posts/...   # facultatif : lien vers le post LinkedIn
image: /assets/img/articles/mon-image.png      # facultatif : image d'en-tête
toc: true                                      # sommaire automatique (par défaut)
---

Introduction…

## Première partie
```

Le sommaire se construit à partir des titres `##` et `###` (au moins deux `##`).

## Modifier le contenu

| Quoi | Où |
|---|---|
| Nom, titre, liens, courriel | `_config.yml` |
| Projets | `_data/projects.yml` (`featured: true` pour l'accueil) |
| Expérience, formation, certifications, outils | `_data/about.yml` |
| Œuvres de la page Art | `_data/art.yml` |
| Couleurs et mise en page | `assets/css/main.css` |

## Déploiement

Chaque push sur `main` compile et publie le site via `.github/workflows/deploy.yml`.
Dans les réglages du dépôt GitHub : **Settings › Pages › Source : GitHub Actions**.
