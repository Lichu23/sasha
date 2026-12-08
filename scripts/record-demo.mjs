import puppeteer from "puppeteer-core";
import ffmpegPath from "ffmpeg-static";
import { mkdirSync, rmSync } from "node:fs";
import { execFileSync, spawn } from "node:child_process";
import { once } from "node:events";
import { join } from "node:path";
import { installClock } from "./lib/virtual-clock.mjs";

// Records a shop's demo video: ALWAYS frame by frame at 30 fps (see README, "Demo videos").
// Everything happens on one phone in a frame (shop colors): the customer's order, then a slide to the
// shop's panel showing the same order.
//
// The page runs on a virtual clock: timers, requestAnimationFrame, Date, performance.now, CSS/WAAPI
// animations and smooth scrolls only move when we advance it, one frame at a time, and every frame is a
// screenshot. Every frame of the output is distinct, no matter how slow or busy the machine is. (A live
// screencast only reaches 16-22 real fps; don't use one.)
//
// Usage: SHOP=<slug> npm run dev -- -p 3100      (in another terminal, with `node scripts/select-shop.mjs` done)
//        npm run record-demo -- demo/<slug>-app.mp4 [branch label]
// Writes <out>.mp4 and <out>-email.mp4 (same frames, smaller).
// Env:   NOTES="..."  order comment (make it match what gets ordered)    TEST=1  only the home scroll + the take-away notice
//        DPR=1.25     capture scale (the phone screen is 444x960 in the final frame)
//        FPS=30       30 is the rule; only raise it on explicit request
//        CLOCK=19:10  start at this time today (Argentina), later than now, for a shop that only opens in the evening
//        FLAVORS="A|B"  flavours picked for the ice cream (shops with a flavour picker)
//        BASE=http://localhost:3100    CHROME=<path to chrome.exe>
const OUT = process.argv[2];
const BRANCH = process.argv[3];
const TEST = Boolean(process.env.TEST);
const DPR = Number(process.env.DPR || 1.25);
const FPS = Number(process.env.FPS || 30);
const STEP = 1000 / FPS;
const BASE = process.env.BASE || "http://localhost:3100";
const CHROME = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const WORK = OUT.replace(/\.mp4$/, ".work");
rmSync(WORK, { recursive: true, force: true }); mkdirSync(WORK, { recursive: true });
const started = Date.now();

// ---------- The virtual clock, installed in every document before its own scripts (scripts/lib/virtual-clock.mjs) ----------

// A touch marker that reads on any background (runs on the virtual clock): a disc in the brand color with a white
// ring and a dark outline (so it shows on pink, white and photos alike) lands on the button, presses down at the
// moment of the tap and sends out a ripple, then fades. `tap()` holds ~520 ms so the viewer sees it before the click.
const marker = () => {
  window.__tap = (x, y) => {
    const css = getComputedStyle(document.documentElement);
    const brand = css.getPropertyValue("--brand").trim() || "#333";
    const ink = css.getPropertyValue("--ink").trim() || "#222";
    const make = (size, style) => {
      const d = document.createElement("div");
      Object.assign(d.style, {
        position: "fixed", left: `${x - size / 2}px`, top: `${y - size / 2}px`, width: `${size}px`, height: `${size}px`,
        borderRadius: "50%", zIndex: 2147483647, pointerEvents: "none", ...style,
      });
      document.body.appendChild(d);
      return d;
    };
    const dot = make(62, {
      background: `color-mix(in srgb, ${brand} 72%, transparent)`, border: "4px solid #fff",
      boxShadow: `0 0 0 2px ${ink}, 0 8px 22px rgba(0,0,0,.35)`,
      transform: "scale(1.8)", opacity: "0", transition: "transform .3s cubic-bezier(.2,.8,.2,1), opacity .2s ease-out",
    });
    const ripple = make(62, {
      border: `4px solid ${brand}`, boxShadow: "0 0 0 2px #fff", transform: "scale(.8)", opacity: "0",
      transition: "transform .75s ease-out, opacity .75s ease-out",
    });
    requestAnimationFrame(() => { dot.style.transform = "scale(1)"; dot.style.opacity = "1"; });
    setTimeout(() => { // the press
      dot.style.transform = "scale(.8)";
      ripple.style.opacity = "1";
      requestAnimationFrame(() => { ripple.style.transform = "scale(2.8)"; ripple.style.opacity = "0"; });
    }, 430);
    setTimeout(() => { dot.style.opacity = "0"; }, 1000);
    setTimeout(() => { dot.remove(); ripple.remove(); }, 1400);
  };
};

