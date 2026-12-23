// Rust Ramen · data tables.
// Every item, recipe, dish and machine is GENERATED from the tables below, so adding one material tier,
// base item, add-on, dish add-on or machine family automatically creates many new crafts and builds.
// IDs are deterministic (same tables -> same ids), so saves stay valid.
(function () {
'use strict';
const RR = window.RR = window.RR || {};
const ITEMS = {}, RECIPES = [], RECIPE = {}, USED_IN = {};
const add = (id, o) => (ITEMS[id] = Object.assign({ id, w: 0.2, stack: true }, o));
const rec = (r) => { r.id = r.id || r.out; r.q = r.q || 1; RECIPES.push(r); RECIPE[r.id] = r;
  for (const [i] of r.ins) (USED_IN[i] = USED_IN[i] || []).push(r.id); return r; };

// ---------- raw materials (found by scavenging) ----------
// id, name, weight kg, icon glyph, colour, description
const RAW = [
  ['scrap', 'Scrap Metal', .5, 'plate', '#9a6a4a', 'Bent sheet and offcuts. The base of almost everything.'],
  ['wire', 'Copper Wire', .15, 'coil', '#c9773a', 'Stripped copper. Power runs on it.'],
  ['rubber', 'Rubber', .3, 'tire', '#4a4644', 'Old tyre and hose rubber. Seals, grips and wheels.'],
  ['plastic', 'Plastic', .15, 'bottle', '#7aa6c2', 'Tubs, crates and bottle shards.'],
  ['glass', 'Glass', .3, 'lens', '#a8d0cf', 'Jar glass and windscreen chips.'],
  ['battery', 'Battery', .5, 'battery', '#c7b23a', 'Half-dead batteries. Enough left to be useful.'],
  ['board', 'Circuit Board', .15, 'chip', '#4f8a4a', 'Pulled from dead electronics.'],
  ['motor', 'Salvaged Motor', 1.4, 'motor', '#6c7f8f', 'A small electric motor that still turns.'],
  ['fabric', 'Fabric', .15, 'cloth', '#b08a6a', 'Rags, seat covers and tarp.'],
  ['fuel', 'Fuel Can', 1, 'fuel', '#c4452f', 'A sloshing can of old petrol.'],
  ['cardboard', 'Cardboard', .1, 'box', '#b8925a', 'Burns fast. Good for getting a fire going.'],
  ['wood', 'Wood Plank', .5, 'plank', '#8c6239', 'Pallet wood. Burns steadily.'],
  ['alu', 'Aluminium Scrap', .2, 'can', '#c0c6cc', 'Cans and window frames.'],
  ['bolts', 'Nuts & Bolts', .05, 'bolt', '#8f8f8f', 'Fasteners. Also ammunition for slingshots and crossbows.'],
  ['junk', 'Mixed Junk', .8, 'junk', '#7a6f60', 'A tangle of everything. Sort or shred it for materials.'],
  ['cable', 'Old Cable', .4, 'coil', '#3d3d3d', 'Insulated cable. Strip it for copper.'],
  ['chem', 'Chemical Jug', 1, 'jug', '#9bc53d', 'Something industrial. Handle with care.'],
  ['magnet', 'Rare Magnet', .3, 'magnet', '#b04a6a', 'Strong magnets from hard drives and speakers. Rare.'],
  ['alloyshard', 'Alloy Shard', .4, 'shard', '#9fc3e0', 'Light, hard aerospace metal. Found deep in the pit.'],
  ['gold', 'Gold Contacts', .05, 'chip', '#e2b83a', 'Gold-plated pins. Precious in electronics.'],
  ['pristine', 'Pristine Parts', .3, 'gear', '#efe3cc', 'Barely used fittings. Raise the quality of whatever you craft next.'],
  ['bottle', 'Empty Bottle', .1, 'bottle', '#9fb7c4', 'Fill it at any water machine.'],
  ['water_dirty', 'Dirty Water', .6, 'bottle', '#8a8a5a', 'Drinkable, if you like getting sick. Filter or boil it.'],
  ['water_clean', 'Clean Water', .6, 'bottle', '#5fb0e0', 'Safe to drink.'],
  ['neutralizer', 'Neutralizer', 1, 'jug', '#7ad7c7', 'Pour five into the runoff pond to clean it up.'],
  ['feed', 'Chicken Feed', .3, 'bag', '#d8c070', 'Keeps a coop laying.'],
  ['blueprint', 'Item Blueprint', .05, 'paper', '#5f8fd0', 'Use it to learn a set of new recipes.'],
  ['mblueprint', 'Machine Blueprint', .05, 'paper', '#d0803a', 'Use it to unlock the next tier of a machine.'],
];
for (const [id, n, w, g, c, d] of RAW) add(id, { n, w, g, c, d, cat: 'material' });
// seeds
for (const [id, n, crop, c] of [['seed_potato', 'Potato Eyes', 'potato', '#a08050'], ['seed_tomato', 'Tomato Seeds', 'tomato', '#d04a3a'],
  ['seed_pepper', 'Pepper Seeds', 'pepper', '#d0a030'], ['seed_onion', 'Onion Sets', 'green_onion', '#7ab050'], ['spores', 'Mushroom Spores', 'mushroom', '#b0a090']])
  add(id, { n, w: .02, g: 'seed', c, cat: 'seed', crop, d: 'Plant in a greenhouse.' });
// truck parts: the way out
RR.TRUCK = [['p_engine', 'Engine Block', 1], ['p_gearbox', 'Gearbox', 1], ['p_axle', 'Drive Axle', 1], ['p_tire', 'Truck Tyre', 4], ['p_radiator', 'Radiator', 1],
  ['p_ecu', 'Engine Computer', 1], ['p_fuelpump', 'Fuel Pump', 1], ['p_tbattery', 'Truck Battery', 1], ['p_steering', 'Steering Column', 1], ['fuel', 'Fuel Can', 10]];
for (const [id, n] of RR.TRUCK) if (!ITEMS[id]) add(id, { n, w: 4, g: 'engine', c: '#c06a3a', cat: 'truck', d: 'A part for the broken truck by the gate.' });

// ---------- food ----------
// id, name, hunger, thirst, warmth, shelf life in days (0 = never), glyph, colour, tags
const FOOD = [
  ['ramen_pack', 'Instant Ramen Pack', 8, -4, 0, 40, 'pack', '#e0b040', 'base:ramen'],
  ['spicy_pack', 'Spicy Ramen Pack', 8, -6, 0, 40, 'pack', '#d04a2a', 'base:spicy'],
  ['ramen_cup', 'Cup Noodles', 6, -2, 0, 40, 'cup', '#e8e0c8', 'base:cup'],
  ['rice', 'Rice Bag', 4, -2, 0, 0, 'bag', '#ece4d0', 'base:rice'],
  ['pasta', 'Dry Pasta', 4, -2, 0, 0, 'pack', '#e8c060', 'base:pasta'],
  ['beans', 'Canned Beans', 22, 2, 0, 60, 'can', '#a0583a', 'can'],
  ['soup', 'Canned Soup', 16, 12, 0, 60, 'can', '#c06040', 'can'],
  ['tuna', 'Canned Tuna', 18, 0, 0, 60, 'can', '#6a90b0', 'can add:fish'],
  ['canned_meat', 'Canned Pork', 22, -2, 0, 60, 'can', '#c0707a', 'can add:pork'],
  ['crackers', 'Crackers', 10, -5, 0, 30, 'pack', '#d8b878', ''],
  ['energy_bar', 'Energy Bar', 15, -2, 0, 50, 'bar', '#8a5a3a', 'buff:energy'],
  ['soda', 'Soda Can', 3, 20, 0, 80, 'can', '#c03040', 'drink'],
  ['bottled_water', 'Bottled Water', 0, 35, 0, 0, 'bottle', '#7ac0e8', 'drink empty:bottle'],
  ['chips', 'Bag of Chips', 8, -6, 0, 25, 'bag', '#e0a030', ''],
  ['candy', 'Candy', 6, -2, 0, 90, 'bar', '#e070b0', ''],
  ['cereal', 'Cereal Box', 12, -3, 0, 30, 'box', '#e0c040', ''],
  ['coffee', 'Coffee Packet', 0, -2, 0, 0, 'pack', '#5a3a2a', 'buff:coffee1'],
  ['hot_sauce', 'Hot Sauce', 1, -5, 4, 0, 'bottle', '#d03020', 'add:hot'],
  ['seasoning', 'Seasoning Packet', 0, -1, 0, 0, 'pack', '#c09050', 'add:season'],
  ['cheese', 'Cheese Packets', 8, -1, 0, 6, 'pack', '#f0c840', 'add:cheese'],
  ['egg', 'Egg', 6, 0, 0, 5, 'egg', '#f2e6cc', 'add:egg raw'],
  ['potato', 'Potato', 6, 0, 0, 8, 'veg', '#a8804a', 'add:veg crop'],
  ['tomato', 'Tomato', 5, 4, 0, 4, 'veg', '#d0402a', 'add:veg crop'],
  ['pepper', 'Pepper', 4, 2, 0, 5, 'veg', '#d0a020', 'add:veg crop'],
  ['green_onion', 'Green Onion', 2, 1, 0, 4, 'veg', '#6ab040', 'add:veg crop'],
  ['mushroom', 'Mushroom', 5, 0, 0, 3, 'veg', '#b8a088', 'add:mush crop'],
  ['rat_meat', 'Raw Rat Meat', 6, 0, 0, 1, 'meat', '#b05060', 'add:rat raw'],
  ['pigeon_meat', 'Raw Pigeon', 7, 0, 0, 1, 'meat', '#b06a60', 'add:pigeon raw'],
  ['fish', 'Raw Fish', 7, 0, 0, 1, 'fish', '#7a9ab0', 'add:fish raw'],
  // cooked simples
  ['cooked_rat', 'Roast Rat', 20, -2, 6, 2, 'meat', '#8a4a30', 'hot'],
  ['cooked_pigeon', 'Roast Pigeon', 22, -2, 6, 2, 'meat', '#9a5a30', 'hot'],
  ['grilled_fish', 'Grilled Fish', 24, 2, 6, 2, 'fish', '#c08a50', 'hot'],
  ['baked_potato', 'Baked Potato', 18, 0, 8, 3, 'veg', '#c09050', 'hot'],
  ['roast_pepper', 'Roasted Peppers', 10, 2, 4, 2, 'veg', '#c06020', 'hot'],
  ['fried_egg', 'Fried Egg', 12, 0, 4, 1, 'egg', '#f0d060', 'hot'],
  ['boiled_egg', 'Boiled Egg', 12, 0, 3, 3, 'egg', '#f4ecd8', ''],
  ['hot_beans', 'Hot Beans', 26, 2, 14, 1.5, 'bowl', '#a0583a', 'hot'],
  ['hot_soup', 'Hot Soup', 18, 18, 16, 1.5, 'bowl', '#c06040', 'hot'],
  ['tomato_soup', 'Tomato Soup', 16, 22, 14, 1.5, 'bowl', '#d04a2a', 'hot'],
  ['brewed_coffee', 'Brewed Coffee', 0, 14, 8, .5, 'cup', '#5a3a2a', 'hot buff:coffee'],
  ['rat_jerky', 'Rat Jerky', 16, -6, 0, 30, 'meat', '#6a3a2a', ''],
  ['pigeon_jerky', 'Pigeon Jerky', 18, -6, 0, 30, 'meat', '#7a4a2a', ''],
  ['smoked_fish', 'Smoked Fish', 20, -4, 0, 25, 'fish', '#9a6a3a', ''],
  ['trail_mix', 'Junk Trail Mix', 20, -6, 0, 60, 'bag', '#b08050', 'buff:energy'],
  ['junk_stew', 'Junk Stew', 16, 10, 10, 1, 'bowl', '#7a6a4a', 'hot'],
];
const FOODS = {};
for (const [id, n, hun, thi, warm, spoil, g, c, tags] of FOOD) {
  const t = tags.split(' ').filter(Boolean), o = { hun, thi, warm, spoil, tags: t };
  for (const x of t) { const [a, b] = x.split(':'); if (b) o[a] = b; else o[x] = true; }
  FOODS[id] = o; add(id, { n, w: .3, g, c, cat: 'food', food: o });
}

// ---------- material tiers (crafted items) ----------
RR.TIERS = [
  { k: 'scrap', n: 'Scrap', stock: 'scrap', c: '#a0623a', m: 1, dur: 1, stt: 0 },
  { k: 'rust', n: 'Rusted Steel', stock: 'steel', c: '#7a4a34', m: 1.25, dur: 1.6, stt: 1 },
  { k: 'alu', n: 'Salvaged Aluminium', stock: 'alusheet', c: '#b8c0c8', m: 1.5, dur: 2.3, stt: 2 },
  { k: 'cu', n: 'Copper-Wired', stock: 'cucoil', c: '#c9773a', m: 1.8, dur: 3.2, stt: 3 },
  { k: 'reinf', n: 'Reinforced', stock: 'reinf', c: '#4a5058', m: 2.2, dur: 4.5, stt: 4 },
  { k: 'alloy', n: 'Refined Alloy', stock: 'alloy', c: '#9fc3e0', m: 2.7, dur: 6, stt: 5 },
];
const TIERS = RR.TIERS;
// stock materials: the "metal" of each tier
add('steel', { n: 'Steel Plate', w: .6, g: 'plate', c: '#7a5040', cat: 'stock', d: 'Hammered from scrap. Tier 2 stock.' });
add('alusheet', { n: 'Aluminium Sheet', w: .3, g: 'plate', c: '#c8d0d8', cat: 'stock', d: 'Melted cans, rolled flat. Tier 3 stock.' });
add('cucoil', { n: 'Copper Core', w: .5, g: 'coil', c: '#d08040', cat: 'stock', d: 'Wound copper on steel. Tier 4 stock.' });
add('reinf', { n: 'Reinforced Plate', w: .9, g: 'plate', c: '#4a5058', cat: 'stock', d: 'Layered steel and rubber. Tier 5 stock.' });
add('alloy', { n: 'Alloy Ingot', w: .4, g: 'ingot', c: '#a8d0f0', cat: 'stock', d: 'Refined pit alloy. Top tier stock.' });
rec({ out: 'steel', ins: [['scrap', 3]], st: 'workbench', stt: 1, time: 3, kind: 'craft', cat: 'stock' });
rec({ out: 'alusheet', ins: [['alu', 3]], st: 'forge', stt: 1, time: 4, kind: 'craft', cat: 'stock' });
rec({ out: 'cucoil', ins: [['wire', 4], ['steel', 1]], st: 'ebench', stt: 2, time: 5, kind: 'craft', cat: 'stock' });
rec({ out: 'reinf', ins: [['steel', 2], ['rubber', 1], ['bolts', 2]], st: 'forge', stt: 3, time: 6, kind: 'craft', cat: 'stock' });
rec({ out: 'alloy', ins: [['alloyshard', 3], ['reinf', 1]], st: 'forge', stt: 4, time: 8, kind: 'craft', cat: 'stock' });
rec({ out: 'bolts', q: 4, ins: [['scrap', 1]], st: null, stt: 0, time: 1.5, kind: 'craft', cat: 'stock' });
rec({ out: 'water_clean', ins: [['water_dirty', 1], ['cardboard', 1]], st: 'campfire', stt: 1, time: 6, kind: 'craft', cat: 'stock' });
rec({ out: 'neutralizer', ins: [['chem', 2], ['water_clean', 1]], st: 'chemstation', stt: 1, time: 8, kind: 'craft', cat: 'stock' });
rec({ out: 'feed', q: 3, ins: [['cereal', 1], ['crackers', 1]], st: 'kitchen', stt: 1, time: 3, kind: 'craft', cat: 'stock' });
rec({ out: 'trail_mix', ins: [['candy', 1], ['chips', 1], ['crackers', 1]], st: 'kitchen', stt: 1, time: 2, kind: 'craft', cat: 'stock' });

// ---------- intermediate components, one per material tier ----------
// key, name, glyph, ingredients (stock = this tier's stock; a comp key = same tier), station for electric parts
const COMPS = [
  ['gear', 'Gear', 'gear', 'stock2 bolts1', 'forge'],
  ['spring', 'Spring', 'spring', 'stock1 wire1', 'forge'],
  ['pipe', 'Pipe', 'pipe', 'stock2 rubber1', 'forge'],
  ['plate', 'Plate', 'plate', 'stock3', 'forge'],
  ['coil', 'Wire Coil', 'coil', 'wire3 stock1', 'ebench'],
  ['circuit', 'Circuit', 'chip', 'board1 wire1', 'ebench'],
  ['cell', 'Battery Cell', 'battery', 'battery1 plate1', 'ebench'],
  ['motorc', 'Motor Unit', 'motor', 'motor1 coil1 gear1', 'ebench'],
  ['lens', 'Lens', 'lens', 'glass2', 'chemstation'],
  ['filter', 'Filter', 'filter', 'fabric2 plastic1', 'chemstation'],
];
RR.COMPS = COMPS.map(c => c[0]);
const parse = s => s.split(/\s+/).filter(Boolean).map(t => { const m = /^([a-z_]+?)(\d+)$/.exec(t); return [m[1], +m[2]]; });
for (const [k, n, g, ins, st] of COMPS) for (let t = 0; t < 6; t++) {
  const id = k + '.' + t, T = TIERS[t];
  add(id, { n: (t ? T.n + ' ' : 'Scrap ') + n, w: .25, g, c: T.c, cat: 'component', t, base: k });
  const list = parse(ins).map(([r, q]) => [r === 'stock' ? T.stock : RR.COMPS.includes(r) ? r + '.' + t : r, q]);
  if (t >= 2) list.push([k + '.' + (t - 1), 1]);            // better parts are built on the tier below: long chains late
  if (t >= 4 && (k === 'circuit' || k === 'coil')) list.push(['gold', 1]);
  if (t >= 4 && k === 'motorc') list.push(['magnet', 1]);
  rec({ out: id, ins: list, st: t === 0 ? null : (t === 1 ? 'workbench' : st), stt: t === 0 ? 0 : Math.min(5, t), time: 1.5 + t * 1.6, kind: 'craft', cat: 'component' });
}

// ---------- base items (~150) x material tiers x sizes x add-ons ----------
// key|Name|category|station|parts|glyph|stats   (parts use: stock, comp keys, part keys, raw ids)
const BASES = `
crowbar|Crowbar|tool|workbench|stock2|bar|tk=pry
prybar|Pry Bar|tool|workbench|stock1 bolts1|bar|tk=pry,p=.8
hacksaw|Hacksaw|tool|workbench|stock1 spring1|saw|tk=cut
boltcutters|Bolt Cutters|tool|forge|stock2 spring1|cutter|tk=cut,p=1.2
screwdrivers|Screwdriver Set|tool|workbench|stock1 plastic1|screwdriver|tk=elec
pliers|Pliers|tool|workbench|stock1 bolts1|cutter|tk=elec,p=.8
multimeter|Multimeter|tool|ebench|circuit1 plastic2|meter|tk=elec,p=1.3
shovel|Shovel|tool|workbench|stock2 wood1|shovel|tk=dig
pickaxe|Pickaxe|tool|forge|stock3 wood1|pick|tk=dig,p=1.2
rake|Junk Rake|tool|workbench|stock1 wood1|rake|tk=search
grabber|Grabber Pole|tool|workbench|stock1 spring1 plastic1|rake|tk=search,p=1.2
knife|Utility Knife|tool|workbench|stock1 plastic1|knife|tk=cut,p=.7
hammer|Hammer|tool|workbench|stock1 wood1|hammer|tk=repair
wrench|Wrench|tool|workbench|stock2|wrench|tk=repair,p=1.2
drill|Hand Drill|tool|ebench|motorc1 gear1 stock1|drill|tk=elec,p=1.4
torch|Welding Torch|tool|forge|pipe2 fuel1 stock1|torch|tk=weld
detector|Metal Detector|tool|ebench|circuit1 coil1 stock2|detector|tk=detect
magprobe|Magnet Probe|tool|ebench|magnet1 stock1|magnet|tk=detect,p=1.3
pipeclub|Pipe Club|weapon|workbench|pipe1|club|dmg=9,rate=.55
nailbat|Nail Bat|weapon|workbench|wood2 bolts3|club|dmg=11,rate=.6
spear|Rebar Spear|weapon|forge|stock3|spear|dmg=10,rate=.65,reach=3.4
machete|Machete|weapon|forge|plate1 fabric1|blade|dmg=12,rate=.45
scrapaxe|Scrap Axe|weapon|forge|plate1 wood1 stock1|axe|dmg=15,rate=.8
chainwhip|Chain Whip|weapon|forge|stock2 bolts2|chain|dmg=8,rate=.4,reach=3.6
wrenchmace|Wrench Mace|weapon|forge|gear1 stock2|club|dmg=14,rate=.75
sledge|Sledgehammer|weapon|forge|plate2 wood1|hammer|dmg=20,rate=1.1
glaive|Saw-Blade Glaive|weapon|forge|gear2 stock2|spear|dmg=16,rate=.7,reach=3.4
baton|Shock Baton|weapon|ebench|cell1 coil1 stock1|baton|dmg=13,rate=.55,stun=1
slingshot|Slingshot|weapon|workbench|rubber2 wood1|sling|dmg=7,rate=.5,range=22
crossbow|Crossbow|weapon|forge|spring2 wood2 stock1|bow|dmg=18,rate=1,range=34
nailgun|Nail Gun|weapon|ebench|motorc1 cell1 stock2|gun|dmg=10,rate=.25,range=26
harpoon|Harpoon|weapon|forge|spring1 stock2 rubber1|spear|dmg=16,rate=1.2,range=18
helmet|Hubcap Helmet|armour|workbench|plate1 fabric1|helmet|slot=head,arm=.05
weldmask|Welding Mask|armour|forge|plate1 glass1|helmet|slot=head,arm=.04,ins=2
tirevest|Tyre Vest|armour|workbench|rubber4 fabric1|vest|slot=body,arm=.08,ins=4
platechest|Plate Chest|armour|forge|plate3 fabric1|vest|slot=body,arm=.12
tapejacket|Duct-Tape Jacket|armour|workbench|fabric4 plastic2|vest|slot=body,arm=.04,ins=10
thermalcoat|Thermal Coat|armour|workbench|fabric6 plastic2|vest|slot=outer,ins=18
poncho|Rain Poncho|armour|workbench|plastic4|vest|slot=outer,rain=.6,ins=3
kneepads|Knee Pads|armour|workbench|rubber2 fabric1|pads|slot=legs,arm=.04
trousers|Work Trousers|armour|workbench|fabric4|pads|slot=legs,arm=.02,ins=6
boots|Rubber Boots|armour|workbench|rubber3|boot|slot=feet,arm=.02,rain=.2,ins=3
gloves|Work Gloves|armour|workbench|fabric2 rubber1|glove|slot=hands,arm=.02,ins=2
gasmask|Gas Mask|armour|chemstation|filter2 rubber2 lens1|mask|slot=face,tox=1
backpack|Backpack|container|workbench|fabric4 stock1|pack|slot=back,carry=15
duffel|Duffel Bag|container|workbench|fabric6 rubber1|pack|slot=back,carry=20
hikingpack|Hiking Pack|container|workbench|fabric6 stock2 spring1|pack|slot=back,carry=28
toolbelt|Tool Belt|container|workbench|fabric2 stock1|belt|slot=belt,carry=6
pouch|Hip Pouch|container|workbench|fabric2|belt|slot=belt,carry=4
cooler|Cooler|container|kitchen|plastic4 fabric2|crate|slot=cooler,keep=.5
crate|Storage Crate|container|workbench|wood4 stock2|crate|place=crate,store=16
locker|Locker|container|forge|plate4 bolts2|locker|place=locker,store=12,seal=1
barrel|Rain Barrel|container|workbench|plastic6 stock1|barrel|place=barrel,rain=40
bucket|Bucket|container|workbench|plastic2|bucket|place=barrel,rain=12
bed|Scrap Bed|furniture|workbench|fabric6 wood4 spring2|bed|place=bed,comfort=4,sleep=1
sleepbag|Sleeping Bag|furniture|workbench|fabric6|bed|place=bed,comfort=2,sleep=1
hammock|Hammock|furniture|workbench|fabric4 stock2|bed|place=bed,comfort=3,sleep=1
couch|Couch|furniture|workbench|fabric6 wood4|couch|place=seat,comfort=4
chair|Chair|furniture|workbench|wood3|chair|place=seat,comfort=1
stool|Stool|furniture|workbench|wood2|chair|place=seat,comfort=1
table|Table|furniture|workbench|wood4 stock1|table|place=table,comfort=2
desk|Desk|furniture|workbench|wood4 stock2|table|place=table,comfort=2
shelf|Shelf|furniture|workbench|wood4 bolts2|shelf|place=crate,store=8,comfort=1
cabinet|Cabinet|furniture|forge|plate3 bolts2|locker|place=locker,store=10,seal=1
wardrobe|Wardrobe|furniture|workbench|wood6 bolts2|locker|place=crate,store=14,comfort=1
bench|Bench|furniture|workbench|wood4|table|place=seat,comfort=1
rug|Rug|furniture|workbench|fabric4|rug|place=rug,comfort=2
bunk|Bunk Bed|furniture|forge|plate2 fabric6 spring2|bed|place=bed,comfort=5,sleep=1
cart|Shopping Cart|vehicle|vbay|stock4 rubber2|cart|slot=mount,carry=40,spd=.9
wheelbarrow|Wheelbarrow|vehicle|vbay|stock3 rubber1 wood1|cart|slot=mount,carry=30,spd=.95
handtruck|Hand Truck|vehicle|vbay|stock3 rubber2|cart|slot=mount,carry=25,spd=1
bicycle|Bicycle|vehicle|vbay|gear2 stock3 rubber2|bike|slot=mount,spd=1.35
scooter|Scooter|vehicle|vbay|stock2 rubber2 bolts2|bike|slot=mount,spd=1.25,carry=5
skateboard|Skateboard|vehicle|vbay|wood2 rubber2|board|slot=mount,spd=1.2
gokart|Go-Kart|vehicle|vbay|motorc1 gear2 stock4 rubber4|kart|slot=mount,spd=1.55,carry=10
sled|Scrap Sled|vehicle|vbay|plate2 stock1|board|slot=mount,carry=20,spd=.97
powercable|Power Cable|wiring|ebench|wire2 rubber1|coil|link=wire
hose|Water Hose|wiring|workbench|rubber2 plastic1|coil|link=pipe
beltkit|Conveyor Belt Kit|wiring|workbench|rubber3 gear1 stock1|belt|link=belt
junctionbox|Junction Box|wiring|ebench|plastic2 wire2|crate
fuse|Fuse|wiring|ebench|glass1 wire1|fuse
breaker|Breaker|wiring|ebench|circuit1 plastic1|fuse
signalwire|Signal Wire|wiring|ebench|wire2 plastic1|coil
extcord|Extension Cord|wiring|ebench|wire3 plastic1|coil
fitting|Pipe Fitting|wiring|workbench|pipe1 bolts1|pipe
cablecutter|Cable Stripper|wiring|workbench|stock1 spring1|cutter
flashlight|Flashlight|light|ebench|lens1 battery1 stock1|torchlight|slot=light,light=10
headlamp|Headlamp|light|ebench|lens1 battery1 fabric1|torchlight|slot=light,light=8
lantern|Lantern|light|workbench|glass2 fuel1 stock1|lantern|slot=light,light=12
glowstick|Glow Stick Bundle|light|chemstation|plastic2 chem1|torchlight|slot=light,light=6
candlecan|Candle Can|light|workbench|alu1 fabric1|lantern|place=light,light=6
stringlights|String Lights|light|ebench|wire3 glass2|lantern|place=light,light=9
lamppost|Lamp Post|light|forge|stock4 lens1 battery1|lamp|place=light,light=14
desklamp|Desk Lamp|light|ebench|lens1 wire1 stock1|lamp|place=light,light=7
worklight|Work Light|light|ebench|lens2 battery2 stock2|lamp|place=light,light=18
flare|Road Flare Stand|light|chemstation|chem1 stock1|lantern|place=light,light=12
spikestrip|Spike Strip|defence|forge|stock2 bolts4|spike|place=spikes,dmg=8
barbed|Barbed Wire|defence|forge|wire4 stock2|spike|place=spikes,dmg=5,slow=1
scrapwall|Scrap Wall|defence|workbench|plate2 stock2|wall|place=wall
barricade|Barricade|defence|workbench|wood4 stock2|wall|place=wall
beartrap|Bear Trap|defence|forge|spring2 stock2|trap|place=trap,dmg=30,traps=dog
rattrap|Rat Trap|defence|workbench|spring1 wood1|trap|place=trap,traps=rat
snare|Pigeon Snare|defence|workbench|wire2 wood1|trap|place=trap,traps=pigeon
caltrops|Caltrops|defence|forge|bolts6|spike|place=spikes,dmg=4
noisemaker|Noise Maker|defence|ebench|circuit1 alu2|alarm|place=alarm,scare=10
tripwire|Tripwire Cans|defence|workbench|alu3 wire1|alarm|place=alarm,scare=6
hubsign|Hubcap Sign|decor|workbench|plate1 wood1|sign|place=decor,comfort=1
flamingo|Plastic Flamingo|decor|workbench|plastic3|figure|place=decor,comfort=1
gnome|Garden Gnome|decor|workbench|plastic2 glass1|figure|place=decor,comfort=1
windchime|Wind Chime|decor|workbench|alu3 wire1|chime|place=decor,comfort=1
tireplanter|Tyre Planter|decor|workbench|rubber3|tire|place=decor,comfort=1
flag|Scrap Flag|decor|workbench|fabric2 stock1|flag|place=decor,comfort=1
bottlewall|Bottle Wall|decor|workbench|glass4 stock1|wall|place=decor,comfort=2
trophy|Trophy Rack|decor|workbench|wood2 stock1|sign|place=decor,comfort=2
neon|Neon Sign|decor|ebench|glass3 coil1|sign|place=decor,comfort=3,light=6
totem|Junk Totem|decor|workbench|stock3 wood2|figure|place=decor,comfort=2
mailbox|Mailbox|decor|workbench|stock2|sign|place=decor,comfort=1
banner|Banner|decor|workbench|fabric3|flag|place=decor,comfort=1
statue|Scrap Statue|decor|forge|plate4 bolts2|figure|place=decor,comfort=3
mural|Painted Mural|decor|workbench|wood4 chem1|sign|place=decor,comfort=3
fanblade|Fan Blade|part|workbench|plate1 stock1|fan
solarcell|Solar Cell|part|ebench|glass1 wire1 plate1|solar
piston|Piston|part|forge|pipe1 spring1|piston
valve|Valve|part|forge|pipe1 gear1|valve
relaysw|Relay Switch|part|ebench|coil1 spring1|fuse
heatelem|Heating Element|part|ebench|coil2 plate1|coil
heatsink|Heat Sink|part|forge|plate2 alu1|plate
nozzle|Nozzle|part|forge|pipe1 stock1|valve
gauge|Pressure Gauge|part|ebench|glass1 spring1 stock1|meter
pumphead|Pump Head|part|forge|pipe2 gear1|pump
bearing|Bearing|part|forge|stock1 bolts2|gear
gearbox|Gearbox|part|forge|gear3 plate1|gearbox
drivebelt|Drive Belt|part|workbench|rubber2 gear1|belt
thermostat|Thermostat|part|ebench|circuit1 spring1|meter
ctrlboard|Control Board|part|ebench|circuit2 fuse1|chip
`;
// add-ons available per category (standard size only), and which categories come in small/heavy sizes
const ADDONS = { ins: ['Insulated', 'fabric2 rubber1'], mot: ['Motorised', 'motorc1 cell1'], sol: ['Solar', 'lens1 circuit1 cell1'], rei: ['Reinforced', 'plate2 bolts2'], wat: ['Waterproof', 'rubber2 plastic1'] };
const CAT_ADD = { tool: ['mot', 'rei'], weapon: ['rei', 'mot'], armour: ['ins', 'rei', 'wat'], container: ['ins', 'wat'], furniture: ['ins', 'rei'],
  vehicle: ['mot', 'sol'], wiring: ['ins', 'wat'], light: ['sol', 'wat'], defence: ['rei', 'mot'], decor: ['sol'], part: [] };
const CAT_SIZE = { container: 1, defence: 1, vehicle: 1 };
const SIZES = { s: ['Small', .6, .75], h: ['Heavy', 1.6, 1.4] };   // name, cost multiplier, stat multiplier
RR.CATS = ['tool', 'weapon', 'armour', 'container', 'furniture', 'vehicle', 'wiring', 'light', 'defence', 'decor', 'part', 'component', 'stock', 'medicine', 'module', 'food', 'dish'];
RR.CAT_N = { tool: 'Tools', weapon: 'Weapons', armour: 'Armour', container: 'Containers', furniture: 'Furniture', vehicle: 'Vehicles', wiring: 'Wiring', light: 'Lights',
  defence: 'Defences', decor: 'Decorations', part: 'Machine parts', component: 'Components', stock: 'Materials', medicine: 'Medicine', module: 'Modules', food: 'Cooking', dish: 'Dishes' };
const BASE = {};
const resolve = (role, t) => role === 'stock' ? TIERS[t].stock : RR.COMPS.includes(role) ? role + '.' + t : BASE[role] ? role + '.' + t : role;
const stats = s => { const o = {}; if (s) for (const kv of s.split(',')) { const [k, v] = kv.split('='); o[k] = isNaN(+v) ? v : +v; } return o; };
for (const line of BASES.trim().split('\n')) {
  const [key, n, cat, st, parts, g, st2] = line.split('|');
  BASE[key] = { key, n, cat, st, parts: parse(parts), g, s: stats(st2) };
}
const durable = c => ['tool', 'weapon', 'armour', 'container', 'vehicle', 'light'].includes(c);
for (const key in BASE) {
  const B = BASE[key];
  for (let t = 0; t < 6; t++) {
    const T = TIERS[t];
    const variants = [['', '', 1, 1]];
    if (CAT_SIZE[B.cat]) for (const z in SIZES) variants.push([z, '', SIZES[z][1], SIZES[z][2]]);
    for (const a of CAT_ADD[B.cat] || []) if (!(a === 'rei' && t === 4)) variants.push(['', a, 1, 1]);
    for (const [z, a, cm, sm] of variants) {
      const id = key + '.' + t + (z ? '.' + z : '') + (a ? '+' + a : '');
      const ins = {};
      for (const [r, q] of B.parts) { const i = resolve(r, t); ins[i] = (ins[i] || 0) + Math.max(1, Math.round(q * cm)); }
      if (a) for (const [r, q] of parse(ADDONS[a][1])) { const i = resolve(r, t); ins[i] = (ins[i] || 0) + q; }
      if (t >= 3 && B.cat !== 'part') ins.bolts = (ins.bolts || 0) + t - 1;
      const s = Object.assign({}, B.s), M = T.m * sm;
      for (const k of ['p', 'dmg', 'arm', 'ins', 'carry', 'store', 'light', 'comfort', 'rain', 'scare']) if (s[k] != null) s[k] = +(s[k] * (k === 'p' ? T.m : M)).toFixed(3);
      if (s.arm) s.arm = Math.min(.3, s.arm);
      if (a === 'ins') s.ins = (s.ins || 0) + 6, s.keep = s.keep ? s.keep * .6 : undefined;
      if (a === 'rei') s.arm = s.arm ? +(s.arm * 1.3).toFixed(3) : s.arm, s.durM = 1.5;
      if (a === 'wat') s.rain = (s.rain || 0) + .3, s.weather = 1;
      if (a === 'mot') { if (s.p) s.p *= 1.3; if (s.spd) s.spd += .15; if (s.dmg) s.dmg *= 1.2; }
      if (a === 'sol') s.solar = 1;
      const nm = (z ? SIZES[z][0] + ' ' : '') + (a ? ADDONS[a][0] + ' ' : '') + T.n + ' ' + B.n;
      const w = +(Object.entries(ins).reduce((m, [i, q]) => m + (ITEMS[i] ? ITEMS[i].w * q : .2 * q), 0) * .5).toFixed(2);
      add(id, { n: nm, w: Math.max(.1, Math.min(12, w)), g: B.g, c: T.c, cat: B.cat, base: key, t, size: z, addon: a, s, stack: !durable(B.cat),
        dur: durable(B.cat) ? Math.round(60 * T.dur * (s.durM || 1) * (z === 'h' ? 1.4 : z === 's' ? .8 : 1)) : 0 });
      rec({ out: id, ins: Object.entries(ins), st: B.st, stt: T.stt, time: +(2 + t * 1.8 + (z === 'h' ? 2 : 0) + (a ? 1.5 : 0)).toFixed(1), kind: 'craft', cat: B.cat, base: key, t });
    }
  }
}
RR.BASE = BASE;

// ---------- medicine: 8 bases x 3 grades ----------
const MEDS = [['bandage', 'Bandage', 'fabric2', 'heal=15'], ['antiseptic', 'Antiseptic', 'chem1 plastic1', 'regen=40'], ['charcoal', 'Charcoal Tablets', 'wood2 plastic1', 'cure=1'],
  ['painkiller', 'Painkillers', 'chem1 plastic1', 'tough=60'], ['antidote', 'Antidote', 'chem1 glass1', 'antitox=90'], ['vitamins', 'Vitamins', 'tomato1 pepper1 plastic1', 'regen=90'],
  ['salve', 'Burn Salve', 'fabric1 chem1', 'heal=12,warm=10'], ['medkit', 'Medkit', 'fabric3 chem1 plastic2', 'heal=40']];
const GRADES = ['Basic', 'Field', 'Surgical'];
for (const [k, n, ins, st] of MEDS) for (let g = 1; g <= 3; g++) {
  const s = stats(st); for (const x in s) s[x] = Math.round(s[x] * (1 + (g - 1) * .6));
  const list = parse(ins).map(([r, q]) => [r, q + (g - 1)]); if (g === 3) list.push(['glass', 1]);
  add(k + '.' + g, { n: GRADES[g - 1] + ' ' + n, w: .1, g: 'pill', c: ['#e8e0d0', '#d0e0c0', '#c0d8e8'][g - 1], cat: 'medicine', med: s });
  rec({ out: k + '.' + g, ins: list, st: 'chemstation', stt: g, time: 3 + g * 2, kind: 'craft', cat: 'medicine' });
}
// ---------- machine upgrade modules: 6 kinds x 3 grades ----------
RR.MODULES = { speed: 'Speed', eff: 'Efficiency', store: 'Storage', repair: 'Auto-Repair', silent: 'Silent', weather: 'Weatherproof' };
const MODIN = { speed: 'gear motorc', eff: 'coil circuit', store: 'plate bolts', repair: 'spring circuit', silent: 'fabric rubber', weather: 'rubber plastic' };
for (const k in RR.MODULES) for (let g = 1; g <= 3; g++) {
  const t = [1, 3, 5][g - 1], ins = MODIN[k].split(' ').map(r => [resolve(r, t), 1 + g]); ins.push(['ctrlboard.' + t, 1]);
  add('mod_' + k + '.' + g, { n: RR.MODULES[k] + ' Module Mk ' + 'I'.repeat(g), w: .4, g: 'chip', c: TIERS[t].c, cat: 'module', mod: k, grade: g });
  rec({ out: 'mod_' + k + '.' + g, ins, st: 'ebench', stt: t, time: 6 + g * 3, kind: 'craft', cat: 'module' });
}

// ---------- cooking: simple dishes by method, and generated noodle/rice dishes ----------
// method: roast (grill, campfire, stove), boil (needs clean water), smoke (smoker, drying rack)
const COOK_SIMPLE = [['roast', 'rat_meat', 'cooked_rat'], ['roast', 'pigeon_meat', 'cooked_pigeon'], ['roast', 'fish', 'grilled_fish'], ['roast', 'potato', 'baked_potato'],
  ['roast', 'pepper', 'roast_pepper'], ['roast', 'egg', 'fried_egg'], ['boil', 'egg', 'boiled_egg'], ['boil', 'beans', 'hot_beans'], ['boil', 'soup', 'hot_soup'],
  ['boil', 'tomato', 'tomato_soup'], ['boil', 'coffee', 'brewed_coffee'], ['smoke', 'rat_meat', 'rat_jerky'], ['smoke', 'pigeon_meat', 'pigeon_jerky'], ['smoke', 'fish', 'smoked_fish']];
for (const [m, i, o] of COOK_SIMPLE) rec({ id: 'cook:' + m + ':' + i, out: o, ins: [[i, 1]], method: m, kind: 'cook', cat: 'food', time: 8 });
RR.DISH_BASES = { ramen: ['Ramen', 30, 15, 18], spicy: ['Spicy Ramen', 30, 10, 28], cup: ['Cup Noodles', 24, 14, 14], rice: ['Rice Bowl', 34, 4, 8], pasta: ['Pasta', 36, 4, 10] };
RR.DISH_ITEM = { ramen: 'ramen_pack', spicy: 'spicy_pack', cup: 'ramen_cup', rice: 'rice', pasta: 'pasta' };
// add-on key: adjective, hunger, extra warmth, protein?, which items count
RR.DISH_ADD = { season: ['Seasoned', 2, 2, 0], cheese: ['Cheesy', 6, 0, 0], hot: ['Fiery', 0, 8, 0], egg: ['Egg Drop', 8, 0, 1], veg: ['Veggie', 6, 0, 0],
  mush: ['Mushroom', 6, 0, 0], pork: ['Pork', 14, 0, 1], rat: ['Rat', 10, 0, 1], pigeon: ['Pigeon', 11, 0, 1], fish: ['Fish', 12, 0, 1] };
RR.DISH_SPECIAL = { 'ramen:egg,pork,veg': 'Junkyard Deluxe Ramen', 'spicy:egg,hot,pork': 'Inferno Ramen', 'ramen:fish,pigeon,rat': "Scavenger's Feast Ramen",
  'cup:cheese,egg,season': 'Midnight Cup', 'rice:egg,pork,veg': 'Scrapyard Fried Rice', 'pasta:cheese,mush,veg': 'Greenhouse Pasta', 'rice:fish,season,veg': 'Pond Bowl',
  'spicy:hot,mush,veg': 'Toxic Green Ramen', 'pasta:cheese,hot,pork': 'Furnace Mac', 'ramen:egg,mush,season': 'Night Shift Ramen' };
const ADDK = Object.keys(RR.DISH_ADD);
function dishKey(base, adds) { return base + ':' + [...new Set(adds)].sort().join(','); }
function defineDish(base, adds, special) {
  const key = dishKey(base, adds), id = 'dish:' + key, B = RR.DISH_BASES[base];
  let hun = B[1], thi = B[2], warm = B[3], prot = 0;
  const sorted = [...new Set(adds)].sort((a, b) => ADDK.indexOf(a) - ADDK.indexOf(b));
  for (const a of sorted) { const A = RR.DISH_ADD[a]; hun += A[1]; warm += A[2]; prot += A[3]; if (a === 'season') { hun += 3; thi += 3; } }
  if (special) { hun *= 1.25; thi *= 1.25; warm *= 1.25; }
  const n = special || (sorted.map(a => RR.DISH_ADD[a][0]).join(' ') + ' ' + B[0]).trim();
  const f = { hun: Math.round(hun), thi: Math.round(thi), warm: Math.round(warm), spoil: 1.5, tags: ['hot'], hot: true, hearty: prot >= 2 || !!special, dish: 1 };
  FOODS[id] = f; add(id, { n, w: .4, g: 'bowl', c: base === 'spicy' ? '#d0502a' : base === 'rice' ? '#ece4d0' : base === 'pasta' ? '#e8c060' : '#e0b040', cat: 'dish', food: f });
  rec({ id, out: id, ins: [[RR.DISH_ITEM[base], 1], ...sorted.map(a => ['@' + a, 1])], method: 'boil', kind: 'cook', cat: 'dish', time: 10, special: !!special });
}
for (const b in RR.DISH_BASES) { defineDish(b, []); for (let i = 0; i < ADDK.length; i++) { defineDish(b, [ADDK[i]]); for (let j = i + 1; j < ADDK.length; j++) defineDish(b, [ADDK[i], ADDK[j]]); } }
for (const k in RR.DISH_SPECIAL) { const [b, a] = k.split(':'); defineDish(b, a.split(','), RR.DISH_SPECIAL[k]); }
rec({ id: 'cook:boil:junk', out: 'junk_stew', ins: [['@any', 1]], method: 'boil', kind: 'cook', cat: 'food', time: 8 });
RR.dishKey = dishKey;
// which dish add-on an item counts as
RR.addOf = id => { const f = FOODS[id]; if (!f) return null; if (f.add) return f.add; return null; };

// ---------- machines: families x 5 tiers x sizes x power variants ----------
// grp | key | Name | parts (at the machine's material tier) | stats | flags  (sz = small/industrial sizes, pv = solar/fuel variants)
RR.GROUPS = { power: 'Power', water: 'Water', heat: 'Heat & light', food: 'Food', proc: 'Processing', auto: 'Automation', def: 'Defence', trans: 'Transport', station: 'Stations' };
const FAM_T = `
power|crank|Hand Crank|gear2 coil1 stock4|gen=40,manual=1,store=40|
power|pedal|Pedal Generator|gear2 coil2 stock5 rubber2|gen=90,manual=1,store=80|
power|wind|Wind Turbine|fanblade3 gear2 coil2 stock6|gen=110,wind=1|sz
power|solar|Solar Panel|solarcell3 circuit1 stock4|gen=100,sun=1|sz
power|waterwheel|Water Wheel|fanblade4 gear3 coil2 stock8|gen=160,pond=1|
power|fuelgen|Fuel Generator|motorc1 piston2 coil2 stock8 pipe1|gen=400,burn=fuel|
power|battery|Battery Bank|cell3 circuit1 stock4|store=2400|sz
power|relay|Power Relay|coil2 relaysw1 stock3|range=34|
water|raincol|Rain Collector|plastic4 fabric2 stock2|rain=6,cap=40|sz
water|filter|Water Filter|filter2 plastic2 stock2|conv=2,cap=20|sz
water|boiler|Boiler|pipe2 plate3 valve1|conv=6,cap=30,burn=any|
water|pump|Water Pump|pumphead1 motorc1 pipe3 stock4|pump=10,use=80,cap=20|pv
water|purifier|Purifier|filter3 pumphead1 circuit2 lens1|conv=15,use=120,cap=30|pv
water|tower|Water Tower|plate6 pipe3 stock8|cap=300|sz
heat|campfire|Campfire|stock3 cardboard2|warm=14,light=10,cook=roast boil,speed=.6,burn=any|
heat|stove|Scrap Stove|plate3 pipe1 stock4|warm=20,light=6,cook=roast boil,speed=1,burn=any|
heat|heater|Electric Heater|heatelem2 fanblade1 circuit1 stock3|warm=24,use=150|pv
heat|lamp|Lamp|lens1 coil1 stock2|light=12,use=25|sz pv
heat|flood|Floodlight|lens2 coil2 circuit1 stock4|light=24,use=90|pv
heat|shelter|Insulated Shelter|plate8 fabric6 stock10 wood4|warm=30,shelter=12,sleep=1|
food|grill|Scrap Grill|plate2 stock3|cook=roast,speed=1.2,burn=any|
food|hotplate|Hot Plate|heatelem1 plate1 circuit1|cook=boil,speed=1.2,use=120|pv
food|pcooker|Pressure Cooker|valve1 gauge1 plate3 pipe1|cook=boil,speed=2,bonus=.15,burn=any|
food|microwave|Microwave|circuit2 coil2 plate2 glass2|cook=boil,speed=3.5,use=200|pv
food|smoker|Smoker|plate3 pipe2 stock4|cook=smoke,speed=1,burn=any|
food|dryrack|Drying Rack|wood4 fabric2 stock2|cook=smoke,speed=.35|
food|fridge|Scrap Fridge|heatsink2 pipe2 plate4 circuit1|store=12,use=60,fridge=1|sz pv
food|greenhouse|Greenhouse|lens4 plate4 stock6 pipe1|plots=2,wuse=.5|sz
food|sprinkler|Sprinkler|nozzle2 pipe2 valve1|radius=10,use=20|
food|coop|Chicken Coop|wood6 plate4 fabric3 ctrlboard1 stock6|eggs=1|
food|fishtrap|Fish Trap|spring2 fabric3 stock3|fish=1|
food|ramen|Ramen Station|heatelem2 valve1 plate3 pipe2 circuit1|cook=boil,speed=1.8,bonus=.3,use=150|pv
proc|shredder|Shredder|gear3 motorc1 plate2 stock4|use=100,proc=shred|sz pv
proc|smelter|Smelter|heatelem2 plate4 pipe1 stock6|use=200,proc=smelt|sz pv
proc|press|Hydraulic Press|piston2 valve1 plate3 stock5|use=150,proc=press|pv
proc|lathe|Lathe|motorc1 gear2 bearing1 stock5|use=120,proc=lathe|pv
proc|spooler|Wire Spooler|motorc1 gear1 stock3|use=60,proc=spool|pv
proc|sorttable|Sorting Table|wood3 stock3|manual=1,proc=sort|
proc|recycler|Recycler|gear2 motorc1 circuit1 plate3|use=150,proc=recycle|pv
proc|still|Chemistry Still|pipe3 valve1 glass3 plate2|proc=still,burn=any|
auto|junction|Conveyor Hub|drivebelt2 gear2 motorc1 stock4|store=16,boost=1|
auto|arm|Robotic Arm|motorc2 gear2 circuit2 stock4|use=60,reach=5|
auto|drone|Drone Bay|motorc2 fanblade4 circuit3 cell2 stock4|use=120,scav=1|pv
auto|isorter|Item Sorter|circuit2 gear1 drivebelt1 stock3|use=30,store=12,sort=1|
auto|feeder|Feeder Crate|plate4 gear1 stock4|store=20,feed=6|
def|efence|Electric Fence|coil2 stock4 relaysw1|use=40,radius=5,dmg=6|sz pv
def|alarm|Alarm|circuit1 coil1 stock2|use=10,radius=14,scare=1|
def|turret|Spotlight Turret|lens2 motorc1 circuit2 stock4 gear1|use=120,radius=16,dmg=4,light=16|pv
def|scarecrow|Scarecrow Decoy|fabric4 wood3 stock2|radius=12,decoy=1|
def|spikes|Spike Trap|plate2 bolts4 stock3|dmg=10,radius=1.6|
trans|cart|Scrap Cart|rubber4 stock6 bearing2 plate2|store=24,carry=40|
trans|forklift|Repaired Forklift|motorc1 gearbox1 piston2 rubber6 plate6 stock10 battery2|heavy=30|
trans|crane|Repaired Crane|motorc2 gearbox2 piston2 coil3 plate10 stock16|heavy=60|
trans|zipline|Zipline Anchor|spring1 stock4 coil1|zip=1|
trans|truck|Scrap Truck|motorc2 gearbox1 rubber8 plate8 stock12 fuel2|scav=1,burn=fuel,store=30|
station|workbench|Workbench|wood4 stock6|station=1|
station|forge|Forge|plate3 pipe1 stock8|station=1|
station|ebench|Electronics Bench|circuit1 coil1 plate2 stock4|station=1|
station|chemstation|Chemistry Station|glass3 pipe2 plate2|station=1|
station|kitchen|Kitchen|plate3 pipe1 stock4 wood2|station=1|
station|vbay|Vehicle Bay|piston2 gearbox1 plate6 stock10|station=1|
`;
RR.MTIER = [0, 1, 2, 4, 5];                       // machine tier (1..5) -> material tier
RR.MT_N = ['Crude', 'Rusted', 'Salvaged', 'Reinforced', 'Alloy'];
const SP = [1, 1.4, 1.9, 2.5, 3.2], EFF = [1, .9, .8, .7, .6], WEAR = [1, .75, .55, .4, .3], CAPM = [1, 1.6, 2.4, 3.5, 5], QM = [.6, 1, 1.3, 1.6, 2];
const FAM = {}, MACH = {}, MACH_LIST = [];
const DESC = { crank: 'Hold E to turn it. A trickle of power to start with.', pedal: 'Hold E to pedal. Charges batteries faster than cranking.', wind: 'Free power whenever the wind blows. Strongest in storms.',
  solar: 'Steady power through the day, nothing at night.', waterwheel: 'Constant power, but only beside the pond.', fuelgen: 'Big power on demand. Burns fuel cans.', battery: 'Stores power for the night.',
  relay: 'Carries power wires much further.', raincol: 'Catches rain as dirty water.', filter: 'Slowly turns dirty water clean. No power needed.', boiler: 'Boils dirty water clean. Burns wood, cardboard or fuel.',
  pump: 'Pumps water from the pond, or slowly from the ground.', purifier: 'Fast powered purification.', tower: 'Stores lots of water for the base.',
  campfire: 'Warmth, light and somewhere to cook. Burns cardboard, wood and fabric.', stove: 'Cooks faster and keeps you warmer than a campfire.', heater: 'Keeps you warm on power alone.',
  lamp: 'Lights the base. Dogs stay out of the light.', flood: 'A wide beam that keeps packs away.', shelter: 'Sleep, respawn, and shelter nearby machines from storms.',
  grill: 'Roasts meat, fish and vegetables.', hotplate: 'Boils water and noodles on power.', pcooker: 'Cooks stews, beans and noodles fast, with richer results.', microwave: 'Near-instant cooking on power.',
  smoker: 'Smokes meat and fish into long-lasting jerky.', dryrack: 'Dries meat into jerky slowly, no fuel.', fridge: 'Powered storage. Food inside never spoils and rats cannot get in.',
  greenhouse: 'Grow potatoes, tomatoes, peppers, onions and mushrooms.', sprinkler: 'Waters greenhouses around it from the water network.', coop: 'Chickens lay eggs while you keep them fed.',
  fishtrap: 'Catches fish once the pond is cleaned up.', ramen: 'The best noodles in the yard: bigger meals, more warmth.', shredder: 'Shreds mixed junk into clean materials.',
  smelter: 'Melts scrap and cans into plates and sheets.', press: 'Stamps stock into plates.', lathe: 'Turns stock into gears, springs and bolts.', spooler: 'Strips old cable and winds coils.',
  sorttable: 'Hold E to pick through junk by hand.', recycler: 'Breaks crafted items back into parts and teaches you their recipes.', still: 'Brews neutralizer and fuel.',
  junction: 'Buffers items and doubles the speed of belts linked to it.', arm: 'Moves finished items from nearby machines into machines that can use them.', drone: 'Drones scavenge the yard and bring loot home.',
  isorter: 'Sends its chosen item type down the first belt and everything else down the rest.', feeder: 'Storage that refuels fires and feeds coops nearby.',
  efence: 'Shocks animals that come close.', alarm: 'Warns you of animals and scares rats away.', turret: 'A sweeping beam that drives dogs off and burns them at higher tiers.',
  scarecrow: 'Draws rats and dogs away from you and your food.', spikes: 'Hurts anything that steps on it.', cart: 'Press E to tow it. Carries far more than your pack.',
  forklift: 'Lifts heavy wrecks nearby so you can search them.', crane: 'Reaches heavy wrecks across a wide area.', zipline: 'Link two anchors with a power cable, then ride between them.',
  truck: 'Hauls loot back from the heaps on its own. Burns fuel.', workbench: 'Craft tools, gear and basic parts.', forge: 'Metalwork: plates, gears and weapons.',
  ebench: 'Circuits, coils, motors and lights.', chemstation: 'Medicine, filters and chemicals.', kitchen: 'Preserved food, feed and kitchen gear.', vbay: 'Vehicles, tyres and truck parts.' };
for (const line of FAM_T.trim().split('\n')) {
  const [grp, key, n, parts, st, flags] = line.split('|');
  FAM[key] = { grp, key, n, parts: parse(parts), s: stats(st), sz: /sz/.test(flags), pv: /pv/.test(flags), d: DESC[key] || '' };
}
RR.FAM = FAM;
const MSIZE = { s: ['Small', .6, .6, .75], i: ['Industrial', 2, 1.8, 1.4] }; // name, cost x, output x, model scale
for (const key in FAM) {
  const F = FAM[key];
  for (let T = 1; T <= 5; T++) {
    const mt = RR.MTIER[T - 1], vs = [['', '']];
    if (F.sz) vs.push(['s', ''], ['i', '']);
    if (F.pv) vs.push(['', 'sol'], ['', 'fuel']);
    for (const [z, pv] of vs) {
      const id = 'm:' + key + '.' + T + (z ? '.' + z : '') + (pv ? '~' + pv : '');
      const cm = (z ? MSIZE[z][1] : 1) * QM[T - 1], om = z ? MSIZE[z][2] : 1;
      const cost = {};
      for (const [r, q] of F.parts) { const i = resolve(r, mt); cost[i] = (cost[i] || 0) + Math.max(1, Math.round(q * cm)); }
      if (pv === 'sol') for (const [r, q] of [['solarcell', 2], ['cell', 1]]) { const i = resolve(r, mt); cost[i] = (cost[i] || 0) + q; }
      if (pv === 'fuel') for (const [r, q] of [['pipe', 1], ['fuel', 1]]) { const i = resolve(r, mt); cost[i] = (cost[i] || 0) + q; }
      if (T >= 3) cost.bolts = (cost.bolts || 0) + T * 2;
      const s = Object.assign({}, F.s), sp = SP[T - 1];
      for (const k of ['gen', 'rain', 'conv', 'pump', 'warm', 'light', 'dmg', 'eggs', 'fish', 'scav', 'speed']) if (s[k] != null) s[k] = +(s[k] * sp * om).toFixed(2);
      for (const k of ['store', 'cap', 'plots', 'carry']) if (s[k] != null) s[k] = Math.round(s[k] * CAPM[T - 1] * om);
      for (const k of ['radius', 'range', 'reach', 'heavy', 'shelter', 'feed']) if (s[k] != null) s[k] = +(s[k] * (1 + (T - 1) * .18) * (z === 'i' ? 1.3 : z === 's' ? .8 : 1)).toFixed(1);
      if (s.use) s.use = Math.round(s.use * EFF[T - 1] * om);
      s.wear = WEAR[T - 1]; s.tier = T; s.rate = sp * om;          // general processing speed
      if (pv) s.pv = pv;
      const name = (z ? MSIZE[z][0] + ' ' : '') + RR.MT_N[T - 1] + ' ' + F.n + (pv === 'sol' ? ' (Solar)' : pv === 'fuel' ? ' (Fuel)' : '');
      const M = { id, fam: key, grp: F.grp, n: name, T, size: z, pv, mt, cost: Object.entries(cost), s, scale: z ? MSIZE[z][3] : 1, d: F.d };
      MACH[id] = M; MACH_LIST.push(M);
    }
  }
}
RR.MACH = MACH; RR.MACH_LIST = MACH_LIST;

// processing recipes run by machines (inputs -> outputs, seconds at speed 1)
RR.PROC = {
  shred: [[['junk', 1], [['scrap', 1], ['plastic', 1]], 4, [['rubber', .3], ['glass', .2]]], [['cardboard', 3], [['fabric', 1]], 4]],
  sort: [[['junk', 1], [], 3, [['scrap', .5], ['plastic', .4], ['glass', .25], ['fabric', .25], ['bolts', .35], ['wire', .15], ['rubber', .2]]]],
  smelt: [[['scrap', 3], [['steel', 1]], 6], [['alu', 3], [['alusheet', 1]], 6], [['alloyshard', 3], [['alloy', 1]], 14, null, 4]],
  press: [[['scrap', 2], [['plate.0', 2]], 4], [['steel', 1], [['plate.1', 2]], 5], [['alusheet', 1], [['plate.2', 2]], 5], [['alu', 4], [['alusheet', 1]], 6]],
  lathe: [[['scrap', 2], [['gear.0', 1]], 4], [['scrap', 1], [['bolts', 5]], 2], [['steel', 1], [['gear.1', 1], ['bolts', 2]], 5], [['steel', 1], [['spring.1', 2]], 5]],
  spool: [[['cable', 1], [['wire', 2], ['rubber', 1]], 3], [['wire', 3], [['coil.0', 1]], 4]],
  still: [[['chem', 2], [['neutralizer', 1]], 12], [['junk_stew', 1], [['fuel', 1]], 10], [['water_dirty', 2], [['water_clean', 2]], 6]],
  recycle: [],
};
RR.BURN = { cardboard: 25, wood: 70, fabric: 30, plastic: 35, fuel: 240, junk: 20 };   // seconds of fire per item

// ---------- loot tables ----------
// node type: name, search seconds, searches, regen days, rolls, table [[id|group, weight, min, max]]
RR.LOOT = {
  pile: ['Trash Pile', 1.6, 3, 1.5, [1, 3], [['junk', 30, 1, 2], ['cardboard', 20, 1, 3], ['plastic', 18, 1, 2], ['scrap', 18, 1, 2], ['fabric', 8], ['glass', 6], ['#food', 14], ['bottle', 6], ['wood', 6], ['bolts', 6, 2, 4], ['#seed', 2], ['cable', 5]]],
  bag: ['Trash Bags', 1.2, 2, 1, [1, 3], [['#food', 30], ['fabric', 14], ['plastic', 14], ['cardboard', 12], ['bottle', 10], ['#food2', 6], ['coffee', 4], ['hot_sauce', 3], ['seasoning', 4]]],
  car: ['Car Wreck', 3, 3, 3, [2, 3], [['scrap', 30, 2, 4], ['rubber', 16, 1, 2], ['glass', 14, 1, 2], ['wire', 12], ['cable', 10], ['battery', 6], ['fuel', 6], ['motor', 3], ['bolts', 10, 2, 5], ['fabric', 4], ['#tool', 3], ['p_tire', .5]]],
  appliance: ['Dead Appliance', 2.4, 2, 3, [2, 3], [['wire', 18], ['cable', 14], ['motor', 8], ['board', 10], ['glass', 8], ['plastic', 14], ['scrap', 16, 1, 3], ['alu', 8], ['bolts', 6, 2, 4]]],
  container: ['Shipping Container', 4, 4, 4, [2, 4], [['fabric', 16, 1, 3], ['#food', 14, 2, 3], ['plastic', 10], ['alu', 10, 1, 3], ['scrap', 10, 2, 3], ['battery', 6], ['chem', 4], ['blueprint', 6], ['mblueprint', 3], ['#tool', 6], ['#armour', 4], ['#seed', 6], ['rice', 5], ['pasta', 5], ['p_steering', .6]]],
  crate: ['Supply Crate', 1, 1, 6, [2, 3], [['#food', 40], ['bottled_water', 30], ['ramen_pack', 20], ['coffee', 6], ['bandage.1', 4]]],
  heavy: ['Heavy Wreck', 5, 3, 5, [2, 4], [['motor', 14], ['magnet', 6], ['alloyshard', 6], ['scrap', 20, 3, 6], ['battery', 10], ['p_engine', 1.2], ['p_gearbox', 1.4], ['p_axle', 1.6], ['p_radiator', 1.6], ['p_fuelpump', 1.6], ['p_tbattery', 1.2], ['p_tire', 3], ['p_steering', 1.6], ['pristine', 4]]],
  pit: ['Landfill Pile', 3.2, 3, 3, [2, 3], [['board', 14], ['gold', 6], ['alloyshard', 8], ['battery', 10], ['chem', 8], ['magnet', 6], ['motor', 6], ['blueprint', 6], ['mblueprint', 4], ['pristine', 4], ['p_ecu', 1.4], ['#truck', 1.5], ['#food2', 6], ['junk', 10, 1, 2]]],
};
RR.LOOT_GROUPS = {
  food: ['ramen_pack', 'ramen_pack', 'spicy_pack', 'ramen_cup', 'crackers', 'chips', 'candy', 'soda', 'bottled_water', 'cereal', 'energy_bar', 'beans', 'soup', 'seasoning', 'tuna'],
  food2: ['canned_meat', 'tuna', 'beans', 'soup', 'cheese', 'rice', 'pasta', 'coffee', 'hot_sauce', 'energy_bar', 'spicy_pack'],
  seed: ['seed_potato', 'seed_tomato', 'seed_pepper', 'seed_onion', 'spores'],
  truck: RR.TRUCK.filter(t => t[0] !== 'fuel').map(t => t[0]),
  tool: Object.keys(ITEMS).filter(i => ITEMS[i].cat === 'tool' && ITEMS[i].t <= 1 && !ITEMS[i].addon),
  armour: Object.keys(ITEMS).filter(i => ITEMS[i].cat === 'armour' && ITEMS[i].t <= 1 && !ITEMS[i].addon),
};

// starting knowledge: hand recipes, tier-0 standard items of the starter bases, and early stocks
RR.START_KNOWN = RECIPES.filter(r => r.kind === 'craft' && (
  (r.cat === 'component' && (/\.[01]$/).test(r.out)) || (r.cat === 'stock' && ['steel', 'bolts', 'water_clean', 'feed', 'trail_mix', 'alusheet'].includes(r.out)) ||
  (r.base && ITEMS[r.out].t === 0 && !ITEMS[r.out].addon && !ITEMS[r.out].size && ['crowbar', 'hammer', 'knife', 'rake', 'shovel', 'pipeclub', 'nailbat', 'slingshot', 'helmet', 'tirevest', 'tapejacket', 'poncho',
    'boots', 'gloves', 'backpack', 'pouch', 'crate', 'bucket', 'barrel', 'sleepbag', 'chair', 'stool', 'flashlight', 'candlecan', 'rattrap', 'snare', 'barricade', 'hose', 'beltkit', 'powercable', 'fanblade', 'solarcell', 'heatelem', 'relaysw', 'bearing', 'valve', 'pipe', 'drivebelt', 'flag'].includes(r.base)) ||
  (r.cat === 'medicine' && /\.1$/.test(r.out) && /bandage|charcoal/.test(r.out)))).map(r => r.id);

// early path: each step solves a survival problem (shown as goals)
RR.PATH = [
  ['campfire', 'Build a Campfire', 'Warmth, light and somewhere to cook.'],
  ['raincol', 'Build a Rain Collector', 'Water for when the bottles run out.'],
  ['filter', 'Build a Water Filter', 'Clean water without boiling.'],
  ['crank', 'Build a Hand Crank', 'Your first power.'],
  ['wind', 'Build a Wind Turbine', 'Power without the sore arms.'],
  ['battery', 'Build a Battery Bank', 'Keep power for the night.'],
  ['heater|lamp', 'Build a Heater and a Lamp', 'Warm, lit nights. Dogs hate light.'],
  ['efence', 'Build an Electric Fence', 'Keep the packs out.'],
  ['rattrap|greenhouse', 'Place a Rat Trap and build a Greenhouse', 'Protect your food and grow more.'],
  ['shredder', 'Build a Shredder', 'Turn junk into materials automatically.'],
  ['forklift|crane', 'Repair a Forklift or a Crane', 'Lift heavy wrecks for rare parts, and the truck parts.'],
];

Object.assign(RR, { ITEMS, RECIPES, RECIPE, USED_IN, FOODS, parse });
RR.COUNTS = { recipes: RECIPES.length, machines: MACH_LIST.length, items: Object.keys(ITEMS).length };
})();
