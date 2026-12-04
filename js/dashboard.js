/** Presentation and exploration features, kept separate from the world simulation. */
Object.assign(GameEngine.prototype, {
  setActiveNav(name) {
    document.querySelectorAll("[data-nav]").forEach((el) => {
      el.classList.toggle("active", el.dataset.nav === name);
      if (el.dataset.nav === name) el.setAttribute("aria-current", "page");
      else el.removeAttribute("aria-current");
    });
  },
  updateDashboard() {
    const p = this.player;
    const text = (id, value) => {
      const el = document.getElementById(id);
      if (el) el.textContent = value;
    };
    text("hero-level-badge", `LV. ${p.level}`);
    text(
      "hud-player-level",
      `Level ${p.level} · ${p.getExpNeeded() - p.exp} XP to next level`,
    );
    text("hud-exp-text", `${p.exp} / ${p.getExpNeeded()}`);
    document.getElementById("hud-exp-bar").style.width =
      `${Math.min(100, (p.exp / p.getExpNeeded()) * 100)}%`;
    text("stat-atk", p.getTotalAtk());
    text("stat-def", p.getTotalDef());
    text("stat-mag", p.getTotalMag());
    text("location-name", this.currentMap.name);
    text(
      "world-area-label",
      {
        village: "OAKHAVEN · THE GREENLANDS",
        forest: "WHISPERING WOODS · THE WILDS",
        crypt_floor1: "ANCIENT CRYPT · HALL OF BONES",
        crypt_floor2: "SANCTUM · THE FALLEN THRONE",
      }[this.currentMapId],
    );
    const safe = this.currentMapId === "village";
    text(
      "area-badge",
      safe
        ? "SAFE HAVEN"
        : this.currentMapId === "forest"
          ? "THE WILDS"
          : "DANGER",
    );
    document.getElementById("area-badge").classList.toggle("danger", !safe);
    text(
      "zone-status",
      this.battleSystem.isActive
        ? "In battle · choose your next move"
        : safe
          ? "A moment of peace"
          : "Stay alert. You are not alone.",
    );
    text(
      "quest-location",
      [
        "Oakhaven Village",
        "North of Whispering Woods",
        "Ancient Crypt",
        "Sanctum of Dread",
        "Oakhaven Village",
        "Aethelgard",
      ][this.questState.main],
    );
    document.querySelectorAll("#quest-stage-dots i").forEach((dot, i) => {
      dot.className =
        i < this.questState.main
          ? "done"
          : i === this.questState.main
            ? "current"
            : "";
    });
    for (const [id, item] of [
      ["quick-hp-count", "potion_hp"],
      ["quick-mp-count", "potion_mp"],
    ])
      text(id, p.inventory.filter((i) => i === item).length);
    const kills = Math.min(
      3,
      (this.progress.kills.slime || 0) + (this.progress.kills.goblin || 0),
    );
    text(
      "bounty-progress",
      this.progress.bountyClaimed
        ? "Bounty completed"
        : `${kills} / 3 defeated`,
    );
    document
      .getElementById("bounty-claim")
      .classList.toggle("hidden", kills < 3 || this.progress.bountyClaimed);
    text(
      "travel-tip",
      this.questState.main === 0
        ? "Speak to the Elder. Even the greatest journeys begin with a conversation."
        : safe
          ? "Rest in Oakhaven to restore your strength, then prepare for the road ahead."
          : "Defending reduces damage and restores 8 MP. A wise hero knows when to wait.",
    );
    this.updateLocalMap();
    if (!this.portraitsDrawn) {
      this.drawSprite("hero-portrait", "hero_down_0", 22, 14, 84, 100);
      this.drawSprite("hp-item-icon", "item_potion_hp", 3, 3, 22, 22);
      this.drawSprite("mp-item-icon", "item_potion_mp", 3, 3, 22, 22);
      this.portraitsDrawn = true;
    }
  },
  drawSprite(id, key, x, y, w, h) {
    const canvas = document.getElementById(id);
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(sprites.get(key), x, y, w, h);
  },
  updateLocalMap() {
    const map = this.currentMap;
    const canvas = document.getElementById("minimap");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#142017";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const size = Math.min(
      (canvas.width - 24) / map.width,
      (canvas.height - 24) / map.height,
    );
    const left = (canvas.width - map.width * size) / 2;
    const top = (canvas.height - map.height * size) / 2;
    const colors = [
      "#405438",
      "#4d5e3e",
      "#9a9163",
      "#879071",
      "#395a59",
      "#4a5142",
      "#253e2d",
      "#8c815b",
      "#565d49",
      "#737653",
      "#b9b880",
      "#b19957",
      "#739b88",
    ];
    map.layout.forEach((row, y) =>
      row.forEach((tile, x) => {
        ctx.fillStyle = colors[tile] || "#273724";
        ctx.fillRect(
          left + x * size,
          top + y * size,
          Math.ceil(size),
          Math.ceil(size),
        );
      }),
    );
    const point = (obj, color, r) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(
        left + (obj.x + 0.5) * size,
        top + (obj.y + 0.5) * size,
        r,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    };
    for (const npc of map.npcs) point(npc, "#a6d5bc", 2.5);
    for (const exit of map.portals) point(exit, "#e2dca2", 2.5);
    for (const chest of map.chests)
      if (!this.chestsOpened[chest.id]) point(chest, "#c7a55d", 2);
    ctx.shadowColor = "#fce6a1";
    ctx.shadowBlur = 7;
    point(this.player, "#ffe8a8", 3);
    ctx.shadowBlur = 0;
    document.getElementById("location-coords").textContent =
      `${this.player.x}, ${this.player.y}`;
    document.getElementById("mini-coords").textContent =
      `${map.width} × ${map.height}`;
  },
  renderActivity() {
    const el = document.getElementById("activity-log");
    if (!el) return;
    el.replaceChildren();
    for (const message of this.activity.slice(0, 3)) {
      const row = document.createElement("div");
      row.className = "activity-row";
      const bullet = document.createElement("span");
      bullet.className = "log-bullet";
      bullet.textContent = "◆";
      const text = document.createElement("p");
      text.textContent = message;
      const tag = document.createElement("span");
      tag.className = "log-tag";
      tag.textContent = "JOURNEY";
      row.append(bullet, text, tag);
      el.appendChild(row);
    }
    const announcer = document.getElementById("announcer");
    if (announcer) announcer.textContent = this.activity[0] || "";
  },
  quickUse(id) {
    if (this.battleSystem.isActive || this.activeModal)
      return this.addToast(
        "Use your battle item menu, or close the current window first.",
      );
    const p = this.player;
    const item = ITEMS[id];
    const index = p.inventory.indexOf(id);
    if (!item || item.type !== "consumable" || index < 0)
      return this.addToast("No potions remaining. Visit Alchemist Mirra.");
    if (
      (id === "potion_hp" && p.hp === p.maxHp) ||
      (id === "potion_mp" && p.mp === p.maxMp)
    )
      return this.addToast(
        "Already at full strength. Save that potion for later.",
      );
    p.inventory.splice(index, 1);
    this.addToast(`${item.name} · ${item.effect(p)}`);
    audio.playSFX("heal");
    this.updateHUD();
    this.saveGame(true);
  },
  restAtVillage() {
    if (this.battleSystem.isActive || this.activeModal) return;
    if (this.currentMapId !== "village")
      return this.addToast("Find sanctuary in Oakhaven to rest safely.");
    this.player.hp = this.player.maxHp;
    this.player.mp = this.player.maxMp;
    audio.playSFX("heal");
    this.addToast("Rested in Oakhaven. Health and mana fully restored.");
    this.updateHUD();
    this.saveGame(true);
  },
  renderBountyJournal() {
    let section = document.getElementById("bounty-journal");
    if (!section) {
      section = document.createElement("div");
      section.id = "bounty-journal";
      document.querySelector("#quest-modal .modal-window").appendChild(section);
    }
    const kills = Math.min(
      3,
      (this.progress.kills.slime || 0) + (this.progress.kills.goblin || 0),
    );
    section.className = "bounty-journal";
    section.innerHTML = `<span class="eyebrow">SIDE QUEST · VILLAGE BOUNTY</span><h3>A safer woodland</h3><p>Defeat any 3 Slimes or Goblins to make the road to Oakhaven safer.</p><strong>${this.progress.bountyClaimed ? "Completed · reward collected" : `${kills} / 3 defeated · 75 Gold + Health Potion`}</strong><p>${kills >= 3 && !this.progress.bountyClaimed ? "Close the journal and claim your reward from the bounty card." : "Your progress is tracked automatically."}</p>`;
  },
  claimBounty() {
    if (
      this.battleSystem.isActive ||
      this.activeModal ||
      this.progress.bountyClaimed
    )
      return;
    if (
      (this.progress.kills.slime || 0) + (this.progress.kills.goblin || 0) <
      3
    )
      return;
    this.progress.bountyClaimed = true;
    this.player.gold += 75;
    this.player.inventory.push("potion_hp");
    audio.playSFX("coin");
    this.addToast("Bounty complete! Received 75 gold and a Health Potion.");
    this.updateHUD();
    this.saveGame(true);
  },
  showCollectionModal(kind, title, content) {
    if (this.battleSystem.isActive || this.activeModal === "gameover")
      return false;
    this.closeModals();
    let modal = document.getElementById("collection-modal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "collection-modal";
      modal.className = "modal-overlay hidden";
      document.body.appendChild(modal);
    }
    // All markup comes from local, static definitions. Save data is never inserted as HTML.
    modal.innerHTML = `<section class="modal-window" role="dialog" aria-modal="true" aria-labelledby="collection-title"><header class="modal-header"><span id="collection-title">${title}</span><button aria-label="Close window" onclick="game.closeModals()">✕</button></header><div class="modal-body">${content}</div></section>`;
    this.activeModal = kind;
    this.setActiveNav(kind);
    modal.classList.remove("hidden");
    modal.querySelector("button").focus();
    audio.playSFX("click");
    return true;
  },
  openCodex() {
    const entries = Object.entries(ENEMY_TEMPLATES)
      .map(([type, enemy]) => {
        const count = this.progress.kills[type] || 0;
        return `<div class="collection-row ${count ? "" : "locked"}"><canvas id="codex-${type}" width="48" height="48"></canvas><div class="row-info"><h3>${count ? enemy.name : "Undiscovered creature"}</h3><p>${count ? `HP ${enemy.maxHp} · ATK ${enemy.atk} · DEF ${enemy.def} · ${enemy.exp} EXP` : "Defeat this creature to reveal its secrets."}</p></div><span class="row-tag">${count ? `${count} defeated` : "???"}</span></div>`;
      })
      .join("");
    if (
      !this.showCollectionModal(
        "codex",
        "The field bestiary",
        `<p class="modal-description">Know the creatures of Aethelgard. Each victory adds to your field notes.</p><div class="collection-list">${entries}</div>`,
      )
    )
      return;
    for (const [type, enemy] of Object.entries(ENEMY_TEMPLATES))
      if (this.progress.kills[type])
        this.drawSprite(`codex-${type}`, enemy.sprite, 0, 0, 48, 48);
  },
  openWorldMap() {
    const descriptions = {
      village: "Sanctuary · shops · Elder Raymond",
      forest: "Slimes & goblins · north of Oakhaven",
      crypt_floor1: "Undead territory · find the Crypt Key",
      crypt_floor2: "The final confrontation · Crypt Key required",
    };
    const entries = Object.values(MAP_DATA)
      .map((map, i) => {
        const visited = this.progress.visited.includes(map.id);
        return `<div class="world-map-card"><span class="map-index">0${i + 1}</span><div><h3>${map.name}</h3><p>${descriptions[map.id]}</p></div><span class="row-tag">${this.currentMapId === map.id ? "YOU ARE HERE" : visited ? "EXPLORED" : "UNDISCOVERED"}</span></div>`;
      })
      .join("");
    if (
      !this.showCollectionModal(
        "world",
        "The realm of Aethelgard",
        '<canvas id="world-map-canvas" width="720" height="280" class="world-map-canvas" aria-label="Oakhaven connects north to Whispering Woods, Ancient Crypt, and the Sanctum of Dread"></canvas><p class="modal-description">Follow the northern road. Each realm brings you closer to the source of the shadow.</p>' +
          entries,
      )
    )
      return;
    this.drawWorldMap();
  },
  drawWorldMap() {
    const ctx = document.getElementById("world-map-canvas").getContext("2d");
    ctx.fillStyle = "#172317";
    ctx.fillRect(0, 0, 720, 280);
    for (let x = 16; x < 720; x += 16)
      for (let y = 16; y < 280; y += 16) {
        ctx.fillStyle = "#3b4c2d55";
        ctx.fillRect(x, y, 1, 1);
      }
    // Tiny forest and mountain marks create a readable hand-drawn route map.
    for (let i = 0; i < 95; i++) {
      const x = (i * 97 + 13) % 710,
        y = (i * 53 + 17) % 270;
      ctx.strokeStyle = "#4b603539";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x - 4, y + 3);
      ctx.lineTo(x, y - 5);
      ctx.lineTo(x + 4, y + 3);
      ctx.stroke();
    }
    const nodes = [
      { x: 94, y: 180, label: "Oakhaven" },
      { x: 270, y: 115, label: "Whispering Woods" },
      { x: 452, y: 170, label: "Ancient Crypt" },
      { x: 628, y: 95, label: "Sanctum of Dread" },
    ];
    ctx.strokeStyle = "#a3915b80";
    ctx.setLineDash([5, 6]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(nodes[0].x, nodes[0].y);
    for (let i = 1; i < nodes.length; i++) ctx.lineTo(nodes[i].x, nodes[i].y);
    ctx.stroke();
    ctx.setLineDash([]);
    Object.keys(MAP_DATA).forEach((id, i) => {
      const n = nodes[i],
        current = this.currentMapId === id,
        visited = this.progress.visited.includes(id);
      ctx.fillStyle = current ? "#e2c481" : visited ? "#8fa76a" : "#4b5739";
      ctx.beginPath();
      ctx.arc(n.x, n.y, current ? 10 : 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = current ? "#e2c481" : "#697f4a";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(n.x, n.y, current ? 17 : 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.textAlign = "center";
      ctx.fillStyle = visited ? "#d3d4ae" : "#8e9b76";
      ctx.font = "16px Georgia";
      ctx.fillText(n.label, n.x, n.y + 40);
      if (current) {
        ctx.font = "8px Arial";
        ctx.fillStyle = "#d6ba78";
        ctx.fillText("YOU ARE HERE", n.x, n.y - 29);
      }
    });
  },
  openHelp() {
    this.showCollectionModal(
      "help",
      "A traveler’s handbook",
      `<p class="modal-description">Aethelgard is a turn-based RPG. Explore, speak with villagers, equip better gear, and return the Sacred Sun Relic to Oakhaven.</p><div class="help-grid"><div><kbd>WASD / ↑↓←→</kbd> Move</div><div><kbd>E / Space</kbd> Interact / continue</div><div><kbd>I</kbd> Inventory & equipment</div><div><kbd>Q</kbd> Quest journal</div><div><kbd>G</kbd> World map</div><div><kbd>C</kbd> Bestiary</div><div><kbd>M</kbd> Toggle audio</div><div><kbd>Esc</kbd> Close a window</div></div><div class="help-tip">Start by speaking to Elder Raymond near the western cottage. Face a villager or a chest and press E. On a touch device, use the directional pad and ACT button below the game.</div><p class="modal-description">Defend restores 8 MP and reduces incoming damage by 60%. Thunder Arc can stun an enemy. Rest in the village for free. Your journey is saved automatically to this browser after important actions.</p><div class="modal-footer"><button class="secondary-button" onclick="game.resetGame()">Start a new adventure</button></div>`,
    );
  },
  async toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (document.getElementById("game-container").requestFullscreen)
        await document.getElementById("game-container").requestFullscreen();
      else this.addToast("Fullscreen is not supported in this browser.");
    } catch (e) {
      this.addToast("Fullscreen is not available in this preview.");
    }
  },
});

// Keep local map in step with movement, without redrawing it every animation frame.
const originalOnStepComplete = GameEngine.prototype.onStepComplete;
GameEngine.prototype.onStepComplete = function () {
  originalOnStepComplete.call(this);
  this.updateLocalMap();
};

// Basic keyboard focus containment for all dialogs, including original RPG windows.
document.addEventListener("keydown", (e) => {
  if (e.key !== "Tab") return;
  const modal = [...document.querySelectorAll(".modal-overlay")].find(
    (el) => !el.classList.contains("hidden"),
  );
  if (!modal) return;
  const items = [
    ...modal.querySelectorAll(
      'button:not(:disabled), a[href], input, select, [tabindex="0"]',
    ),
  ];
  if (!items.length) return;
  const first = items[0],
    last = items[items.length - 1];
  if (!modal.contains(document.activeElement)) {
    e.preventDefault();
    first.focus();
  } else if (e.shiftKey && document.activeElement === first) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault();
    first.focus();
  }
});

// Fixed overlays belong to the document, not the isolated pixel-art viewport.
// This also prevents composited canvases from painting over the modal backdrop.
for (const modal of document.querySelectorAll(".modal-overlay"))
  document.body.appendChild(modal);