// ---------- Frame pump ----------
const browser = await puppeteer.launch({
  executablePath: CHROME, headless: true, defaultViewport: null,
  // --disable-gpu: with the GPU process, headless Chrome took ~1.1 s per screenshot on this PC; without it, ~40 ms.
  args: [`--force-device-scale-factor=${DPR}`, "--window-size=390,844", "--disable-renderer-backgrounding", "--disable-background-timer-throttling", "--disable-gpu"],
});
const page = (await browser.pages())[0] ?? (await browser.newPage());
await page.setUserAgent("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148");
const cdp = await page.createCDPSession();
await cdp.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: DPR, mobile: true });
await cdp.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
let clockOffset = 0;
if (process.env.CLOCK) {
  const [hh, mm] = process.env.CLOCK.split(":").map(Number);
  const ar = new Date(Date.now() - 3 * 3600_000);
  clockOffset = Date.UTC(ar.getUTCFullYear(), ar.getUTCMonth(), ar.getUTCDate(), hh + 3, mm) - Date.now();
  // The server checks the chosen time against its own clock, so the video can't start in the past.
  if (clockOffset < 0) throw new Error("CLOCK is already past today: " + process.env.CLOCK);
}
await page.evaluateOnNewDocument(installClock, clockOffset);
await page.evaluateOnNewDocument(marker);
// Hide the Next.js dev badge ("Insight") so it never shows in the video.
await page.evaluateOnNewDocument(() => {
  const hide = () => { const s = document.createElement("style"); s.textContent = "nextjs-portal{display:none!important}"; document.documentElement.append(s); };
  if (document.documentElement) hide(); else document.addEventListener("DOMContentLoaded", hide, { once: true });
});

let rec = null;
function startRecorder(name) {
  const file = join(WORK, `${name}.mp4`);
  const ff = spawn(ffmpegPath, ["-y", "-v", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", String(FPS), "-i", "-",
    "-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2", "-c:v", "libx264", "-preset", "veryfast", "-crf", "10", "-pix_fmt", "yuv420p", file],
  { stdio: ["pipe", "inherit", "inherit"] });
  rec = { ff, file, frames: 0 };
}
async function stopRecorder() {
  const { ff, file, frames } = rec; rec = null;
  ff.stdin.end(); await once(ff, "close");
  console.log(`  ${file.split(/[\\/]/).pop()}: ${frames} frames (${(frames / FPS).toFixed(1)} s)`);
  return file;
}
async function tick(scrollTop) {
  try { await page.evaluate((ms, y) => window.__vt?.advance(ms, y ?? undefined), STEP, scrollTop ?? null); }
  catch { await new Promise((r) => setTimeout(r, 30)); } // mid-navigation: the new document gets its own clock
  if (!rec) return;
  const { data } = await cdp.send("Page.captureScreenshot", { format: "jpeg", quality: 90, optimizeForSpeed: true });
  const buf = Buffer.from(data, "base64");
  if (!rec.ff.stdin.write(buf)) await once(rec.ff.stdin, "drain");
  rec.frames++;
}
const hold = async (ms) => { for (let i = Math.round(ms / STEP); i > 0; i--) await tick(); };
/** Advance frame by frame until `pred` (in the page) is true. */
async function until(pred, args = [], maxMs = 15000) {
  for (let i = 0; i < maxMs / STEP; i++) {
    try { const ok = await page.evaluate(pred, ...args); if (ok) return ok; } catch {}
    await tick();
  }
  throw new Error(`timed out waiting at ${page.url()}: ${pred}`);
}
async function untilNode(check, maxMs = 15000) {
  for (let i = 0; i < maxMs / STEP; i++) { if (check()) return; await tick(); }
  throw new Error(`timed out (node condition) at ${page.url()}`);
}
async function find(selector, text, maxMs = 15000) {
  await until((s, t) => [...document.querySelectorAll(s)].some((e) => e.offsetParent !== null && (!t || e.textContent.trim().includes(t))), [selector, text], maxMs);
  return page.evaluateHandle((s, t) => [...document.querySelectorAll(s)].find((e) => e.offsetParent !== null && (!t || e.textContent.trim().includes(t))), selector, text);
}

