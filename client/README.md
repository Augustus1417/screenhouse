# Screenhouse Cinemas

A React and Vite cinema booking app.

## Local development

```sh
npm install
npm run dev
```

Run the production build and lint checks with:

```sh
npm run build
npm run lint
```

## EmailJS configuration

The booking confirmation email uses EmailJS when all three variables are configured. Copy `.env.example` to `.env` for local development and provide:

- `VITE_EMAILJS_SERVICE_ID`
- `VITE_EMAILJS_TEMPLATE_ID`
- `VITE_EMAILJS_PUBLIC_KEY`

Without these values, bookings still complete and the app shows a simulated email preview.

## Deploy to Vercel

Import the repository into Vercel. If the repository root is the parent folder containing `client`, set **Root Directory** to `client`; otherwise, use the app root. Vercel can use the existing Vite settings:

- Build command: `npm run build`
- Output directory: `dist`
- Install command: `npm install`

Add the EmailJS variables in the Vercel project's environment variable settings for each environment where email sending should be enabled. Redeploy after changing them.
