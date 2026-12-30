// Doki Deck Shared Ledger — Single Source of Truth for Card 1 (NOMAD-09 RV) <-> Card 2 (Rainy Camp)
// Guarantees strict entity conservation, cross-card resource causality, and AI memory continuity.

const STORAGE_KEY = 'doki_deck_nomad_camp_ledger_v1';

export const RV_ROOM_NAMES = {
  rv01_cockpit: '驾驶室',
  rv02_kitchen: '小厨房',
  rv03_desk: '双屏工作台',
  rv04_bedroom: '温馨卧室',
  rv05_shower: '天窗淋浴间',
  rv06_storage: '智能收纳仓',
  rv07_airlock: '回收玄关',
  rv08_lounge: '观景卡座',
};

export const CAMP_ZONE_NAMES = {
  fire_left: '火炉左侧',
  fire_right: '火炉右侧',
  tipi_front: '尖顶主帐前',
  bar_lounge: '原木吧台',
  left_bistro: '露台茶座',
  deck_steps: '草坪步道',
  safari_deck: '狩猎帐露台',
  safari_path: '石板小径',
  rv_lawn: '房车草坪旁',
};

export const OC_NAMES = {
  zhou: '老周',
  linxi: '林汐',
  ache: '阿澈',
  xiaoman: '小满',
};

const RV_VISIT_TEMPLATES = {
  rv02_kitchen: [
    { activity: '在小厨房偷吃自热小火锅', bubble: '这盒番茄牛腩自热锅也太香了，我就炫一盒哈', resource: 'food', delta: -1 },
    { activity: '在小厨房烧水泡热可可', bubble: '外头雨越下越大，进车里蹭杯热可可暖暖手', resource: 'food', delta: -1 },
  ],
  rv03_desk: [
    { activity: '在工作台蹭黄铜咖啡机', bubble: '你这台黄铜咖啡机萃出来的拿铁比城里强多了', resource: 'coffee', delta: -1 },
    { activity: '在双屏前瞄气象雷达图', bubble: '雷达上看这阵松林雨还得下俩钟头，刚好赖着不走', resource: 'coffee', delta: -1 },
  ],
  rv04_bedroom: [
    { activity: '在卧室床边偷偷撸橘猫', bubble: '嘘，别吵它，刚才呼噜声跟小马达似的', resource: 'catMood', delta: 3 },
    { activity: '在暖光卧室里靠着毛绒枕歇脚', bubble: '你这串小暖灯配毛绒熊，躺进去就不想起来了', resource: 'catMood', delta: 2 },
  ],
  rv07_airlock: [
    { activity: '在玄关烘干雨衣顺便拉伸', bubble: '坐久了腰有点酸，在玄关伸两下懒腰再出去', resource: null, delta: 0 },
    { activity: '在玄关看无人机投递舱', bubble: '蜂鸟-04 刚才是不是又给你送补给箱过来了？', resource: null, delta: 0 },
  ],
  rv08_lounge: [
    { activity: '在观景卡座窝着听雨放空', bubble: '车尾落地窗看松林下雨，比演播室舒服多了', resource: null, delta: 0 },
    { activity: '在观景卡座听黑胶打盹', bubble: '这首 Lofi 配窗外的雨声，听着听着眼皮直打架', resource: null, delta: 0 },
  ],
};

const CAMP_VISIT_TEMPLATES = {
  fire_left: { activity: '在营地火炉边烤火听雨', bubble: '炉火刚添了两块松木，外头坐着还挺暖和' },
  fire_right: { activity: '在火炉边烤红薯聊天', bubble: '外头空气清得要命，刚烤的红薯快冒糖油了' },
  tipi_front: { activity: '在尖顶主帐门口拍胶片', bubble: '这顶尖顶帐透出来的暖光，怎么拍都像电影画面' },
  bar_lounge: { activity: '在原木吧台煮陈皮普洱', bubble: '刚煮好一壶十年老陈皮，回营地就能喝上热的' },
  safari_deck: { activity: '在狩猎帐露台吹山风', bubble: '站在木露台上听雨打松针，脑子一下就清净了' },
};

