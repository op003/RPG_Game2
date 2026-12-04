const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

function engine() {
  const context = vm.createContext({
    console,
    window: { addEventListener() {} },
    document: {
      addEventListener() {},
      querySelectorAll() {
        return [];
      },
    },
    setTimeout() {},
    audio: { playSFX() {}, playBGM() {} },
  });
  for (const file of [
    "maps",
    "entities",
    "combat",
    "persistence",
    "game",
    "dashboard",
  ]) {
    vm.runInContext(fs.readFileSync(`js/${file}.js`, "utf8"), context);
  }
  return (expression) => vm.runInContext(expression, context);
}

test("equipment contributes every stat, including HP, magic, and weapon defense", () => {
  const run = engine();
  assert.equal(run("const p = new Player(); p.maxHp"), 110);
  assert.equal(
    run(
      "p.equipment.armor = ITEMS.armor_dragon; p.equipment.weapon = ITEMS.sword_sunfire; p.getTotalAtk()",
    ),
    54,
  );
  assert.equal(run("p.getTotalMag()"), 40);
  assert.equal(run("p.getTotalDef()"), 41);
  assert.equal(run("p.maxHp"), 160);
  assert.equal(run("p.levelUp(); p.maxHp"), 182);
});

test("version 2 saves round-trip growth, position, equipment, quests, kills and defeated enemies", () => {
  const run = engine();
  run(`const p = new Player(); p.levelUp(); p.x = 9; p.y = 8;
        MAP_DATA.forest.enemies[0].defeated = true;
        const g = {player:p, currentMapId:'forest', questState:{main:2}, chestsOpened:{chest_village_1:true}, progress:{kills:{slime:3},visited:['village','forest'],bountyClaimed:true}};
        const loaded = SaveCodec.decode(JSON.stringify(SaveCodec.encode(g)));`);
  for (const [expr, expected] of [
    ["loaded.player.baseAtk", 18],
    ["loaded.player.baseDef", 11],
    ["loaded.player.maxHp", 132],
    ["loaded.player.x", 9],
    ["loaded.player.y", 8],
    ["loaded.currentMapId", "forest"],
    ["loaded.progress.kills.slime", 3],
    ["loaded.progress.bountyClaimed", true],
    ['loaded.defeated.includes("fe1")', true],
  ])
    assert.equal(run(expr), expected, expr);
});

test("legacy saves reconstruct missing level stats and use a safe village spawn", () => {
  const run = engine();
  run(`const legacy = {player:{level:4,exp:5,maxHp:166,hp:120,maxMp:86,mp:40,gold:80,inventory:['potion_hp'],equipment:{weapon:'sword_mythril',armor:'armor_steel'}},currentMapId:'crypt_floor1',questState:{main:4}};
        const loaded = SaveCodec.decode(JSON.stringify(legacy));`);
  assert.equal(run("loaded.player.baseAtk"), 26);
  assert.equal(run("loaded.player.baseMag"), 21);
  assert.equal(run("loaded.player.maxHp"), 201);
  assert.equal(run("loaded.currentMapId"), "village");
  assert.equal(run('loaded.defeated.includes("boss_lich_1")'), true);
});

test("malformed saves cannot inject equipment, invalid maps, or arbitrary item IDs", () => {
  const run = engine();
  run(
    `const loaded = SaveCodec.decode(JSON.stringify({player:{level:-40,hp:99999,gold:-50,x:999,y:999,inventory:['bad','potion_hp','__proto__'],equipment:{weapon:'armor_steel',armor:'__proto__'}},currentMapId:'__proto__',questState:{main:900}}));`,
  );
  assert.equal(run("loaded.player.level"), 1);
  assert.equal(run("loaded.player.gold"), 0);
  assert.equal(run("loaded.player.equipment.weapon"), null);
  assert.equal(run("loaded.player.equipment.armor"), null);
  assert.equal(run("loaded.player.inventory.length"), 1);
  assert.equal(run("loaded.currentMapId"), "village");
  assert.equal(run("loaded.questState.main"), 5);
  assert.equal(run("loaded.player.hp <= loaded.player.maxHp"), true);
  assert.throws(() => run('SaveCodec.decode("{broken")'));
  assert.throws(() => run('SaveCodec.decode(\'{"version":99,"player":{}}\')'));
});

test("both northern village exits enforce accepting the main quest", () => {
  const run = engine();
  run(
    `const g = Object.create(GameEngine.prototype); g.currentMap=MAP_DATA.village; g.currentMapId='village';g.questState={main:0};g.addToast=()=>{};`,
  );
  assert.equal(run("g.canMoveTo(10,0)"), false);
  assert.equal(run("g.canMoveTo(11,0)"), false);
  assert.equal(run("g.questState.main=1;g.canMoveTo(11,0)"), true);
});

