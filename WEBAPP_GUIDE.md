# Premium Decentralized Carbon Credit Marketplace — Complete Guide

This guide explains how to run and use the full-stack Web3 app built around your deployed `CarbonCredit` smart contract on Sepolia.

---

## 1) What is included

### Blockchain layer (already in project)
- Smart contracts:
   - `contracts/CarbonCredit.sol`
   - `contracts/CarbonCreditMarketplace.sol`
- Network: Ethereum Sepolia
- Key functions used by app:
  - `registerActivity`
  - `verifyActivity`
   - `approve`
   - `transferFrom`
  - `transferCredits`
  - `retireCredits`
   - `createListing`
   - `buyCredits`
   - `cancelListing`

### Frontend (premium UI)
Location: `frontend/`

Tech stack:
- React + Vite + TypeScript
- Tailwind CSS (v4)
- shadcn-style component architecture (`components/ui`)
- Framer Motion animations
- ethers.js for blockchain interactions

Features:
- Landing page (Tokenizing Sustainability)
- Wallet integration (MetaMask)
- Farmer dashboard
- Admin verification panel
- Marketplace
- Company dashboard
- Impact dashboard

### Backend AI service
Location: `backend/`

Tech stack:
- Node.js + Express + TypeScript
- HuggingFace inference client
- Fallback keyword-based scoring logic

Endpoint:
- `POST /api/analyze`

---

## 2) Project structure

```text
carbon-credit/
├─ contracts/
├─ scripts/
├─ frontend/
│  ├─ src/
│  │  ├─ components/
│  │  ├─ hooks/
│  │  ├─ lib/
│  │  └─ pages/
│  └─ .env.example
├─ backend/
│  ├─ src/
│  └─ .env.example
├─ hardhat.config.ts
├─ .env.example
└─ WEBAPP_GUIDE.md
```

---

## 3) Environment variables

### Root `.env` (Hardhat + backend token)

Required:
- `SEPOLIA_RPC_URL`
- `PRIVATE_KEY`
- `HF_TOKEN`

Optional:
- `BACKEND_PORT` (default `8787`)
- `CARBON_CREDIT_ADDRESS` (used by marketplace deployment script)

### Frontend env (`frontend/.env`)
Copy `frontend/.env.example` and set:
- `VITE_CONTRACT_ADDRESS` (default prefilled with your deployed Sepolia address)
- `VITE_MARKETPLACE_ADDRESS` (deployed `CarbonCreditMarketplace` address)
- `VITE_SEPOLIA_RPC_URL`
- `VITE_DEPLOY_BLOCK` (optional optimization)
- `VITE_MARKETPLACE_DEPLOY_BLOCK` (optional optimization)

### Backend env (`backend/.env`)
Copy `backend/.env.example` and set:
- `HF_TOKEN`
- `BACKEND_PORT`

> Note: backend also attempts to load root `.env`, so a separate `backend/.env` is optional.

---

## 4) Install dependencies

Run from project root (`CMD`):

```cmd
npm install
npm --prefix frontend install
npm --prefix backend install
```

---

## 5) Run the app (local development)

Open two terminals.

### Terminal A — Backend API

```cmd
cd backend
npm run dev
```

Backend runs on:
- `http://localhost:8787`

### Terminal B — Frontend

```cmd
cd frontend
npm run dev
```

Frontend runs on:
- `http://localhost:5173`

The frontend proxies `/api/*` requests to backend via Vite proxy.

---

## 6) Build checks

### Frontend build

```cmd
npm --prefix frontend run build
```

### Backend build

```cmd
npm --prefix backend run build
```

### Hardhat compile

```cmd
npx hardhat compile
```

---

## 7) Full demo flow (end-to-end)

1. Open the app and connect MetaMask on Sepolia.
2. Go to **Farmer** tab:
   - Enter activity description
   - Upload image
   - Click **Analyze with AI**
3. Click **Register on Blockchain** to call `registerActivity`.
4. Go to **Admin** tab (owner wallet):
   - Approve pending item
   - Mint credits via `verifyActivity(activityId, credits)`
