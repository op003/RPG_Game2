/** Versioned save format. Validate fully before changing the live game. */
const SaveCodec = {
  version: 2,
  encode(game) {
    const p = game.player;
    return {
      version: this.version,
      savedAt: new Date().toISOString(),
      player: {
        level: p.level,
        exp: p.exp,
        hp: p.hp,
        mp: p.mp,
        baseMaxHp: p.baseMaxHp,
        maxMp: p.maxMp,
        baseAtk: p.baseAtk,
        baseDef: p.baseDef,
        baseMag: p.baseMag,
        baseSpd: p.baseSpd,
        gold: p.gold,
        x: p.x,
        y: p.y,
        direction: p.direction,
        inventory: [...p.inventory],
        equipment: {
          weapon: p.equipment.weapon?.id || null,
          armor: p.equipment.armor?.id || null,
        },
      },
      currentMapId: game.currentMapId,
      questState: { ...game.questState },
      chestsOpened: { ...game.chestsOpened },
      progress: JSON.parse(JSON.stringify(game.progress)),
      defeated: Object.values(MAP_DATA).flatMap((m) =>
        m.enemies.filter((e) => e.defeated).map((e) => e.id),
      ),
    };
  },
  decode(raw) {
    const data = JSON.parse(raw);
    if (
      !data ||
      typeof data !== "object" ||
      !data.player ||
      (data.version && data.version !== this.version)
    )
      throw new Error("Unsupported save");
    const number = (value, fallback, min = 0, max = 10000000) =>
      typeof value === "number" && Number.isFinite(value)
        ? Math.min(max, Math.max(min, Math.floor(value)))
        : fallback;
    const source = data.player;
    const player = new Player();
    player.level = number(source.level, 1, 1, 999);
    player.exp = number(source.exp, 0);
    const growth = player.level - 1;
    for (const [stat, start, perLevel] of [
      ["baseAtk", 14, 4],
      ["baseDef", 8, 3],
      ["baseMag", 12, 3],
      ["baseSpd", 8, 1],
    ]) {
      player[stat] = number(source[stat], start + growth * perLevel, 1);
    }
    player.baseMaxHp = number(
      source.baseMaxHp ?? source.maxHp,
      100 + growth * 22,
      1,
    );
    player.maxMp = number(source.maxMp, 50 + growth * 12, 1);
    player.gold = number(source.gold, 25);
    player.inventory = Array.isArray(source.inventory)
      ? source.inventory
          .filter((id) => Object.hasOwn(ITEMS, id))
          .slice(0, 10000)
      : [];
    for (const slot of ["weapon", "armor"]) {
      const id = source.equipment?.[slot];
      player.equipment[slot] =
        Object.hasOwn(ITEMS, id) && ITEMS[id].type === slot ? ITEMS[id] : null;
    }
    player.hp = number(source.hp, player.maxHp, 0, player.maxHp);
    player.mp = number(source.mp, player.maxMp, 0, player.maxMp);
    player.direction = ["up", "down", "left", "right"].includes(
      source.direction,
    )
      ? source.direction
      : "down";
    let currentMapId = Object.hasOwn(MAP_DATA, data.currentMapId)
      ? data.currentMapId
      : "village";
    const map = MAP_DATA[currentMapId];
    const x = number(source.x, -1, 0, map.width - 1);
    const y = number(source.y, -1, 0, map.height - 1);
    const blocked =
      x < 0 ||
      y < 0 ||
      SOLID_TILES.has(map.layout[y]?.[x]) ||
      map.npcs.some((n) => n.x === x && n.y === y) ||
      map.chests.some((c) => c.x === x && c.y === y) ||
      map.portals.some((p) => p.x === x && p.y === y);
    if (blocked || player.hp === 0) {
      currentMapId = "village";
      player.x = 11;
      player.y = 10;
      if (player.hp === 0) {
        player.hp = player.maxHp;
        player.gold = Math.floor(player.gold * 0.7);
      }
    } else {
      player.x = x;
      player.y = y;
    }
    const questState = { main: number(data.questState?.main, 0, 0, 5) };
    const chestsOpened = {};
    for (const m of Object.values(MAP_DATA))
      for (const c of m.chests) {
        if (data.chestsOpened?.[c.id] === true) chestsOpened[c.id] = true;
      }
    const progress = {
      kills: {},
      visited: ["village"],
      bountyClaimed: data.progress?.bountyClaimed === true,
    };
    for (const type of Object.keys(ENEMY_TEMPLATES))
      progress.kills[type] = number(data.progress?.kills?.[type], 0);
    if (Array.isArray(data.progress?.visited))
      progress.visited = [
        ...new Set([
          "village",
          ...data.progress.visited.filter((id) => Object.hasOwn(MAP_DATA, id)),
        ]),
      ];
    const defeated = Array.isArray(data.defeated)
      ? data.defeated.filter((id) => typeof id === "string")
      : [];
    // Old saves did not remember the boss. Never respawn a completed main quest boss.
    if (questState.main >= 4 && !defeated.includes("boss_lich_1"))
      defeated.push("boss_lich_1");
    return {
      player,
      currentMapId,
      questState,
      chestsOpened,
      progress,
      defeated,
    };
  },
};
