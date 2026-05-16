# AdFusion AI SaaS — Influencer Product Ad Generator

A complete SaaS-style Python + React application for creating a **single promotional image** from:

- Image 1: Person / influencer / model
- Image 2: Product photo
- Output: A branded ad creative for Instagram, LinkedIn, YouTube thumbnail, product launch poster, or brand ambassador campaign.

This project is designed as a strong MVP that you can run in VS Code, customise, and later deploy as a paid SaaS.

## What is included

### Frontend

- React + Vite
- Tailwind CSS
- Modern upload UI inspired by your reference components
- Person image + product image uploader
- Consent banner for ethical use
- Style selector
- Brand/headline/CTA inputs
- Credits display
- Auth screens
- Generation history dashboard
- Pricing screen

### Backend

- Python FastAPI
- SQLite database using SQLAlchemy
- JWT authentication
- User registration/login
- Credit-based usage system
- Image upload validation
- Image generation endpoint
- Prompt builder
- PIL-based ad compositor that works without an AI key
- Optional Hugging Face FLUX background generation
- Stripe-ready checkout placeholder
- Static serving for generated result images

## Important security note

Do **not** hardcode Hugging Face, Stripe, or any other API token in the source code. The token you pasted in the chat should be rotated/revoked and replaced with a new token in `.env` only.

## Quick start in VS Code

Open the project folder in VS Code and use two terminals.

### 1. Backend

```bash
cd backend
python -m venv .venv
```

Windows PowerShell:

```bash
.venv\Scripts\Activate.ps1
```

macOS/Linux:

```bash
source .venv/bin/activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Create your backend environment file:

```bash
cp .env.example .env
```

Run backend:

```bash
uvicorn app.main:app --reload --port 8000
```

Backend will run at:

```text
http://localhost:8000
```

API docs:

```text
http://localhost:8000/docs
```

### 2. Frontend

Open a second terminal:

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Frontend will run at:

```text
http://localhost:5173
```

## Demo flow

1. Register a user.
2. Upload a person image.
3. Upload a product image.
4. Select output style.
5. Add brand name, headline, CTA.
6. Tick the consent checkbox.
7. Generate the ad creative.
8. Download the result image.

## Hugging Face mode

The app works without Hugging Face by creating a professional composited ad poster using PIL.

To enable AI-generated background scenes, add this to `backend/.env`:

```env
HF_TOKEN=hf_your_new_token_here
HF_MODEL_ID=black-forest-labs/FLUX.1-schnell
HF_PROVIDER=hf-inference
ENABLE_HF_BACKGROUND=true
```

Then select **AI background** in the UI.

Important: normal text-to-image models do not preserve the exact uploaded person/product identity by themselves. This MVP uses HF to create a scene/background, then composites the original person/product images into the final ad layout so the output remains useful and controlled.

## Stripe setup

The billing routes are included as SaaS-ready placeholders. Add your Stripe keys to `backend/.env`:

```env
STRIPE_SECRET_KEY=sk_live_or_test_key
STRIPE_PRICE_STARTER=price_xxx
STRIPE_PRICE_PRO=price_xxx
FRONTEND_URL=http://localhost:5173
```

Without Stripe keys, the pricing button returns a mock response so local development does not break.

## Production suggestions

For a real SaaS launch:

- Use PostgreSQL instead of SQLite.
- Store uploads/results in S3 or Cloudflare R2.
- Put image generation jobs in a queue such as Celery/RQ.
- Add email verification.
- Add admin dashboard.
- Add proper Stripe webhook credit top-up logic.
- Add content moderation.
- Add watermark only on free plan.
- Add batch generation for agencies.

## Project structure

```text
adfusion-ai-saas/
  backend/
    app/
      main.py
      config.py
      database.py
      models.py
      schemas.py
      security.py
      services.py
      routes/
        auth.py
        generation.py
        billing.py
    requirements.txt
    .env.example
  frontend/
    src/
      App.jsx
      pages/ImageCombiner.jsx
      components/
      lib/api.js
    package.json
    .env.example
```
