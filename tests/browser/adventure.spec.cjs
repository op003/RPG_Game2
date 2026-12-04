const { test, expect } = require("@playwright/test");

test.beforeEach(async ({ page }) => {
  page.errors = [];
  page.on("pageerror", (error) => page.errors.push(error.message));
  await page.goto("/");
  await expect(page.locator("#hud-player-name")).toHaveText("Aiden");
});

test.afterEach(async ({ page }) => {
  expect(page.errors).toEqual([]);
});

test("local assets, inventory MP, all navigation windows and main + side quest journal", async ({
  page,
}) => {
  const failed = [];
  page.on("requestfailed", (request) => failed.push(request.url()));
  await page.reload();
  await page.locator("[data-nav=inventory]").click();
  await expect(page.locator("#inventory-modal")).toBeVisible();
  await expect(page.locator("#inv-stat-mp")).toHaveText("50/50");
  await page.keyboard.press("Escape");
  await page.locator("[data-nav=world]").click();
  await expect(page.locator("#world-map-canvas")).toBeVisible();
  await expect(page.locator(".world-map-card")).toHaveCount(4);
  await page.keyboard.press("Escape");
  await page.locator("[data-nav=codex]").click();
  await expect(page.locator(".collection-row")).toHaveCount(5);
  await page.keyboard.press("Escape");
  await page.keyboard.press("q");
  await expect(page.locator("#quest-title")).toHaveText(
    "The Shadow of Malakor",
  );
  await expect(page.locator("#bounty-journal")).toContainText(
    "A safer woodland",
  );
  await expect(page.locator("#bounty-journal")).toContainText("0 / 3");
  expect(failed).toEqual([]);
});

test("E talks to Elder and grants gold once; quest and reward survive reload", async ({
  page,
}) => {
  await page.evaluate(() => {
    game.setupMap("village", 3, 6);
    game.player.direction = "up";
  });
  await page.keyboard.press("e");
  await expect(page.locator("#dialog-modal")).toBeVisible();
  await expect(page.locator("#dialog-speaker")).toHaveText("Elder Raymond");
  await page.keyboard.press("Space");
  await expect(page.locator("#hud-gold")).toHaveText("75 G");
  await expect(page.locator("#hud-quest-obj")).toHaveText(
    "Reach the Ancient Crypt",
  );
  await page.reload();
  await expect(page.locator("#hud-gold")).toHaveText("75 G");
  expect(await page.evaluate(() => [game.player.x, game.player.y])).toEqual([
    3, 6,
  ]);
  await page.keyboard.press("e");
  await page.keyboard.press("Space");
  await expect(page.locator("#hud-gold")).toHaveText("75 G");
});

test("save/load restores position, growth stats, gear, resources and defeated enemies", async ({
  page,
}) => {
  await page.evaluate(() => {
    game.player.levelUp();
    game.player.levelUp();
    game.player.equipment.armor = ITEMS.armor_dragon;
    game.player.equipment.weapon = ITEMS.sword_sunfire;
    game.setupMap("forest", 9, 8);
    game.player.hp = 65;
    game.player.mp = 20;
    MAP_DATA.forest.enemies[0].defeated = true;
    game.saveGame();
  });
  await page.reload();
  const restored = await page.evaluate(() => ({
    map: game.currentMapId,
    x: game.player.x,
    y: game.player.y,
    level: game.player.level,
    hp: game.player.hp,
    mp: game.player.mp,
    atk: game.player.getTotalAtk(),
    mag: game.player.getTotalMag(),
    maxHp: game.player.maxHp,
    defeated: MAP_DATA.forest.enemies[0].defeated,
  }));
  expect(restored).toEqual({
    map: "forest",
    x: 9,
    y: 8,
    level: 3,
    hp: 65,
    mp: 20,
    atk: 62,
    mag: 46,
    maxHp: 204,
    defeated: true,
  });
});

test("portal route, locked stairs and key chest advance the main quest", async ({
  page,
}) => {
  await page.evaluate(() => {
    game.questState.main = 1;
    game.setupMap("forest", 11, 1);
  });
  await page.keyboard.down("w");
  await expect
    .poll(() => page.evaluate(() => game.currentMapId))
    .toBe("crypt_floor1");
  await page.keyboard.up("w");
  await expect(page.locator("#hud-quest-obj")).toHaveText("Find the Crypt Key");
  await page.evaluate(() => {
    game.setupMap("crypt_floor1", 10, 2);
    game.player.direction = "up";
  });
  await page.keyboard.press("e");
  expect(await page.evaluate(() => game.currentMapId)).toBe("crypt_floor1");
  await page.evaluate(() => {
    game.setupMap("crypt_floor1", 2, 3);
    game.player.direction = "up";
  });
  await page.keyboard.press("e");
  expect(
    await page.evaluate(() => game.player.inventory.includes("key_dungeon")),
  ).toBe(true);
  await expect(page.locator("#hud-quest-obj")).toHaveText("Defeat Malakor");
  await page.evaluate(() => {
    game.setupMap("crypt_floor1", 10, 2);
    game.player.direction = "up";
  });
  await page.keyboard.press("e");
  expect(
    await page.evaluate(() => [
      game.currentMapId,
      game.player.x,
      game.player.y,
    ]),
  ).toEqual(["crypt_floor2", 9, 13]);
  await page.waitForTimeout(200);
  expect(await page.evaluate(() => game.currentMapId)).toBe("crypt_floor2");
});

