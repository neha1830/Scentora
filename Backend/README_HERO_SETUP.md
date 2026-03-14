# Hero Video Setup

## 1. Add hero data to database

From the Scentora project root:

```bash
# Set your S3 video URL (replace with your actual URL)
export HERO_VIDEO_URL="https://scentora-media-dev.s3.ap-south-1.amazonaws.com/home/hero-video.mp4"

cd Backend
source ../venv/bin/activate
python scripts/seed_hero.py
```

Or edit `scripts/seed_hero.py` and set `HERO_VIDEO_URL` directly, then run:

```bash
python scripts/seed_hero.py
```

## 2. Start backend

```bash
cd Backend
source ../venv/bin/activate
FLASK_APP=run:app flask run
```

## 3. Start frontend

```bash
cd Frontend
npm run dev
```

The hero section will fetch title, subtitle, and video URL from the API.
