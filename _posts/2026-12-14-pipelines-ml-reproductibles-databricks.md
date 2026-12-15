---
title: "Des pipelines ML reproductibles sur Databricks"
description: "Ce que j'ai mis en place dans le secteur public pour que chaque chiffre d'un tableau de bord, et chaque prédiction d'un modèle, puisse être retracé, refait et expliqué."
category: Data engineering
glyph: "{ }"
date: 2026-12-14 20:00:00 -0500
---

Dans un projet de données, la question la plus redoutée n'est pas « est-ce que le modèle est bon ? ». C'est plutôt : **« d'où vient ce chiffre ? »**

Un gestionnaire voit un indicateur bouger dans un tableau de bord. Il veut savoir pourquoi. Si personne ne peut dire avec quelles données, quel code et quelle version du modèle ce chiffre a été produit, la confiance disparaît. Et dans le secteur public, où les décisions doivent pouvoir être justifiées, c'est encore plus vrai.

Depuis décembre 2024, je travaille comme data scientist chez AppOX, sur un mandat dans le secteur public de la santé. Une bonne partie de mon travail consiste à construire des pipelines de données et de machine learning sur **Databricks**, et à livrer des indicateurs dans **Power BI** pour les unités d'affaires.

Cet article présente les principes que j'applique pour rendre ces pipelines **reproductibles**. Les données sont confidentielles : les exemples de code sont simplifiés et les noms de tables sont fictifs.

<!--more-->

> **En bref**
> - Un pipeline reproductible donne le même résultat avec le même code et les mêmes données, et on peut prouver lesquels ont été utilisés.
> - Les données passent par trois couches : brute (bronze), nettoyée (argent), prête pour l'affaire (or).
> - Le code vit dans Git, passe en revue et en tests, puis il est déployé automatiquement de dev à prod.
> - MLflow garde la trace de chaque entraînement et de chaque version de modèle.

## Ce que « reproductible » veut dire

Un pipeline est reproductible quand on peut répondre à trois questions pour n'importe quel résultat :

1. **Quel code** l'a produit ? (une version précise, dans Git)
2. **Quelles données** il a utilisées ? (une version précise des tables)
3. **Quels paramètres** ? (dates, seuils, hyperparamètres du modèle)

Si on connaît ces trois éléments, on peut relancer le calcul et obtenir le même chiffre. On peut aussi comparer deux versions pour comprendre ce qui a changé.

Ça paraît évident. En pratique, c'est rarement le cas quand le travail vit dans des notebooks modifiés à la main, exécutés « quand on y pense », sur des tables écrasées chaque nuit.

## Le lakehouse et Delta Lake : des tables qui se souviennent

Databricks repose sur l'idée de *lakehouse* : on stocke les données dans un lac de données (des fichiers, peu coûteux), mais on les manipule comme dans une base de données (des tables, du SQL, des transactions).

La pièce centrale est **Delta Lake**, le format de table de Databricks. Pour la reproductibilité, une de ses fonctions change tout : chaque table **garde l'historique de ses versions**. Chaque écriture crée une nouvelle version, et on peut relire une ancienne version à tout moment.

```sql
-- Voir l'historique des écritures sur une table
DESCRIBE HISTORY argent.demandes;

-- Relire la table telle qu'elle était à une version précise
SELECT * FROM argent.demandes VERSION AS OF 42;

-- Ou telle qu'elle était à une date précise
SELECT * FROM argent.demandes TIMESTAMP AS OF '2025-06-01';
```

C'est ce qu'on appelle le *time travel*. Quand un chiffre surprend, on peut comparer la table d'aujourd'hui à celle de la semaine dernière, au lieu de deviner.

## L'architecture médaillon : bronze, argent, or

Pour organiser les données, j'utilise l'**architecture médaillon**. Les données traversent trois couches, et chaque couche a un rôle clair.

