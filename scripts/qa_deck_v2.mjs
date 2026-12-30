import { createRequire } from 'module';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const pwCandidates = [
  '/usr/local/lib/pnpm/5/.pnpm/playwright-core@1.59.1/node_modules/playwright-core',
  '/workspace/rv-zombie-survival-build/node_modules/playwright',
  'playwright-core',
  'playwright',
];
let pw = null;
for (const c of pwCandidates) {
  try { pw = require(c); break; } catch {}
}
if (!pw) throw new Error('Playwright not found');
const { chromium } = pw;

const URL = process.argv[2] || 'https://doki-deck-nomad-camp.pages.dev/';
const OUT = process.argv[3] || '/workspace/doki-deck-nomad-camp/qa';

const browser = await chromium.launch({
  headless: true,
  executablePath: '/usr/bin/google-chrome',
  args: [
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-webgl',
    '--ignore-gpu-blocklist',
    '--autoplay-policy=no-user-gesture-required',
  ],
});

const errors = { console: [], page: [], http: [] };
function watch(page, tag) {
  page.on('console', (m) => { if (m.type() === 'error') errors.console.push(tag + ': ' + m.text()); });
  page.on('pageerror', (e) => errors.page.push(tag + ': ' + String(e)));
  page.on('response', (r) => {
    if (r.status() >= 400 && !r.url().includes('favicon.ico')) {
      errors.http.push({ tag, url: r.url(), status: r.status() });
    }
  });
}

const report = {};