5. Go to **Marketplace** with farmer wallet:
   - Enter listing amount and ETH price per credit
   - Click **List Credits for Sale** (`approve` + `createListing`)
6. Switch MetaMask to factory/company wallet and return to **Marketplace**:
   - Choose listing
   - Enter buy amount
   - Click **Buy with ETH** (`buyCredits`)
7. Go to **Company**:
   - View owned credits
   - Retire credits via `retireCredits`
8. Go to **Impact**:
   - Observe issued/retired totals
   - View recent on-chain transactions

All transaction links are exposed to Sepolia Etherscan directly from UI.

---

## 8) API contract — `/api/analyze`

### Request

```json
{
  "description": "Planted 10 trees near irrigation canal",
  "imageBase64": "data:image/png;base64,..."
}
```

### Response

```json
{
  "caption": "a person planting saplings in a field",
  "suggestedCredits": 120,
  "confidence": 0.78,
  "isValid": true
}
```

Behavior:
- If HuggingFace is available and image inference succeeds, caption uses model output.
- If AI call fails, app falls back to keyword-based scoring.

---

## 9) Marketplace V2 role flow (farmer → factory)

### Farmer actions
1. Register and verify activity.
2. List credits in marketplace (set amount + price in ETH).
3. Receive ETH when factory buys listing.

### Factory actions
1. Open marketplace and buy listed credits with ETH.
2. Credits move on-chain from escrow to factory wallet.
3. Retire credits from company tab to record offset.

---

## 10) UX/design notes

Implemented visual direction:
- Premium SaaS dark aesthetic
- Glassmorphism cards and subtle neon accents
- Smooth Framer Motion transitions
- Minimal clutter, role-based tabs, transaction-first UX

---

## 11) Security & production recommendations

1. Rotate exposed keys immediately if ever shared.
2. Move private keys to secure signing service for production.
3. Add role-based auth for admin panel (off-chain auth + on-chain owner checks).
4. Add server-side rate limits and request validation hardening.
5. Add transaction indexer (The Graph/subgraph) for scalable analytics.
6. Add automated tests for frontend hooks + backend endpoint.

---

## 12) Handy root scripts

From root:

```cmd
npm run hardhat:compile
npm run hardhat:deploy:sepolia
npm run hardhat:deploy:marketplace:sepolia
npm run hardhat:interact:sepolia
npm run frontend:dev
npm run backend:dev
npm run frontend:build
npm run backend:build
```

---

## 13) Available skills

- `design-md` — Analyze Stitch projects and generate semantic design systems in `DESIGN.md`.
- `enhance-prompt` — Turn vague UI ideas into clearer, Stitch-optimized prompts.
- `find-skills` — Help discover/install the right skill for a task.
- `react:components` — Convert Stitch designs into modular Vite + React components.
- `remotion` — Generate walkthrough videos from Stitch projects with transitions/overlays.
- `shadcn-ui` — Guidance for installing/customizing shadcn/ui.
- `stitch-design` — Unified Stitch workflow (prompt enhancement + design system + screen generation/editing).
- `stitch-loop` — Iterative autonomous website-building loop using Stitch.
- `agent-customization` — Create/fix agent instruction files (`.instructions.md`, `SKILL.md`, etc.).
- `summarize-github-issue-pr-notification` — Summarize GitHub issues/PRs/notifications.
- `suggest-fix-issue` — Suggest fixes based on issue details.
- `form-github-search-query` — Build effective GitHub issue/PR search queries.
- `show-github-search-result` — Present GitHub search results in readable markdown tables.
- `address-pr-comments` — Apply and resolve PR review feedback/comments.

---

## 14) Demo pitch (ready to use)

> “This platform demonstrates the complete carbon credit lifecycle on-chain: generation, verification, listing, purchase with ETH, and retirement. AI accelerates verification decisions, while blockchain guarantees transparent, auditable impact tracking.”
