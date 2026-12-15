---
title: "Recommander les bons candidats : un moteur de recommandation d'emplois avec PyTorch"
description: "Comment l'apprentissage par contraste m'a permis de proposer chaque jour, aux employeurs de l'Université Laval, les 10 profils les plus pertinents pour leurs offres."
category: Machine learning
glyph: "⇄"
date: 2026-12-14 21:00:00 -0500
---

Pendant la pandémie, beaucoup d'employeurs du Québec manquaient de main-d'œuvre. Pourtant, à l'Université Laval, des milliers d'étudiants et de diplômés cherchaient un stage ou un emploi. Les deux groupes se trouvaient sur la même plateforme de carrière, mais ils ne se croisaient pas toujours.

Après mon stage en NLP, j'ai construit un outil pour les rapprocher. Chaque jour, un modèle compare les nouvelles offres d'emploi aux profils et aux CV des candidats. Il propose ensuite à chaque employeur les **10 profils les plus pertinents** pour son offre, directement dans son portail.

Cet article explique comment ça fonctionne, sans supposer que vous êtes spécialiste. Je partage aussi des extraits de code PyTorch, simplifiés pour garder l'essentiel.

<!--more-->

> **En bref**
> - Le modèle transforme chaque CV et chaque offre en un vecteur de nombres, appelé *embedding*.
> - Il apprend par contraste : il rapproche les CV des offres qui leur correspondent et les éloigne des autres.
> - Chaque jour, un serveur GPU compare les offres du jour à tous les profils et garde les 10 meilleurs.
> - L'employeur voit ces 10 candidats dans son portail web. C'est lui qui décide qui contacter.

## Le problème : chercher par mots-clés ne suffit pas

La façon la plus simple de trouver des candidats est de chercher des mots-clés. Si l'offre demande « Python », on cherche les CV qui contiennent « Python ».

Cette approche se brise vite :

- **Les synonymes.** Un CV parle d'« analyse de données », l'offre demande un « analyste BI ». Un humain voit le lien ; une recherche par mots-clés, non.
- **Le contexte.** « Java » dans un CV de programmeur et « Java » dans une liste de cafés n'ont pas le même sens.
- **Le volume.** Un employeur ne peut pas lire des centaines de CV pour chaque offre. Il a besoin d'une courte liste, bien triée.

Il fallait donc un modèle qui comprenne le **sens** des textes, pas seulement les mots.

## L'idée de départ : transformer un texte en vecteur

Un *embedding* est une liste de nombres qui représente un texte. Imaginez une carte : chaque texte devient un point, et deux textes qui parlent de la même chose se retrouvent proches l'un de l'autre.

Sur une vraie carte, il y a deux coordonnées. Un embedding en a des centaines. On ne peut pas le dessiner, mais l'intuition reste la même : **la distance entre deux points mesure à quel point deux textes se ressemblent**.

Pour mesurer cette proximité, on utilise la **similarité cosinus**. Elle regarde l'angle entre deux vecteurs :

- proche de 1 : les deux textes vont dans la même direction, ils parlent de la même chose ;
- proche de 0 : ils n'ont pas grand-chose en commun.

Avec cette idée, recommander des candidats devient un problème de géométrie : pour chaque offre, on cherche les CV les plus proches sur la carte.

## Pourquoi l'apprentissage par contraste

Il existe des modèles de langue déjà entraînés qui produisent de bons embeddings. Mais ils ont appris une notion générale de ressemblance : deux textes se ressemblent s'ils parlent du même sujet.

