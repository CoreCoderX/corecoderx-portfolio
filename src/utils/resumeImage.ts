import { SKILL_GROUPS } from '../data/about';

/*
 * Renders the resume as a standalone PNG, drawn on a canvas in the same
 * graphite palette and type system as the site. Two passes: the first measures
 * the vertical extent, the second paints into a canvas sized to fit.
 */

const WIDTH = 1240;
const MARGIN = 96;
const INK = '#3f3f46';
const MUTED = '#71717a';
const HAIRLINE = '#e4e4e7';

const DISPLAY = '"Space Grotesk", "Inter", system-ui, sans-serif';
const SANS = '"Inter", system-ui, sans-serif';
const MONO = '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace';

type Ctx = CanvasRenderingContext2D & { letterSpacing?: string };

function setFont(ctx: Ctx, weight: number, size: number, family: string) {
  ctx.font = `${weight} ${size}px ${family}`;
}

function setSpacing(ctx: Ctx, value: string) {
  ctx.letterSpacing = value;
}

function wrapText(ctx: Ctx, text: string, maxWidth: number): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let line = '';

  for (const word of words) {
    const attempt = line ? `${line} ${word}` : word;
    if (ctx.measureText(attempt).width <= maxWidth || !line) {
      line = attempt;
    } else {
      lines.push(line);
      line = word;
    }
  }

  if (line) lines.push(line);
  return lines;
}

function label(ctx: Ctx, text: string, y: number): number {
  setFont(ctx, 500, 14, MONO);
  setSpacing(ctx, '3px');
  ctx.fillStyle = MUTED;
  ctx.fillText(text.toUpperCase(), MARGIN, y + 11);
  return y + 11 + 22;
}

function hairline(ctx: Ctx, y: number): number {
  ctx.strokeStyle = HAIRLINE;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(MARGIN, y);
  ctx.lineTo(WIDTH - MARGIN, y);
  ctx.stroke();
  return y;
}

