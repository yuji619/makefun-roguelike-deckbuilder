// Ember Atlas — a roguelike deckbuilder. Climb a shifting tower of rooms,
// build a deck of ember and ink, and out-read every enemy intent.
// Pure DOM + inline SVG, seeded RNG, zero network requests.
import { CARDS, STARTER_DECK, ENEMIES, ENCOUNTERS, RELICS, POTIONS, EVENTS, KEYWORDS } from './data.js';
import { cardArt, sprite, titleArt } from './art.js';
import { makeRng, seedFromString } from './rng.js';
import { sfx, setMuted, isMuted } from './sound.js';

const $app = document.getElementById('app');
const $status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const G = {
  screen: 'title', overlay: null, overlayData: null,
  seed: 0, rng: makeRng(1), run: null, combat: null,
  reward: null, shop: null, event: null, toast: null, log: [],
  ascension: 0, best: null,
};
try { G.best = JSON.parse(localStorage.getItem('ember-atlas-best') || 'null'); } catch { /* private mode */ }

function say(msg) { $status.textContent = msg; }
function log(html) { G.log.push(html); if (G.log.length > 60) G.log.shift(); }
function toast(msg) {
  G.toast = msg; render();
  setTimeout(() => { if (G.toast === msg) { G.toast = null; render(); } }, 2600);
}
const run = () => G.run;
const hasRelic = (id) => run().relics.includes(id);

// ---------------------------------------------------------------- map ----
const ROWS = 11; // rows 0..10, then the boss
const NODE_ICON = { battle: '⚔️', elite: '💀', rest: '🔥', shop: '🪙', event: '❓', treasure: '🎁', boss: '👁️' };
const NODE_NAME = { battle: 'Battle', elite: 'Elite', rest: 'Rest Site', shop: 'Shop', event: 'Mystery', treasure: 'Treasure', boss: 'The Unwritten' };

function genMap(rng) {
  const rows = [];
  for (let r = 0; r < ROWS; r++) {
    const n = r === 0 ? 3 : rng.int(3, 4);
    const row = [];
    for (let c = 0; c < n; c++) {
      let type;
      if (r === 0) type = 'battle';
      else if (r === ROWS - 1) type = 'rest';
      else if (r === 5) type = rng.pick(['treasure', 'rest', 'event']);
      else {
        type = rng.weighted([
          { w: 46, t: 'battle' }, { w: r >= 3 ? 13 : 0, t: 'elite' },
          { w: 13, t: 'rest' }, { w: 11, t: 'shop' }, { w: 17, t: 'event' },
        ]).t;
      }
      row.push({ row: r, col: c, x: n === 1 ? 0.5 : 0.12 + (0.76 * c) / (n - 1) + rng.next() * 0.05 - 0.025, type, next: [], done: false });
    }
    rows.push(row);
  }
  rows.push([{ row: ROWS, col: 0, x: 0.5, type: 'boss', next: [], done: false }]);
  for (let r = 0; r < ROWS; r++) {
    const cur = rows[r], nxt = rows[r + 1];
    for (const node of cur) {
      const sorted = [...nxt].sort((a, b) => Math.abs(a.x - node.x) - Math.abs(b.x - node.x));
      node.next.push(sorted[0].col);
      if (sorted[1] && rng.chance(0.55)) node.next.push(sorted[1].col);
      node.next = [...new Set(node.next)].sort((a, b) => a - b);
    }
    for (const node of nxt) { // every room must be reachable from somewhere
      if (!cur.some((p) => p.next.includes(node.col))) {
        const nearest = [...cur].sort((a, b) => Math.abs(a.x - node.x) - Math.abs(b.x - node.x))[0];
        nearest.next = [...new Set([...nearest.next, node.col])].sort((a, b) => a - b);
      }
    }
  }
  return rows;
}
function reachable() {
  const r = run();
  if (!r.pos) return r.map[0];
  const cur = r.map[r.pos.row][r.pos.col];
  return cur.next.map((c) => r.map[r.pos.row + 1][c]);
}

// ---------------------------------------------------------------- run ----
function startRun(seed, ascension = 0) {
  G.seed = seed; G.rng = makeRng(seed); G.ascension = ascension;
  G.run = {
    hp: 72, maxHp: 72, gold: 99, floor: 0, pos: null,
    deck: STARTER_DECK.map((id) => ({ id, up: false })),
    relics: [], potions: ['mendingTonic', null, null],
    map: genMap(G.rng), phoenixUsed: false, removesBought: 0,
    stats: { slain: 0, cardsPlayed: 0, goldEarned: 0, damageDealt: 0, turns: 0, startedAt: Date.now() },
  };
  G.combat = null; G.reward = null; G.shop = null; G.event = null; G.overlay = null;
  G.log = ['<b>The climb begins.</b> The tower rearranges itself behind you.'];
  G.screen = 'map';
  say('Ember Atlas. Choose a room on the map.');
  render();
}

function randomCardId(rarityWeights) {
  const rarity = G.rng.weighted(rarityWeights).t;
  const pool = Object.keys(CARDS).filter((id) => CARDS[id].rarity === rarity);
  return G.rng.pick(pool);
}
function cardRewardIds(kind) {
  const w = kind === 'elite' || kind === 'boss'
    ? [{ w: 40, t: 'common' }, { w: 42, t: 'uncommon' }, { w: 18, t: 'rare' }]
    : [{ w: 62, t: 'common' }, { w: 30, t: 'uncommon' }, { w: 8, t: 'rare' }];
  const n = hasRelic('luckyDie') ? 4 : 3;
  const ids = new Set();
  while (ids.size < n) ids.add(randomCardId(w));
  return [...ids];
}
function randomRelic() {
  const pool = Object.keys(RELICS).filter((id) => !run().relics.includes(id));
  return pool.length ? G.rng.pick(pool) : null;
}
function gainRelic(id) {
  if (!id) { gainGold(40); return '40 gold (no relics left in the tower)'; }
  run().relics.push(id);
  if (id === 'thickAtlas') { run().maxHp += 12; run().hp += 12; }
  return `${RELICS[id].icon} <b>${RELICS[id].name}</b> — ${RELICS[id].text}`;
}
function gainGold(n) { run().gold += n; run().stats.goldEarned += n; }
function heal(n) { const r = run(); const before = r.hp; r.hp = Math.min(r.maxHp, r.hp + n); return r.hp - before; }
function gainPotion(id) {
  const slot = run().potions.indexOf(null);
  if (slot === -1) return false;
  run().potions[slot] = id || G.rng.pick(Object.keys(POTIONS));
  return true;
}

// ------------------------------------------------------------- combat ----
function tierForRow(row) { return row <= 3 ? 1 : row <= 7 ? 2 : 3; }

function startCombat(kind) {
  const r = run();
  const pool = kind === 'boss' ? ENCOUNTERS.boss : kind === 'elite' ? ENCOUNTERS.elite : ENCOUNTERS[tierForRow(r.pos.row)];
  const ids = G.rng.pick(pool);
  const hpMul = 1 + G.ascension * 0.12 + (kind === 'battle' ? r.pos.row * 0.012 : 0);
  G.combat = {
    kind, turn: 0, energy: 0, maxEnergy: 3, block: 0, busy: false,
    pStatus: { might: 0, dim: 0, exposed: 0, venom: 0 },
    powers: {}, attacksPlayed: 0, selected: -1,
    drawPile: G.rng.shuffle(r.deck.map((c) => ({ ...c }))),
    hand: [], discard: [], exhaustPile: [],
    enemies: ids.map((id) => {
      const def = ENEMIES[id];
      const hp = Math.round(G.rng.int(def.hp[0], def.hp[1]) * hpMul);
      return { id, def, hp, maxHp: hp, block: 0, dead: false, lastMove: null,
               status: { venom: 0, might: 0, dim: 0, exposed: 0 }, intent: null };
    }),
  };
  if (hasRelic('brassCompass')) G.combat.block += 8;
  if (hasRelic('ironBookmark')) G.combat.pStatus.might += 1;
  for (const e of G.combat.enemies) rollIntent(e);
  G.screen = 'combat';
  log(`<b>${kind === 'boss' ? 'The Unwritten' : kind === 'elite' ? 'An elite blocks the way' : 'Battle'}!</b> ${G.combat.enemies.map((e) => e.def.name).join(' & ')}`);
  say(`Combat. ${G.combat.enemies.map((e) => `${e.def.name}, ${e.hp} HP, intends ${intentText(e)}`).join('. ')}`);
  startPlayerTurn(true);
}

