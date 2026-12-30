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
  // ==================== 1. Desktop 1280x800 ====================
  const dCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const dPage = await dCtx.newPage();
  watch(dPage, 'desktop');

  await dPage.goto(URL, { waitUntil: 'networkidle', timeout: 45000 });
  await dPage.waitForTimeout(1200);

  // First click unlocks audio if needed
  await dPage.mouse.click(640, 360);
  await dPage.waitForTimeout(900);

  report.initialState = await dPage.evaluate(() => ({
    activeCard: window.__DECK_APP__.getActiveCard(),
    activeRvRoom: window.__DECK_APP__.getState().activeRvRoom,
    rvOcs: window.__DECK_APP__.getRvPresentOcs(),
    resources: window.__DECK_APP__.getState().resources,
    audio: window.__DECK_APP__.getAudioState(),
  }));

  // Switch to 02 小厨房 (Ache visiting behind kitchen counter & self-heat boxes)
  await dPage.click('[data-room-id="rv02_kitchen"]');
  await dPage.waitForTimeout(1600);

  report.kitchenCheck = await dPage.evaluate(() => {
    const oc = document.querySelector('.rv-oc-wrap');
    const mask = document.getElementById('rv-fg-mask');
    return {
      ocVisible: Boolean(oc),
      ocId: oc?.dataset.ocId || null,
      maskVisible: Boolean(mask && !mask.classList.contains('hidden')),
      maskSrc: mask?.getAttribute('src') || null,
      food: window.__DECK_APP__.getState().resources.food,
    };
  });
  await dPage.screenshot({ path: OUT + '/deck_01_rv_visit_kitchen.png' });

  // Test live DeepSeek cross-card AI reply with Ache about the self-heat hotpot!
  await dPage.click('.rv-oc-wrap');
  await dPage.waitForTimeout(400);
  await dPage.fill('#chat-input', '我厨房里的自热锅是不是你吃的？');
  await dPage.click('.chat-send');
  await dPage.waitForFunction(() => window.__LAST_AI_REPLY__ && window.__LAST_AI_REPLY__.ocId === 'ache', { timeout: 25000 });
  report.acheAiReply = await dPage.evaluate(() => window.__LAST_AI_REPLY__);
  await dPage.click('#close-chat');
  await dPage.waitForTimeout(300);

  // Switch to 08 观景卡座 (Linxi visiting behind walnut table & turntable) + open AI chat
  await dPage.click('[data-room-id="rv08_lounge"]');
  await dPage.waitForTimeout(1600);
  await dPage.click('.rv-oc-wrap');
  await dPage.waitForTimeout(400);
  await dPage.fill('#chat-input', '卡座这儿看雨舒服吗，刚才阿澈又偷吃自热锅了');
  await dPage.click('.chat-send');
  await dPage.waitForFunction(() => window.__LAST_AI_REPLY__ && window.__LAST_AI_REPLY__.ocId === 'linxi', { timeout: 25000 });
  report.linxiAiReply = await dPage.evaluate(() => window.__LAST_AI_REPLY__);
  await dPage.screenshot({ path: OUT + '/deck_02_rv_visit_lounge.png' });
  await dPage.click('#close-chat');
  await dPage.waitForTimeout(200);

  const audioBeforeSwitch = await dPage.evaluate(() => window.__DECK_APP__.getAudioState());

  // Click 前往营地 -> lazy-load 3D Fancy Camp & verify Entity Conservation!
  await dPage.click('#btn-switch-card');
  await dPage.waitForFunction(() => window.__CAMP_READY__ === true, { timeout: 45000 });
  await dPage.waitForTimeout(1800);

  report.campCheck = await dPage.evaluate(() => {
    const rvOcs = window.__DECK_APP__.getRvPresentOcs();
    const campOcs = window.__DECK_APP__.getCampPresentOcs();
    const overlap = rvOcs.filter((id) => campOcs.includes(id));
    return {
      activeCard: window.__DECK_APP__.getActiveCard(),
      rvOcs,
      campOcs,
      overlap,
      totalConserved: new Set([...rvOcs, ...campOcs]).size,
      loadStats: window.__CAMP_LOAD_STATS__,
      audio: window.__DECK_APP__.getAudioState(),
    };
  });
  report.audioContinuity = {
    beforeTime: audioBeforeSwitch.audioCurrentTime,
    afterTime: report.campCheck.audio.audioCurrentTime,
    beforeMode: audioBeforeSwitch.mode,
    afterMode: report.campCheck.audio.mode,
    continuous: report.campCheck.audio.audioCurrentTime >= audioBeforeSwitch.audioCurrentTime && !report.campCheck.audio.audioPaused,
  };
  await dPage.screenshot({ path: OUT + '/deck_03_camp_conserved.png' });

  // Click 进入房车 -> verify fast return to RV
  await dPage.click('#btn-switch-card');
  await dPage.waitForTimeout(700);
  report.returnRvCheck = await dPage.evaluate(() => ({
    activeCard: window.__DECK_APP__.getActiveCard(),
    audio: window.__DECK_APP__.getAudioState(),
  }));

  await dCtx.close();

  // ==================== 2. Mobile Portrait 390x844 ====================
  const mCtx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const mPage = await mCtx.newPage();
  watch(mPage, 'mobile');

  await mPage.goto(URL, { waitUntil: 'networkidle', timeout: 45000 });
  await mPage.waitForTimeout(1000);
  await mPage.click('[data-room-id="rv02_kitchen"]');
  await mPage.waitForTimeout(1400);

  // Horizontal swipe gesture (verify stays in rv02_kitchen, never accidentally switches room!)
  await mPage.mouse.move(280, 420);
  await mPage.mouse.down();
  await mPage.mouse.move(140, 420, { steps: 10 });
  await mPage.mouse.up();
  await mPage.waitForTimeout(600);

  report.mobileCheck = await mPage.evaluate(() => {
    const hudRect = document.getElementById('hud-dock').getBoundingClientRect();
    const roomAfterSwipe = window.__DECK_APP__.getState().activeRvRoom;
    return {
      hudTop: Math.round(hudRect.top),
      hudBottom: Math.round(hudRect.bottom),
      zeroTopHud: hudRect.top > 600,
      roomAfterSwipe,
      stayedInRoom: roomAfterSwipe === 'rv02_kitchen',
    };
  });
  await mPage.screenshot({ path: OUT + '/deck_04_mobile_deck.png' });

  await mCtx.close();

  report.errors = errors;
  console.log(JSON.stringify(report, null, 2));

  assert.equal(errors.console.length, 0, 'Console errors: ' + JSON.stringify(errors.console));
  assert.equal(errors.page.length, 0, 'Page errors: ' + JSON.stringify(errors.page));
  assert.equal(errors.http.length, 0, 'HTTP errors: ' + JSON.stringify(errors.http));
  assert.equal(report.campCheck.overlap.length, 0, 'Entity conservation violated!');
  assert.equal(report.campCheck.totalConserved, 4, 'All 4 OCs must be conserved');
  assert.equal(report.acheAiReply.provider, 'deepseek', 'Expected live DeepSeek provider');
  assert.equal(report.mobileCheck.zeroTopHud, true, 'Mobile must have zero top HUD');
  assert.equal(report.mobileCheck.stayedInRoom, true, 'Horizontal swipe must stay inside current room');
} finally {
  await browser.close();
}