// Moves a scroll target so no heading (with its eyebrow line) or card ends up half under the
// sticky bars or half off the bottom edge. Layout positions, so reveal transforms don't skew it.
const snap = (to) => page.evaluate((to) => {
  const max = document.documentElement.scrollHeight - innerHeight;
  to = Math.max(0, Math.min(max, to));
  const stuck = (y) => Math.max(0, ...[...document.querySelectorAll("body *")].map((el) => {
    const cs = getComputedStyle(el);
    if (cs.position !== "sticky" && cs.position !== "fixed") return 0;
    if (el.closest("[role=dialog]") || el.offsetHeight === 0 || el.offsetHeight > 220) return 0;
    const r = el.getBoundingClientRect();
    const top = parseFloat(cs.top);
    if (Number.isNaN(top) || r.top > innerHeight / 2) return 0;
    if (cs.position === "fixed") return r.bottom;
    const saved = el.style.position; el.style.position = "static";
    const natural = el.getBoundingClientRect().top + scrollY - y;
    el.style.position = saved;
    return Math.max(natural, top) + r.height + 4;
  }));
  const pinned = (el) => { for (let e = el; e && e !== document.body; e = e.parentElement) { const p = getComputedStyle(e).position; if (p === "sticky" || p === "fixed") return true; } return false; };
  const blocks = [...document.querySelectorAll("main h1, main h2, main h3, main [role=heading], main article, main li, main section > div, main [class*=rounded]")]
    .filter((el) => el.offsetParent && !el.closest("[role=dialog]") && el.offsetHeight > 0 && el.offsetHeight < innerHeight * 0.8 && !pinned(el) &&
      (!/rounded/.test(el.className) || el.offsetWidth > innerWidth * 0.6));
  const docTop = (e) => { let y = 0; for (; e; e = e.offsetParent) y += e.offsetTop; return y; };
  for (let pass = 0; pass < 8; pass++) {
    const edge = stuck(to);
    let moved = false;
    for (const el of blocks) {
      const prev = el.previousElementSibling;
      const heading = /^H\d$/.test(el.tagName) || el.getAttribute("role") === "heading";
      const first = /^H\d$/.test(el.tagName) && prev && /^(P|SPAN)$/.test(prev.tagName) && prev.offsetHeight < 32 ? prev : el;
      const top = docTop(first) - to, bottom = docTop(el) + el.offsetHeight - to;
      if (top < edge && bottom > edge) {
        const up = edge + 12 - top, down = bottom - edge + 8;
        to += up <= down || heading ? -up : down; moved = true; break;
      }
      if (heading && top < innerHeight && bottom > innerHeight - 24) { to += bottom - innerHeight + 40; moved = true; break; }
    }
    to = Math.max(0, Math.min(max, to));
    if (!moved) break;
  }
  return to;
}, to);

/** Eased page scroll, one position per frame. */
async function glide(to, ms = 1600) {
  if (to > 0) to = await snap(to);
  const from = await page.evaluate(() => scrollY);
  const n = Math.max(1, Math.round(ms / STEP));
  for (let i = 1; i <= n; i++) {
    const t = i / n, e = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
    await tick(from + (to - from) * e);
  }
}
const offsetOf = (sel, gap = 80) => page.evaluate((s, g) => document.querySelector(s).getBoundingClientRect().top + scrollY - g, sel, gap);
async function tap(target, js = false) {
  const el = typeof target === "string" ? await find(target) : target;
  if (!el?.asElement?.()) throw new Error(`tap target missing at ${page.url()}`);
  await el.evaluate((e) => e.scrollIntoView({ block: "nearest", behavior: "smooth" }));
  await hold(450);
  const box = await el.boundingBox();
  const x = box.x + box.width / 2, y = box.y + box.height / 2;
  await page.evaluate((x, y) => window.__tap(x, y), x, y);
  await hold(520);
  if (js) await el.evaluate((e) => { e.focus?.(); e.click(); }); else await page.mouse.click(x, y);
}
async function type(text, perChar = 55) {
  for (const ch of text) { await page.keyboard.type(ch); await hold(perChar); }
}
async function load(url) {
  await page.goto(url, { waitUntil: "load" });
  await until(() => document.readyState === "complete" && document.fonts.status === "loaded");
  await hold(300);
}

