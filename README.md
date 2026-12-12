# The Lost Manuscript (Vercel Web Build)

Ready-to-deploy HTML5 Canvas port of **The Lost Manuscript** (all 5 chapters + Lever Control Room side room, 9 animated cutscenes, raycast flashlight lighting, stealth/chase ghost AI, and MP3 soundtrack).

## Deploy to Vercel

No build step or `npm install` is required — this folder is a self-contained static site.

- **Vercel Dashboard (GitHub):** Import the repository and set **Root Directory** to `GAME/web`, Framework Preset: **Other**, Build Command: *(leave empty)*, Output Directory: `.`
- **Vercel CLI:**
  ```bash
  cd GAME/web
  npx vercel --prod
  ```

## Local Preview

Serve `GAME/web` with any static server (ES modules require HTTP rather than `file://`):

```bash
cd GAME/web
python -m http.server 8000
```

Then open `http://localhost:8000`.