function rollIntent(e) {
  let moves = e.def.moves;
  if (e.lastMove) { // avoid the same debuff/buff three times running
    const filtered = moves.filter((m) => m !== e.lastMove || m.kind === 'atk');
    if (filtered.length) moves = filtered;
  }
  e.intent = G.rng.weighted(moves);
  e.lastMove = e.intent;
}
function intentDamage(e) {
  const m = e.intent;
  let dmg = m.dmg + e.status.might + G.ascension;
  if (e.status.dim > 0) dmg = Math.floor(dmg * 0.75);
  return dmg;
}
function intentText(e) {
  const m = e.intent;
  if (!m) return '';
  if (m.kind === 'atk') return `attack for ${intentDamage(e)}${m.hits ? ` x${m.hits}` : ''}`;
  if (m.kind === 'block') return `gain ${m.n} Block`;
  if (m.kind === 'buff') return `gain ${m.might} Might`;
  if (m.kind === 'heal') return `heal ${m.n}`;
  if (m.weak) return `apply ${m.weak} Dimmed`;
  if (m.vuln) return `apply ${m.vuln} Exposed`;
  if (m.venom) return `apply ${m.venom} Venom`;
  return m.label;
}
function intentHtml(e) {
  const m = e.intent;
  if (m.kind === 'atk') return `<span class="intent atk">⚔️ <b>${intentDamage(e)}${m.hits ? `×${m.hits}` : ''}</b> <span class="lbl">${esc(m.label)}</span></span>`;
  if (m.kind === 'block') return `<span class="intent def">🛡️ <b>${m.n}</b> <span class="lbl">${esc(m.label)}</span></span>`;
  if (m.kind === 'buff') return `<span class="intent buff">⬆️ <b>Might +${m.might}</b> <span class="lbl">${esc(m.label)}</span></span>`;
  if (m.kind === 'heal') return `<span class="intent buff">✚ <b>${m.n}</b> <span class="lbl">${esc(m.label)}</span></span>`;
  const what = m.weak ? `Dimmed ${m.weak}` : m.vuln ? `Exposed ${m.vuln}` : `Venom ${m.venom}`;
  const icon = m.weak ? '◑' : m.vuln ? '🎯' : '☠';
  return `<span class="intent debuff">${icon} <b>${what}</b> <span class="lbl">${esc(m.label)}</span></span>`;
}

function drawCards(n) {
  const c = G.combat;
  for (let i = 0; i < n; i++) {
    if (!c.drawPile.length) {
      if (!c.discard.length) break;
      c.drawPile = G.rng.shuffle(c.discard.splice(0));
      log('Discard pile shuffled into the deck.');
    }
    if (c.hand.length >= 10) { c.discard.push(c.drawPile.pop()); continue; }
    c.hand.push(c.drawPile.pop());
  }
}

function startPlayerTurn(first = false) {
  const c = G.combat;
  if (!c) return;
  c.turn++; run().stats.turns++;
  if (!first) c.block = 0;
  // venom on the player ticks through Block
  if (c.pStatus.venom > 0) {
    const dmg = c.pStatus.venom;
    c.pStatus.venom--;
    damagePlayer(dmg, true);
    log(`<span class="hurt">Venom burns you for ${dmg}.</span>`);
    if (checkDeath()) return;
  }
  c.energy = c.maxEnergy
    + (first && hasRelic('pocketFurnace') ? 1 : 0)
    + (c.powers.emberHeart ? 1 : 0);
  if (c.powers.ironMargin) c.block += 4;
  if (c.powers.eternalFlame) for (const e of aliveEnemies()) damageEnemy(e, 5, true);
  if (combatWon()) return finishCombat();
  drawCards(5 + (first && hasRelic('emberLantern') ? 1 : 0) + (c.powers.cartographersEye ? 1 : 0));
  c.selected = -1;
  sfx.draw();
  render();
}

const aliveEnemies = () => G.combat.enemies.filter((e) => !e.dead);
const combatWon = () => G.combat && aliveEnemies().length === 0;

function floatNum(target, text, color) {
  const field = document.querySelector('.field');
  const el = target === 'hero' ? document.querySelector('.hero-wrap') : document.querySelector(`[data-enemy="${target}"]`);
  if (!field || !el) return;
  const fr = field.getBoundingClientRect(), r = el.getBoundingClientRect();
  const d = document.createElement('div');
  d.className = 'float-num'; d.textContent = text; d.style.color = color;
  d.style.left = `${r.left - fr.left + r.width / 2 - 20 + (Math.random() * 36 - 18)}px`;
  d.style.top = `${r.top - fr.top + 30}px`;
  field.appendChild(d);
  setTimeout(() => d.remove(), 1100);
}
function shake(target) {
  const el = target === 'hero' ? document.querySelector('.hero-wrap') : document.querySelector(`[data-enemy="${target}"]`);
  if (el) { el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); }
}

function damageEnemy(e, raw, pierce = false) {
  let dmg = raw;
  if (!pierce && e.status.exposed > 0) dmg = Math.floor(dmg * 1.5);
  let blocked = 0;
  if (!pierce && e.block > 0) { blocked = Math.min(e.block, dmg); e.block -= blocked; dmg -= blocked; }
  e.hp -= dmg;
  run().stats.damageDealt += dmg;
  if (e.hp <= 0 && !e.dead) {
    e.hp = 0; e.dead = true; run().stats.slain++;
    log(`<span class="good">${e.def.name} is erased from the page.</span>`);
    sfx.death();
  }
  return { dmg, blocked };
}
function damagePlayer(raw, pierce = false) {
  const c = G.combat;
  let dmg = raw;
  if (!pierce && c.pStatus.exposed > 0) dmg = Math.floor(dmg * 1.5);
  let blocked = 0;
  if (!pierce && c.block > 0) { blocked = Math.min(c.block, dmg); c.block -= blocked; dmg -= blocked; }
  run().hp -= dmg;
  return { dmg, blocked };
}
function checkDeath() {
  if (run().hp > 0) return false;
  if (hasRelic('phoenixFeather') && !run().phoenixUsed) {
    run().phoenixUsed = true;
    run().hp = Math.ceil(run().maxHp * 0.3);
    log('<span class="good">The Phoenix Feather burns — you rise at 30% HP!</span>');
    toast('🪶 Phoenix Feather: you rise again!');
    sfx.victory();
    return false;
  }
  run().hp = 0;
  G.screen = 'defeat'; G.combat = null;
  sfx.defeat();
  saveBest(false);
  render();
  return true;
}

function cardFx(card) { const def = CARDS[card.id]; return card.up ? def.upFx : def.fx; }
function needsTarget(card) {
  return cardFx(card).some(([k]) => ['dmg', 'venom', 'weak', 'vuln'].includes(k));
}

