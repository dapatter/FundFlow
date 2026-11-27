import PDFDocument from "pdfkit";
import path from "path";
import fs from "fs";
import QRCode from "qrcode";
import type { Response } from "express";

const SLATE_950 = "#020617";
const SLATE_900 = "#0f172a";
const SLATE_800 = "#1e293b";
const SLATE_700 = "#334155";
const EMERALD_400 = "#34d399";
const EMERALD_500 = "#10b981";
const EMERALD_600 = "#059669";
const EMERALD_950 = "#022c22";
const WHITE = "#ffffff";
const GRAY_300 = "#d1d5db";
const GRAY_400 = "#9ca3af";
const GRAY_500 = "#6b7280";
const BLUE_400 = "#60a5fa";
const BLUE_950 = "#172554";
const INDIGO_400 = "#818cf8";
const INDIGO_950 = "#1e1b4b";
const VIOLET_400 = "#a78bfa";
const VIOLET_950 = "#2e1065";
const TEAL_400 = "#2dd4bf";
const TEAL_950 = "#042f2e";
const GREEN_400 = "#4ade80";
const GREEN_950 = "#052e16";
const CYAN_400 = "#22d3ee";
const CYAN_950 = "#083344";
const AMBER_400 = "#fbbf24";
const AMBER_950 = "#451a03";
const ROSE_400 = "#fb7185";
const ROSE_950 = "#4c0519";
const RED_400 = "#f87171";

// Unicode fonts bundled in public/fonts so Vietnamese text renders correctly in dev and production.
function fontPath(file: string): string {
  const bundled = path.resolve(__dirname, "..", "public", "fonts", file);
  return fs.existsSync(bundled) ? bundled : `/usr/share/fonts/truetype/dejavu/${file}`;
}
const DEJAVU = fontPath("DejaVuSans.ttf");
const DEJAVU_BOLD = fontPath("DejaVuSans-Bold.ttf");

const W = 841.89; // A4 landscape width (pt)
const H = 595.28; // A4 landscape height (pt)
const PAD = 50;
const FOOTER_H = 72; // reserved height at bottom for footer
const CONTENT_H = H - FOOTER_H; // usable height above footer

function bg(doc: InstanceType<typeof PDFDocument>, color = SLATE_950) {
  doc.rect(0, 0, W, H).fill(color);
}

function badge(doc: InstanceType<typeof PDFDocument>, text: string, color: string, x: number, y: number) {
  const tw = doc.widthOfString(text, { size: 9 } as any) + 16;
  doc.roundedRect(x, y, tw, 18, 4).fill(color + "22");
  doc.fontSize(9).fillColor(color).text(text, x + 8, y + 4, { lineBreak: false });
}

function sectionLabel(doc: InstanceType<typeof PDFDocument>, text: string, color: string) {
  doc.fontSize(9).fillColor(color)
    .text(text.toUpperCase(), PAD, 60, { characterSpacing: 2, lineBreak: false });
}

function heading(doc: InstanceType<typeof PDFDocument>, line1: string, line2: string, accentColor: string) {
  doc.fontSize(36).fillColor(WHITE).font(DEJAVU_BOLD)
    .text(line1, PAD, 80, { lineBreak: false });
  doc.fontSize(36).fillColor(accentColor).font(DEJAVU_BOLD)
    .text(line2, PAD, 122, { lineBreak: false });
}

function card(doc: InstanceType<typeof PDFDocument>, x: number, y: number, w: number, h: number, borderColor = SLATE_700) {
  doc.roundedRect(x, y, w, h, 8).fill(SLATE_800);
  doc.roundedRect(x, y, w, h, 8).lineWidth(0.5).stroke(borderColor + "55");
}

function statCard(doc: InstanceType<typeof PDFDocument>, x: number, y: number, w: number, val: string, label: string, sub: string, color: string) {
  card(doc, x, y, w, 90);
  doc.fontSize(26).fillColor(color).font(DEJAVU_BOLD).text(val, x + 12, y + 12, { lineBreak: false });
  doc.fontSize(10).fillColor(WHITE).font(DEJAVU_BOLD).text(label, x + 12, y + 46, { lineBreak: false });
  doc.fontSize(8).fillColor(GRAY_300).font(DEJAVU).text(sub, x + 12, y + 62, { width: w - 24, lineBreak: false });
}

function kv(doc: InstanceType<typeof PDFDocument>, x: number, y: number, w: number, key: string, val: string) {
  doc.moveTo(x, y + 16).lineTo(x + w, y + 16).lineWidth(0.4).stroke(SLATE_700);
  doc.fontSize(9).fillColor(GRAY_300).font(DEJAVU).text(key, x, y, { lineBreak: false });
  doc.fontSize(9).fillColor(WHITE).font(DEJAVU_BOLD).text(val, x + w - doc.widthOfString(val, { size: 9 } as any) - 2, y, { lineBreak: false });
}

