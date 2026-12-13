// Ember Atlas content: every card, enemy, relic, potion and event in the tower.
// Card effects are a tiny DSL: [kind, amount] pairs resolved by the combat engine.
// Kinds: dmg, dmgAll, block, draw, energy, venom, venomAll, weak, vuln, might,
// heal, gold, cull (draw then discard is not modelled; see 'draw'), focus (energy next turn).
// {0},{1} in text are filled from the effect amounts, so upgrades stay truthful.

export const CARDS = {
  // ---- starter deck ----
  kindleCut: { name: 'Kindle Cut', type: 'attack', rarity: 'starter', cost: 1, art: 'blade',
    fx: [['dmg', 6]], upFx: [['dmg', 9]], text: 'Deal <b>{0}</b> damage.' },
  guardSigil: { name: 'Guard Sigil', type: 'skill', rarity: 'starter', cost: 1, art: 'shield',
    fx: [['block', 5]], upFx: [['block', 8]], text: 'Gain <b>{0}</b> Block.' },
  emberStep: { name: 'Ember Step', type: 'skill', rarity: 'starter', cost: 1, art: 'boot',
    fx: [['block', 4], ['draw', 1]], upFx: [['block', 6], ['draw', 1]],
    text: 'Gain <b>{0}</b> Block. Draw <b>{1}</b> card.' },
  // ---- common attacks ----
  twinFangs: { name: 'Twin Fangs', type: 'attack', rarity: 'common', cost: 1, art: 'fangs', hits: 2,
    fx: [['dmg', 4]], upFx: [['dmg', 5]], text: 'Deal <b>{0}</b> damage twice.' },
  inkLash: { name: 'Ink Lash', type: 'attack', rarity: 'common', cost: 1, art: 'whip',
    fx: [['dmg', 5], ['venom', 2]], upFx: [['dmg', 7], ['venom', 3]],
    text: 'Deal <b>{0}</b> damage. Apply <b>{1}</b> <span class="kw">Venom</span>.' },
  shoulderBarge: { name: 'Shoulder Barge', type: 'attack', rarity: 'common', cost: 1, art: 'ram',
    fx: [['dmg', 7], ['block', 3]], upFx: [['dmg', 10], ['block', 4]],
    text: 'Deal <b>{0}</b> damage. Gain <b>{1}</b> Block.' },
  candleSweep: { name: 'Candle Sweep', type: 'attack', rarity: 'common', cost: 1, art: 'flame',
    fx: [['dmgAll', 4]], upFx: [['dmgAll', 6]], text: 'Deal <b>{0}</b> damage to ALL enemies.' },
  gloomDart: { name: 'Gloom Dart', type: 'attack', rarity: 'common', cost: 0, art: 'dart',
    fx: [['dmg', 3]], upFx: [['dmg', 5]], text: 'Deal <b>{0}</b> damage.' },
  heavyQuill: { name: 'Heavy Quill', type: 'attack', rarity: 'common', cost: 2, art: 'quill',
    fx: [['dmg', 13]], upFx: [['dmg', 17]], text: 'Deal <b>{0}</b> damage.' },
  exposeSeam: { name: 'Expose the Seam', type: 'attack', rarity: 'common', cost: 1, art: 'seam',
    fx: [['dmg', 5], ['vuln', 1]], upFx: [['dmg', 7], ['vuln', 2]],
    text: 'Deal <b>{0}</b> damage. Apply <b>{1}</b> <span class="kw">Exposed</span>.' },
  // ---- common skills ----
  waxWall: { name: 'Wax Wall', type: 'skill', rarity: 'common', cost: 1, art: 'wall',
    fx: [['block', 8]], upFx: [['block', 11]], text: 'Gain <b>{0}</b> Block.' },
  chartAhead: { name: 'Chart Ahead', type: 'skill', rarity: 'common', cost: 1, art: 'map',
    fx: [['draw', 2]], upFx: [['draw', 3]], text: 'Draw <b>{0}</b> cards.' },
  dimTheLamp: { name: 'Dim the Lamp', type: 'skill', rarity: 'common', cost: 1, art: 'lamp',
    fx: [['weak', 2]], upFx: [['weak', 3]],
    text: 'Apply <b>{0}</b> <span class="kw">Dimmed</span> to an enemy.' },
  venomVial: { name: 'Venom Vial', type: 'skill', rarity: 'common', cost: 1, art: 'vial',
    fx: [['venom', 5]], upFx: [['venom', 7]], text: 'Apply <b>{0}</b> <span class="kw">Venom</span>.' },
  secondWind: { name: 'Second Wind', type: 'skill', rarity: 'common', cost: 1, art: 'wind',
    fx: [['block', 5], ['energy', 1]], upFx: [['block', 7], ['energy', 1]],
    text: 'Gain <b>{0}</b> Block and <b>{1}</b> Energy.' },
  mendPage: { name: 'Mend the Page', type: 'skill', rarity: 'common', cost: 1, art: 'page', exhaust: true,
    fx: [['heal', 5]], upFx: [['heal', 8]], text: 'Heal <b>{0}</b> HP. <span class="kw">Exhaust</span>.' },
  // ---- uncommon ----
  atlasBlade: { name: 'Atlas Blade', type: 'attack', rarity: 'uncommon', cost: 2, art: 'atlas',
    fx: [['dmg', 10], ['draw', 1]], upFx: [['dmg', 13], ['draw', 1]],
    text: 'Deal <b>{0}</b> damage. Draw <b>{1}</b> card.' },
  venomRain: { name: 'Venom Rain', type: 'attack', rarity: 'uncommon', cost: 2, art: 'rain',
    fx: [['dmgAll', 5], ['venomAll', 2]], upFx: [['dmgAll', 7], ['venomAll', 3]],
    text: 'Deal <b>{0}</b> damage and apply <b>{1}</b> <span class="kw">Venom</span> to ALL enemies.' },
  flurryOfSparks: { name: 'Flurry of Sparks', type: 'attack', rarity: 'uncommon', cost: 1, art: 'sparks', hits: 3,
    fx: [['dmg', 3]], upFx: [['dmg', 4]], text: 'Deal <b>{0}</b> damage 3 times.' },
  soulHarvest: { name: 'Soul Harvest', type: 'attack', rarity: 'uncommon', cost: 1, art: 'scythe', exhaust: true,
    fx: [['dmg', 9], ['gold', 8]], upFx: [['dmg', 12], ['gold', 12]],
    text: 'Deal <b>{0}</b> damage. Gain <b>{1}</b> gold. <span class="kw">Exhaust</span>.' },
  bulwarkStance: { name: 'Bulwark Stance', type: 'skill', rarity: 'uncommon', cost: 2, art: 'bulwark',
    fx: [['block', 14]], upFx: [['block', 18]], text: 'Gain <b>{0}</b> Block.' },
  stokeTheFire: { name: 'Stoke the Fire', type: 'skill', rarity: 'uncommon', cost: 0, art: 'stoke', exhaust: true,
    fx: [['energy', 2]], upFx: [['energy', 3]],
    text: 'Gain <b>{0}</b> Energy. <span class="kw">Exhaust</span>.' },
  deepBreath: { name: 'Deep Breath', type: 'skill', rarity: 'uncommon', cost: 1, art: 'breath',
    fx: [['draw', 2], ['block', 4]], upFx: [['draw', 3], ['block', 5]],
    text: 'Draw <b>{0}</b> cards. Gain <b>{1}</b> Block.' },
  curseOfAsh: { name: 'Curse of Ash', type: 'skill', rarity: 'uncommon', cost: 1, art: 'ash',
    fx: [['weak', 1], ['vuln', 1]], upFx: [['weak', 2], ['vuln', 2]],
    text: 'Apply <b>{0}</b> <span class="kw">Dimmed</span> and <b>{1}</b> <span class="kw">Exposed</span>.' },
  mirrorGuard: { name: 'Mirror Guard', type: 'skill', rarity: 'uncommon', cost: 1, art: 'mirror',
    fx: [['block', 6], ['venom', 3]], upFx: [['block', 9], ['venom', 4]],
    text: 'Gain <b>{0}</b> Block. Apply <b>{1}</b> <span class="kw">Venom</span> to an enemy.' },
  rallyingHorn: { name: 'Rallying Horn', type: 'skill', rarity: 'uncommon', cost: 1, art: 'horn',
    fx: [['might', 1]], upFx: [['might', 2]],
    text: 'Gain <b>{0}</b> <span class="kw">Might</span> (attacks deal +{0}).' },
  bloodInk: { name: 'Blood Ink', type: 'skill', rarity: 'uncommon', cost: 0, art: 'bloodink', exhaust: true,
    fx: [['draw', 2]], upFx: [['draw', 3]], text: 'Draw <b>{0}</b> cards. <span class="kw">Exhaust</span>.' },
  // ---- powers ----
  emberHeart: { name: 'Ember Heart', type: 'power', rarity: 'uncommon', cost: 1, art: 'heart',
    fx: [], upFx: [], power: 'emberHeart',
    text: 'At the start of your turn, gain <b>1</b> extra Energy.' },
  venomScript: { name: 'Venom Script', type: 'power', rarity: 'uncommon', cost: 1, art: 'script',
    fx: [], upFx: [], power: 'venomScript',
    text: 'Whenever you apply <span class="kw">Venom</span>, apply <b>1</b> more.' },
  ironMargin: { name: 'Iron Margin', type: 'power', rarity: 'uncommon', cost: 1, art: 'margin',
    fx: [], upFx: [], power: 'ironMargin',
    text: 'At the start of your turn, gain <b>4</b> Block.' },
  // ---- rare ----
  cometFall: { name: 'Comet Fall', type: 'attack', rarity: 'rare', cost: 3, art: 'comet',
    fx: [['dmgAll', 16]], upFx: [['dmgAll', 21]],
    text: 'Deal <b>{0}</b> damage to ALL enemies.' },
  executionersMark: { name: "Executioner's Mark", type: 'attack', rarity: 'rare', cost: 2, art: 'mark',
    fx: [['dmg', 18], ['vuln', 2]], upFx: [['dmg', 24], ['vuln', 2]],
    text: 'Deal <b>{0}</b> damage. Apply <b>{1}</b> <span class="kw">Exposed</span>.' },
  thousandCuts: { name: 'Thousand Cuts', type: 'attack', rarity: 'rare', cost: 2, art: 'cuts', hits: 5,
    fx: [['dmg', 3]], upFx: [['dmg', 4]], text: 'Deal <b>{0}</b> damage 5 times.' },
  phoenixDraft: { name: 'Phoenix Draft', type: 'skill', rarity: 'rare', cost: 2, art: 'phoenix', exhaust: true,
    fx: [['heal', 10], ['draw', 2]], upFx: [['heal', 14], ['draw', 2]],
    text: 'Heal <b>{0}</b> HP. Draw <b>{1}</b> cards. <span class="kw">Exhaust</span>.' },
  grandDesign: { name: 'Grand Design', type: 'skill', rarity: 'rare', cost: 2, art: 'design',
    fx: [['block', 10], ['draw', 2], ['energy', 1]], upFx: [['block', 13], ['draw', 2], ['energy', 1]],
    text: 'Gain <b>{0}</b> Block, draw <b>{1}</b> cards, gain <b>{2}</b> Energy.' },
  titanGrip: { name: 'Titan Grip', type: 'power', rarity: 'rare', cost: 2, art: 'titan',
    fx: [['might', 3]], upFx: [['might', 4]],
    text: 'Gain <b>{0}</b> <span class="kw">Might</span>.' },
  eternalFlame: { name: 'Eternal Flame', type: 'power', rarity: 'rare', cost: 2, art: 'eternal',
    fx: [], upFx: [], power: 'eternalFlame',
    text: 'At the start of your turn, deal <b>5</b> damage to ALL enemies.' },
  cartographersEye: { name: "Cartographer's Eye", type: 'power', rarity: 'rare', cost: 1, art: 'eye',
    fx: [], upFx: [], power: 'cartographersEye',
    text: 'Draw <b>1</b> extra card each turn.' },
};