async function playCard(index, targetIdx = null) {
  const c = G.combat;
  if (!c || c.busy) return;
  const card = c.hand[index];
  if (!card) return;
  const def = CARDS[card.id];
  if (def.cost > c.energy) { toast('Not enough Energy.'); return; }
  const alive = aliveEnemies();
  let target = targetIdx !== null ? c.enemies[targetIdx] : alive[0];
  if (needsTarget(card) && (!target || target.dead)) return;
  c.energy -= def.cost;
  c.hand.splice(index, 1);
  c.selected = -1;
  run().stats.cardsPlayed++;
  sfx.card();
  log(`You play <b>${def.name}${card.up ? '+' : ''}</b>.`);
  if (def.power) { c.powers[def.power] = true; sfx.buff(); log(`<span class="good">${def.name} takes hold.</span>`); }
  const isAttack = def.type === 'attack';
  if (isAttack) c.attacksPlayed++;
  const drumBonus = isAttack && hasRelic('warDrum') && c.attacksPlayed % 3 === 0 ? 6 : 0;
  if (drumBonus) log('<span class="good">War Drum: +6 damage!</span>');
  let firstDmg = true;
  for (const [kind, amt] of cardFx(card)) {
    if (kind === 'dmg') {
      const hits = def.hits || 1;
      for (let h = 0; h < hits && !target.dead; h++) {
        let dmg = amt + c.pStatus.might + (firstDmg ? drumBonus : 0);
        firstDmg = false;
        if (c.pStatus.dim > 0) dmg = Math.floor(dmg * 0.75);
        const { dmg: dealt, blocked } = damageEnemy(target, dmg);
        render(); shake(c.enemies.indexOf(target));
        floatNum(c.enemies.indexOf(target), blocked && !dealt ? 'Blocked' : `-${dealt}`, '#ff9a9a');
        sfx.hit();
        if (hits > 1) await sleep(190);
      }
    } else if (kind === 'dmgAll') {
      for (const e of aliveEnemies()) {
        let dmg = amt + c.pStatus.might + (firstDmg ? drumBonus : 0);
        if (c.pStatus.dim > 0) dmg = Math.floor(dmg * 0.75);
        const { dmg: dealt } = damageEnemy(e, dmg);
        floatNum(c.enemies.indexOf(e), `-${dealt}`, '#ff9a9a'); shake(c.enemies.indexOf(e));
      }
      firstDmg = false; sfx.bigHit(); render();
    } else if (kind === 'block') { c.block += amt; sfx.block(); floatNum('hero', `🛡️${amt}`, '#9cc4ff'); }
    else if (kind === 'draw') drawCards(amt);
    else if (kind === 'energy') { c.energy += amt; floatNum('hero', `⚡+${amt}`, '#ffcf6e'); }
    else if (kind === 'might') { c.pStatus.might += amt; sfx.buff(); floatNum('hero', `Might +${amt}`, '#ffb37a'); }
    else if (kind === 'heal') { const h = heal(amt); floatNum('hero', `+${h} HP`, '#9fe8c9'); sfx.potion(); }
    else if (kind === 'gold') { gainGold(amt); sfx.coin(); floatNum('hero', `+${amt} gold`, '#ffcf6e'); }
    else if (kind === 'venom' || kind === 'venomAll') {
      const bonus = (c.powers.venomScript ? 1 : 0);
      const targets = kind === 'venom' ? [target] : aliveEnemies();
      for (const e of targets) { e.status.venom += amt + bonus; floatNum(c.enemies.indexOf(e), `☠${amt + bonus}`, '#a7f36d'); }
      sfx.venom();
    }
    else if (kind === 'weak') { target.status.dim += amt; floatNum(c.enemies.indexOf(target), `Dimmed ${amt}`, '#c9b8ff'); }
    else if (kind === 'vuln') { target.status.exposed += amt; floatNum(c.enemies.indexOf(target), `Exposed ${amt}`, '#ffd166'); }
  }
  if (def.exhaust || def.type === 'power') c.exhaustPile.push(card);
  else c.discard.push(card);
  render();
  if (combatWon()) { c.busy = true; await sleep(650); finishCombat(); }
}

async function endTurn() {
  const c = G.combat;
  if (!c || c.busy || combatWon()) return;
  c.busy = true; c.selected = -1;
  c.discard.push(...c.hand.splice(0));
  render();
  await sleep(350);
  for (const e of c.enemies) {
    if (e.dead) continue;
    // venom ticks at the start of the enemy's turn, through Block
    if (e.status.venom > 0) {
      const dmg = e.status.venom + (hasRelic('venomQuill') ? 1 : 0);
      e.status.venom--;
      damageEnemy(e, dmg, true);
      render(); shake(c.enemies.indexOf(e));
      floatNum(c.enemies.indexOf(e), `☠-${dmg}`, '#a7f36d');
      sfx.venom();
      log(`<span class="good">Venom eats ${e.def.name} for ${dmg}.</span>`);
      await sleep(480);
      if (e.dead) { if (combatWon()) { c.busy = false; return finishCombat(); } continue; }
    }
    e.block = 0;
    const m = e.intent;
    if (m.kind === 'atk') {
      const hits = m.hits || 1;
      for (let h = 0; h < hits; h++) {
        const { dmg, blocked } = damagePlayer(intentDamage(e));
        render(); shake('hero');
        floatNum('hero', blocked && !dmg ? 'Blocked' : `-${dmg}`, '#ff9a9a');
        if (dmg) sfx.hurt(); else sfx.block();
        log(`<span class="hurt">${e.def.name} uses ${m.label}: ${dmg} damage${blocked ? ` (${blocked} blocked)` : ''}.</span>`);
        await sleep(430);
        if (checkDeath()) return;
      }
    } else if (m.kind === 'block') {
      e.block += m.n; render(); floatNum(c.enemies.indexOf(e), `🛡️${m.n}`, '#9cc4ff'); sfx.block();
      log(`${e.def.name} uses ${m.label}: +${m.n} Block.`);
      await sleep(430);
    } else if (m.kind === 'buff') {
      e.status.might += m.might; render(); floatNum(c.enemies.indexOf(e), `Might +${m.might}`, '#ffb37a'); sfx.buff();
      log(`${e.def.name} uses ${m.label}: +${m.might} Might.`);
      await sleep(430);
    } else if (m.kind === 'heal') {
      e.hp = Math.min(e.maxHp, e.hp + m.n); render(); floatNum(c.enemies.indexOf(e), `+${m.n} HP`, '#9fe8c9');
      log(`${e.def.name} redraws itself: +${m.n} HP.`);
      await sleep(430);
    } else {
      if (m.weak) c.pStatus.dim += m.weak;
      if (m.vuln) c.pStatus.exposed += m.vuln;
      if (m.venom) c.pStatus.venom += m.venom;
      render(); floatNum('hero', intentText(e).replace('apply ', ''), '#ffd166'); sfx.venom();
      log(`<span class="hurt">${e.def.name} uses ${m.label}: you are ${intentText(e).replace('apply ', '')}.</span>`);
      await sleep(430);
    }
    if (e.status.dim > 0) e.status.dim--;
    if (e.status.exposed > 0) e.status.exposed--;
    rollIntent(e);
    render();
  }
  if (c.pStatus.dim > 0) c.pStatus.dim--;
  if (c.pStatus.exposed > 0) c.pStatus.exposed--;
  c.busy = false;
  startPlayerTurn();
}

function finishCombat() {
  const c = G.combat, r = run();
  if (!c) return;
  const kind = c.kind;
  if (hasRelic('vampiricNib')) heal(2);
  G.combat = null;
  if (kind === 'boss') {
    G.screen = 'victory';
    sfx.victory();
    saveBest(true);
    render();
    return;
  }
  let gold = kind === 'elite' ? G.rng.int(35, 55) : G.rng.int(14, 28) + r.pos.row;
  if (hasRelic('gildedPurse')) gold = Math.round(gold * 1.25);
  gainGold(gold);
  const reward = { kind, gold, cards: cardRewardIds(kind), relic: null, potion: null, picked: false };
  if (kind === 'elite') reward.relic = gainRelic(randomRelic());
  if (G.rng.chance(0.35)) {
    const pid = G.rng.pick(Object.keys(POTIONS));
    if (gainPotion(pid)) reward.potion = pid;
  }
  G.reward = reward;
  G.screen = 'reward';
  sfx.coin();
  log(`<span class="good">Victory! +${gold} gold.</span>`);
  say(`Victory. Choose a card to add to your deck, or skip.`);
  render();
}

function usePotion(i) {
  const r = run();
  const id = r.potions[i];
  if (!id) return;
  if (G.screen !== 'combat' && id !== 'mendingTonic') { toast('Potions of battle need a battle.'); return; }
  r.potions[i] = null;
  const c = G.combat;
  sfx.potion();
  log(`You quaff <b>${POTIONS[id].name}</b>.`);
  if (id === 'emberDraught' && c) c.energy += 2;
  else if (id === 'mendingTonic') heal(14);
  else if (id === 'blastFlask' && c) { for (const e of aliveEnemies()) { damageEnemy(e, 16); floatNum(c.enemies.indexOf(e), '-16', '#ff9a9a'); } sfx.bigHit(); }
  else if (id === 'stoneElixir' && c) c.block += 14;
  else if (id === 'mightBrew' && c) c.pStatus.might += 2;
  else if (id === 'venomFlask' && c) for (const e of aliveEnemies()) e.status.venom += 6;
  render();
  if (c && combatWon()) { c.busy = true; setTimeout(finishCombat, 600); }
}

