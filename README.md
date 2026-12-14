# SiteSense

Application mobile de **suivi de l'énergie et du confort des salles d'un bâtiment**, avec une
**vue 3D de chaque salle**. Le responsable des locaux choisit une salle, consulte ses
indicateurs (consommation, température, CO2, taux d'occupation, alertes) jour par jour, puis
voit sur un plan en 3D où les capteurs ont détecté des présences, des ouvertures de porte ou
des alertes, avec une carte de chaleur de l'occupation.

Les données imitent ce qu'enverrait un **réseau de capteurs connectés (IoT)** : des mesures
agrégées par jour et des événements localisés (coordonnées x, y sur un plan de 20 m × 12 m).
Une route `POST` permet à la passerelle des capteurs d'envoyer ses événements à l'API.

> Projet personnel réalisé pour pratiquer le développement mobile full-stack. Les bâtiments
> et les mesures sont fictifs.

## Stack technique

| Partie | Technologies |
|---|---|
| Mobile | React Native, **Expo** (SDK 58), Expo Router, TypeScript |
| 3D | **Three.js** via **react-three-fiber** et `expo-gl` |
| Back-end | **Node.js**, Express 5, **API REST**, validation avec Zod |
| Base de données | **PostgreSQL** (requêtes SQL paramétrées, `pg`) |
| Tests | **Jest**, Supertest (API), React Native Testing Library (mobile) |
| Outillage | Docker Compose, GitHub Actions (tests à chaque push) |

## Architecture

```
sitesense/
├── backend/                 API REST Node.js
│   ├── src/
│   │   ├── app.js           routes Express + gestion des erreurs
│   │   ├── repository.js    requêtes SQL (accès aux données)
│   │   ├── stats.js         calculs : kWh/m², taux de confort, carte de chaleur
│   │   ├── validation.js    schémas Zod des paramètres et du corps des requêtes
│   │   └── db/              schéma SQL, données de démo, connexion
│   └── tests/               tests unitaires + tests de l'API
├── mobile/                  application Expo / React Native
│   ├── src/app/             écrans (Expo Router : un fichier = un écran)
│   │   ├── index.tsx        liste des salles, recherche, filtre par type
│   │   ├── room/[id].tsx    indicateurs de la salle + détail jour par jour
│   │   └── plan/[id].tsx    salle en 3D, filtre par jour, légende
│   ├── src/components/      Room3D (Three.js), StatCard, RoomRow, Status
│   ├── src/api/             client HTTP typé
│   ├── src/hooks/useApi.ts  chargement / erreur / réessayer
│   └── __tests__/           tests des composants, écrans et fonctions utilitaires
└── docker-compose.yml       PostgreSQL + API en une commande
```

```
 Téléphone (Expo)  ──HTTP/JSON──▶  API Node.js (Express)  ──SQL──▶  PostgreSQL
   écrans React Native              /api/rooms ...                   buildings, rooms,
   vue 3D Three.js                  /api/rooms/:id/events            room_daily_stats, room_events
```

## Lancer le projet

Prérequis : **Node.js 20 ou plus**, et l'application **Expo Go** sur votre téléphone
(App Store ou Play Store).

### 1. Démarrer l'API

Le plus simple, sans rien installer d'autre : une base PostgreSQL émulée en mémoire
(`pg-mem`), remplie avec les données de démo à chaque démarrage.

```bash
cd backend
npm install
npm run dev:mem
```

L'API répond sur http://localhost:3000. Essayez par exemple
http://localhost:3000/api/rooms dans un navigateur.

Avec un vrai PostgreSQL (Docker) :

```bash
docker compose up        # depuis la racine du projet : lance PostgreSQL et l'API
```

Ou avec un PostgreSQL déjà installé : `DATABASE_URL=postgres://... npm run db:init && npm start`.

### 2. Démarrer l'application mobile

```bash
cd mobile
npm install
cp .env.example .env     # puis mettez l'adresse IP de votre ordinateur dans .env
npx expo start
```

Un **QR code** s'affiche dans le terminal. Scannez-le avec Expo Go (Android) ou avec
l'appareil photo (iPhone) : l'application s'ouvre sur le téléphone, et se recharge
automatiquement à chaque modification du code.

**Important :** sur le téléphone, `localhost` désigne le téléphone lui-même, pas
l'ordinateur. Le téléphone et l'ordinateur doivent être sur le même Wi-Fi, et `.env` doit
contenir l'IP de l'ordinateur, par exemple `EXPO_PUBLIC_API_URL=http://192.168.1.20:3000`
(`ipconfig` sous Windows, `ipconfig getifaddr en0` sous macOS). Sur l'émulateur Android,
utilisez `http://10.0.2.2:3000`.

### 3. Lancer les tests

```bash
cd backend && npm test     # 22 tests : calculs + toutes les routes de l'API
cd mobile && npm test      # 14 tests : composants, écran Salles, utilitaires 3D
cd mobile && npm run typecheck
```

Les tests de l'API utilisent PostgreSQL en mémoire : aucune base n'est nécessaire. Les
mêmes tests tournent automatiquement sur GitHub Actions à chaque push.

## API REST

| Méthode | Route | Description |
|---|---|---|
| GET | `/health` | état de l'API |
| GET | `/api/rooms?type=MEETING&q=everest` | liste des salles, filtres optionnels |
| GET | `/api/rooms/:id` | salle + résumé des indicateurs |
| GET | `/api/rooms/:id/days` | mesures jour par jour (avec « confortable » oui / non) |
| GET | `/api/rooms/:id/events?day=2026-12-08&type=motion` | événements localisés + carte de chaleur |
| GET | `/api/buildings` | bâtiments et nombre de salles |
| POST | `/api/rooms/:id/events` | ajout d'événements envoyés par les capteurs |

Exemple d'envoi d'événements :

```bash
curl -X POST http://localhost:3000/api/rooms/1/events \
  -H "Content-Type: application/json" \
  -d '{"events":[{"day":"2026-12-08","type":"leak","hour":14,"x":15,"y":3,"ok":false}]}'
```

Les entrées sont validées (coordonnées dans le plan, date au format AAAA-MM-JJ, types
connus) : une requête invalide renvoie `400` avec le détail, une salle inconnue renvoie `404`.

## Points techniques intéressants

- **Vue 3D** : le sol, les murs semi-transparents, la porte et les bureaux sont construits avec
  des formes Three.js simples. Chaque événement devient un marqueur coloré ; une alerte
  (fuite, seuil dépassé) est plus haute et plus grosse qu'une simple présence. La carte de
  chaleur de l'occupation est une grille de cases semi-transparentes. La scène tourne seule et
  se manipule au doigt.
- **Conversion de coordonnées** : `src/utils/floor.ts` passe des mètres du plan (origine
  dans un coin) aux unités de la scène 3D (origine au centre). Cette fonction est isolée et
  testée.
- **Indicateurs côté serveur** : énergie par m², taux de jours confortables (CO2 ≤ 1000 ppm,
  température entre 19 et 26 °C) et carte de chaleur sont des fonctions pures
  (`backend/src/stats.js`), testées séparément de la base.
- **Sécurité** : toutes les requêtes SQL sont paramétrées, et chaque entrée est validée
  avec Zod avant d'atteindre la base.
- **Testabilité** : `createApp(pool)` reçoit la connexion en paramètre, ce qui permet de
  brancher une base en mémoire dans les tests et un vrai PostgreSQL en production.

## Pistes d'amélioration

- Authentification et rôles (responsable de site, technicien)
- Graphiques d'évolution et notifications push en cas d'alerte
- Plan 3D de tout un étage, avec plusieurs salles
- Version web avec React et react-three-fiber

## Licence

MIT