export const STARTER_DECK = [
  'kindleCut', 'kindleCut', 'kindleCut', 'kindleCut',
  'guardSigil', 'guardSigil', 'guardSigil', 'guardSigil',
  'emberStep', 'inkLash',
];

// Enemy moves: atk {dmg,hits} | block {n} | buff {might} | debuff {weak|vuln|venom}
// | heal {n}. `w` is the weight; `once` moves fire a single time.
export const ENEMIES = {
  inkImp: { name: 'Ink Imp', art: 'imp', hp: [26, 32], tier: 1, moves: [
    { kind: 'atk', dmg: 6, w: 3, label: 'Scratch' }, { kind: 'debuff', weak: 1, w: 1, label: 'Smudge' },
    { kind: 'atk', dmg: 4, hits: 2, w: 2, label: 'Double Dab' }] },
  waxMoth: { name: 'Wax Moth', art: 'moth', hp: [24, 30], tier: 1, moves: [
    { kind: 'atk', dmg: 7, w: 3, label: 'Wing Buffet' }, { kind: 'block', n: 7, w: 2, label: 'Wax Coat' }] },
  paperWraith: { name: 'Paper Wraith', art: 'wraith', hp: [30, 36], tier: 1, moves: [
    { kind: 'atk', dmg: 8, w: 3, label: 'Paper Cut' }, { kind: 'debuff', vuln: 1, w: 1, label: 'Unfold' }] },
  candleGolem: { name: 'Candle Golem', art: 'golem', hp: [44, 52], tier: 1, moves: [
    { kind: 'atk', dmg: 10, w: 3, label: 'Wax Slam' }, { kind: 'buff', might: 2, w: 1, label: 'Melt & Grow' },
    { kind: 'block', n: 10, w: 1, label: 'Harden' }] },
  quillArcher: { name: 'Quill Archer', art: 'archer', hp: [32, 38], tier: 2, moves: [
    { kind: 'atk', dmg: 9, w: 3, label: 'Quill Shot' }, { kind: 'atk', dmg: 5, hits: 2, w: 2, label: 'Twin Quills' },
    { kind: 'debuff', weak: 1, w: 1, label: 'Blinding Ink' }] },
  venomScribe: { name: 'Venom Scribe', art: 'scribe', hp: [36, 42], tier: 2, moves: [
    { kind: 'debuff', venom: 3, w: 2, label: 'Toxic Marginalia' }, { kind: 'atk', dmg: 8, w: 3, label: 'Nib Stab' },
    { kind: 'buff', might: 1, w: 1, label: 'Footnote' }] },
  atlasBeetle: { name: 'Atlas Beetle', art: 'beetle', hp: [58, 66], tier: 2, moves: [
    { kind: 'atk', dmg: 12, w: 3, label: 'Atlas Crush' }, { kind: 'block', n: 14, w: 2, label: 'Shell Chart' }] },
  mirrorKnight: { name: 'Mirror Knight', art: 'knight', hp: [52, 60], tier: 2, moves: [
    { kind: 'atk', dmg: 11, w: 3, label: 'Reflected Slash' }, { kind: 'block', n: 12, w: 2, label: 'Mirror Wall' },
    { kind: 'buff', might: 2, w: 1, label: 'Polish' }] },
  stormBinder: { name: 'Storm Binder', art: 'binder', hp: [46, 54], tier: 3, moves: [
    { kind: 'atk', dmg: 7, hits: 3, w: 2, label: 'Tri-Bolt' }, { kind: 'atk', dmg: 15, w: 2, label: 'Bound Lightning' },
    { kind: 'debuff', vuln: 2, w: 1, label: 'Grounding Sigil' }] },
  hollowCartographer: { name: 'Hollow Cartographer', art: 'hollow', hp: [64, 72], tier: 3, moves: [
    { kind: 'atk', dmg: 14, w: 3, label: 'Erase' }, { kind: 'debuff', weak: 2, w: 1, label: 'Fog the Map' },
    { kind: 'heal', n: 10, w: 1, label: 'Redraw' }] },
  // elites
  gildedSentinel: { name: 'Gilded Sentinel', art: 'sentinel', hp: [88, 96], tier: 2, elite: true, moves: [
    { kind: 'atk', dmg: 13, w: 3, label: 'Gilded Halberd' }, { kind: 'block', n: 16, w: 2, label: 'Vault Door' },
    { kind: 'buff', might: 2, w: 1, label: 'Tarnish Off' }] },
  twinFlameWitch: { name: 'Twin-Flame Witch', art: 'witch', hp: [78, 86], tier: 3, elite: true, moves: [
    { kind: 'atk', dmg: 8, hits: 2, w: 3, label: 'Twin Flames' }, { kind: 'debuff', venom: 4, w: 1, label: 'Ash Hex' },
    { kind: 'buff', might: 2, w: 1, label: 'Feed the Fire' }] },
  // boss
  theUnwritten: { name: 'The Unwritten', art: 'unwritten', hp: [185, 185], tier: 3, boss: true, moves: [
    { kind: 'atk', dmg: 16, w: 3, label: 'Blank Page Slam' },
    { kind: 'atk', dmg: 7, hits: 3, w: 2, label: 'Scatter the Letters' },
    { kind: 'debuff', weak: 2, w: 1, label: 'Writer\u2019s Block' },
    { kind: 'buff', might: 2, w: 1, label: 'Gather Ink' },
    { kind: 'block', n: 20, w: 1, label: 'Close the Cover' }] },
};