function barChart(doc: InstanceType<typeof PDFDocument>, x: number, y: number, w: number, h: number) {
  const data = [
    { yr: "Year 1", rev: 497, net: -221, netColor: RED_400 },
    { yr: "Year 2", rev: 657, net: 536, netColor: GREEN_400 },
    { yr: "Year 3", rev: 719, net: 590, netColor: GREEN_400 },
  ];
  const maxVal = 719;
  const scale = (v: number) => (v / maxVal) * h * 0.85;
  const barW = 28;
  const gap = (w - data.length * barW * 2.5) / (data.length + 1);

  doc.moveTo(x, y).lineTo(x, y + h).lineWidth(0.4).stroke(SLATE_700);
  doc.moveTo(x, y + h * 0.7).lineTo(x + w, y + h * 0.7).lineWidth(0.3).dash(3, { space: 3 }).stroke(SLATE_700).undash();

  data.forEach((d, i) => {
    const cx = x + gap + i * (gap + barW * 2.5);
    const revH = scale(d.rev);
    const revY = y + h - revH - h * 0.15;
    doc.roundedRect(cx, revY, barW, revH, 3).fill(EMERALD_500 + "99");

    const netH = Math.abs(scale(d.net));
    const netY = d.net >= 0 ? y + h - netH - h * 0.15 : y + h - h * 0.15;
    doc.roundedRect(cx + barW + 3, netY, barW, netH, 3).fill(d.netColor + "cc");

    doc.fontSize(8).fillColor(GRAY_300).font(DEJAVU).text(d.yr, cx - 2, y + h + 4, { lineBreak: false });
  });

  doc.fontSize(7).fillColor(GRAY_300).text("Revenue", x + w - 60, y + 4, { lineBreak: false });
  doc.rect(x + w - 68, y + 6, 6, 6).fill(EMERALD_500 + "99");
  doc.fontSize(7).fillColor(GRAY_300).text("Net Profit", x + w - 60, y + 14, { lineBreak: false });
  doc.rect(x + w - 68, y + 16, 6, 6).fill(GREEN_400 + "cc");
}

function progressBar(doc: InstanceType<typeof PDFDocument>, x: number, y: number, w: number, pct: string, label: string, color: string) {
  doc.fontSize(8).fillColor(GRAY_300).font(DEJAVU).text(label, x, y, { width: w - 40, lineBreak: false });
  doc.fontSize(8).fillColor(color).font(DEJAVU_BOLD).text(pct, x + w - 30, y, { lineBreak: false });
  doc.roundedRect(x, y + 12, w, 5, 2).fill(SLATE_700);
  doc.roundedRect(x, y + 12, w * (parseInt(pct) / 100), 5, 2).fill(color);
}

// Contact + registration + disclosure footer — drawn on every slide
function footer(doc: InstanceType<typeof PDFDocument>) {
  const fy = CONTENT_H;

  // Solid background strip so images never bleed through footer text
  doc.rect(0, fy, W, FOOTER_H).fill(SLATE_950);

  // Divider line
  doc.moveTo(PAD, fy + 1).lineTo(W - PAD, fy + 1).lineWidth(0.3).stroke(SLATE_700);

  // Line 1 (left): company + address  |  Line 1 (right): email
  // DejaVu Sans used here to correctly render Vietnamese characters in the address
  const addressLine = "VTNAM Sports Management LLC  \u00b7  2nd Floor, 192 X\u00f4 Vi\u1ebft Ngh\u1ec7 T\u0129nh, Ph\u01b0\u1eddng H\u00f2a C\u01b0\u1eddng, Tp. \u0110\u00e0 N\u1eb5ng, Da Nang 55000, Vietnam";
  const emailRight = "contact@spartancapital.com.au";
  doc.fontSize(7.5).fillColor(GRAY_300).font(DEJAVU)
    .text(addressLine, PAD, fy + 8, { lineBreak: false });
  doc.fontSize(7.5).fillColor(EMERALD_400).font(DEJAVU_BOLD)
    .text(emailRight, W - PAD - doc.widthOfString(emailRight, { size: 7.5 } as any), fy + 8, { lineBreak: false });

  // Line 2 (left): phone numbers
  const phoneLine = "+84 077 690 1763 (Zalo)  \u00b7  +84 325 984 688 (Phone)  \u00b7  +61 427 534 959 (WhatsApp)  \u00b7  Sydney: Level 26, 1 Bligh Street, Sydney NSW 2000  \u00b7  +61 (02) 8226 8592";
  doc.fontSize(7.5).fillColor(GRAY_300).font(DEJAVU)
    .text(phoneLine, PAD, fy + 21, { lineBreak: false });

  // Line 3 (left): registration details
  const regLine = "Spartan Capital Management Pty Ltd  AFSL 514394  |  ACN 626 331 217  \u00b7  Enterprise Code: 0402296822  \u00b7  Project Code: 4315333816";
  doc.fontSize(7).fillColor(GRAY_400).font(DEJAVU)
    .text(regLine, PAD, fy + 34, { lineBreak: false });

  // Line 4: disclosure — on its own line to prevent overlap with regLine
  const disc = "Confidential \u00b7 Wholesale/Sophisticated Investors Only \u00b7 Not Financial Advice \u00b7 \u00a9 2026 VTNAM Sports Management LLC";
  doc.fontSize(7).fillColor(GRAY_400).font(DEJAVU)
    .text(disc, PAD, fy + 48, { lineBreak: false });
}

// Full-bleed background image — lighter overlay so images breathe like the web version
function bgImg(
  doc: InstanceType<typeof PDFDocument>,
  imgPath: string,
  opacity = 0.72,
  addOverlay = true
) {
  if (!fs.existsSync(imgPath)) return;
  doc.save();
  doc.opacity(opacity);
  doc.image(imgPath, 0, 0, { width: W, height: H, cover: [W, H] });
  doc.restore();
  if (addOverlay) {
    doc.save();
    doc.opacity(0.38);
    doc.rect(0, 0, W, H).fill(SLATE_950);
    doc.restore();
  }
}

// Per-slide colour tint — mimics web's "via-[colour]-950" gradient
function tint(doc: InstanceType<typeof PDFDocument>, color: string, opacity = 0.55) {
  doc.save();
  doc.opacity(opacity);
  doc.rect(0, 0, W, H).fill(color);
  doc.restore();
}

