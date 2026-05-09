# MarketLint / Resolve Layer Demo

This is the cleaned, Vercel-ready demo package for **MarketLint / Resolve Layer**.

MarketLint helps builders validate prediction markets before launch. Resolve Layer demonstrates a draft → validation → deployment flow, focused on an Arbitrum testnet-style demo environment.

## What is included

- MarketLint mobile/web demo UI
- Resolve Layer flow
- Checker / validation screens
- Drafts and insights
- Wallet-connect mock flow
- Rain/Arbitrum-oriented demo screens
- Static Expo web export setup for Vercel

## What is not included

- Replit-only config
- API server
- Database packages
- Old prompt/assets folder
- Mockup sandbox

This keeps the repo smaller and easier for the Rain team to test.

## Run locally

```bash
npm install
npm run dev
```

## Build locally

```bash
npm run build
```

The static web output will be generated in:

```bash
dist/
```

## Deploy to Vercel

1. Push this folder to GitHub.
2. Import the repo into Vercel.
3. Vercel should read `vercel.json` automatically.
4. Use these settings if needed:

- Build command: `npm run build`
- Output directory: `dist`
- Install command: `npm install`

## Environment variables

No secrets are required for the demo.

Optional variables:

```bash
EXPO_PUBLIC_DOMAIN=
EXPO_PUBLIC_API_BASE_URL=
```

## Notes for reviewers

This is a demo/prototype build. Some wallet, deployment, and market actions are mocked so the product flow can be tested without requiring mainnet assets.


## Phone-format web demo

This Vercel package keeps the app in a mobile phone frame on desktop browsers so Rain reviewers see the same mobile-first experience as the original Replit demo.

Deploy with:

```bash
npm install
npm run build
```

Vercel settings:
- Build command: `npm run build`
- Output directory: `dist`
- Install command: `npm install`