test("combat awards loot and XP; battle cannot be bypassed with inventory, items or save", async ({
  page,
}) => {
  await page.evaluate(() => {
    game.battleSystem.startBattle("slime", MAP_DATA.forest.enemies[0]);
    game.battleSystem.enemy.hp = 1;
    game.player.exp = 55;
  });
  await page.locator("[data-nav=inventory]").click();
  await expect(page.locator("#inventory-modal")).toBeHidden();
  await page.getByRole("button", { name: "Save game", exact: true }).click();
  expect(await page.evaluate(() => game.battleSystem.isActive)).toBe(true);
  await page.getByRole("button", { name: "Attack", exact: true }).click();
  await expect
    .poll(() => page.evaluate(() => game.battleSystem.isActive))
    .toBe(false);
  expect(
    await page.evaluate(() => [
      game.player.level,
      game.player.exp,
      game.progress.kills.slime,
      game.player.gold,
    ]),
  ).toEqual([2, 13, 1, 37]);
  await page.reload();
  expect(
    await page.evaluate(() => [
      game.player.level,
      game.player.exp,
      game.progress.kills.slime,
      MAP_DATA.forest.enemies[0].defeated,
    ]),
  ).toEqual([2, 13, 1, true]);
});

test("rest, quick potions and bounty rewards respect their restrictions", async ({
  page,
}) => {
  await page
    .getByRole("button", { name: "Use Health Potion", exact: true })
    .click();
  expect(
    await page.evaluate(
      () => game.player.inventory.filter((id) => id === "potion_hp").length,
    ),
  ).toBe(2);
  await page.evaluate(() => {
    game.player.hp = 25;
  });
  await page
    .getByRole("button", { name: "Use Health Potion", exact: true })
    .click();
  expect(await page.evaluate(() => game.player.hp)).toBe(85);
  await page.getByRole("button", { name: "Rest", exact: true }).click();
  expect(await page.evaluate(() => game.player.hp)).toBe(110);
  await page.evaluate(() => {
    game.setupMap("forest", 9, 8);
    game.player.hp = 30;
    game.progress.kills = { slime: 2, goblin: 1 };
    game.updateHUD();
  });
  await page.getByRole("button", { name: "Rest", exact: true }).click();
  expect(await page.evaluate(() => game.player.hp)).toBe(30);
  await page.getByRole("button", { name: "Claim reward", exact: true }).click();
  expect(await page.evaluate(() => game.player.gold)).toBe(100);
  await page.reload();
  await expect(page.locator("#bounty-claim")).toBeHidden();
  expect(await page.evaluate(() => game.progress.bountyClaimed)).toBe(true);
});

test("relic turn-in keeps victory visible; death window cannot be bypassed", async ({
  page,
}) => {
  await page.evaluate(() => {
    game.questState.main = 4;
    game.setupMap("village", 3, 6);
    game.player.direction = "up";
  });
  await page.keyboard.press("e");
  await page.keyboard.press("Space");
  await expect(page.locator("#victory-modal")).toBeVisible();
  expect(await page.evaluate(() => game.questState.main)).toBe(5);
  await page
    .getByRole("button", { name: "Continue Adventure", exact: true })
    .click();
  await page.evaluate(() => {
    game.player.hp = 0;
    game.showGameOverModal();
  });
  await page.keyboard.press("Escape");
  await page.keyboard.press("i");
  await expect(page.locator("#gameover-modal")).toBeVisible();
  await page
    .getByRole("button", { name: "Awaken in Oakhaven", exact: false })
    .click();
  await expect(page.locator("#gameover-modal")).toBeHidden();
  expect(await page.evaluate(() => [game.player.hp, game.player.gold])).toEqual(
    [110, 227],
  );
});

test("mobile layout has no overflow and ACT/BAG pointer buttons work", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await expect(page.locator("#virtual-controls")).toBeVisible();
  await page.evaluate(() => {
    game.setupMap("village", 3, 6);
    game.player.direction = "up";
  });
  await page.locator("#btn-action").click();
  await expect(page.locator("#dialog-modal")).toBeVisible();
  // The dialog is full-screen; its Continue button advances the same interaction.
  await page
    .getByRole("button", { name: "Continue (Space)", exact: true })
    .click();
  await page.locator("#btn-menu").click();
  await expect(page.locator("#inventory-modal")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.locator("#btn-up").hover();
  await page.mouse.down();
  await page
    .locator("#btn-up")
    .dispatchEvent("pointercancel", { pointerId: 1 });
  await page.mouse.up();
  expect(await page.evaluate(() => !!game.keys.KeyW)).toBe(false);
});
