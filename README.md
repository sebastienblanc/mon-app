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

## Interface REST

Depuis le lot 3, les tâches sont aussi accessibles par HTTP. Le serveur est bâti sur Fastify
(la pile HTTP épinglée au Brain du produit) et partage **le même fichier de tâches que la CLI** :
une tâche créée en REST est visible par `node dist/cli.js list`, et réciproquement.

### Démarrer le serveur

```bash
pnpm build
pnpm start
```

Deux variables d'environnement le règlent :

| Variable | Défaut | Rôle |
|---|---|---|
| `PORT` | `3000` | le port d'écoute |
| `STORE_PATH` | `./tasks.json` | le fichier de tâches — **lu aussi par la CLI**, pour que les deux partagent leurs tâches |

```bash
PORT=8080 STORE_PATH=/tmp/mes-taches.json pnpm start
```

> **Le serveur écoute sur `0.0.0.0`**, donc sur toutes les interfaces de la machine — il est
> joignable depuis le réseau local, sans authentification. C'est acceptable en développement ;
> ne l'exposez pas tel quel.

### Le format d'une tâche

```json
{
  "id": "abc123xyz",
  "title": "Apprendre TypeScript",
  "completed": false,
  "createdAt": "2026-08-18T09:41:12.004Z",
  "priority": "medium"
}
```

`priority` vaut `low`, `medium` ou `high` (défaut `medium`). `id` et `createdAt` sont posés par le
serveur et ne se modifient pas.

### Lister toutes les tâches

`GET /tasks` → `200` et le tableau des tâches.

```bash
curl http://localhost:3000/tasks
```

### Créer une tâche

`POST /tasks` → `201` et la tâche créée. `title` est requis ; `priority` est optionnel.

```bash
curl -X POST http://localhost:3000/tasks \
  -H 'content-type: application/json' \
  -d '{"title": "Apprendre TypeScript", "priority": "high"}'
```

Un `title` absent ou qui n'est pas une chaîne rend `400`.

### Modifier une tâche, champ par champ

`PATCH /tasks/:id` → `200` et la tâche modifiée. Au moins un champ parmi `title`, `completed`,
`priority` ; les autres restent inchangés.

```bash
curl -X PATCH http://localhost:3000/tasks/abc123xyz \
  -H 'content-type: application/json' \
  -d '{"priority": "low"}'
```

Un corps vide rend `400`, un identifiant inconnu rend `404`.

### Marquer une tâche comme complétée

`PUT /tasks/:id` → `200` et la tâche modifiée. Le corps exige `completed` (booléen), et ne touche
que ce champ.

```bash
curl -X PUT http://localhost:3000/tasks/abc123xyz \
  -H 'content-type: application/json' \
  -d '{"completed": true}'
```

Un `completed` absent ou non booléen rend `400`, un identifiant inconnu rend `404`.

### Supprimer une tâche

`DELETE /tasks/:id` → `204`, sans corps.

```bash
curl -X DELETE http://localhost:3000/tasks/abc123xyz
```

Un identifiant inconnu rend `404`.

### Les erreurs

Tout refus rend un corps JSON d'une seule clé :

```json
{ "error": "Task with id abc123xyz not found" }
```

### Ce que l'interface REST ne fait PAS encore

- **Lire une tâche par son identifiant** : il n'existe pas de `GET /tasks/:id`. Pour retrouver une
  tâche précise, listez `GET /tasks` et filtrez côté client.
- **Aucune authentification** : toutes les routes sont ouvertes.
- Ni pagination, ni filtre, ni tri sur `GET /tasks`.

## Stockage

Les tâches sont sauvegardées dans un fichier JSON, `./tasks.json` par défaut. La variable
d'environnement `STORE_PATH` déplace ce fichier, et **la CLI comme l'interface REST la lisent** :

```bash
STORE_PATH=/tmp/mes-taches.json node dist/cli.js add "Ranger le bureau"
STORE_PATH=/tmp/mes-taches.json pnpm start     # le serveur voit la même tâche
```

## Tests

Pour exécuter les tests:

```bash
pnpm test
```

Les tests couvrent les opérations d'ajout, de marquage comme complétée et de suppression de tâches, la persistance des données en JSON, et les cinq routes de l'interface REST (tests d'intégration qui construisent le serveur et lui adressent de vraies requêtes).