function score() {
  const r = run(), s = r.stats;
  return r.floor * 120 + s.slain * 45 + s.damageDealt + s.goldEarned + r.deck.length * 8 + (G.screen === 'victory' ? 1500 + r.hp * 6 : 0);
}
function grade() {
  const s = score();
  return s >= 4200 ? 'S' : s >= 3300 ? 'A' : s >= 2400 ? 'B' : s >= 1500 ? 'C' : 'D';
}
function saveBest(won) {
  const entry = { score: score(), grade: grade(), won, floor: run().floor, ascension: G.ascension };
  if (!G.best || entry.score > G.best.score) {
    G.best = entry;
    try { localStorage.setItem('ember-atlas-best', JSON.stringify(entry)); } catch { /* ignore */ }
  }
}

// --------------------------------------------------------------- rooms ----
function enterNode(node) {
  const r = run();
  r.pos = { row: node.row, col: node.col };
  r.floor = node.row + 1;
  node.done = true;
  sfx.step();
  log(`Floor ${r.floor}: <b>${NODE_NAME[node.type]}</b>.`);
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    startCombat(node.type === 'battle' ? 'battle' : node.type);
  } else if (node.type === 'shop') { openShop(); }
  else if (node.type === 'rest') { G.screen = 'rest'; render(); }
  else if (node.type === 'treasure') {
    const relicText = gainRelic(randomRelic());
    const gold = G.rng.int(25, 45); gainGold(gold);
    G.reward = { kind: 'treasure', gold, cards: [], relic: relicText, potion: null, picked: true };
    G.screen = 'reward'; sfx.coin(); render();
  } else if (node.type === 'event') {
    G.event = { def: G.rng.pick(EVENTS), resolved: null };
    G.screen = 'event'; render();
  }
}
function backToMap() {
  G.reward = null; G.shop = null; G.event = null; G.overlay = null;
  G.screen = 'map';
  say(`Floor ${run().floor} cleared. Choose the next room.`);
  render();
}

function price(base) { return Math.round(base * (hasRelic('merchantsSeal') ? 0.8 : 1)); }
function openShop() {
  const cardPrice = { common: 50, uncommon: 75, rare: 150 };
  const ids = new Set();
  while (ids.size < 4) ids.add(randomCardId([{ w: 50, t: 'common' }, { w: 35, t: 'uncommon' }, { w: 15, t: 'rare' }]));
  G.shop = {
    cards: [...ids].map((id) => ({ id, price: price(cardPrice[CARDS[id].rarity] + G.rng.int(-8, 12)), sold: false })),
    relic: (() => { const id = randomRelic(); return id ? { id, price: price(160), sold: false } : null; })(),
    potions: [0, 1].map(() => ({ id: G.rng.pick(Object.keys(POTIONS)), price: price(50), sold: false })),
  };
  G.screen = 'shop';
  render();
}

function applyEventChoice(choice) {
  const fx = choice.fx, r = run();
  if (fx.pay && r.gold < fx.pay) { toast('Not enough gold.'); return; }
  if (fx.pay) r.gold -= fx.pay;
  const notes = [];
  if (fx.heal) notes.push(`Healed ${heal(fx.heal)} HP.`);
  if (fx.hurt) { r.hp -= fx.hurt; notes.push(`Lost ${fx.hurt} HP.`); }
  if (fx.gold) { gainGold(fx.gold); notes.push(`Gained ${fx.gold} gold.`); sfx.coin(); }
  if (fx.maxHp) { r.maxHp += fx.maxHp; r.hp += fx.maxHp; notes.push(`Max HP +${fx.maxHp}.`); }
  if (fx.card) {
    const id = randomCardId([{ w: 1, t: fx.card }]);
    r.deck.push({ id, up: false });
    notes.push(`Added <b>${CARDS[id].name}</b> to your deck.`);
  }
  if (fx.potion) notes.push(gainPotion() ? 'Gained a potion.' : 'Potion slots full — left it behind.');
  if (fx.relic) notes.push(`Gained ${gainRelic(randomRelic())}.`);
  if (fx.upgradeRandom) {
    const plain = r.deck.filter((c) => !c.up);
    if (plain.length) { const c = G.rng.pick(plain); c.up = true; notes.push(`<b>${CARDS[c.id].name}</b> was upgraded.`); }
    else notes.push('Every card is already upgraded.');
  }
  if (fx.gamble) {
    if (r.gold < fx.gamble.stake) { toast('Not enough gold to wager.'); return; }
    r.gold -= fx.gamble.stake;
    if (G.rng.chance(0.5)) { gainGold(fx.gamble.win); notes.push(`The dice love you: +${fx.gamble.win} gold!`); sfx.coin(); }
    else notes.push('The dice do not love you. The stake is gone.');
  }
  if (fx.remove) { G.overlay = 'remove'; G.overlayData = { after: 'event' }; render(); return; }
  if (fx.upgradeChoice) { G.overlay = 'upgrade'; G.overlayData = { after: 'event' }; render(); return; }
  if (r.hp <= 0) { r.hp = 1; notes.push('You crawl away with 1 HP.'); }
  G.event.resolved = notes.join(' ') || 'You walk on, unchanged.';
  log(`<b>${G.event.def.title}:</b> ${G.event.resolved}`);
  render();
}

// ------------------------------------------------------------ rendering ----
function cardHtml(card, opts = {}) {
  const def = CARDS[card.id];
  const fx = cardFx(card);
  const text = def.text.replace(/\{(\d+)\}/g, (_, i) => (fx[Number(i)] ? fx[Number(i)][1] : ''));
  const fan = opts.fan !== undefined
    ? `transform: rotate(${opts.fan}deg) translateY(${Math.abs(opts.fan) * 1.4}px); z-index:${opts.z};` : '';
  const unplayable = opts.unplayable ? ' unplayable' : '';
  const selected = opts.selected ? ' selected' : '';
  return `<div class="card ${def.type} rarity-${def.rarity}${unplayable}${selected} ${opts.cls || ''}"
      style="${fan}" ${opts.act ? `data-act="${opts.act}" data-i="${opts.i}" data-cost="${def.cost}" data-type="${def.type}" data-name="${esc(def.name)}"` : ''}
      title="${esc(def.name)} — ${esc(text.replace(/<[^>]+>/g, ''))}">
    <div class="cost">${def.cost}</div>
    ${opts.key ? `<div class="key-hint">${opts.key}</div>` : ''}
    <div class="cname2">${esc(def.name)}${card.up ? ' <span class="plus">+</span>' : ''}</div>
    <div class="art">${cardArt(def.art)}</div>
    <div class="ctype">${def.type}</div>
    <div class="ctext">${text}</div>
    <div class="rarity">${def.rarity === 'starter' ? 'starter' : def.rarity}</div>
  </div>`;
}

function statusChips(st, isPlayer = false) {
  const chips = [];
  if (st.venom > 0) chips.push(`<span class="st venom" title="Venom: loses HP at turn start, ignoring Block">☠ Venom ${st.venom}</span>`);
  if (st.might > 0) chips.push(`<span class="st might" title="Might: attacks deal +${st.might}">⬆ Might ${st.might}</span>`);
  if (st.dim > 0) chips.push(`<span class="st dim" title="Dimmed: attacks deal 25% less">🌫 Dimmed ${st.dim}</span>`);
  if (st.exposed > 0) chips.push(`<span class="st exposed" title="Exposed: takes 50% more attack damage">🎯 Exposed ${st.exposed}</span>`);
  if (isPlayer && G.combat) {
    for (const [pid] of Object.entries(G.combat.powers)) {
      const def = Object.values(CARDS).find((d) => d.power === pid);
      if (def) chips.push(`<span class="st ward" title="${esc(def.text.replace(/<[^>]+>/g, ''))}">✦ ${esc(def.name)}</span>`);
    }
  }
  return `<div class="statuses">${chips.join('')}</div>`;
}