const RV_VISIT_ROOMS = ['rv02_kitchen', 'rv03_desk', 'rv04_bedroom', 'rv07_airlock', 'rv08_lounge'];
const CAMP_VISIT_ZONES = ['fire_left', 'fire_right', 'tipi_front', 'bar_lounge', 'safari_deck'];

function createDefaultState() {
  const now = Date.now();
  return {
    version: 1,
    activeCard: 'rv',
    activeRvRoom: 'rv01_cockpit',
    npcLocations: {
      ache: {
        card: 'rv',
        roomOrZone: 'rv02_kitchen',
        activity: '在小厨房偷吃自热小火锅',
        bubble: '这盒番茄牛腩自热锅也太香了，我就炫一盒哈',
        since: now - 42000,
      },
      linxi: {
        card: 'rv',
        roomOrZone: 'rv08_lounge',
        activity: '在观景卡座窝着听雨放空',
        bubble: '车尾落地窗看松林下雨，比演播室舒服多了',
        since: now - 68000,
      },
      zhou: {
        card: 'camp',
        roomOrZone: 'bar_lounge',
        activity: '在原木吧台煮陈皮普洱',
        bubble: '刚煮好一壶热陈皮普洱，下车就能喝',
        since: now - 90000,
      },
      xiaoman: {
        card: 'camp',
        roomOrZone: 'tipi_front',
        activity: '在尖顶主帐门口拍胶片',
        bubble: '这顶尖顶帐透出来的暖光，怎么拍都像电影画面',
        since: now - 55000,
      },
    },
    resources: {
      food: 4,
      coffee: 6,
      catMood: 84,
      radioStation: 'FM 94.7 雨夜松林',
    },
    recentEvents: [
      { ts: now - 42000, text: '阿澈溜进房车小厨房炫了一盒自热小火锅（自热餐盒剩 4 份）' },
      { ts: now - 68000, text: '林汐在房车观景卡座把黑胶电台调到了 FM 94.7 雨夜松林' },
      { ts: now - 90000, text: '老周在营地原木吧台煮了一壶热陈皮普洱' },
    ],
  };
}

class DeckLedger {
  constructor() {
    this.state = this.load();
    this.listeners = new Set();
    this.tickTimer = null;
  }