test("all exits and spawn targets are walkable; returning never lands on an NPC or portal", () => {
  const run = engine();
  const errors = JSON.parse(
    run(`JSON.stringify(Object.values(MAP_DATA).flatMap(map => map.portals.flatMap(portal => {
        const target=MAP_DATA[portal.targetMap];const errors=[];
        if(SOLID_TILES.has(map.layout[portal.y][portal.x]))errors.push(map.id+' exit is solid');
        if(SOLID_TILES.has(target.layout[portal.targetY][portal.targetX]))errors.push(target.id+' spawn is solid');
        if(target.npcs.some(n=>n.x===portal.targetX&&n.y===portal.targetY))errors.push(target.id+' spawn on NPC');
        if(target.portals.some(p=>p.x===portal.targetX&&p.y===portal.targetY))errors.push(target.id+' spawn on portal');
        return errors;
    })))`),
  );
  assert.deepEqual(errors, []);
});

test("every NPC, chest, portal and enemy can be reached from the map entrance", () => {
  const run = engine();
  const errors = JSON.parse(
    run(`JSON.stringify(Object.values(MAP_DATA).flatMap(map => {
        const start = {village:[11,10],forest:[11,20],crypt_floor1:[10,18],crypt_floor2:[9,13]}[map.id];
        const blocked=(x,y)=>x<0||y<0||x>=map.width||y>=map.height||SOLID_TILES.has(map.layout[y][x])||map.npcs.some(n=>n.x===x&&n.y===y)||map.chests.some(c=>c.x===x&&c.y===y);
        const seen=new Set([start.join(',')]), queue=[start];
        for(let i=0;i<queue.length;i++){const [x,y]=queue[i];for(const [dx,dy] of [[0,1],[0,-1],[1,0],[-1,0]]){const nx=x+dx,ny=y+dy,key=nx+','+ny;if(!seen.has(key)&&!blocked(nx,ny)){seen.add(key);queue.push([nx,ny]);}}}
        const errors=[];
        for(const item of [...map.npcs,...map.chests]) if(![[0,1],[0,-1],[1,0],[-1,0]].some(([dx,dy])=>seen.has((item.x+dx)+','+(item.y+dy))))errors.push(map.id+' unreachable interactable '+item.id);
        for(const item of [...map.portals,...map.enemies])if(!seen.has(item.x+','+item.y))errors.push(map.id+' unreachable tile '+(item.id||'portal'));
        return errors;
    }))`),
  );
  assert.deepEqual(errors, []);
});

test("victory spends EXP per level and increments kill count exactly once per resolved victory", () => {
  const run = engine();
  run(`const p=new Player();const battle=Object.create(BattleSystem.prototype);
        battle.game={player:p,progress:{kills:{}},questState:{main:1}};battle.enemyType='slime';battle.enemy={name:'Slime',gold:12,exp:180,loot:[]};battle.addLog=()=>{};
        battle.handlePlayerVictory();`);
  assert.equal(run("p.level"), 3);
  assert.equal(run("p.exp"), 15); // 180 - 60 - 105
  assert.equal(run("battle.game.progress.kills.slime"), 1);
  assert.equal(run("p.gold"), 37);
});

test("bounty rewards are one-time and survive save/load", () => {
  const run = engine();
  run(
    `const g=Object.create(GameEngine.prototype);g.player=new Player();g.progress={kills:{slime:2,goblin:1},visited:['village'],bountyClaimed:false};g.battleSystem={isActive:false};g.activeModal=null;g.addToast=()=>{};g.updateHUD=()=>{};g.saveGame=()=>{};g.claimBounty();g.claimBounty();`,
  );
  assert.equal(run("g.player.gold"), 100);
  assert.equal(
    run('g.player.inventory.filter(id=>id==="potion_hp").length'),
    3,
  );
  assert.equal(run("g.progress.bountyClaimed"), true);
});

test("saving during battle or death is refused", () => {
  const run = engine();
  run(
    `const g=Object.create(GameEngine.prototype);g.player=new Player();g.battleSystem={isActive:true};g.addToast=()=>{};`,
  );
  assert.equal(run("g.saveGame(true)"), false);
  assert.equal(
    run("g.battleSystem.isActive=false;g.player.hp=0;g.saveGame(true)"),
    false,
  );
});

test("dialog actions can open the victory window without immediately closing it", () => {
  const run = engine();
  run(
    `const g=Object.create(GameEngine.prototype);g.dialogState={action:()=>{g.activeModal='victory';}};g.closeModals=()=>{g.activeModal=null};g.saveGame=()=>{};g.updateHUD=()=>{};g.advanceDialog();`,
  );
  assert.equal(run("g.activeModal"), "victory");
  assert.equal(run("g.dialogState"), null);
});