// ---------- Part 1: the customer ----------
await load(BASE);
await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
await load(BASE);
const colors = await page.evaluate(() => {
  const s = getComputedStyle(document.documentElement);
  return Object.fromEntries(["brand", "blush", "cream", "ink"].map((k) => [k, s.getPropertyValue(`--${k}`).trim()]));
});

startRecorder("part1");
await hold(2600);

// 1. Home: hero, the two ways to enjoy the shop, favourites
if (await page.$("#como")) { await glide(await offsetOf("#como"), 1800); await hold(2000); }
await glide(await offsetOf("#favoritas"), 1600); await hold(900);
await page.evaluate(() => document.querySelector("#favoritas").closest("section").querySelector("ul").scrollBy({ left: 300, behavior: "smooth" }));
await hold(1500);
// All the way down to the footer, then a long eased glide back to the top of the home.
await glide(await page.evaluate(() => document.documentElement.scrollHeight), 2800); await hold(1400);
await glide(0, 3200); await hold(1000);

if (!TEST) {
  // 2. The menu: just scroll through it
  if (await page.$("main a[href='/salon']")) {
    await tap("main a[href='/salon']");
    await until(() => location.pathname === "/salon"); await hold(1500);
    await glide(900, 2200); await hold(700);
    await glide(2100, 2600); await hold(900);
  }
}

// 3. Take away: the notice (if any), then scroll to the middle of the next category
await tap("header nav a[href='/take-away']");
await until(() => location.pathname === "/take-away");
const notice = await find("[role=dialog] button", "Entendido", 2000).catch(() => null);
if (notice) { await hold(3000); await tap(notice); await hold(1000); } else await hold(1200);

if (TEST) {
  const file = await stopRecorder();
  await browser.close();
  execFileSync(ffmpegPath, ["-y", "-v", "error", "-i", file, "-vf", "scale=444:960:flags=lanczos", "-c:v", "libx264", "-preset", "slow", "-crf", "18", "-pix_fmt", "yuv420p", "-movflags", "+faststart", OUT]);
  rmSync(WORK, { recursive: true, force: true });
  console.log(`test clip saved ${OUT} in ${((Date.now() - started) / 1000).toFixed(0)} s`);
  process.exit(0);
}

const target = await page.evaluate(() => {
  const next = document.querySelectorAll("main section[id]")[1];
  const r = next.getBoundingClientRect();
  return r.top + scrollY + r.height / 2 - innerHeight / 2;
});
await glide(target * 0.45, 2000); await hold(700);
await glide(target, 2400); await hold(1000);

/** Marker and click for a control inside a sheet, where a mouse press could start a swipe. */
async function tapInSheet(el) {
  const box = await el.boundingBox();
  await page.evaluate((x, y) => window.__tap(x, y), box.x + box.width / 2, box.y + box.height / 2);
  await hold(520);
  await el.evaluate((e) => e.click());
}

// Shops with a flavour picker list each ice cream size ("Helado 1 kg").
const flavored = Boolean(await page.$("[data-card$='-1kg']"));

// 4. Quick add with the card's +, then open another product and take two
// (flavour shops: instead of that second product, put an ice cream together)
const cards = await page.evaluateHandle(() => {
  const items = [...document.querySelectorAll("main section[id]")[1].querySelectorAll("li")].filter((li) => li.querySelector("button[aria-label^='Agregar']"));
  const mid = innerHeight / 2;
  return items.sort((x, y) => Math.abs(x.getBoundingClientRect().top + 100 - mid) - Math.abs(y.getBoundingClientRect().top + 100 - mid)).slice(0, 2);
});
const [first, second] = await Promise.all([0, 1].map(async (i) => (await cards.getProperty(String(i))).asElement()));
await tap(await first.$("button[aria-label^='Agregar']")); await hold(2200);
if (flavored) {
  await glide(0, 2000); await hold(900);
  await tap("[data-card$='-1kg']"); await hold(1700);
  // The sin TACC switch changes the whole list; back to the classic one to choose.
  const variants = await page.$$("[role=dialog] [data-variant]");
  if (variants.length > 1) {
    await tapInSheet(variants[1]); await hold(1600);
    await tapInSheet((await page.$$("[role=dialog] [data-variant]"))[0]); await hold(900);
  }
  const chosen = (process.env.FLAVORS || "Chocolate Dubai|Dulce de Leche Los Amores|Pistacho|Frutilla a la Crema").split("|");
  for (const name of chosen) {
    const box = await find('[role=dialog] [data-flavor="' + name + '"]');
    // Scroll only the list (scrollIntoView would move the sheet too).
    await box.evaluate((e) => {
      const list = e.closest(".overflow-y-auto");
      const delta = e.getBoundingClientRect().top - list.getBoundingClientRect().top - list.clientHeight / 2;
      list.scrollBy({ top: delta, behavior: "smooth" });
    });
    await hold(800);
    await tapInSheet(box); await hold(600);
  }
  await hold(900);
  await tapInSheet(await find("[role=dialog] button", "Agregar ·"));
  await hold(2200);
} else {
await tap(await second.$("button")); await hold(1500);
await tap("[role=dialog] button[aria-label^='Sumar']"); await hold(900);
{
  const add = await find("[role=dialog] button", "Agregar");
  const box = await add.boundingBox();
  await page.evaluate((x, y) => window.__tap(x, y), box.x + box.width / 2, box.y + box.height / 2 - 12);
  await hold(520);
  await add.evaluate((e) => e.click());
  await hold(1900);
}
}