<figure>
  <img src="/assets/img/articles/pipeline-medaillon.svg" alt="Schéma de gauche à droite : les sources alimentent la couche bronze (brut, tel que reçu), puis argent (nettoyé, typé, dédoublonné), puis or (tables métier, KPI définis). La couche or alimente Power BI et les modèles ML suivis par MLflow." loading="lazy">
  <figcaption>Les trois couches de l'architecture médaillon, dans Databricks.</figcaption>
</figure>

### Bronze : garder ce qui est reçu, tel quel

La couche bronze contient les données **exactement comme elles sont arrivées**, avec la date de chargement. On n'y corrige rien.

Ça peut sembler inutile de garder des données « sales ». C'est l'inverse : si une règle de nettoyage était fausse, on peut la corriger et tout recalculer à partir du bronze, sans retourner chercher les données à la source.

### Argent : nettoyer une fois, au même endroit

La couche argent contient des données **fiables et uniformes** : bons types, doublons retirés, codes harmonisés, valeurs manquantes traitées selon des règles écrites.

```python
from pyspark.sql import functions as F

bronze = spark.read.table("bronze.demandes")

argent = (
    bronze
    .withColumn("date_demande", F.to_date("date_demande", "yyyy-MM-dd"))
    .withColumn("region", F.upper(F.trim("region")))
    .filter(F.col("id_demande").isNotNull())
    .dropDuplicates(["id_demande"])
)

argent.write.mode("overwrite").saveAsTable("argent.demandes")
```

L'important n'est pas le code lui-même, mais le principe : **chaque règle de nettoyage existe à un seul endroit**. Si dix rapports ont besoin de la région, ils lisent tous la même colonne déjà nettoyée.

### Or : des tables pensées pour l'affaire

La couche or contient des tables **prêtes à être utilisées** : les indicateurs de performance (KPI), les agrégats par période ou par région, les variables qui alimentent les modèles.

C'est ici qu'on écrit la **définition officielle** de chaque indicateur. Si « délai moyen de traitement » est calculé dans une table or, tout le monde utilise la même définition. On évite ainsi la situation classique où deux rapports affichent deux chiffres différents pour le même indicateur.

## Vérifier la qualité avant de publier

Un pipeline qui tourne sans erreur peut quand même produire de mauvais chiffres. Une source arrive vide, une colonne change de format, un code inconnu apparaît. Le job réussit, mais le tableau de bord ment.

C'est pourquoi j'ajoute des **contrôles de qualité** entre les couches. Si un contrôle échoue, le pipeline s'arrête avant de publier quoi que ce soit dans la couche or.

```python
def verifier(df, nom_table):
    total = df.count()
    sans_id = df.filter(F.col("id_demande").isNull()).count()
    doublons = total - df.dropDuplicates(["id_demande"]).count()

    assert total > 0, f"{nom_table} : la table est vide"
    assert sans_id == 0, f"{nom_table} : {sans_id} lignes sans identifiant"
    assert doublons == 0, f"{nom_table} : {doublons} doublons"

verifier(argent, "argent.demandes")
```

Ces règles sont simples, mais elles attrapent la majorité des problèmes. Mieux vaut un tableau de bord qui affiche les chiffres d'hier qu'un tableau de bord à jour mais faux.

## Le code dans Git, pas dans des notebooks isolés

Les notebooks sont parfaits pour explorer. Ils le sont beaucoup moins pour faire tourner un pipeline en production : on les modifie à la main, on oublie ce qui a changé, et personne ne relit les modifications.

Pour un pipeline de production, j'applique les règles habituelles du développement logiciel :

- **Tout le code est dans Git.** Databricks permet de relier un dossier de l'espace de travail à un dépôt Git.
- **Le code réutilisable va dans des modules Python**, pas copié-collé d'un notebook à l'autre. Les notebooks deviennent de simples points d'entrée.
- **Chaque changement passe par une demande de fusion** (*pull request*), relue par une autre personne.
- **Les fonctions de transformation ont des tests.** On teste une règle de nettoyage sur un petit DataFrame construit à la main, sans avoir besoin des vraies données.

## Du code à la production : le même chemin à chaque fois