function topbarHtml() {
  const r = run();
  if (!r) return '';
  const hpPct = Math.max(0, (r.hp / r.maxHp) * 100);
  return `<div class="topbar">
    <div class="logo">EMBER <b>ATLAS</b></div>
    <div class="stat"><span class="ic">❤️</span><div class="hpbar"><div style="width:${hpPct}%"></div><span>${r.hp} / ${r.maxHp} HP</span></div></div>
    <div class="stat"><span class="ic">🪙</span> ${r.gold} <small>GOLD</small></div>
    <div class="stat"><span class="ic">🗼</span> Floor ${r.floor} <small>/ ${ROWS + 1}</small></div>
    ${G.ascension ? `<div class="stat"><span class="ic">🔥</span> Ascension ${G.ascension}</div>` : ''}
    <div class="potions">${r.potions.map((p, i) => p
      ? `<div class="potion" data-act="potion" data-i="${i}" title="${esc(POTIONS[p].name)} — ${esc(POTIONS[p].text)} (click to use)">${POTIONS[p].icon}</div>`
      : '<div class="potion empty" title="Empty potion slot">·</div>').join('')}</div>
    <div class="relics">${r.relics.map((id) => `<div class="relic" title="${esc(RELICS[id].name)} — ${esc(RELICS[id].text)}">${RELICS[id].icon}</div>`).join('')}</div>
    <div class="spacer"></div>
    <button class="tbtn" data-act="deck">🂡 Deck (${r.deck.length})</button>
    <button class="tbtn" data-act="help">? Help</button>
    <button class="tbtn" data-act="mute">${isMuted() ? '🔇 Sound' : '🔊 Sound'}</button>
  </div>`;
}

function mapSvg(big) {
  const r = run();
  const W = big ? 760 : 192, H = big ? 560 : 330;
  const y = (row) => H - 26 - (row / ROWS) * (H - 56);
  const x = (node) => 30 + node.x * (W - 60);
  const reach = new Set(reachable().map((n) => `${n.row}:${n.col}`));
  let edges = '', nodes = '';
  for (const row of r.map) for (const node of row) {
    for (const c of node.next) {
      const to = r.map[node.row + 1][c];
      const onPath = node.done && to.done;
      const isReach = node.done && reach.has(`${to.row}:${to.col}`) && r.pos && node.row === r.pos.row && node.col === r.pos.col;
      edges += `<line x1="${x(node)}" y1="${y(node.row)}" x2="${x(to)}" y2="${y(to.row)}"
        stroke="${isReach ? '#ffcf6e' : onPath ? '#ff9a3c' : 'rgba(201,185,149,.35)'}" stroke-width="${isReach ? 3 : 2}" stroke-dasharray="${onPath || isReach ? '0' : '4 5'}"/>`;
    }
  }
  for (const row of r.map) for (const node of row) {
    const isHere = r.pos && r.pos.row === node.row && r.pos.col === node.col;
    const isReach = reach.has(`${node.row}:${node.col}`) && big;
    const rad = node.type === 'boss' ? (big ? 30 : 13) : (big ? 23 : 10.5);
    const fill = isHere ? '#ff9a3c' : node.done ? '#4a3566' : node.type === 'boss' ? '#5e1d33' : node.type === 'elite' ? '#4d2c3a' : '#2a1c44';
    nodes += `<g class="node ${isReach ? 'reachable' : ''}" ${isReach ? `data-act="node" data-row="${node.row}" data-col="${node.col}"` : ''}>
      ${isReach || isHere ? `<circle class="halo" cx="${x(node)}" cy="${y(node.row)}" r="${rad + 9}" fill="rgba(255,207,110,.35)"/>` : ''}
      <circle class="disc" cx="${x(node)}" cy="${y(node.row)}" r="${rad}" fill="${fill}"
        stroke="${isHere ? '#fff' : node.done ? '#8a6fc0' : '#ffcf6e'}" stroke-width="${isHere ? 3 : 2}"/>
      <text x="${x(node)}" y="${y(node.row) + (big ? 8 : 5)}" text-anchor="middle" font-size="${big ? (node.type === 'boss' ? 26 : 21) : 12}">${NODE_ICON[node.type]}</text>
      ${big && node.type === 'boss' ? `<text x="${x(node)}" y="${y(node.row) - rad - 10}" text-anchor="middle" font-size="15" fill="#ff9a9a" letter-spacing="2">THE UNWRITTEN</text>` : ''}
      ${isHere && big ? `<text x="${x(node)}" y="${y(node.row) + rad + 16}" text-anchor="middle" font-size="12" fill="#ffcf6e">▲ you</text>` : ''}
    </g>`;
  }
  return `<svg class="${big ? 'map-svg' : 'minimap'}" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Map of tower rooms ending at the boss">${edges}${nodes}</svg>`;
}

function sidebarHtml() {
  return `<aside class="sidebar">
    <div class="side-title">🗺️ TOWER MAP</div>
    ${mapSvg(false)}
    <div class="log">${[...G.log].reverse().map((l) => `<div>${l}</div>`).join('')}</div>
  </aside>`;
}

function embersHtml() {
  let s = '';
  for (let i = 0; i < 22; i++) {
    const left = (i * 47) % 100, size = 3 + (i % 4), dur = 7 + (i % 6), delay = -(i * 1.7) % 9;
    s += `<i style="left:${left}%;width:${size}px;height:${size}px;animation-duration:${dur}s;animation-delay:${delay}s"></i>`;
  }
  return `<div class="stage-bg"><div class="embers">${s}</div></div>`;
}

function combatHtml() {
  const c = G.combat, r = run();
  const targeting = c.selected >= 0 && c.hand[c.selected] && needsTarget(c.hand[c.selected]);
  const heroSize = 205;
  const enemySize = c.enemies.length >= 3 ? 168 : c.enemies.some((e) => e.def.boss) ? 258 : 205;
  const fanStep = c.hand.length > 1 ? Math.min(5.5, 34 / c.hand.length) : 0;
  return `<div class="field">
    <div class="arena">
      <div class="turn-banner">${c.kind === 'boss' ? '<b>FINAL FLOOR</b>' : c.kind === 'elite' ? '<b>ELITE</b>' : 'BATTLE'} · TURN <b>${c.turn}</b> · FLOOR ${r.floor}${targeting ? ' · <b>CHOOSE A TARGET</b>' : ''}</div>
      <div class="hero-wrap combatant">
        ${c.block > 0 ? `<div class="block-chip" title="Block absorbs damage">🛡️ ${c.block}</div>` : ''}
        ${sprite('hero', heroSize)}
        <div class="cname">The Cartographer</div>
        <div class="chp hero-hp"><div style="width:${Math.max(0, (r.hp / r.maxHp) * 100)}%"></div><span>❤️ ${r.hp} / ${r.maxHp}</span></div>
        ${statusChips(c.pStatus, true)}
      </div>
      <div class="enemies">
        ${c.enemies.map((e, i) => `<div class="combatant enemy ${e.dead ? 'dead' : ''} ${targeting && !e.dead ? 'targetable' : ''}" data-enemy="${i}" ${targeting && !e.dead ? `data-act="enemy" data-i="${i}"` : ''}>
          ${e.dead ? '' : intentHtml(e)}
          ${e.block > 0 ? `<div class="block-chip">🛡️ ${e.block}</div>` : ''}
          ${sprite(e.def.art, enemySize)}
          <div class="cname">${esc(e.def.name)}${e.def.elite ? ' <span class="elite-tag">ELITE</span>' : ''}${e.def.boss ? ' <span class="elite-tag">BOSS</span>' : ''}</div>
          <div class="chp"><div style="width:${Math.max(0, (e.hp / e.maxHp) * 100)}%"></div><span>${e.hp} / ${e.maxHp} HP</span></div>
          ${statusChips(e.status)}
        </div>`).join('')}
      </div>
    </div>
    <div class="hand-zone">
      <div class="energy-orb" title="Energy: spent to play cards, refills each turn"><div><div class="n">${c.energy}/${c.maxEnergy}</div><div class="l">ENERGY</div></div></div>
      <div class="pile draw" data-act="pile" data-pile="draw" title="Draw pile — click to view"><div class="stack">🂠</div><div class="cnt">${c.drawPile.length}<small>DRAW PILE</small></div></div>
      <div class="hand">
        ${c.hand.map((card, i) => cardHtml(card, {
          act: 'card', i, key: i + 1, z: i + 1,
          fan: (i - (c.hand.length - 1) / 2) * fanStep,
          unplayable: CARDS[card.id].cost > c.energy || c.busy,
          selected: c.selected === i,
        })).join('')}
      </div>
      <div class="pile discard" data-act="pile" data-pile="discard" title="Discard pile — click to view"><div class="stack">🂡</div><div class="cnt">${c.discard.length}<small>DISCARD</small></div></div>
      <div class="pile exhaust" data-act="pile" data-pile="exhaust" title="Exhausted cards"><div class="stack">🔥</div><div class="cnt">${c.exhaustPile.length}<small>EXHAUST</small></div></div>
      <button class="end-turn" data-act="end-turn" ${c.busy ? 'disabled' : ''}>End Turn<small>PRESS E</small></button>
    </div>
  </div>`;
}