// 5. Cart: branch, pickup slot and contact details
await tap(await find("main button", "Ver pedido")); await hold(1500);
if (BRANCH) { await tap(await find("[role=dialog] [role=radio]", BRANCH)); await hold(800); }
const delivering = Boolean(await page.$("input[name=address]"));
if (delivering) { await hold(400); await tap("input[name=address]", true); await type("Roca 350, 2 B"); await hold(500); }
await find("[role=dialog] [aria-label='Calendario'] button:not(:disabled)"); await hold(delivering ? 300 : 1500); // the day, in the calendar
// A delivery is for today; a pickup order for the next day offered.
if (!delivering) { await tap((await page.$$("[role=dialog] [aria-label='Calendario'] button:not(:disabled)"))[1]); await hold(900); }
const slots = await page.$$("[role=dialog] [aria-label='Horario de " + (delivering ? "entrega" : "retiro") + "'] [role=radio]");
const labels = await Promise.all(slots.map((s) => s.evaluate((e) => e.textContent.trim())));
const wanted = labels.indexOf(delivering ? "21:00" : "17:00");
await tap(slots[wanted >= 0 ? wanted : Math.floor(slots.length / 2)], true); await hold(700);
await tap("input[name=name]", true); await type("Lucía Fernández"); await hold(300);
await tap("input[name=phone]", true); await type(delivering ? "299 555-1234" : "341 555-1234"); await hold(500);
await tap("textarea[name=notes]", true); await type(process.env.NOTES || "Feliz cumple, Martu 🎂", 45); await hold(700);

// 6. Mercado Pago checkout, paid with the saved Visa
let navigated = false;
const nav = page.waitForNavigation({ waitUntil: "load" }).then(() => { navigated = true; });
await tap("[role=dialog] button[type=submit]", true);
await untilNode(() => navigated); await nav;
await until(() => document.readyState === "complete");
await hold(1800);
await tap(await find("[role=radio]", "Visa terminada")); await hold(900);
await tap(await find("button", "Pagar"));
await until(() => location.pathname === "/pedido"); await hold(3600);

const part1Raw = await stopRecorder();
const ref = await page.evaluate(() => new URLSearchParams(location.search).get("ref"));

// ---------- Part 2: the shop's panel, on the same phone ----------
await load(`${BASE}/admin?nuevo=${ref}`);
await hold(500);
startRecorder("part2");
await hold(3400);
await tap(await find("#fresh-title ~ * button", "Preparar")); await hold(900);
await tap(await find("#fresh-title ~ * button", "Marcar entregado")); await hold(1800);
await glide(700, 1800); await hold(1400);
await glide(0, 900); await hold(400);
await tap("header nav a[href='/admin/ventas']");
await until(() => location.pathname === "/admin/ventas"); await hold(2800);
await glide(await offsetOf("#by-day", 120), 1800); await hold(900);
const bars = await page.$$("section[aria-labelledby=by-day] ul button");
const values = await Promise.all(bars.map((b) => b.evaluate((e) => Number(e.getAttribute("aria-label").split(":").pop().replace(/\D/g, "")))));
const recent = values.slice(-6, -1);
await tap(bars[values.length - 6 + recent.indexOf(Math.max(...recent))]); await hold(2000);
await glide(await offsetOf("#top", 120), 1800); await hold(2000);
// Only if there is still page to scroll, so the video doesn't end on a long still frame.
const weekday = Math.min(await offsetOf("#by-weekday", 120), await page.evaluate(() => document.documentElement.scrollHeight - innerHeight));
if (weekday - (await page.evaluate(() => scrollY)) > 60) { await glide(weekday, 1800); await hold(2800); }
const part2Raw = await stopRecorder();
await browser.close();