Le dernier morceau est le déploiement. L'objectif est que personne ne modifie la production à la main.

<figure>
  <img src="/assets/img/articles/pipeline-cycle.svg" alt="Six étapes en ligne : code dans Git, revue par pull request, tests automatiques, déploiement de dev à test à prod, exécution par des jobs planifiés, suivi avec MLflow et les contrôles de qualité. Une flèche revient du suivi vers le code." loading="lazy">
  <figcaption>Chaque changement suit le même chemin, du code jusqu'au suivi en production.</figcaption>
</figure>

- **Trois environnements.** On développe en *dev*, on valide en *test* avec des données réalistes, et seul le code validé arrive en *prod*.
- **Le déploiement est décrit dans des fichiers.** Les jobs, leurs horaires et leurs paramètres sont décrits dans des fichiers de configuration versionnés avec le code. Databricks propose pour ça les *Asset Bundles*. Déployer devient une commande, pas une série de clics.
- **Les jobs Databricks orchestrent les étapes.** Un job enchaîne bronze, argent, contrôles de qualité, or, puis l'entraînement ou les prédictions. Si une étape échoue, les suivantes n'ont pas lieu, et l'équipe est avertie.

## MLflow : la mémoire des modèles

Pour la partie machine learning, la reproductibilité a une difficulté de plus : un modèle dépend du code, des données **et** des hyperparamètres, et chaque entraînement donne un résultat un peu différent.

**MLflow**, intégré à Databricks, garde la trace de tout ça :

```python
import mlflow
from sklearn.ensemble import GradientBoostingClassifier
from sklearn.metrics import roc_auc_score

with mlflow.start_run(run_name="modele_priorisation"):
    params = {"n_estimators": 300, "max_depth": 3, "learning_rate": 0.05}
    mlflow.log_params(params)
    mlflow.log_param("version_donnees", 42)    # la version Delta utilisée

    modele = GradientBoostingClassifier(**params).fit(X_train, y_train)
    auc = roc_auc_score(y_test, modele.predict_proba(X_test)[:, 1])
    mlflow.log_metric("auc_test", auc)

    mlflow.sklearn.log_model(modele, "modele", registered_model_name="modele_priorisation")
```

À chaque entraînement, MLflow enregistre :

- les paramètres et la version des données utilisées ;
- les métriques, pour comparer les essais entre eux ;
- le modèle lui-même, avec ses dépendances.

Le **registre de modèles** ajoute un numéro de version à chaque modèle enregistré. Le job de production charge la version approuvée, et pas « le dernier fichier qui traîne ». Pour revenir en arrière, il suffit de pointer vers la version précédente.

## Jusqu'à Power BI

Au bout de la chaîne, les unités d'affaires consultent des tableaux de bord **Power BI**. Ces tableaux lisent directement les tables de la couche or.

Deux règles rendent cette étape fiable :

- **Le calcul se fait dans le lakehouse, pas dans le rapport.** Power BI affiche et filtre ; la logique métier lourde reste dans les tables or, versionnée et testée. Les mesures DAX restent simples et lisibles.
- **Une seule définition par indicateur.** Le nom, la formule et la source de chaque KPI sont documentés. Quand un gestionnaire demande « d'où vient ce chiffre ? », on peut lui répondre précisément.

## Ce que j'en retiens

- **La reproductibilité se construit dès le début.** L'ajouter après coup coûte beaucoup plus cher.
- **Les données brutes sont précieuses.** Garder le bronze intact permet de tout recalculer quand une règle change.
- **Un pipeline vert n'est pas un pipeline juste.** Les contrôles de qualité valent autant que le code.
- **La confiance est le vrai livrable.** Un bon modèle que personne ne comprend sera moins utilisé qu'un modèle simple dont on peut expliquer chaque chiffre.

Ces pratiques sont aussi au cœur de la certification *Databricks Certified Machine Learning Associate*, que j'ai obtenue en chemin. Si vous débutez sur Databricks, je recommande de commencer par Delta Lake et MLflow : ce sont les deux outils qui changent le plus la façon de travailler.