try {
  // ==================== 1. Mobile Portrait 390x844 ====================
  const mCtx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const mPage = await mCtx.newPage();
  watch(mPage, 'mobile');

  await mPage.goto(URL, { waitUntil: 'networkidle', timeout: 45000 });
  await mPage.waitForTimeout(1000);

  // Navigate to Kitchen (02 小厨房) where Ache is visiting to verify portrait perspective + zero top HUD
  await mPage.click('[data-room-id="rv02_kitchen"]');
  await mPage.waitForTimeout(1200);

  // Check HUD layout on 390x844: zero top HUD & bottom bar does not overflow horizontally
  report.mobileHudCheck = await mPage.evaluate(() => {
    const hudDock = document.getElementById('hud-dock').getBoundingClientRect();
    const hudBar = document.querySelector('.hud-bar').getBoundingClientRect();
    const actions = document.querySelector('.hud-actions').getBoundingClientRect();
    const bubble = document.querySelector('.rv-oc-bubble')?.getBoundingClientRect() || null;
    const ocWrap = document.querySelector('.rv-oc-wrap')?.getBoundingClientRect() || null;
    return {
      vw: window.innerWidth,
      vh: window.innerHeight,
      hudTop: Math.round(hudDock.top),
      hudBottom: Math.round(hudDock.bottom),
      hudBarHeight: Math.round(hudBar.height),
      actionsRight: Math.round(actions.right),
      bubbleTop: bubble ? Math.round(bubble.top) : null,
      ocVisible: ocWrap ? (ocWrap.left < window.innerWidth && ocWrap.right > 0) : false,
    };
  });

  await mPage.screenshot({ path: `${OUT}/deck_v2_02_mobile_rv.png` });

  // Open Real-Time Character Locator Map on Mobile Portrait
  await mPage.click('#btn-map');
  await mPage.waitForTimeout(500);

  report.mobileMapCheck = await mPage.evaluate(() => {
    const badges = Array.from(document.querySelectorAll('.map-oc-badge')).map((el) => ({
      ocId: el.dataset.ocId,
      text: el.textContent.replace(/\s+/g, ' ').trim(),
      imgLoaded: el.querySelector('img')?.complete && el.querySelector('img')?.naturalWidth > 0,
    }));
    const campBox = document.getElementById('map-zone-camp').getBoundingClientRect();
    const rvBox = document.getElementById('map-zone-rv').getBoundingClientRect();
    const hereTag = document.querySelector('.map-node.is-player-here .map-node-name')?.textContent || null;
    return {
      badgeCount: badges.length,
      badges,
      campAboveRv: campBox.top < rvBox.top,
      hereTag,
    };
  });
  assert.equal(report.mobileMapCheck.badgeCount, 4, 'All 4 OC badges must appear on mobile map');
  assert.equal(report.mobileMapCheck.campAboveRv, true, 'On mobile portrait, Camp zone must stack above RV zone');

  await mPage.screenshot({ path: `${OUT}/deck_v2_01_mobile_map.png` });

  // Test "推进时间" button inside map to verify live avatar updates
  const beforeTick = await mPage.evaluate(() => JSON.stringify(window.__DECK_APP__.getState().npcLocations));
  await mPage.click('#btn-map-tick');
  await mPage.waitForTimeout(350);
  const afterTick = await mPage.evaluate(() => JSON.stringify(window.__DECK_APP__.getState().npcLocations));
  report.tickMoved = beforeTick !== afterTick;

  // Test 1-click cross-card teleport by clicking an OC currently in Camp!
  const campOcId = await mPage.evaluate(() => {
    const st = window.__DECK_APP__.getState().npcLocations;
    return Object.keys(st).find((id) => st[id].card === 'camp') || null;
  });
  assert.ok(campOcId, 'At least 1 OC must be in camp');
  await mPage.click(`.map-oc-badge[data-oc-id="${campOcId}"]`);

  // Wait for cross-card switch + 3D camp ready
  await mPage.waitForFunction(() => window.__DECK_APP__.getActiveCard() === 'camp', { timeout: 10000 });
  await mPage.waitForFunction(() => window.__CAMP_READY__ === true, { timeout: 30000 });
  await mPage.waitForTimeout(1000);

  report.mobileTeleportCheck = await mPage.evaluate((targetOc) => {
    const rvOcs = window.__DECK_APP__.getRvPresentOcs();
    const campOcs = window.__DECK_APP__.getCampPresentOcs();
    const overlap = rvOcs.filter((id) => campOcs.includes(id));
    return {
      activeCard: window.__DECK_APP__.getActiveCard(),
      mapOpen: window.__DECK_APP__.isMapOpen(),
      targetOc,
      rvOcs,
      campOcs,
      conservedZeroOverlap: overlap.length === 0 && (rvOcs.length + campOcs.length === 4),
    };
  }, campOcId);
  assert.equal(report.mobileTeleportCheck.activeCard, 'camp');
  assert.equal(report.mobileTeleportCheck.mapOpen, false);
  assert.equal(report.mobileTeleportCheck.conservedZeroOverlap, true, 'Entity conservation must hold after teleport');

  await mCtx.close();

  // ==================== 2. Desktop 1280x800 ====================
  const dCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const dPage = await dCtx.newPage();
  watch(dPage, 'desktop');

  await dPage.goto(URL, { waitUntil: 'networkidle', timeout: 45000 });
  await dPage.waitForTimeout(900);

  await dPage.click('[data-room-id="rv08_lounge"]');
  await dPage.waitForTimeout(800);

  // Open Map on Desktop
  await dPage.click('#btn-map');
  await dPage.waitForTimeout(500);

  report.desktopMapCheck = await dPage.evaluate(() => {
    const rvBox = document.getElementById('map-zone-rv').getBoundingClientRect();
    const campBox = document.getElementById('map-zone-camp').getBoundingClientRect();
    const badges = document.querySelectorAll('.map-oc-badge').length;
    const hereTag = document.querySelector('.map-node.is-player-here .map-node-name')?.textContent || null;
    return {
      badges,
      sideBySide: rvBox.left < campBox.left && Math.abs(rvBox.top - campBox.top) < 30,
      hereTag,
    };
  });
  assert.equal(report.desktopMapCheck.badges, 4, 'All 4 OC badges must appear on desktop map');
  assert.equal(report.desktopMapCheck.sideBySide, true, 'On desktop, RV and Camp zones must be side-by-side');

  await dPage.screenshot({ path: `${OUT}/deck_v2_03_desktop_map.png` });

  await dCtx.close();
} finally {
  await browser.close();
}

report.errors = errors;
console.log(JSON.stringify(report, null, 2));

if (errors.console.length || errors.page.length || errors.http.length) {
  process.exitCode = 1;
}
