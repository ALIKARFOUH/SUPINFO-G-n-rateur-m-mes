# MemeForge — Générateur de Mèmes (Mini-projet SUPINFO B.Eng.3 / M.Eng.1)

Application web full-stack moderne (**Python / FastAPI** + **React / TypeScript / Tailwind CSS**) permettant de créer des mèmes en temps réel, de les télécharger, de les partager sur les réseaux sociaux et de les retrouver ou remixer depuis une galerie persistante.

---

## Fonctionnalités

- **Importation d'images** : glisser-déposer ou sélecteur de fichier (`PNG`, `JPG`, `WebP`, `GIF`, jusqu'à 10 Mo) avec validation côté client et serveur (Pillow, normalisation EXIF), plus **6 modèles prêts à l'emploi**.
- **Édition de texte avancée** : calques de texte multiples, positionnement par glisser-déposer directement sur l'image avec repères d'alignement centré, choix de police (`Anton`, `Oswald`, `Montserrat`, `Comic Neue`, `Inter`), taille, couleur, contour, rotation, alignement, majuscules, ombre portée et **Annuler / Rétablir**.
- **Aperçu en temps réel (60 fps)** : rendu instantané sur HTML5 Canvas avec filtres d'image en direct (luminosité, contraste, saturation, noir & blanc, effet *Deep-Fry*).
- **Téléchargement et partage** : export haute résolution en `PNG`, `JPG` ou `WebP`, copie directe dans le presse-papiers, lien permanent `/meme/:id`, partage natif et partage en un clic vers **X/Twitter**, **WhatsApp**, **Reddit** et **LinkedIn**.
- **Galerie persistante & Remix** : grille responsive utilisant des miniatures WebP générées par Pillow, recherche par titre ou légende, tri (*Plus récents* / *Plus aimés*), compteur de likes, suppression sécurisée et fonction **Remixer** pour ré-éditer un mème existant.
- **Interface bilingue** : bascule instantanée **FR / EN**.

---

## Architecture Technique

```text
SUPINFO-Générateur-mèmes/
├── backend/                  # API REST Python (FastAPI + SQLAlchemy 2.0 + Pillow + SQLite)
│   ├── app/
│   │   ├── main.py           # Entrée FastAPI, CORS, montage fichiers statiques & uploads
│   │   ├── config.py         # Configuration via pydantic-settings
│   │   ├── database.py       # Session SQLAlchemy / SQLite
│   │   ├── models.py         # Modèle ORM Meme
│   │   ├── schemas.py        # Schémas Pydantic v2
│   │   ├── routers/          # Endpoints /api/v1/memes & /api/v1/templates
│   │   └── services/         # Traitement Pillow (validation, miniatures WebP, templates) & stockage
│   ├── tests/                # Tests automatisés pytest + httpx
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/                 # SPA React 19 + TypeScript + Vite + Tailwind CSS v4
│   ├── src/
│   │   ├── components/       # MemeCanvas, EditorControls, ShareModal, MemeCard, Navbar
│   │   ├── pages/            # StudioPage, GalleryPage, MemeDetailPage
│   │   ├── hooks/            # useMemeEditor (calques, filtres, Undo/Redo)
│   │   ├── utils/            # Moteur de rendu HTML5 Canvas haute résolution
│   │   ├── services/         # Client API typé
│   │   └── i18n/             # Traductions FR / EN
│   ├── nginx.conf
│   └── Dockerfile
└── docker-compose.yml
```

---

## Lancer le projet en local

### 1. Backend Python (FastAPI)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

- API disponible sur : `http://127.0.0.1:8000`
- Documentation interactive Swagger : `http://127.0.0.1:8000/docs`

### 2. Frontend React (Vite)

Dans un second terminal :

```powershell
cd frontend
npm install
npm run dev
```

- Application disponible sur : `http://localhost:5173` (proxy automatique vers le backend sur le port `8000`).

---

## Lancer avec Docker

```bash
docker compose up --build
```

- Frontend + proxy Nginx : `http://localhost:3000`
- API FastAPI + Swagger : `http://localhost:8000/docs`

---

## Déploiement sur Vercel

Le projet est configuré pour un déploiement full-stack en un clic sur **Vercel** (`vercel.json` + `api/index.py` + `requirements.txt`) :

1. Ouvrir [vercel.com/new](https://vercel.com/new) et importer le dépôt GitHub `ALIKARFOUH/SUPINFO-G-n-rateur-m-mes`.
2. Conserver la racine du projet (`.`) — Vercel détecte automatiquement `vercel.json` (build React Vite + fonction Python FastAPI sur `/api/*`, `/uploads/*`, `/static/*` et `/docs`).
3. Cliquer sur **Deploy**.

> **Note sur la persistance en serverless :** sur Vercel (`VERCEL=1`), l'application bascule automatiquement sur `/tmp/memeforge` pour SQLite et les fichiers uploadés afin d'éviter toute erreur de système de fichiers en lecture seule. Pour une persistance longue durée en production, définissez la variable d'environnement `MEMEFORGE_DATABASE_URL` vers une base PostgreSQL (ex. Neon / Supabase).

---

## Tests et Vérification

### Tests Backend (`pytest`)

```powershell
cd backend
.\.venv\Scripts\pytest.exe -v
```

### Build & Vérification TypeScript Frontend

```powershell
cd frontend
npm run build
```
