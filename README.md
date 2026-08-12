# mon-app

Un gestionnaire de tâches (todo list) en ligne de commande avec stockage JSON.

## Installation

```bash
pnpm install
pnpm build
```

## Utilisation

La commande `node dist/cli.js` offre les opérations suivantes:

### Ajouter une tâche

```bash
node dist/cli.js add "Titre de la tâche"
```

Ajoute une nouvelle tâche avec le titre fourni. La tâche est créée avec un identifiant unique et horodatage.

Exemple:
```bash
node dist/cli.js add "Apprendre TypeScript"
```

### Lister les tâches

```bash
node dist/cli.js list
```

Affiche toutes les tâches avec leur identifiant, titre et statut (complétée ou non).

### Marquer une tâche comme complétée

```bash
node dist/cli.js complete <id>
```

Marque la tâche avec l'identifiant fourni comme complétée.

Exemple:
```bash
node dist/cli.js complete abc123xyz
```

### Supprimer une tâche

```bash
node dist/cli.js delete <id>
```

Supprime la tâche avec l'identifiant fourni.

Exemple:
```bash
node dist/cli.js delete abc123xyz
```

## Stockage

Les tâches sont sauvegardées dans un fichier `tasks.json` au format JSON dans le répertoire courant. Ce fichier est créé automatiquement à la première tâche ajoutée.

## Tests

Pour exécuter les tests:

```bash
pnpm test
```

Les tests couvrent les opérations d'ajout, de marquage comme complétée et de suppression de tâches, ainsi que la persistance des données en JSON.