Ce n'est pas tout à fait ce qu'on veut. Une offre et un CV ne se ressemblent pas comme deux articles de journal. L'offre décrit un besoin (« nous cherchons quelqu'un qui… »), le CV décrit un parcours (« j'ai fait… »). Il faut apprendre au modèle une relation précise : **ce candidat convient-il à cette offre ?**

C'est le rôle de l'**apprentissage par contraste** (*contrastive learning*). Le principe tient en deux phrases :

1. On montre au modèle des paires qui vont ensemble : un CV et une offre qui lui correspond.
2. On lui demande de **rapprocher** ces paires sur la carte, et d'**éloigner** les paires qui ne vont pas ensemble.

<figure>
  <img src="/assets/img/articles/reco-contraste.svg" alt="Deux panneaux. Avant l'entraînement, le CV est loin de la bonne offre et proche d'offres qui ne lui correspondent pas. Après, la bonne offre est tout près du CV et les autres sont loin." loading="lazy">
  <figcaption>L'entraînement déplace les points : la bonne offre se rapproche du CV, les autres s'en éloignent.</figcaption>
</figure>

### D'où viennent les exemples négatifs ?

Pour éloigner les mauvaises paires, il faut des exemples de mauvaises paires. L'astuce classique est de les prendre **dans le même lot** d'entraînement.

Prenons un lot de 5 paires (CV 1 avec offre 1, CV 2 avec offre 2, etc.). On calcule la similarité de chaque CV avec chaque offre du lot. On obtient un tableau de 5 × 5 :

- la diagonale contient les bonnes paires : leur score doit monter ;
- tout le reste contient des paires qui ne vont pas ensemble : leur score doit baisser.

<figure>
  <img src="/assets/img/articles/reco-matrice.svg" alt="Grille de 5 lignes (CV 1 à 5) et 5 colonnes (offres 1 à 5). Les cases de la diagonale sont foncées et cochées : ce sont les bonnes paires. Les autres cases sont claires : ce sont les négatifs." loading="lazy">
  <figcaption>Dans un lot de 5 paires, chaque CV a 1 bonne offre et 4 négatifs, sans rien étiqueter de plus.</figcaption>
</figure>

L'avantage est énorme : avec un lot de 64 paires, chaque CV est comparé à 63 négatifs gratuitement. Plus le lot est grand, plus le modèle doit faire des distinctions fines.

### La fonction de perte, en clair

Le tableau ci-dessus se traite comme un problème de classification : pour la ligne « CV 3 », le modèle doit deviner que la bonne réponse est la colonne « offre 3 ». C'est exactement ce que fait une entropie croisée. Cette perte s'appelle souvent **InfoNCE**.

En PyTorch, l'essentiel tient en quelques lignes :

```python
import torch
import torch.nn.functional as F

def perte_contraste(vec_cv, vec_offres, temperature=0.05):
    # On normalise pour que le produit scalaire soit une similarité cosinus.
    vec_cv = F.normalize(vec_cv, dim=-1)
    vec_offres = F.normalize(vec_offres, dim=-1)

    # Tableau de similarité : une ligne par CV, une colonne par offre.
    scores = vec_cv @ vec_offres.T / temperature

    # La bonne offre du CV i est l'offre i : la diagonale.
    cibles = torch.arange(scores.size(0), device=scores.device)

    # On entraîne dans les deux sens : CV → offre et offre → CV.
    return (F.cross_entropy(scores, cibles) + F.cross_entropy(scores.T, cibles)) / 2
```

La **température** est un petit nombre qui rend le modèle plus ou moins exigeant. Plus elle est basse, plus le modèle est puni quand un négatif obtient un score proche de celui de la bonne paire.

## L'architecture : deux encodeurs, un même espace

Le modèle a deux entrées : un texte de CV et un texte d'offre. Chacun passe dans un **encodeur**, un réseau de neurones qui transforme un texte en vecteur. Les deux vecteurs atterrissent dans le même espace, ce qui permet de les comparer.

On appelle souvent ce montage une architecture « à deux tours ». Son grand avantage est pratique : on peut encoder les CV d'un côté et les offres de l'autre, **séparément**. On n'a pas besoin de faire passer chaque couple CV–offre dans le réseau.

Voici l'idée, en version simplifiée :

```python
import torch.nn as nn

class EncodeurTexte(nn.Module):
    """Transforme un texte (déjà découpé en jetons) en un vecteur."""

    def __init__(self, modele_langue, dim_sortie=256):
        super().__init__()
        self.modele_langue = modele_langue          # un modèle de langue pré-entraîné
        taille = modele_langue.config.hidden_size
        self.projection = nn.Linear(taille, dim_sortie)

    def forward(self, jetons, masque):
        etats = self.modele_langue(input_ids=jetons, attention_mask=masque).last_hidden_state
        # Moyenne des jetons réels (on ignore le remplissage).
        masque = masque.unsqueeze(-1).float()
        moyenne = (etats * masque).sum(1) / masque.sum(1).clamp(min=1)
        return self.projection(moyenne)
```

L'entraînement consiste ensuite à prendre des lots de paires CV–offre, à encoder chaque côté, puis à appeler `perte_contraste` et à mettre à jour les poids.

## Les données : le travail qu'on ne voit pas

Un modèle ne vaut pas mieux que ses données. Une bonne partie du projet a consisté à préparer les textes avant même de penser au réseau de neurones.

- **Collecter.** Les offres arrivent de plusieurs sources. J'avais construit des pipelines ETL en Python avec SQL Server pour les rassembler au même endroit.
- **Nettoyer.** Retirer le HTML, les doublons, les offres vides ou incomplètes. Uniformiser les formats.
- **Construire les paires.** Pour apprendre, le modèle a besoin d'exemples de CV et d'offres qui vont ensemble. La qualité de ces paires compte plus que la taille du modèle.
- **Garder une partie de côté.** On ne mesure jamais un modèle sur les exemples qui ont servi à l'entraîner.

## En production : un lot par jour, sur GPU

Une fois le modèle entraîné, il fallait le faire travailler tous les jours. Pas besoin de répondre en une fraction de seconde : une offre publiée le matin peut attendre le traitement du jour. J'ai donc choisi un **traitement par lots** sur un serveur équipé d'un GPU.

<figure>
  <img src="/assets/img/articles/reco-vue-ensemble.svg" alt="Schéma en deux parties. En haut, chaque jour sur GPU : les offres du jour et les profils passent dans l'encodeur PyTorch, puis une étape calcule la similarité et garde le top 10. En bas, l'application web : les recommandations vont dans une base de données, le portail employeur les affiche, et l'employeur consulte et contacte les candidats." loading="lazy">
  <figcaption>Le parcours complet, des offres du jour jusqu'au portail de l'employeur.</figcaption>
</figure>

Chaque jour, le traitement suit les mêmes étapes :

1. **Récupérer** les offres publiées depuis le dernier passage.
2. **Encoder** ces offres avec le modèle.
3. **Encoder** les profils des candidats : leur profil sur la plateforme et leur CV.
4. **Comparer** chaque offre à tous les profils et garder les 10 meilleurs scores.
5. **Enregistrer** ces recommandations dans la base de données de l'application web.

L'étape 4 paraît lourde, mais elle se résume à une multiplication de matrices. C'est exactement ce qu'un GPU fait le mieux :

```python
@torch.no_grad()
def top_candidats(vec_offres, vec_profils, k=10):
    vec_offres = F.normalize(vec_offres, dim=-1)
    vec_profils = F.normalize(vec_profils, dim=-1)
    scores = vec_offres @ vec_profils.T          # une ligne par offre, une colonne par profil
    meilleurs = scores.topk(k, dim=1)            # les 10 meilleurs profils pour chaque offre
    return meilleurs.indices, meilleurs.values
```

Comparer une offre à des milliers de profils prend alors une fraction de seconde. Le temps de calcul vient surtout de l'encodage des textes, pas de la comparaison.

## Côté employeur : un portail simple

Le modèle ne sert à rien si personne ne voit ses résultats. J'ai donc construit l'outil web qui les présente aux employeurs de la banque d'employeurs de l'Université Laval.

Le parcours est volontairement simple :

1. L'employeur publie son offre, comme d'habitude.
2. Le traitement du jour calcule les recommandations.
3. Dans son portail, l'employeur ouvre son offre et voit les **10 profils recommandés**.
4. Il consulte ces profils et décide qui contacter.

Pourquoi 10 ? Parce que c'est une liste qu'on lit vraiment. Avec 50 profils, l'employeur se retrouve devant le même problème qu'au départ. Avec 3, on risque de rater la bonne personne.

Et surtout, **le modèle ne décide rien**. Il trie et il suggère. La décision reste humaine, ce qui est la bonne place pour un outil comme celui-ci quand il s'agit de l'emploi de quelqu'un.

## Comment savoir si ça marche ?

Mesurer un système de recommandation est plus délicat qu'il n'y paraît. Deux questions guident l'évaluation :

- **Hors ligne, avant le déploiement :** sur des paires que le modèle n'a jamais vues, la bonne offre apparaît-elle parmi les 10 premiers résultats ? On appelle cette mesure le *rappel à 10* (*recall@10*).
- **En ligne, après le déploiement :** les employeurs consultent-ils les profils recommandés ? Les contactent-ils ?

Les deux sont nécessaires. Un modèle peut avoir un excellent score hors ligne et rester inutile si les recommandations n'arrivent pas au bon moment, au bon endroit.

## Ce que j'en retiens

- **Le plus simple qui marche.** Un traitement par lot quotidien était suffisant, plus facile à surveiller et moins coûteux qu'un système en temps réel.
- **Les données avant le modèle.** Le nettoyage et la construction des paires ont pesé plus lourd sur le résultat que les réglages du réseau.
- **L'intégration fait la valeur.** Le modèle n'a eu d'impact qu'à partir du moment où ses résultats sont apparus dans le portail que les employeurs utilisaient déjà.
- **L'humain garde la main.** Le modèle propose une courte liste ; l'employeur choisit.

## Pour aller plus loin

L'apprentissage par contraste est utilisé bien au-delà de l'emploi. Trois lectures pour approfondir :

- Reimers et Gurevych (2019), *Sentence-BERT* : comment obtenir de bons embeddings de phrases avec des réseaux « à deux tours ».
- Chen et coll. (2020), *SimCLR* : l'apprentissage par contraste appliqué aux images, avec les négatifs pris dans le lot.
- Radford et coll. (2021), *CLIP* : la même idée pour relier des images et des textes.