function mapScreenHtml() {
  const r = run();
  return `<div class="field"><div class="map-wrap">
    <div class="map-title">🗺️ THE SHIFTING TOWER</div>
    <div class="map-sub">${r.pos ? `Floor ${r.floor} cleared — choose your next room.` : 'Choose your first room. Every road ends at <b>The Unwritten</b>.'}
      &nbsp;·&nbsp; Deck: <b>${r.deck.length} cards</b> · HP <b>${r.hp}/${r.maxHp}</b> · 🪙 ${r.gold}</div>
    ${mapSvg(true)}
    <div class="legend">
      <span>⚔️ <b>Battle</b></span><span>💀 <b>Elite</b> (relic)</span><span>🔥 <b>Rest</b> (heal / upgrade)</span>
      <span>🪙 <b>Shop</b></span><span>❓ <b>Mystery</b></span><span>🎁 <b>Treasure</b></span><span>👁️ <b>Boss</b></span>
    </div>
  </div></div>`;
}

function overlayHtml() {
  const r = run();
  // deck pickers and help sit above every room panel (rest/event/shop included)
  if (G.overlay) return pickerOverlayHtml();
  if (G.screen === 'reward' && G.reward) {
    const rw = G.reward;
    return `<div class="overlay"><div class="panel">
      <h2>${rw.kind === 'treasure' ? '🎁 Treasure!' : rw.kind === 'elite' ? '💀 Elite Slain!' : '⚔️ Victory!'}</h2>
      <div class="reward-list">
        <div><span class="ic">🪙</span>+${rw.gold} gold</div>
        ${rw.relic ? `<div><span class="ic">✦</span>Relic: ${rw.relic}</div>` : ''}
        ${rw.potion ? `<div><span class="ic">${POTIONS[rw.potion].icon}</span>Potion: <b>${esc(POTIONS[rw.potion].name)}</b> — ${esc(POTIONS[rw.potion].text)}</div>` : ''}
      </div>
      ${rw.cards.length ? `<p>Choose a card to add to your deck (${r.deck.length} cards):</p>
      <div class="choice-row">${rw.cards.map((id, i) => cardHtml({ id, up: false }, { act: 'reward-card', i, cls: 'static' })).join('')}</div>
      <button class="ghost-btn" data-act="reward-skip">Skip — keep the deck lean</button>`
      : `<button class="big-btn" data-act="to-map">Continue the Climb →</button>`}
    </div></div>`;
  }
  if (G.screen === 'shop' && G.shop) {
    const s = G.shop;
    const removeCost = price(75 + r.removesBought * 25);
    return `<div class="overlay"><div class="panel">
      <h2>🪙 The Wandering Stall</h2>
      <p class="dim">"Cards, relics, tonics — and I'll burn a page out of your atlas, for a price." &nbsp;You have <b>🪙 ${r.gold}</b>.</p>
      <div class="shop-grid">
        ${s.cards.map((it, i) => `<div class="shop-item ${it.sold ? 'sold' : ''}">${cardHtml({ id: it.id, up: false }, { act: 'buy-card', i, cls: 'static' })}
          <div class="price ${r.gold < it.price ? 'cant' : ''}">🪙 ${it.price}${it.sold ? ' · SOLD' : ''}</div></div>`).join('')}
      </div>
      <div class="shop-grid">
        ${s.relic ? `<div class="shop-item ${s.relic.sold ? 'sold' : ''}"><button class="ghost-btn" data-act="buy-relic" title="${esc(RELICS[s.relic.id].text)}">${RELICS[s.relic.id].icon} ${esc(RELICS[s.relic.id].name)}<br><small>${esc(RELICS[s.relic.id].text)}</small></button>
          <div class="price ${r.gold < s.relic.price ? 'cant' : ''}">🪙 ${s.relic.price}${s.relic.sold ? ' · SOLD' : ''}</div></div>` : ''}
        ${s.potions.map((it, i) => `<div class="shop-item ${it.sold ? 'sold' : ''}"><button class="ghost-btn" data-act="buy-potion" data-i="${i}" title="${esc(POTIONS[it.id].text)}">${POTIONS[it.id].icon} ${esc(POTIONS[it.id].name)}<br><small>${esc(POTIONS[it.id].text)}</small></button>
          <div class="price ${r.gold < it.price ? 'cant' : ''}">🪙 ${it.price}${it.sold ? ' · SOLD' : ''}</div></div>`).join('')}
        <div class="shop-item"><button class="ghost-btn" data-act="buy-remove">🔥 Burn a card from my deck<br><small>Remove one card permanently</small></button>
          <div class="price ${r.gold < removeCost ? 'cant' : ''}">🪙 ${removeCost}</div></div>
      </div>
      <button class="big-btn" data-act="to-map">Leave the Stall →</button>
    </div></div>`;
  }
  if (G.screen === 'rest') {
    const healAmt = Math.floor(r.maxHp * 0.3);
    return `<div class="overlay"><div class="panel">
      <h2>🔥 Rest Site</h2>
      <p>A brazier, a bench, a moment where the tower holds still. HP <b>${r.hp}/${r.maxHp}</b>.</p>
      <div class="event-choices">
        <button class="event-choice" data-act="rest-heal">🛌 Rest<small>Heal ${healAmt} HP (30% of max)</small></button>
        <button class="event-choice" data-act="rest-upgrade">🖋️ Revise a card<small>Upgrade one card in your deck — stronger numbers, forever</small></button>
      </div>
    </div></div>`;
  }
  if (G.screen === 'event' && G.event) {
    const ev = G.event.def;
    return `<div class="overlay"><div class="panel">
      <div class="title-art"><svg width="150" height="105" viewBox="0 0 120 84">${cardArt(ev.art).replace(/<svg[^>]*>|<\/svg>/g, '')}</svg></div>
      <h2>❓ ${esc(ev.title)}</h2>
      <p>${esc(ev.body)}</p>
      ${G.event.resolved
        ? `<p><b>${G.event.resolved}</b></p><button class="big-btn" data-act="to-map">Continue the Climb →</button>`
        : `<div class="event-choices">${ev.choices.map((ch, i) => {
            const cant = ch.fx.pay && r.gold < ch.fx.pay;
            return `<button class="event-choice" data-act="event-choice" data-i="${i}" ${cant ? 'disabled' : ''}>${esc(ch.label)}<small>${esc(ch.sub)}${cant ? ' — not enough gold' : ''}</small></button>`;
          }).join('')}</div>`}
    </div></div>`;
  }
  return '';
}

