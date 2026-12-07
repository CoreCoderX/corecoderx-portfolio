# CoreCoderX — Sivaprakash J Portfolio

Personal developer portfolio built with **React**, **TypeScript**, **Tailwind CSS**, and **React Bits** components, featuring a strict **Graphite** (`#3f3f46` / `#71717a`) design system with full Light & Dark mode support (default: Light).

## Tech Stack

- **React 19** + **TypeScript** + **Vite**
- **Tailwind CSS v4**
- **React Bits Components**:
  - `AeroShards` — Graphite glass ribbon shader background (`vgpu`)
  - `Lanyard` — Interactive 3D metallic physics badge (`three`)
  - `TechText` — Interactive vector-outline & spring-physics wordmark
- **High-DPI Canvas ID Card Generator** (`qrcode` + HTML5 Canvas) — crisp programmatic Front/Back ID cards (Light & Dark variants) and custom woven strap texture

## Folder Structure

```text
portfolio/
├── public/
│   ├── assets/
│   │   ├── band-logo.png          # Institution emblem for the woven lanyard strap
│   │   ├── logo.png               # CoreCoderX logo
│   │   ├── portrait.png           # Alpha-extracted portrait for crisp ID rendering
│   │   └── qr-avatar.png          # Center emblem inside the Back ID QR code
│   └── favicon.png
├── src/
│   ├── components/
│   │   ├── layout/
│   │   │   └── Navbar.tsx         # Transparent menu (Logo + CoreCoderX, Social links, Theme toggle)
│   │   ├── reactbits/
│   │   │   ├── AeroShards.tsx     # React Bits Aero Shards background
│   │   │   ├── Lanyard.tsx        # React Bits 3D Lanyard component
│   │   │   └── TechText.tsx       # React Bits Tech Text animation
│   │   └── sections/
│   │       └── Hero.tsx           # Responsive Hero section
│   ├── context/
│   │   └── ThemeContext.tsx       # Light/Dark mode state (defaults to Light)
│   ├── data/
│   │   └── profile.ts             # Typed profile details, social links & Graphite palette
│   ├── utils/
│   │   └── idCardGenerator.ts     # High-DPI Front/Back ID & strap texture generator
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## Getting Started

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
npm run preview
```