export async function generateInvestorPDF(res: Response, opts?: { accessUrl?: string; investorName?: string }) {
  // Pre-generate QR code buffer before streaming starts (async step)
  let qrBuf: Buffer | null = null;
  if (opts?.accessUrl) {
    try {
      qrBuf = await QRCode.toBuffer(opts.accessUrl, {
        type: "png",
        width: 200,
        margin: 1,
        color: { dark: "#ffffff", light: "#1e293b" },
      });
    } catch {
      // QR generation failure is non-fatal; the text URL is always visible
    }
  }

  const doc = new PDFDocument({ size: [W, H], margin: 0, info: {
    Title: "VTNAM Sports Management — Investor Deck",
    Author: "Spartan Capital Management",
    Subject: "Padel Tennis · Vietnam · Capital Raise",
  }});

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", 'attachment; filename="VTNAM-Padel-Investor-Deck.pdf"');
  doc.pipe(res);

  // __dirname is set by the esbuild banner to the dist/ directory.
  // In production the process is started from the workspace root so process.cwd()
  // cannot be used to locate assets — use __dirname (dist/) and step up one level.
  const assetRoot = path.resolve(__dirname, "..", "public");
  const imgBase = path.join(assetRoot, "images", "pdf");
  const dragonPath = path.join(assetRoot, "dragon-hero.png");
  const hasDragon = fs.existsSync(dragonPath);

  function ip(name: string) { return path.join(imgBase, name); }

  // ─── SLIDE 1: COVER ──────────────────────────────────────────────────────────
  bg(doc, SLATE_950);

  bgImg(doc, ip("padel-court-action.png"), 0.72, false);
  tint(doc, EMERALD_950, 0.45);

  if (hasDragon) {
    doc.save();
    doc.opacity(0.45);
    doc.image(dragonPath, W * 0.38, -30, { width: W * 0.65, height: H + 60 });
    doc.restore();
  }

  // Dark overlay left side so text stays readable
  doc.save();
  doc.opacity(0.58);
  doc.rect(0, 0, W * 0.65, H).fill(SLATE_950);
  doc.restore();

  // Emerald glow
  doc.save();
  doc.opacity(0.1);
  doc.circle(W * 0.25, H * 0.5, 220).fill(EMERALD_500);
  doc.restore();

  doc.fontSize(10).fillColor(EMERALD_400).font(DEJAVU_BOLD)
    .text("SPARTAN CAPITAL MANAGEMENT", PAD, PAD, { characterSpacing: 3, lineBreak: false });

  doc.fontSize(64).fillColor(WHITE).font(DEJAVU_BOLD)
    .text("VTNAM Sports", PAD, H * 0.24, { lineBreak: false });
  doc.fontSize(32).fillColor(EMERALD_400).font(DEJAVU)
    .text("Padel Tennis · Vietnam", PAD, H * 0.24 + 76, { lineBreak: false });

  const statsY = H * 0.56;
  const sW = 160;
  [
    { val: "$2.5M AUD", label: "Target Raise" },
    { val: "20.41%", label: "3-Year IRR" },
    { val: "6 Courts", label: "Da Nang POC" },
    { val: "$50K min", label: "Entry Point" },
  ].forEach((s, i) => {
    const sx = PAD + i * (sW + 16);
    card(doc, sx, statsY, sW, 72, EMERALD_500);
    doc.fontSize(22).fillColor(EMERALD_400).font(DEJAVU_BOLD)
      .text(s.val, sx + 12, statsY + 12, { lineBreak: false });
    doc.fontSize(10).fillColor(WHITE).font(DEJAVU_BOLD)
      .text(s.label, sx + 12, statsY + 42, { lineBreak: false });
  });

  footer(doc);
  doc.addPage({ size: [W, H], margin: 0 });

  // ─── SLIDE 2: OPPORTUNITY ────────────────────────────────────────────────────
  bg(doc);
  bgImg(doc, ip("padel-players.png"));
  tint(doc, BLUE_950);
  sectionLabel(doc, "The Opportunity", BLUE_400);
  heading(doc, "Padel Is the World's", "Fastest-Growing Sport", BLUE_400);

  const oppCards = [
    { title: "25M+ Players Globally", body: "From 0 to 25 million players in under 15 years. Padel is now established in 90+ countries with no signs of slowing." },
    { title: "€ 3.7B European Market", body: "Europe's padel market is forecast to reach € 3.7B by 2027 — Southeast Asia is at the same inflection point Europe was in 2015." },
    { title: "Vietnam: First-Mover", body: "Zero institutional padel operators in Vietnam today. Demographics perfectly match the padel customer profile." },
    { title: "Low CapEx, High Returns", body: "A 6-court padel facility requires ~$605K CapEx vs $5M+ for a tennis club — with superior utilisation and court-hour yields." },
  ];
  const cW = (W - PAD * 2 - 16) / 2;
  oppCards.forEach((c, i) => {
    const cx = PAD + (i % 2) * (cW + 16);
    const cy = 185 + Math.floor(i / 2) * (118 + 10);
    card(doc, cx, cy, cW, 118);
    doc.fontSize(11).fillColor(WHITE).font(DEJAVU_BOLD).text(c.title, cx + 16, cy + 16, { width: cW - 32, lineBreak: false });
    doc.fontSize(9).fillColor(GRAY_300).font(DEJAVU).text(c.body, cx + 16, cy + 36, { width: cW - 32 });
  });

  footer(doc);
  doc.addPage({ size: [W, H], margin: 0 });

  // ─── SLIDE 3: MARKET ─────────────────────────────────────────────────────────
  bg(doc);
  bgImg(doc, ip("padel-aerial.png"));
  tint(doc, INDIGO_950);
  sectionLabel(doc, "Vietnam Market", INDIGO_400);
  heading(doc, "Why Da Nang,", "Why Now?", INDIGO_400);

  const mktStats = [
    { stat: "100M+", label: "Population", sub: "Median age 30 — sport-active demographic" },
    { stat: "$3,800", label: "GDP/capita", sub: "Growing 6–7% annually since 2015" },
    { stat: "3.5M", label: "Da Nang visitors/yr", sub: "30% international tourists" },
    { stat: "12%", label: "Sports growth", sub: "YoY in urban Vietnam" },
    { stat: "0", label: "Padel competitors", sub: "No institutional operators nationally" },
    { stat: "Top 3", label: "APAC investment", sub: "World Bank Doing Business Index" },
  ];
  const msW = (W - PAD * 2 - 32) / 3;
  mktStats.forEach((s, i) => {
    statCard(doc, PAD + (i % 3) * (msW + 16), 190 + Math.floor(i / 2) * 100, msW, s.stat, s.label, s.sub, INDIGO_400);
  });

  footer(doc);
  doc.addPage({ size: [W, H], margin: 0 });

  // ─── SLIDE 4: BUSINESS MODEL ─────────────────────────────────────────────────
  bg(doc);
  bgImg(doc, ip("padel-court-action.png"));
  tint(doc, VIOLET_950);
  sectionLabel(doc, "Business Model", VIOLET_400);
  heading(doc, "6 Revenue", "Streams", VIOLET_400);

  const streams = [
    { num: "01", title: "Court Hire", desc: "Pay-per-hour bookings — primary revenue driver at $15–25/hr peak" },
    { num: "02", title: "Memberships", desc: "Monthly/annual passes — predictable recurring revenue base" },
    { num: "03", title: "Coaching Programs", desc: "Group & private lessons, academy programs for youth & adults" },
    { num: "04", title: "Tournaments & Events", desc: "Entry fees, sponsorships, corporate day bookings" },
    { num: "05", title: "F&B & Retail", desc: "On-site café, pro-shop equipment & apparel sales" },
    { num: "06", title: "Franchise Licensing", desc: "Phase 2+ — license the brand & playbook to local operators" },
  ];
  const sW2 = (W - PAD * 2 - 16) / 2;
  streams.forEach((s, i) => {
    const sx = PAD + (i % 2) * (sW2 + 16);
    const sy = 185 + Math.floor(i / 2) * (100 + 8);
    card(doc, sx, sy, sW2, 100);
    doc.fontSize(22).fillColor(VIOLET_400 + "66").font(DEJAVU_BOLD).text(s.num, sx + 14, sy + 14, { lineBreak: false });
    doc.fontSize(11).fillColor(WHITE).font(DEJAVU_BOLD).text(s.title, sx + 54, sy + 14, { lineBreak: false });
    doc.fontSize(9).fillColor(GRAY_300).font(DEJAVU).text(s.desc, sx + 54, sy + 34, { width: sW2 - 70 });
  });

  footer(doc);
  doc.addPage({ size: [W, H], margin: 0 });

  // ─── SLIDE 5: DA NANG POC ────────────────────────────────────────────────────
  bg(doc);
  bgImg(doc, ip("padel-venue.png"));
  tint(doc, TEAL_950);
  sectionLabel(doc, "Phase 1 — Proof of Concept", TEAL_400);
  heading(doc, "Da Nang:", "6-Court Facility", TEAL_400);

  const colW = (W - PAD * 2 - 24) / 2;
  card(doc, PAD, 172, colW, 336);
  doc.fontSize(10).fillColor(GRAY_300).font(DEJAVU_BOLD).text("CAPEX BREAKDOWN", PAD + 16, 189, { characterSpacing: 1, lineBreak: false });
  [
    { item: "Court Construction (6 courts)", cost: "$318,200" },
    { item: "Building / Shell", cost: "$120,000" },
    { item: "Fit-out & Equipment", cost: "$85,000" },
    { item: "F&B Setup", cost: "$35,000" },
    { item: "Working Capital & Contingency", cost: "$46,731" },
  ].forEach((r, i) => {
    kv(doc, PAD + 16, 213 + i * 34, colW - 32, r.item, r.cost);
  });
  doc.moveTo(PAD + 16, 387).lineTo(PAD + colW - 16, 387).lineWidth(1).stroke(TEAL_400 + "55");
  doc.fontSize(11).fillColor(WHITE).font(DEJAVU_BOLD).text("Total CapEx", PAD + 16, 397, { lineBreak: false });
  doc.fontSize(20).fillColor(TEAL_400).font(DEJAVU_BOLD)
    .text("$604,931", PAD + colW - doc.widthOfString("$604,931", { size: 20 } as any) - 18, 393, { lineBreak: false });

  const c2x = PAD + colW + 24;
  card(doc, c2x, 172, colW, 336);
  doc.fontSize(10).fillColor(GRAY_300).font(DEJAVU_BOLD).text("SITE SPECS", c2x + 16, 189, { characterSpacing: 1, lineBreak: false });
  [
    { k: "Location", v: "Da Nang, Vietnam" },
    { k: "Courts", v: "6 padel courts (panoramic glass)" },
    { k: "Target Utilisation", v: "60% peak / 40% off-peak" },
    { k: "Operating Hours", v: "6am – 11pm daily" },
    { k: "Capacity", v: "~2,160 court-hours/month" },
    { k: "FX Rate", v: "1 USD = 26,322 VND" },
  ].forEach((r, i) => {
    kv(doc, c2x + 16, 213 + i * 34, colW - 32, r.k, r.v);
  });

  footer(doc);
  doc.addPage({ size: [W, H], margin: 0 });

  // ─── SLIDE 6: FINANCIALS ─────────────────────────────────────────────────────
  bg(doc);
  tint(doc, GREEN_950, 0.80);
  sectionLabel(doc, "Financial Projections", GREEN_400);
  heading(doc, "3-Year", "P&L Summary", GREEN_400);

  barChart(doc, PAD, 185, (W - PAD * 2) * 0.52, 300);

  const ycX = PAD + (W - PAD * 2) * 0.55;
  const ycW = W - ycX - PAD;
  [
    { yr: "Year 1", rev: "$497k", net: "−$221k", note: "CapEx + ramp-up year", netColor: RED_400 },
    { yr: "Year 2", rev: "$657k", net: "$536k", note: "Full utilisation", netColor: GREEN_400 },
    { yr: "Year 3", rev: "$719k", net: "$590k", note: "Optimised operations", netColor: GREEN_400 },
  ].forEach((r, i) => {
    card(doc, ycX, 185 + i * 84, ycW, 74);
    doc.fontSize(10).fillColor(WHITE).font(DEJAVU_BOLD).text(r.yr, ycX + 14, 198 + i * 84, { lineBreak: false });
    doc.fontSize(8).fillColor(GRAY_300).font(DEJAVU).text("Revenue", ycX + 14, 214 + i * 84, { lineBreak: false });
    doc.fontSize(11).fillColor(GREEN_400).font(DEJAVU_BOLD).text(r.rev, ycX + 14, 225 + i * 84, { lineBreak: false });
    doc.fontSize(8).fillColor(GRAY_300).font(DEJAVU).text("Net Profit", ycX + ycW / 2, 214 + i * 84, { lineBreak: false });
    doc.fontSize(11).fillColor(r.netColor).font(DEJAVU_BOLD).text(r.net, ycX + ycW / 2, 225 + i * 84, { lineBreak: false });
    doc.fontSize(7).fillColor(GRAY_300).font(DEJAVU).text(r.note, ycX + 14, 241 + i * 84, { lineBreak: false });
  });

  const irrY = 185 + 3 * 84 + 6;
  doc.roundedRect(ycX, irrY, ycW, 66, 8).fill(EMERALD_950);
  doc.roundedRect(ycX, irrY, ycW, 66, 8).lineWidth(1).stroke(EMERALD_500 + "99");
  doc.fontSize(28).fillColor(EMERALD_400).font(DEJAVU_BOLD).text("20.41%", ycX + 14, irrY + 8, { lineBreak: false });
  doc.fontSize(9).fillColor(GRAY_300).font(DEJAVU).text("3-Year IRR (Da Nang POC)", ycX + 14, irrY + 42, { lineBreak: false });

  footer(doc);
  doc.addPage({ size: [W, H], margin: 0 });

  // ─── SLIDE 7: ROLLOUT ────────────────────────────────────────────────────────
  bg(doc);
  if (hasDragon) {
    doc.save();
    doc.opacity(0.22);
    doc.image(dragonPath, W * 0.30, -40, { width: W * 0.75, height: H + 80 });
    doc.restore();
  }
  tint(doc, CYAN_950, 0.60);
  sectionLabel(doc, "Growth Strategy", CYAN_400);
  heading(doc, "5-Phase", "National Rollout", CYAN_400);

  const rolloutPhases = [
    { title: "Da Nang POC — 6 Courts", timeline: "2025–2026", desc: "Prove the model, establish brand, generate cash flow", active: true },
    { title: "Hoi An Expansion — 4 Courts", timeline: "2026", desc: "Sister site 30km south, leverage Da Nang learnings", active: false },
    { title: "Ho Chi Minh City — 8 Courts", timeline: "2027", desc: "Enter Vietnam's largest market — 10M urban population", active: false },
    { title: "Hanoi — 6 Courts", timeline: "2027–2028", desc: "Capital city, government & corporate membership focus", active: false },
    { title: "Franchise & Regional Licensing", timeline: "2028+", desc: "License brand & operations playbook across ASEAN", active: false },
  ];

  rolloutPhases.forEach((p, i) => {
    const py = 175 + i * 68;
    card(doc, PAD, py, W - PAD * 2, 58);
    doc.circle(PAD + 30, py + 29, 14).fill(p.active ? CYAN_400 : SLATE_700);
    doc.fontSize(9).fillColor(p.active ? SLATE_950 : GRAY_500).font(DEJAVU_BOLD)
      .text(String(i + 1), PAD + 25, py + 22, { lineBreak: false });
    doc.fontSize(11).fillColor(WHITE).font(DEJAVU_BOLD)
      .text(p.title, PAD + 54, py + 10, { lineBreak: false });
    doc.fontSize(8.5).fillColor(CYAN_400).font(DEJAVU)
      .text(p.timeline, PAD + 54, py + 28, { lineBreak: false });
    doc.fontSize(8.5).fillColor(GRAY_300).font(DEJAVU)
      .text(p.desc, PAD + 54 + 72, py + 28, { width: W - PAD * 2 - 144, lineBreak: false });
  });

  footer(doc);
  doc.addPage({ size: [W, H], margin: 0 });

  // ─── SLIDE 8: INVESTMENT TERMS ───────────────────────────────────────────────
  bg(doc);
  bgImg(doc, ip("padel-venue.png"));
  tint(doc, AMBER_950);
  sectionLabel(doc, "Investment Terms", AMBER_400);
  heading(doc, "How to", "Participate", AMBER_400);

  const tColW = (W - PAD * 2 - 24) / 2;
  card(doc, PAD, 172, tColW, 336);
  doc.fontSize(10).fillColor(GRAY_300).font(DEJAVU_BOLD).text("OFFER STRUCTURE", PAD + 16, 189, { characterSpacing: 1, lineBreak: false });
  [
    { k: "Entity", v: "VTNAM Sports Management LLC" },
    { k: "Structure", v: "Equity (ordinary shares)" },
    { k: "Total Raise", v: "$2,500,000 AUD" },
    { k: "Minimum Investment", v: "$50,000 AUD" },
    { k: "Target IRR", v: "20.41% (3-year, Da Nang POC)" },
    { k: "Exit Horizon", v: "3–5 years (trade sale / refinancing)" },
  ].forEach((r, i) => {
    kv(doc, PAD + 16, 213 + i * 38, tColW - 32, r.k, r.v);
  });

  const t2x = PAD + tColW + 24;
  card(doc, t2x, 172, tColW, 336);
  doc.fontSize(10).fillColor(GRAY_300).font(DEJAVU_BOLD).text("USE OF FUNDS", t2x + 16, 189, { characterSpacing: 1, lineBreak: false });
  [
    { item: "Da Nang Site Construction & Fit-out", pct: "36" },
    { item: "Equipment & Courts", pct: "27" },
    { item: "Operations & Working Capital", pct: "18" },
    { item: "Marketing & Launch", pct: "10" },
    { item: "Legal, Licensing & Contingency", pct: "9" },
  ].forEach((r, i) => {
    progressBar(doc, t2x + 16, 215 + i * 40, tColW - 32, r.pct + "%", r.item, AMBER_400);
  });

  doc.roundedRect(t2x + 16, 421, tColW - 32, 62, 6).fill(SLATE_800);
  doc.roundedRect(t2x + 16, 421, tColW - 32, 62, 6).lineWidth(0.5).stroke(AMBER_400 + "66");
  doc.fontSize(10).fillColor(AMBER_400).font(DEJAVU_BOLD).text("Wholesale Investors Only", t2x + 28, 433, { lineBreak: false });
  doc.fontSize(8).fillColor(GRAY_300).font(DEJAVU)
    .text("This offer is available to wholesale / sophisticated investors\nunder the Corporations Act 2001 (Cth).", t2x + 28, 449, { width: tColW - 56 });

  footer(doc);
  doc.addPage({ size: [W, H], margin: 0 });

  // ─── SLIDE 9: TEAM ───────────────────────────────────────────────────────────
  bg(doc);
  tint(doc, ROSE_950, 0.80);
  sectionLabel(doc, "The Team", ROSE_400);
  heading(doc, "People Behind", "the Vision", ROSE_400);

  const teamW = (W - PAD * 2 - 24) / 2;
  [
    { name: "Darren Patterson", role: "Founder & Managing Director", firm: "Spartan Capital Management", bio: "25+ years in capital markets and alternative investments. Extensive Southeast Asia networks. Led multiple cross-border capital raises across APAC.", contact: "contact@spartancapital.com.au" },
    { name: "VTNAM Operations Team", role: "On-Ground Vietnam Team", firm: "VTNAM Sports Management LLC", bio: "Local Vietnamese management with deep connections in Da Nang real estate, hospitality, and sports administration. Navigates licensing and regulatory requirements.", contact: "" },
    { name: "Legal & Compliance", role: "Australian & Vietnamese Counsel", firm: "MDK Law · mdlf.vn", bio: "Vietnamese law firm handling corporate structuring, FDI licensing, and ongoing compliance obligations for the VTNAM entity.", contact: "" },
    { name: "Advisory Board", role: "Sport & Hospitality Advisors", firm: "APAC Region", bio: "Senior advisors from professional padel circuit, Vietnamese tourism sector, and ASEAN private equity community. Introductions available upon request.", contact: "" },
  ].forEach((p, i) => {
    const tx = PAD + (i % 2) * (teamW + 24);
    const ty = 185 + Math.floor(i / 2) * 152;
    card(doc, tx, ty, teamW, 140);
    doc.fontSize(12).fillColor(WHITE).font(DEJAVU_BOLD).text(p.name, tx + 16, ty + 14, { lineBreak: false });
    doc.fontSize(9).fillColor(ROSE_400).font(DEJAVU_BOLD).text(p.role, tx + 16, ty + 32, { lineBreak: false });
    doc.fontSize(8).fillColor(GRAY_300).font(DEJAVU).text(p.firm, tx + 16, ty + 48, { lineBreak: false });
    doc.fontSize(8).fillColor(GRAY_300).font(DEJAVU).text(p.bio, tx + 16, ty + 64, { width: teamW - 32 });
    if (p.contact) doc.fontSize(8).fillColor(GRAY_300).text(p.contact, tx + 16, ty + 118, { lineBreak: false });
  });

  footer(doc);
  doc.addPage({ size: [W, H], margin: 0 });

  // ─── SLIDE 10: CTA ───────────────────────────────────────────────────────────
  bg(doc, SLATE_950);

  bgImg(doc, ip("padel-players.png"), 0.72, false);
  tint(doc, EMERALD_950, 0.45);

  if (hasDragon) {
    doc.save();
    doc.opacity(0.35);
    doc.image(dragonPath, W * 0.3, -40, { width: W * 0.75, height: H + 80 });
    doc.restore();
  }

  doc.save();
  doc.opacity(0.48);
  doc.rect(0, 0, W, H).fill(SLATE_950);
  doc.restore();

  doc.save();
  doc.opacity(0.1);
  doc.circle(W * 0.5, H * 0.5, 220).fill(EMERALD_500);
  doc.restore();

  doc.fontSize(10).fillColor(EMERALD_400).font(DEJAVU_BOLD)
    .text("READY TO INVEST?", PAD + (W - PAD * 2) / 2 - 60, 90, { characterSpacing: 3, lineBreak: false });
  doc.fontSize(56).fillColor(WHITE).font(DEJAVU_BOLD)
    .text("Let's Talk", 0, 116, { width: W, align: "center", lineBreak: false });
  doc.fontSize(14).fillColor(GRAY_300).font(DEJAVU)
    .text("We're accepting expressions of interest from wholesale investors.", 0, 196, { width: W, align: "center", lineBreak: false });
  doc.fontSize(11).fillColor(GRAY_300).font(DEJAVU)
    .text("Minimum $50,000 AUD  \u00b7  Equity Structure  \u00b7  3\u20135 Year Exit Horizon", 0, 218, { width: W, align: "center", lineBreak: false });
  doc.fontSize(10).fillColor(EMERALD_400).font(DEJAVU)
    .text("vtnamsports.spartancapital.com.au", 0, 234, { width: W, align: "center", link: "https://vtnamsports.spartancapital.com.au", underline: true, lineBreak: false });

  const ctaY = opts?.accessUrl ? 262 : 268;
  const ctaGap = 16;
  const ctaCards = [
    { label: "Email", val: "contact@spartancapital.com.au", link: "mailto:contact@spartancapital.com.au", w: 220 },
    { label: "Zalo", val: "+84 077 690 1763", link: "https://zalo.me/840776901763", w: 160 },
    { label: "Phone (Vietnam)", val: "+84 325 984 688", link: "tel:+84325984688", w: 160 },
    { label: "WhatsApp", val: "+61 427 534 959", link: "https://wa.me/61427534959", w: 160 },
  ];
  const ctaTotalW = ctaCards.reduce((sum, c) => sum + c.w, 0) + (ctaCards.length - 1) * ctaGap;
  let sx = (W - ctaTotalW) / 2;
  ctaCards.forEach((s) => {
    const ctaW = s.w;
    card(doc, sx, ctaY, ctaW, 72, EMERALD_500);
    doc.fontSize(8).fillColor(GRAY_300).font(DEJAVU).text(s.label, sx + 16, ctaY + 14, { lineBreak: false });
    let valSize = 11;
    doc.font(DEJAVU_BOLD).fontSize(valSize);
    while (valSize > 8 && doc.widthOfString(s.val) > ctaW - 28) doc.fontSize(--valSize);
    doc.fillColor(WHITE).text(s.val, sx + 16, ctaY + 30, { lineBreak: false });
    doc.link(sx, ctaY, ctaW, 72, s.link);
    sx += ctaW + ctaGap;
  });

  doc.roundedRect((W - 280) / 2, ctaY + 88, 280, 44, 8).fill(EMERALD_600);
  doc.fontSize(12).fillColor(WHITE).font(DEJAVU_BOLD)
    .text("vtnamsports.spartancapital.com.au", (W - 280) / 2 + 12, ctaY + 102, { width: 256, align: "center", lineBreak: false });
  doc.link((W - 280) / 2, ctaY + 88, 280, 44, "https://vtnamsports.spartancapital.com.au");

  if (opts?.accessUrl) {
    const linkY = ctaY + 148;
    const BOX_W = 560;
    const BOX_H = 104;
    const QR_SIZE = 80;
    const boxX = (W - BOX_W) / 2;

    doc.roundedRect(boxX, linkY, BOX_W, BOX_H, 6).fill(SLATE_800);

    // QR code on the right side of the box
    if (qrBuf) {
      doc.image(qrBuf, boxX + BOX_W - QR_SIZE - 12, linkY + (BOX_H - QR_SIZE) / 2, {
        width: QR_SIZE,
        height: QR_SIZE,
      });
    }

    // Text content on the left side
    const textAreaW = BOX_W - QR_SIZE - 36; // left padding 16 + right gap 8 + qr + right margin 12
    doc.fontSize(9).fillColor(EMERALD_400).font(DEJAVU_BOLD)
      .text(
        opts.investorName ? `YOUR PERSONAL ACCESS LINK — ${opts.investorName.toUpperCase()}` : "YOUR PERSONAL ACCESS LINK",
        boxX + 16, linkY + 12,
        { width: textAreaW, characterSpacing: 1, lineBreak: false },
      );
    doc.fontSize(9).fillColor(WHITE).font(DEJAVU)
      .text(opts.accessUrl, boxX + 16, linkY + 30, {
        width: textAreaW,
        link: opts.accessUrl,
        underline: true,
        lineBreak: false,
      });
    doc.fontSize(8).fillColor(GRAY_400).font(DEJAVU)
      .text("This link is unique to you. Do not share it.", boxX + 16, linkY + 50, {
        width: textAreaW,
        lineBreak: false,
      });
    if (qrBuf) {
      doc.fontSize(7).fillColor(GRAY_400).font(DEJAVU)
        .text("Scan to open", boxX + BOX_W - QR_SIZE - 12, linkY + (BOX_H - QR_SIZE) / 2 + QR_SIZE + 3, {
          width: QR_SIZE,
          align: "center",
          lineBreak: false,
        });
    }
  }

  footer(doc);
  doc.addPage({ size: [W, H], margin: 0 });

  // ─── SLIDE 11: DISCLOSURE & REGISTRATION ────────────────────────────────────
  bg(doc, SLATE_950);

  // Subtle background tint
  doc.save();
  doc.opacity(0.04);
  doc.circle(W * 0.85, H * 0.2, 300).fill(EMERALD_500);
  doc.restore();

  // Header
  doc.fontSize(9).fillColor(EMERALD_400).font(DEJAVU_BOLD)
    .text("IMPORTANT NOTICE & LEGAL DISCLOSURE", PAD, 44, { characterSpacing: 2, lineBreak: false });
  doc.moveTo(PAD, 62).lineTo(W - PAD, 62).lineWidth(0.5).stroke(SLATE_700);

  // Two-column layout
  const discColW = (W - PAD * 2 - 24) / 2;

  // LEFT COLUMN — Registration Details
  card(doc, PAD, 72, discColW, 420);

  doc.fontSize(8).fillColor(AMBER_400).font(DEJAVU_BOLD)
    .text("REGISTRATION DETAILS", PAD + 16, 88, { characterSpacing: 1.5, lineBreak: false });

  const regDetails = [
    { k: "Entity Name", v: "VTNAM Sports Management LLC" },
    { k: "Entity Type", v: "One-Member Limited Liability Company" },
    { k: "Enterprise Code", v: "0402296822" },
    { k: "Inv. Registration Certificate", v: "Project Code: 4315333816" },
    { k: "Managed By", v: "Spartan Capital Management Pty Ltd" },
    { k: "AFSL", v: "514394" },
    { k: "ACN", v: "626 331 217" },
  ];
  regDetails.forEach((r, i) => {
    kv(doc, PAD + 16, 112 + i * 34, discColW - 32, r.k, r.v);
  });

  doc.moveTo(PAD + 16, 358).lineTo(PAD + discColW - 16, 358).lineWidth(0.4).stroke(SLATE_700);
  // Contact details — kept identical to the VTNAM website footer
  const cX1 = PAD + 16;
  const cX2 = PAD + 16 + (discColW - 32) / 2 + 8;
  const cColW = (discColW - 32) / 2 - 8;
  doc.fontSize(8).fillColor(GRAY_300).font(DEJAVU_BOLD)
    .text("Vietnam Office", cX1, 368, { lineBreak: false })
    .text("Australia Office", cX2, 368, { lineBreak: false });
  doc.fontSize(7.5).fillColor(GRAY_300).font(DEJAVU)
    .text("VTNAM Sports Management LLC\n2nd Floor, 192 X\u00f4 Vi\u1ebft Ngh\u1ec7 T\u0129nh\nPh\u01b0\u1eddng H\u00f2a C\u01b0\u1eddng, Tp. \u0110\u00e0 N\u1eb5ng\nDa Nang 55000, Vietnam", cX1, 382, { width: cColW });
  doc.fontSize(7.5).fillColor(GRAY_300).font(DEJAVU)
    .text("Spartan Capital Management\nLevel 26, 1 Bligh Street\nSydney NSW 2000, Australia\n+61 (02) 8226 8592", cX2, 382, { width: cColW });
  doc.fontSize(7.5).fillColor(GRAY_300).font(DEJAVU)
    .text("+84 077 690 1763 (Zalo)  \u00b7  +84 325 984 688 (Phone)\n+61 427 534 959 (WhatsApp)  \u00b7  contact@spartancapital.com.au", cX1, 438, { width: discColW - 32 });

  // RIGHT COLUMN — Disclaimer
  const dc2x = PAD + discColW + 24;
  card(doc, dc2x, 72, discColW, 420);

  doc.fontSize(8).fillColor(ROSE_400).font(DEJAVU_BOLD)
    .text("IMPORTANT DISCLAIMER", dc2x + 16, 88, { characterSpacing: 1.5, lineBreak: false });

  const disclaimerText = [
    "This is a regulated investment opportunity. The information contained herein is confidential and intended for wholesale/sophisticated investors only as defined by the Corporations Act 2001 (Cth).",
    "Investment in VTNAM Sports Management LLC involves risk. Past performance is not indicative of future results. This material is for informational purposes only and does not constitute financial advice.",
    "Prospective investors should consult with their financial, legal, and tax advisors before making any investment decision. The projections and financial information contained in this document are forward-looking statements based on assumptions that may not materialise.",
    "This document has been prepared by Spartan Capital Management (AFSL 514394, ACN 626 331 217) and is issued in accordance with Australian financial services laws. Distribution or reproduction of this document without prior written consent is strictly prohibited.",
  ];

  let textY = 112;
  disclaimerText.forEach((para) => {
    doc.fontSize(8).fillColor(GRAY_300).font(DEJAVU)
      .text(para, dc2x + 16, textY, { width: discColW - 32 });
    textY = (doc as any).y + 10;
  });

  // Copyright bar
  doc.roundedRect(dc2x + 16, 442, discColW - 32, 32, 4).fill(SLATE_700);
  doc.fontSize(8).fillColor(GRAY_300).font(DEJAVU_BOLD)
    .text("© 2026 VTNAM Sports Management LLC. All rights reserved.", dc2x + 16, 452, { width: discColW - 32, align: "center", lineBreak: false });

  footer(doc);
  doc.end();
}