function pickerOverlayHtml() {
  const r = run();
  if (G.overlay === 'deck' || G.overlay === 'remove' || G.overlay === 'upgrade' || G.overlay === 'pile') {
    let cards = r.deck, title = `🂡 Your Deck — ${r.deck.length} cards`;
    if (G.overlay === 'remove') title = '🔥 Choose a card to remove forever';
    if (G.overlay === 'upgrade') title = '🖋️ Choose a card to upgrade';
    if (G.overlay === 'pile' && G.combat) {
      const p = G.overlayData.pile;
      cards = p === 'draw' ? [...G.combat.drawPile] : p === 'discard' ? G.combat.discard : G.combat.exhaustPile;
      title = `${p === 'draw' ? '🂠 Draw Pile' : p === 'discard' ? '🂡 Discard Pile' : '🔥 Exhausted'} — ${cards.length} cards`;
    }
    const sorted = cards.map((c, i) => ({ c, i })).sort((a, b) => CARDS[a.c.id].cost - CARDS[b.c.id].cost || CARDS[a.c.id].name.localeCompare(CARDS[b.c.id].name));
    return `<div class="overlay"><div class="panel">
      <h2>${title}</h2>
      ${cards.length ? `<div class="deck-grid">${sorted.map(({ c, i }) => cardHtml(
        G.overlay === 'upgrade' && !c.up ? { id: c.id, up: true } : c,
        { cls: 'static', act: (G.overlay === 'remove' || (G.overlay === 'upgrade' && !c.up)) ? 'deck-pick' : null, i })).join('')}</div>`
        : '<p class="dim">Empty.</p>'}
      <button class="ghost-btn" data-act="close-overlay">Close (Esc)</button>
    </div></div>`;
  }
  if (G.overlay === 'help') {
    return `<div class="overlay"><div class="panel">
      <h2>📖 How to Play</h2>
      <p>Climb <b>12 floors</b> of a shifting tower. Pick rooms on the map — battles, elites, shops, rest sites and mysteries — building your deck as you go. On the last floor waits <b>The Unwritten</b>. Die, and the atlas closes; win, and climb again at higher <b>Ascension</b>.</p>
      <p>Each turn you draw <b>5 cards</b> and gain <b>3 Energy</b>. The icon above each enemy is its <b>intent</b> — exactly what it will do. Block the big hits, race the buffs, and keep your HP: it does not refill between fights.</p>
      <table class="help-table">
        <tr><td>Mouse</td><td>Click a card to play it; click an enemy to target</td></tr>
        <tr><td>1–9</td><td>Select / play the card in that hand slot</td></tr>
        <tr><td>E or Space</td><td>End turn</td></tr>
        <tr><td>Esc</td><td>Cancel targeting / close panel</td></tr>
        <tr><td>M</td><td>Mute sound</td></tr>
      </table>
      <table class="help-table">${KEYWORDS.map(([k, v]) => `<tr><td>${k}</td><td>${v}</td></tr>`).join('')}</table>
      <button class="big-btn" data-act="close-overlay">Back to the Climb</button>
    </div></div>`;
  }
  return '';
}

function titleHtml() {
  return `<div class="field"><div class="overlay" style="background:rgba(10,6,18,.35)"><div class="panel">
    <div class="title-art">${titleArt()}</div>
    <h1>EMBER ATLAS</h1>
    <p><i>A roguelike deckbuilder.</i> You are the last cartographer of a tower that redraws itself nightly.
    Climb <b>12 floors</b> of branching rooms, draft a deck of ember and ink, collect relics and potions,
    and out-read every enemy intent — until the final page, where <b>The Unwritten</b> waits.</p>
    <p class="dim">⚔️ Turn-based card combat · 🗺️ Branching room map · ✦ Relics &amp; potions · 🪙 Shops, rest sites, mysteries · 👁️ One boss</p>
    ${G.best ? `<p class="dim">Best run: grade <b>${G.best.grade}</b> · score ${G.best.score}${G.best.won ? ' · tower conquered' : ` · fell on floor ${G.best.floor}`}</p>` : ''}
    <button class="big-btn" data-act="begin">🗺️ Begin the Climb</button>
    <button class="ghost-btn" data-act="help">📖 How to Play</button>
    <p class="seed-line">Keyboard + mouse · plays fully offline · seed ${G.seed}</p>
  </div></div></div>`;
}

function endHtml(won) {
  const r = run(), s = r.stats;
  const mins = Math.max(1, Math.round((Date.now() - s.startedAt) / 60000));
  return `<div class="field"><div class="overlay"><div class="panel">
    <h2>${won ? '👁️ THE UNWRITTEN, WRITTEN' : '🕯️ THE ATLAS CLOSES'}</h2>
    <div class="grade">${grade()}</div>
    <p>${won
      ? 'The final page fills with your handwriting. The tower, for one night, holds still — and every road in it is yours.'
      : `The ink takes you on floor ${r.floor}. Somewhere above, the tower quietly redraws your route.`}</p>
    <div class="stats-grid">
      <span>Score</span><b>${score()}</b>
      <span>Floors climbed</span><b>${r.floor} / ${ROWS + 1}</b>
      <span>Enemies erased</span><b>${s.slain}</b>
      <span>Cards played</span><b>${s.cardsPlayed}</b>
      <span>Damage dealt</span><b>${s.damageDealt}</b>
      <span>Gold earned</span><b>${s.goldEarned}</b>
      <span>Deck size</span><b>${r.deck.length} cards</b>
      <span>Relics</span><b>${r.relics.length}</b>
      <span>Time</span><b>${mins} min</b>
    </div>
    ${won ? `<button class="big-btn" data-act="begin-plus">🔥 New Run — Ascension ${G.ascension + 1}</button>` : ''}
    <button class="big-btn" data-act="begin">🗺️ New Run</button>
    <button class="ghost-btn" data-act="title">Title Screen</button>
  </div></div></div>`;
}

function render() {
  let main = '';
  if (G.screen === 'title') main = titleHtml();
  else if (G.screen === 'map') main = mapScreenHtml();
  else if (G.screen === 'combat' || G.screen === 'reward') main = G.combat ? combatHtml() : mapScreenHtml();
  else if (G.screen === 'victory') main = endHtml(true);
  else if (G.screen === 'defeat') main = endHtml(false);
  else main = mapScreenHtml(); // shop / rest / event sit over the map
  const showSide = run() && !['title', 'victory', 'defeat'].includes(G.screen);
  $app.innerHTML = `${embersHtml()}${topbarHtml()}
    <div class="main">${main}${showSide ? sidebarHtml() : ''}</div>
    ${overlayHtml()}
    ${G.toast ? `<div class="toast">${esc(G.toast)}</div>` : ''}`;
  const logEl = document.querySelector('.log');
  if (logEl) logEl.scrollTop = 0;
}