export const ENCOUNTERS = {
  1: [['inkImp', 'waxMoth'], ['paperWraith'], ['inkImp', 'inkImp'], ['candleGolem'], ['waxMoth', 'paperWraith']],
  2: [['quillArcher', 'inkImp'], ['venomScribe', 'waxMoth'], ['atlasBeetle'], ['mirrorKnight'],
      ['quillArcher', 'quillArcher'], ['venomScribe', 'paperWraith']],
  3: [['stormBinder', 'quillArcher'], ['hollowCartographer'], ['mirrorKnight', 'venomScribe'],
      ['stormBinder', 'stormBinder'], ['atlasBeetle', 'quillArcher']],
  elite: [['gildedSentinel'], ['twinFlameWitch'], ['gildedSentinel', 'inkImp']],
  boss: [['theUnwritten']],
};

export const RELICS = {
  brassCompass: { name: 'Brass Compass', icon: '🧭', text: 'Start each combat with 8 Block.' },
  emberLantern: { name: 'Ember Lantern', icon: '🏮', text: 'Draw 1 extra card on the first turn of combat.' },
  ironBookmark: { name: 'Iron Bookmark', icon: '🔖', text: 'Gain 1 Might at the start of each combat.' },
  venomQuill: { name: 'Venom Quill', icon: '🖋️', text: 'Your Venom deals 1 extra damage each tick.' },
  gildedPurse: { name: 'Gilded Purse', icon: '👛', text: 'Gain 25% more gold from battles.' },
  phoenixFeather: { name: 'Phoenix Feather', icon: '🪶', text: 'The first time you would die, heal to 30% HP instead.' },
  merchantsSeal: { name: "Merchant's Seal", icon: '🪙', text: 'Shop prices are 20% lower.' },
  warDrum: { name: 'War Drum', icon: '🥁', text: 'Every 3rd attack you play deals 6 extra damage.' },
  thickAtlas: { name: 'Thick Atlas', icon: '📕', text: 'Gain 12 Max HP. Heal 12 HP.' },
  pocketFurnace: { name: 'Pocket Furnace', icon: '🔥', text: 'Gain 1 Energy on the first turn of combat.' },
  vampiricNib: { name: 'Vampiric Nib', icon: '🩸', text: 'Heal 2 HP whenever you win a battle.' },
  luckyDie: { name: 'Lucky Die', icon: '🎲', text: 'Card rewards offer a 4th card.' },
};