  load() {
    const fallback = createDefaultState();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.npcLocations || !parsed.resources) return fallback;
      // Validate all 4 OCs exist with valid card values
      for (const id of ['zhou', 'linxi', 'ache', 'xiaoman']) {
        const loc = parsed.npcLocations[id];
        if (!loc || (loc.card !== 'rv' && loc.card !== 'camp')) {
          return fallback;
        }
      }
      return {
        ...fallback,
        ...parsed,
        activeCard: 'rv', // Always open cleanly in RV cockpit per owner preference
        activeRvRoom: 'rv01_cockpit',
      };
    } catch {
      return fallback;
    }
  }

  save() {
    try {
      const payload = JSON.stringify(this.state);
      localStorage.setItem(STORAGE_KEY, payload);
      if (window.xhs && typeof window.xhs.setStorage === 'function') {
        window.xhs.setStorage({ key: STORAGE_KEY, data: payload });
      }
    } catch {}
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit(meta = {}) {
    this.save();
    for (const fn of this.listeners) {
      try {
        fn(this.state, meta);
      } catch (err) {
        console.error('[DeckLedger] listener error:', err);
      }
    }
  }

  getState() {
    return this.state;
  }

  setActiveCard(card) {
    if (card !== 'rv' && card !== 'camp') return;
    this.state.activeCard = card;
    this.emit({ type: 'card_switch', card });
  }

  setActiveRvRoom(roomId) {
    if (!RV_ROOM_NAMES[roomId]) return;
    this.state.activeRvRoom = roomId;
    this.emit({ type: 'rv_room', roomId });
  }

  getOcsInCard(card) {
    return Object.entries(this.state.npcLocations)
      .filter(([, loc]) => loc.card === card)
      .map(([id, loc]) => ({ id, name: OC_NAMES[id], ...loc }));
  }

  getOcsInRvRoom(roomId) {
    return Object.entries(this.state.npcLocations)
      .filter(([, loc]) => loc.card === 'rv' && loc.roomOrZone === roomId)
      .map(([id, loc]) => ({ id, name: OC_NAMES[id], ...loc }));
  }

  getOcLocation(ocId) {
    const loc = this.state.npcLocations[ocId];
    if (!loc) return null;
    const roomName =
      loc.card === 'rv'
        ? RV_ROOM_NAMES[loc.roomOrZone] || '房车车厢'
        : CAMP_ZONE_NAMES[loc.roomOrZone] || '营地露台';
    return { ...loc, roomName };
  }

  addEvent(text) {
    this.state.recentEvents.unshift({ ts: Date.now(), text });
    if (this.state.recentEvents.length > 8) {
      this.state.recentEvents.length = 8;
    }
  }

  restockFood(amount = 3) {
    this.state.resources.food = Math.min(9, this.state.resources.food + amount);
    this.addEvent(`你往房车小厨房补了 ${amount} 盒自热餐（当前剩 ${this.state.resources.food} 份）`);
    this.emit({ type: 'resource', resource: 'food' });
  }

  consumeFoodByPlayer(dishName) {
    if (this.state.resources.food > 0) {
      this.state.resources.food -= 1;
    }
    this.addEvent(`你在小厨房热了一份${dishName || '自热餐'}（剩余 ${this.state.resources.food} 份）`);
    this.emit({ type: 'resource', resource: 'food' });
  }

  brewCoffeeByPlayer() {
    if (this.state.resources.coffee > 0) {
      this.state.resources.coffee -= 1;
    }
    this.addEvent(`你在双屏工作台萃了一杯焦糖拿铁（咖啡剩 ${this.state.resources.coffee} 杯）`);
    this.emit({ type: 'resource', resource: 'coffee' });
  }

  petCatByPlayer() {
    this.state.resources.catMood = Math.min(100, this.state.resources.catMood + 4);
    this.addEvent(`你在卧室把熟睡的橘猫撸得直呼噜（猫心情 ${this.state.resources.catMood}%）`);
    this.emit({ type: 'resource', resource: 'catMood' });
  }

  setRadioStation(station) {
    this.state.resources.radioStation = station;
    this.addEvent(`你把房车电台调到了 ${station}`);
    this.emit({ type: 'resource', resource: 'radioStation' });
  }

  // Advance 1 OC's cross-card visit / room activity while strictly preserving entity conservation
  tickDeckWorld(preferredOcId = null) {
    const ids = ['zhou', 'linxi', 'ache', 'xiaoman'];
    const rvCount = this.getOcsInCard('rv').length;
    const campCount = this.getOcsInCard('camp').length;

    const ocId =
      preferredOcId && this.state.npcLocations[preferredOcId]
        ? preferredOcId
        : ids[Math.floor(Math.random() * ids.length)];
    const cur = this.state.npcLocations[ocId];
    const name = OC_NAMES[ocId];

    // Decide destination card while keeping at least 1 OC in RV and 1 OC in Camp
    let targetCard;
    if (cur.card === 'rv') {
      if (rvCount <= 1) {
        targetCard = 'rv'; // Switch room inside RV
      } else {
        targetCard = Math.random() < 0.65 ? 'camp' : 'rv';
      }
    } else {
      if (campCount <= 1) {
        targetCard = 'camp'; // Switch zone inside Camp
      } else {
        targetCard = Math.random() < 0.7 ? 'rv' : 'camp';
      }
    }

    let toast = '';

    if (targetCard === 'rv') {
      const occupiedRooms = new Set(
        Object.entries(this.state.npcLocations)
          .filter(([id, l]) => id !== ocId && l.card === 'rv')
          .map(([, l]) => l.roomOrZone)
      );
      const candidates = RV_VISIT_ROOMS.filter(
        (r) => !occupiedRooms.has(r) && !(cur.card === 'rv' && cur.roomOrZone === r)
      );
      const nextRoom = candidates[Math.floor(Math.random() * candidates.length)] || 'rv08_lounge';
      const tplList = RV_VISIT_TEMPLATES[nextRoom];
      const tpl = tplList[Math.floor(Math.random() * tplList.length)];

      let eventText = `${name}溜进了房车${RV_ROOM_NAMES[nextRoom]}，${tpl.activity}`;
      if (tpl.resource === 'food') {
        if (this.state.resources.food > 0) {
          this.state.resources.food -= 1;
          eventText = `${name}钻进房车小厨房吃掉了一盒自热餐（剩 ${this.state.resources.food} 份）`;
        } else {
          eventText = `${name}去房车小厨房翻了一圈，发现自热餐盒已经空了`;
        }
      } else if (tpl.resource === 'coffee') {
        if (this.state.resources.coffee > 0) {
          this.state.resources.coffee -= 1;
          eventText = `${name}在房车工作台蹭了一杯热拿铁（咖啡剩 ${this.state.resources.coffee} 杯）`;
        } else {
          eventText = `${name}在房车工作台转了一圈，发现咖啡豆快见底了`;
        }
      } else if (tpl.resource === 'catMood') {
        this.state.resources.catMood = Math.min(100, this.state.resources.catMood + tpl.delta);
        eventText = `${name}去房车卧室把橘猫撸得直呼噜（猫心情 ${this.state.resources.catMood}%）`;
      }

      this.state.npcLocations[ocId] = {
        card: 'rv',
        roomOrZone: nextRoom,
        activity: tpl.activity,
        bubble: tpl.bubble,
        since: Date.now(),
      };
      this.addEvent(eventText);
      toast =
        cur.card === 'camp'
          ? `${name}拎着外套进房车${RV_ROOM_NAMES[nextRoom]}串门了`
          : `${name}晃到了房车${RV_ROOM_NAMES[nextRoom]}`;
    } else {
      const nextZone =
        CAMP_VISIT_ZONES.filter((z) => !(cur.card === 'camp' && cur.roomOrZone === z))[
          Math.floor(Math.random() * (CAMP_VISIT_ZONES.length - (cur.card === 'camp' ? 1 : 0)))
        ] || 'fire_left';
      const tpl = CAMP_VISIT_TEMPLATES[nextZone];

      this.state.npcLocations[ocId] = {
        card: 'camp',
        roomOrZone: nextZone,
        activity: tpl.activity,
        bubble: tpl.bubble,
        since: Date.now(),
      };
      const eventText =
        cur.card === 'rv'
          ? `${name}推门下车回了营地，正在${tpl.activity}`
          : `${name}在营地溜达去了${CAMP_ZONE_NAMES[nextZone]}`;
      this.addEvent(eventText);
      toast =
        cur.card === 'rv'
          ? `${name}推门下车回雨夜营地了`
          : `${name}走到了营地${CAMP_ZONE_NAMES[nextZone]}`;
    }

    this.emit({ type: 'npc_move', ocId, toast });
    return { ocId, toast, location: this.state.npcLocations[ocId] };
  }

  startAutoTick(intervalMs = 42000) {
    this.stopAutoTick();
    this.tickTimer = setInterval(() => {
      this.tickDeckWorld();
    }, intervalMs);
  }

  stopAutoTick() {
    if (this.tickTimer) {
      clearInterval(this.tickTimer);
      this.tickTimer = null;
    }
  }

  buildAiContext(ocId) {
    const loc = this.getOcLocation(ocId);
    const othersSummary = Object.keys(OC_NAMES)
      .filter((id) => id !== ocId)
      .map((id) => {
        const l = this.getOcLocation(id);
        return `${OC_NAMES[id]}在${l.card === 'rv' ? '房车' + l.roomName : '营地' + l.roomName}`;
      })
      .join('，');

    return {
      activeCard: this.state.activeCard,
      ocLocation: loc,
      resources: { ...this.state.resources },
      recentEvents: this.state.recentEvents.slice(0, 6).map((e) => e.text),
      othersSummary,
    };
  }
}

export const deckLedger = new DeckLedger();