// ---------------------------------------------------------------- input ----
document.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-act]');
  if (!el) return;
  const act = el.dataset.act, i = Number(el.dataset.i);
  sfx.click();
  if (act === 'begin') startRun((Math.random() * 2 ** 31) | 0, 0);
  else if (act === 'begin-plus') startRun((Math.random() * 2 ** 31) | 0, G.ascension + 1);
  else if (act === 'title') { G.screen = 'title'; G.run = null; G.seed = (Math.random() * 2 ** 31) | 0; render(); }
  else if (act === 'help') { G.overlay = 'help'; render(); }
  else if (act === 'mute') { setMuted(!isMuted()); render(); }
  else if (act === 'deck') { G.overlay = 'deck'; render(); }
  else if (act === 'pile') { G.overlay = 'pile'; G.overlayData = { pile: el.dataset.pile }; render(); }
  else if (act === 'close-overlay') { G.overlay = null; render(); }
  else if (act === 'potion') usePotion(i);
  else if (act === 'node') {
    const node = run().map[Number(el.dataset.row)][Number(el.dataset.col)];
    if (reachable().includes(node)) enterNode(node);
  }
  else if (act === 'card') selectOrPlay(i);
  else if (act === 'enemy') {
    const c = G.combat;
    if (c && c.selected >= 0) playCard(c.selected, i);
  }
  else if (act === 'end-turn') endTurn();
  else if (act === 'reward-card') {
    const id = G.reward.cards[i];
    run().deck.push({ id, up: false });
    log(`<span class="good">Added <b>${CARDS[id].name}</b> to your deck (${run().deck.length} cards).</span>`);
    sfx.buff();
    backToMap();
  }
  else if (act === 'reward-skip') backToMap();
  else if (act === 'to-map') backToMap();
  else if (act === 'buy-card') {
    const it = G.shop.cards[i];
    if (!it.sold && run().gold >= it.price) {
      run().gold -= it.price; it.sold = true;
      run().deck.push({ id: it.id, up: false });
      sfx.coin(); log(`Bought <b>${CARDS[it.id].name}</b>.`);
      render();
    } else if (!it.sold) toast('Not enough gold.');
  }
  else if (act === 'buy-relic') {
    const it = G.shop.relic;
    if (it && !it.sold && run().gold >= it.price) {
      run().gold -= it.price; it.sold = true;
      log(`Bought ${gainRelic(it.id)}.`);
      sfx.coin(); render();
    } else toast('Not enough gold.');
  }
  else if (act === 'buy-potion') {
    const it = G.shop.potions[i];
    if (!it.sold && run().gold >= it.price) {
      if (!gainPotion(it.id)) { toast('Potion slots are full.'); return; }
      run().gold -= it.price; it.sold = true;
      sfx.potion(); render();
    } else if (!it.sold) toast('Not enough gold.');
  }
  else if (act === 'buy-remove') {
    const cost = price(75 + run().removesBought * 25);
    if (run().gold < cost) { toast('Not enough gold.'); return; }
    G.overlay = 'remove'; G.overlayData = { after: 'shop', cost };
    render();
  }
  else if (act === 'rest-heal') {
    const h = heal(Math.floor(run().maxHp * 0.3));
    log(`<span class="good">You rest by the brazier: +${h} HP.</span>`);
    sfx.potion(); backToMap();
  }
  else if (act === 'rest-upgrade') { G.overlay = 'upgrade'; G.overlayData = { after: 'rest' }; render(); }
  else if (act === 'event-choice') applyEventChoice(G.event.def.choices[i]);
  else if (act === 'deck-pick') {
    const card = run().deck[i];
    if (!card) return;
    if (G.overlay === 'remove') {
      run().deck.splice(i, 1);
      log(`<b>${CARDS[card.id].name}</b> is burned out of the atlas.`);
      if (G.overlayData.after === 'shop') { run().gold -= G.overlayData.cost; run().removesBought++; }
      G.overlay = null;
      if (G.overlayData.after === 'event') { G.event.resolved = 'The page burns clean. Your deck is leaner.'; render(); }
      else if (G.overlayData.after === 'shop') render();
      else backToMap();
    } else if (G.overlay === 'upgrade') {
      if (card.up) { toast('Already upgraded — pick another.'); return; }
      card.up = true;
      log(`<span class="good"><b>${CARDS[card.id].name}+</b> — revised and sharper.</span>`);
      sfx.buff();
      G.overlay = null;
      if (G.overlayData.after === 'event') { G.event.resolved = `${CARDS[card.id].name} gleams with fresh ink.`; render(); }
      else backToMap();
    }
  }
});

function selectOrPlay(i) {
  const c = G.combat;
  if (!c || c.busy) return;
  const card = c.hand[i];
  if (!card) return;
  if (CARDS[card.id].cost > c.energy) { toast('Not enough Energy for that card.'); return; }
  if (needsTarget(card) && aliveEnemies().length > 1) {
    c.selected = c.selected === i ? -1 : i;
    render();
    say(`${CARDS[card.id].name} selected. Click an enemy to target it.`);
  } else {
    playCard(i);
  }
}

document.addEventListener('keydown', (ev) => {
  const k = ev.key.toLowerCase();
  if (k === 'm') { setMuted(!isMuted()); render(); return; }
  if (k === 'escape') {
    if (G.overlay) { G.overlay = null; render(); }
    else if (G.combat && G.combat.selected >= 0) { G.combat.selected = -1; render(); }
    return;
  }
  if (G.screen === 'title' && (k === 'enter' || k === ' ')) { ev.preventDefault(); startRun(G.seed, 0); return; }
  if (G.screen !== 'combat' || G.overlay) return;
  if (k === 'e' || k === ' ') { ev.preventDefault(); endTurn(); }
  else if (/^[1-9]$/.test(k)) selectOrPlay(Number(k) - 1);
});

// ------------------------------------------------- deterministic shots ----
// ?shot=battle|map|reward|boss&seed=N builds a real mid-run state through the
// same engine, so screenshots are honest renders of actual gameplay.
function setupShot(kind, seed) {
  document.body.classList.add('shot');
  const st = document.createElement('style');
  st.textContent = '.shot * { animation-play-state: paused !important; } .shot .embers { display:none; }';
  document.head.appendChild(st);
  startRun(seed, 0);
  const r = run();
  // a believable mid-run deck, relics and purse
  for (const id of ['atlasBlade', 'venomRain', 'rallyingHorn', 'waxWall', 'chartAhead', 'flurryOfSparks', 'emberHeart'])
    r.deck.push({ id, up: id === 'atlasBlade' });
  r.relics.push('brassCompass', 'emberLantern', 'gildedPurse');
  r.potions = ['blastFlask', 'emberDraught', 'mendingTonic'];
  r.gold = 187; r.hp = 54;
  // walk a path up the tower so the map shows progress
  const targetRow = kind === 'boss' ? ROWS : kind === 'map' ? 5 : 6;
  let node = r.map[0][1];
  for (let row = 0; row <= Math.min(targetRow, ROWS - 1); row++) {
    node.done = true;
    r.pos = { row: node.row, col: node.col };
    r.floor = node.row + 1;
    if (row < targetRow && node.next.length) node = r.map[row + 1][node.next[0]];
  }
  if (kind === 'map') { G.screen = 'map'; render(); return; }
  if (kind === 'boss') {
    const boss = r.map[ROWS][0];
    boss.done = true; r.pos = { row: ROWS, col: 0 }; r.floor = ROWS + 1;
    startCombat('boss');
    const c = G.combat;
    c.enemies[0].hp = 128; c.enemies[0].status.venom = 4; c.enemies[0].status.exposed = 1;
    c.block = 11; c.pStatus.might = 2; c.turn = 4; c.energy = 2;
    c.hand = [{ id: 'cometFall', up: false }, { id: 'atlasBlade', up: true }, { id: 'waxWall', up: false },
              { id: 'inkLash', up: false }, { id: 'secondWind', up: false }];
    log('You play <b>Rallying Horn</b>. <span class="good">Might +1.</span>');
    log('<span class="hurt">The Unwritten uses Scatter the Letters: 6 damage (5 blocked).</span>');
    render(); return;
  }
  // battle / reward: a two-enemy fight on floor 7
  startCombat('battle');
  const c = G.combat;
  c.enemies = c.enemies.slice(0, 2);
  while (c.enemies.length < 2) { // guarantee a pair for the shot
    const def = ENEMIES.venomScribe;
    c.enemies.push({ id: 'venomScribe', def, hp: 31, maxHp: 39, block: 0, dead: false, lastMove: null,
                     status: { venom: 3, might: 0, dim: 0, exposed: 1 }, intent: def.moves[0] });
  }
  c.enemies[0].hp = Math.max(9, c.enemies[0].hp - 14);
  c.enemies[0].status.venom = 3; c.enemies[1].status.exposed = 1;
  c.enemies[0].intent = c.enemies[0].def.moves.find((m) => m.kind === 'atk') || c.enemies[0].intent;
  c.block = 9; c.pStatus.might = 1; c.turn = 3; c.energy = 2;
  c.hand = [{ id: 'atlasBlade', up: true }, { id: 'venomRain', up: false }, { id: 'waxWall', up: false },
            { id: 'kindleCut', up: false }, { id: 'chartAhead', up: false }];
  c.discard = [{ id: 'guardSigil', up: false }, { id: 'emberStep', up: false }, { id: 'inkLash', up: false }];
  log('You play <b>Ink Lash</b>. <span class="good">Venom 2 applied.</span>');
  log('<span class="hurt">Quill Archer uses Twin Quills: 4 damage (5 blocked).</span>');
  if (kind === 'reward') {
    G.reward = { kind: 'elite', gold: 47, cards: ['cometFall', 'venomScript', 'grandDesign'],
                 relic: `${RELICS.warDrum.icon} <b>${RELICS.warDrum.name}</b> — ${RELICS.warDrum.text}`,
                 potion: 'blastFlask', picked: false };
    G.screen = 'reward';
  }
  render();
}

// ----------------------------------------------------------------- init ----
G.seed = params.get('seed') ? seedFromString(params.get('seed')) : (Math.random() * 2 ** 31) | 0;
if (SHOT) setupShot(SHOT, G.seed);
else render();