function draw(ctx: Ctx): number {
  const contentWidth = WIDTH - MARGIN * 2;
  let y = MARGIN;

  /* ---- header ---- */
  setFont(ctx, 700, 58, DISPLAY);
  setSpacing(ctx, '2px');
  ctx.fillStyle = INK;
  ctx.fillText('SIVAPRAKASH J', MARGIN, y + 50);
  y += 50 + 12;

  setFont(ctx, 500, 23, SANS);
  setSpacing(ctx, '0px');
  ctx.fillStyle = MUTED;
  ctx.fillText('Computer Science Undergraduate & Software Developer', MARGIN, y + 18);
  y += 18 + 10;

  setFont(ctx, 500, 17, MONO);
  ctx.fillStyle = MUTED;
  const contact = '+91 63693 14163  ·  sivaprakash.profile@gmail.com  ·  Chennai, Tamil Nadu';
  for (const line of wrapText(ctx, contact, contentWidth)) {
    ctx.fillText(line, MARGIN, y + 13);
    y += 13 + 8;
  }
  y += 12;

  y = hairline(ctx, y + 6) + 34;

  /* ---- education ---- */
  y = label(ctx, 'Education', y);

  setFont(ctx, 600, 22, SANS);
  ctx.fillStyle = INK;
  ctx.fillText('Anand Institute of Higher Technology', MARGIN, y + 17);
  y += 17 + 5;

  setFont(ctx, 500, 17, MONO);
  ctx.fillStyle = MUTED;
  ctx.fillText('B.E. COMPUTER SCIENCE & ENGINEERING  ·  2023 — 2027  ·  CGPA 8.12 / 10.0', MARGIN, y + 13);
  y += 13 + 18;

  setFont(ctx, 600, 22, SANS);
  ctx.fillStyle = INK;
  ctx.fillText('St. Mary’s Matriculation HSS', MARGIN, y + 17);
  y += 17 + 5;

  setFont(ctx, 500, 17, MONO);
  ctx.fillStyle = MUTED;
  ctx.fillText('HIGHER SECONDARY (XII)  ·  2023  ·  76 / 100', MARGIN, y + 13);
  y += 13 + 34;

  /* ---- skills ---- */
  y = label(ctx, 'Technical Skills', y);

  setFont(ctx, 400, 18, SANS);
  ctx.fillStyle = INK;
  const skills = SKILL_GROUPS.map((group) => group.items.join(', ')).join('   ·   ');
  for (const line of wrapText(ctx, skills, contentWidth)) {
    ctx.fillText(line, MARGIN, y + 14);
    y += 14 + 13;
  }
  y += 21;

  /* ---- experience ---- */
  y = label(ctx, 'Experience', y);

  const experience = [
    {
      title: 'Java Full-Stack Developer Intern — Dvein Innovation Pvt. Ltd.',
      meta: 'JUNE 2026 — JULY 2026',
      detail: 'Core banking modules (Auth, Accounts, Transactions) with Spring Boot, JPA and PostgreSQL.',
    },
    {
      title: 'Web Development Intern — MotionCut',
      meta: 'JANUARY 2025 — MARCH 2025',
      detail: 'Responsive e-commerce SPA with live search, cart and checkout; modular REST APIs.',
    },
  ];

  for (const entry of experience) {
    setFont(ctx, 600, 21, SANS);
    ctx.fillStyle = INK;
    ctx.fillText(entry.title, MARGIN, y + 16);
    y += 16 + 4;

    setFont(ctx, 500, 15, MONO);
    ctx.fillStyle = MUTED;
    ctx.fillText(entry.meta, MARGIN, y + 12);
    y += 12 + 6;

    setFont(ctx, 400, 17, SANS);
    ctx.fillStyle = INK;
    for (const line of wrapText(ctx, entry.detail, contentWidth)) {
      ctx.fillText(line, MARGIN, y + 13);
      y += 13 + 8;
    }
    y += 20;
  }

  /* ---- projects ---- */
  y = label(ctx, 'Featured Projects', y);

  const projects = [
    'Keymontr — Secret Leak Detection · VS Code Extension (TypeScript, Node.js, Gitleaks, AST)',
    'ZenXChat — Cross-Platform AI Workspace (Next.js 16, React 19, TypeScript, Capacitor)',
    'CrashPulse — Accident Detection & Emergency Response (Python, YOLO11, FastAPI, Kotlin)',
  ];

  setFont(ctx, 400, 18, SANS);
  ctx.fillStyle = INK;
  for (const project of projects) {
    for (const line of wrapText(ctx, project, contentWidth)) {
      ctx.fillText(line, MARGIN, y + 14);
      y += 14 + 12;
    }
  }
  y += 22;

  /* ---- footer ---- */
  y = hairline(ctx, y) + 22;

  setFont(ctx, 500, 15, MONO);
  ctx.fillStyle = MUTED;
  const links = 'github.com/CoreCoderX  ·  linkedin.com/in/sivaprakash-dev  ·  corecoderx.github.io/portfolio';
  for (const line of wrapText(ctx, links, contentWidth)) {
    ctx.fillText(line, MARGIN, y + 12);
    y += 12 + 7;
  }

  return y + MARGIN * 0.7;
}

/** Render the resume card to a PNG blob, or null when canvas is unavailable. */
export async function renderResumeImage(): Promise<Blob | null> {
  try {
    await Promise.all([
      document.fonts.load('700 58px "Space Grotesk"'),
      document.fonts.load('600 22px "Inter"'),
      document.fonts.load('500 17px "JetBrains Mono"'),
    ]);
    await document.fonts.ready;
  } catch {
    /* fall back to the platform fonts */
  }

  const scratch = document.createElement('canvas');
  scratch.width = WIDTH;
  const scratchCtx = scratch.getContext('2d') as Ctx | null;
  if (!scratchCtx) return null;

  const height = Math.ceil(draw(scratchCtx));

  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = height;
  const ctx = canvas.getContext('2d') as Ctx | null;
  if (!ctx) return null;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, WIDTH, height);
  draw(ctx);

  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), 'image/png'));
}