export const POTIONS = {
  emberDraught: { name: 'Ember Draught', icon: '🧪', text: 'Gain 2 Energy.' },
  mendingTonic: { name: 'Mending Tonic', icon: '🍵', text: 'Heal 14 HP.' },
  blastFlask: { name: 'Blast Flask', icon: '💥', text: 'Deal 16 damage to ALL enemies.' },
  stoneElixir: { name: 'Stone Elixir', icon: '🛡️', text: 'Gain 14 Block.' },
  mightBrew: { name: 'Might Brew', icon: '💪', text: 'Gain 2 Might.' },
  venomFlask: { name: 'Venom Flask', icon: '☠️', text: 'Apply 6 Venom to ALL enemies.' },
};

export const EVENTS = [
  { id: 'fountain', title: 'The Ink Fountain', art: 'fountain',
    body: 'A fountain burbles with warm, golden ink. Your reflection in it is holding a card you do not own — yet.',
    choices: [
      { label: 'Drink deeply', sub: 'Heal 18 HP', fx: { heal: 18 } },
      { label: 'Dip a page in', sub: 'Gain a random uncommon card', fx: { card: 'uncommon' } },
      { label: 'Fill a flask', sub: 'Gain a random potion', fx: { potion: true } },
    ] },
  { id: 'shrine', title: 'Shrine of the First Draft', art: 'shrine',
    body: 'Candles gutter around a lectern. The shrine accepts revisions: something old for something sharper.',
    choices: [
      { label: 'Offer a card to the flame', sub: 'Remove a card from your deck', fx: { remove: true } },
      { label: 'Pray over your deck', sub: 'Upgrade a random card', fx: { upgradeRandom: true } },
      { label: 'Leave an offering of gold', sub: 'Pay 40 gold, heal 25 HP', fx: { pay: 40, heal: 25 } },
    ] },
  { id: 'gambler', title: 'The Dice Cartographer', art: 'dice',
    body: '"Every road is a wager," grins the cartographer, rolling bone dice across a map of nowhere. "Care to redraw yours?"',
    choices: [
      { label: 'Wager 50 gold', sub: '50% chance to win 130 gold', fx: { gamble: { stake: 50, win: 130 } } },
      { label: 'Buy his spare compass', sub: 'Pay 90 gold, gain a relic', fx: { pay: 90, relic: true } },
      { label: 'Walk on', sub: 'Nothing happens', fx: {} },
    ] },
  { id: 'library', title: 'The Sunken Library', art: 'library',
    body: 'Shelves rise out of black water. One book is chained open, its pages turning by themselves, faster and faster.',
    choices: [
      { label: 'Read the chained book', sub: 'Gain a rare card, lose 8 HP', fx: { card: 'rare', hurt: 8 } },
      { label: 'Skim the dry shelves', sub: 'Gain a common card and 30 gold', fx: { card: 'common', gold: 30 } },
      { label: 'Rest among the stacks', sub: 'Heal 12 HP', fx: { heal: 12 } },
    ] },
  { id: 'forge', title: 'The Ember Forge', art: 'forge',
    body: 'A forge with no smith, bellows pumping on their own. The anvil is exactly the shape of an open atlas.',
    choices: [
      { label: 'Forge your finest card', sub: 'Upgrade a card of your choice', fx: { upgradeChoice: true } },
      { label: 'Melt down your purse', sub: 'Pay 60 gold, gain a relic', fx: { pay: 60, relic: true } },
      { label: 'Warm your hands', sub: 'Heal 10 HP', fx: { heal: 10 } },
    ] },
  { id: 'mirror', title: 'The Mirror Landing', art: 'mirror',
    body: 'Your reflection steps half a pace closer than it should. It mouths: "Trade?"',
    choices: [
      { label: 'Trade blood for ink', sub: 'Lose 10 HP, gain 90 gold', fx: { hurt: 10, gold: 90 } },
      { label: 'Trade gold for vigor', sub: 'Pay 70 gold, gain 8 Max HP', fx: { pay: 70, maxHp: 8 } },
      { label: 'Cover the mirror', sub: 'Gain a potion', fx: { potion: true } },
    ] },
];

export const KEYWORDS = [
  ['Block', 'Absorbs damage. Fades at the start of your turn.'],
  ['Venom', 'At the start of its turn, the bearer loses HP equal to Venom, then Venom drops by 1. Ignores Block.'],
  ['Might', 'Attacks deal +1 damage per Might, per hit.'],
  ['Dimmed', 'Attacks deal 25% less damage. Drops by 1 each turn.'],
  ['Exposed', 'Takes 50% more damage from attacks. Drops by 1 each turn.'],
  ['Exhaust', 'Removed for the rest of the combat after playing.'],
  ['Intent', 'The icon above an enemy is exactly what it will do on its turn. Plan around it.'],
];