// ---------- Assemble: one phone video, customer then a slide to the panel, in the shop's frame ----------
const duration = (file) => {
  let text = "";
  try { execFileSync(ffmpegPath, ["-i", file], { stdio: ["ignore", "pipe", "pipe"] }); } catch (e) { text = String(e.stderr); }
  const [, hh, mm, ss] = text.match(/Duration: (\d+):(\d+):([\d.]+)/);
  return Number(hh) * 3600 + Number(mm) * 60 + Number(ss);
};
const SCREEN = { x: 738, y: 60, w: 444, h: 960, r: 48 };
const FADE = 0.6;
const offset = duration(part1Raw) - FADE;

const fb = await puppeteer.launch({ executablePath: CHROME, headless: true });
const art = `<!doctype html><html><head><style>
html,body{margin:0;width:1920px;height:1080px;overflow:hidden}
body{background:radial-gradient(1200px 760px at 50% 45%,${colors.blush} 0%,${colors.cream} 58%,color-mix(in oklab,${colors.cream},${colors.ink} 7%) 100%)}
.phone{position:absolute;left:${SCREEN.x - 16}px;top:${SCREEN.y - 16}px;width:${SCREEN.w + 32}px;height:${SCREEN.h + 32}px;border-radius:${SCREEN.r + 16}px;background:${colors.ink};box-shadow:0 40px 90px color-mix(in srgb,${colors.ink} 30%,transparent)}
</style></head><body><div class="phone"></div></body></html>`;
const mask = `<!doctype html><html><head><style>
html,body{margin:0;width:1920px;height:1080px;overflow:hidden;background:#fff}
.hole{position:absolute;left:${SCREEN.x}px;top:${SCREEN.y}px;width:${SCREEN.w}px;height:${SCREEN.h}px;border-radius:${SCREEN.r}px;background:#000}
</style></head><body><div class="hole"></div></body></html>`;
const fp = await fb.newPage(); await fp.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 });
await fp.setContent(art); await fp.screenshot({ path: join(WORK, "frame-art.png") });
await fp.setContent(mask); await fp.screenshot({ path: join(WORK, "frame-mask.png") });
await fb.close();

const screen = (i) => `[${i}:v]setpts=PTS-STARTPTS,scale=${SCREEN.w}:${SCREEN.h}:flags=lanczos,setsar=1,fps=${FPS},settb=AVTB[s${i}]`;
execFileSync(ffmpegPath, ["-y", "-v", "error", "-i", part1Raw, "-i", part2Raw,
  "-loop", "1", "-framerate", String(FPS), "-i", join(WORK, "frame-art.png"), "-loop", "1", "-framerate", String(FPS), "-i", join(WORK, "frame-mask.png"),
  "-filter_complex", [
    screen(0), screen(1),
    `[s0][s1]xfade=transition=slideleft:duration=${FADE}:offset=${offset.toFixed(3)}[ph]`,
    `[2:v]format=rgba[art]`, `[3:v]format=gray[m]`, `[art][m]alphamerge[frame]`,
    `[2:v][ph]overlay=${SCREEN.x}:${SCREEN.y}:shortest=1[base]`,
    `[base][frame]overlay=0:0:shortest=1,format=yuv420p[v]`,
  ].join(";"),
  "-map", "[v]", "-r", String(FPS), "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-maxrate", "12M", "-bufsize", "24M",
  "-g", String(FPS * 2), "-movflags", "+faststart", OUT]);

// Email/WhatsApp copy: the same frames, smaller (higher CRF).
execFileSync(ffmpegPath, ["-y", "-v", "error", "-i", OUT, "-c:v", "libx264", "-preset", "medium", "-crf", "28", "-movflags", "+faststart",
  OUT.replace(/\.mp4$/, "-email.mp4")]);
rmSync(WORK, { recursive: true, force: true });
console.log(`panel from ${offset.toFixed(2)} s; saved ${OUT} in ${((Date.now() - started) / 1000).toFixed(0)} s`);
