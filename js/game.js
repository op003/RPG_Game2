/**
 * Chronicles of Aethelgard - Main Game Loop & Controller
 */

class Player {
    constructor() {
        this.name = 'Aiden';
        this.level = 1;
        this.exp = 0;
        this.maxHp = 100;
        this.hp = 100;
        this.maxMp = 50;
        this.mp = 50;
        this.baseAtk = 14;
        this.baseDef = 8;
        this.baseMag = 12;
        this.baseSpd = 8;
        this.gold = 25;

        // Coordinates in tiles
        this.x = 11;
        this.y = 10;
        // Interpolated pixel coords
        this.pixelX = 11 * 32;
        this.pixelY = 10 * 32;
        this.targetPixelX = 11 * 32;
        this.targetPixelY = 10 * 32;

        this.direction = 'down';
        this.walkFrame = 0;
        this.isMoving = false;
        this.moveSpeed = 3.2; // pixels per frame

        this.equipment = {
            weapon: ITEMS['sword_iron'],
            armor: ITEMS['armor_leather'],
            accessory: null
        };

        this.inventory = ['potion_hp', 'potion_hp', 'potion_mp'];
        this.hp = this.maxHp;
    }

    getExpNeeded() {
        return this.level * 45 + 15;
    }

    get maxHp() { return (this.baseMaxHp || 100) + this.gearBonus('hpBonus'); }
    set maxHp(value) { this.baseMaxHp = value - this.gearBonus('hpBonus'); }
    gearBonus(stat) { return Object.values(this.equipment || {}).reduce((n, item) => n + (item?.[stat] || 0), 0); }
    getBaseAtk() { return this.baseAtk; }
    getBaseDef() { return this.baseDef; }
    getBaseMag() { return this.baseMag; }
    getTotalAtk() { return this.baseAtk + this.gearBonus('atk'); }
    getTotalDef() { return this.baseDef + this.gearBonus('def'); }
    getTotalMag() { return this.baseMag + this.gearBonus('mag'); }

    levelUp() {
        this.level++;
        this.maxHp += 22;
        this.maxMp += 12;
        this.hp = this.maxHp;
        this.mp = this.maxMp;
        this.baseAtk += 4;
        this.baseDef += 3;
        this.baseMag += 3;
        this.baseSpd += 1;
    }
}

class GameEngine {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.ctx.imageSmoothingEnabled = false;

        this.TILE_SIZE = 32; // Scaled 2x from 16x16
        this.player = new Player();
        this.currentMapId = 'village';
        this.currentMap = MAP_DATA['village'];
        this.questState = { main: 0 };
        this.activeModal = null;
        this.chestsOpened = {};
        this.progress = { kills: {}, visited: ['village'], bountyClaimed: false };
        this.activity = [];
        this.lastSave = null;

        this.camera = { x: 0, y: 0 };
        this.keys = {};
        this.stepCounter = 0;
        this.animTimer = 0;
        this.locationBanner = { text: 'Oakhaven Village', timer: 120 };

        this.battleSystem = new BattleSystem(this);
        this.dialogState = null;
        this.toastQueue = [];
        this.activeToast = null;

        this.initEventListeners();
        this.loadGame();
        this.setupMap(this.currentMapId, this.player.x, this.player.y);

        // Start game loop
        requestAnimationFrame((ts) => this.gameLoop(ts));
    }

    setupMap(mapId, spawnX, spawnY) {
        this.currentMapId = mapId;
        this.currentMap = MAP_DATA[mapId];
        if (!this.progress.visited.includes(mapId)) this.progress.visited.push(mapId);
        if (mapId === 'crypt_floor1' && this.questState.main === 1) this.questState.main = 2;
        if (mapId === 'crypt_floor2' && this.questState.main < 3) this.questState.main = 3;
        this.keys = {};
        this.prepareMapLayer();
        this.player.x = spawnX;
        this.player.y = spawnY;
        this.player.pixelX = spawnX * this.TILE_SIZE;
        this.player.pixelY = spawnY * this.TILE_SIZE;
        this.player.targetPixelX = this.player.pixelX;
        this.player.targetPixelY = this.player.pixelY;
        this.player.isMoving = false;

        this.locationBanner = {
            text: this.currentMap.name,
            timer: 140
        };

        if (this.currentMap.bgm && !this.battleSystem.isActive) {
            audio.playBGM(this.currentMap.bgm);
        }

        this.updateHUD();
        this.saveGame(true);
    }

    initEventListeners() {
        const controls = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'];
        const action = (code) => {
            audio.init();
            if (code === 'KeyM') return this.toggleMute();
            if (this.activeModal === 'gameover') return;
            if (this.activeModal === 'dialog') {
                if (['Space', 'KeyE', 'Enter'].includes(code)) this.advanceDialog();
                else if (code === 'Escape') this.closeModals();
                return;
            }
            if (this.battleSystem.isActive) return;
            if (code === 'KeyI') this.toggleInventoryModal();
            else if (code === 'KeyQ') this.toggleQuestModal();
            else if (code === 'KeyC') this.openCodex();
            else if (code === 'KeyG') this.openWorldMap();
            else if (code === 'Escape') this.closeModals();
            else if (['Space', 'KeyE', 'Enter'].includes(code)) this.interact();
        };
        window.addEventListener('keydown', (e) => {
            if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
            if (controls.includes(e.code)) e.preventDefault();
            this.keys[e.code] = true;
            if (!e.repeat) action(e.code);
        });
        window.addEventListener('keyup', e => { this.keys[e.code] = false; });
        window.addEventListener('blur', () => { this.keys = {}; });
        document.addEventListener('visibilitychange', () => {
            this.keys = {};
            if (document.hidden) this.saveGame(true);
        });
        const bind = (id, code, isAction = false) => {
            const el = document.getElementById(id);
            el.addEventListener('pointerdown', e => {
                e.preventDefault();
                el.setPointerCapture(e.pointerId);
                if (isAction) action(code);
                else this.keys[code] = true;
            });
            for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
                el.addEventListener(event, () => { this.keys[code] = false; });
            }
        };
        bind('btn-up', 'KeyW'); bind('btn-down', 'KeyS');
        bind('btn-left', 'KeyA'); bind('btn-right', 'KeyD');
        bind('btn-action', 'Space', true); bind('btn-menu', 'KeyI', true);
    }

    toggleMute() {
        audio.init();
        audio.setMute(!audio.isMuted);
        const icon = document.getElementById('mute-icon');
        if (icon) {
            icon.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-sound"/></svg>';
            icon.style.opacity = audio.isMuted ? '.35' : '1';
            icon.closest('button').setAttribute('aria-label', audio.isMuted ? 'Enable sound' : 'Mute sound');
        }
        this.addToast(audio.isMuted ? 'Sound Muted' : 'Sound Enabled');
    }

    addToast(text) {
        if (this.toastQueue.some(toast => toast.text === text)) return;
        this.toastQueue.push({ text: text, timer: 150 });
        if (this.toastQueue.length > 5) this.toastQueue.shift();
        this.activity.unshift(text);
        this.activity = this.activity.slice(0, 30);
        this.renderActivity();
    }

    // --- Interaction & Dialogs ---

    interact() {
        if (this.activeModal || this.battleSystem.isActive || this.player.isMoving) return;

        // Compute adjacent target tile based on facing direction
        let tx = this.player.x;
        let ty = this.player.y;
        if (this.player.direction === 'up') ty--;
        if (this.player.direction === 'down') ty++;
        if (this.player.direction === 'left') tx--;
        if (this.player.direction === 'right') tx++;

        if (this.currentMap.layout[ty]?.[tx] === TILE_TYPES.FOUNTAIN) {
            this.restAtVillage();
            return;
        }

        // 1. Check NPCs
        if (this.currentMap.npcs) {
            for (const npc of this.currentMap.npcs) {
                if (npc.x === tx && npc.y === ty) {
                    audio.playSFX('click');
                    this.startDialog(npc.id);
                    return;
                }
            }
        }

        // 2. Check Chests
        if (this.currentMap.chests) {
            for (const chest of this.currentMap.chests) {
                if (chest.x === tx && chest.y === ty) {
                    if (this.chestsOpened[chest.id]) {
                        this.addToast('Chest is already empty.');
                        audio.playSFX('click');
                    } else {
                        this.openChest(chest);
                    }
                    return;
                }
            }
        }

        // 3. Check Portal with locked key condition
        if (this.currentMap.portals) {
            for (const portal of this.currentMap.portals) {
                if (portal.x === tx && portal.y === ty && portal.requiresKey) {
                    if (this.player.inventory.includes('key_dungeon')) {
                        audio.playSFX('chest');
                        this.addToast('Unlocked the heavy iron crypt door!');
                        this.setupMap(portal.targetMap, portal.targetX, portal.targetY);
                    } else {
                        audio.playSFX('click');
                        this.addToast('The iron gate is locked! Find the Crypt Key.');
                    }
                    return;
                }
            }
        }
    }

    openChest(chest) {
        this.chestsOpened[chest.id] = true;
        audio.playSFX('chest');

        let msg = 'Opened chest! ';
        if (chest.item) {
            this.player.inventory.push(chest.item);
            const itemData = ITEMS[chest.item];
            msg += `Found ${itemData ? itemData.name : chest.item}! `;
        }
        if (chest.gold) {
            this.player.gold += chest.gold;
            msg += `+${chest.gold} Gold!`;
        }

        if (chest.item === 'key_dungeon' && this.questState.main < 3) this.questState.main = 3;
        this.addToast(msg);
        this.saveGame();
        this.updateHUD();
    }

    startDialog(npcId) {
        const dialogFn = NPC_DIALOGS[npcId];
        if (!dialogFn) return;

        const dialog = dialogFn(this);
        this.dialogState = dialog;
        this.activeModal = 'dialog';

        const modal = document.getElementById('dialog-modal');
        document.getElementById('dialog-speaker').textContent = dialog.speaker;
        document.getElementById('dialog-text').textContent = dialog.text;

        const portraitImg = sprites.get(dialog.portrait || 'npc_elder');
        const portraitCanvas = document.getElementById('dialog-portrait');
        const pctx = portraitCanvas.getContext('2d');
        pctx.clearRect(0, 0, 48, 48);
        pctx.imageSmoothingEnabled = false;
        pctx.drawImage(portraitImg, 0, 0, 48, 48);

        // Buttons
        const btnBox = document.getElementById('dialog-buttons');
        btnBox.innerHTML = '';

        if (dialog.isShop) {
            const shopBtn = document.createElement('button');
            shopBtn.className = 'btn-rpg';
            shopBtn.textContent = 'Browse shop';
            shopBtn.onclick = () => {
                this.closeModals();
                this.openShopModal(dialog.shopType);
            };
            btnBox.appendChild(shopBtn);
        }

        const closeBtn = document.createElement('button');
        closeBtn.className = 'btn-rpg';
        closeBtn.textContent = 'Continue (Space)';
        closeBtn.onclick = () => this.advanceDialog();
        btnBox.appendChild(closeBtn);

        modal.classList.remove('hidden');
    }

    advanceDialog() {
        if (!this.dialogState) {
            this.closeModals();
            return;
        }

        const action = this.dialogState.action;
        this.dialogState = null;
        this.closeModals();
        if (action) action();
        this.saveGame(true);
        this.updateHUD();
    }

    closeModals() {
        if (this.activeModal === 'gameover') return;
        this.activeModal = null;
        this.dialogState = null;
        this.keys = {};
        document.querySelectorAll('.modal-overlay').forEach(m => m.classList.add('hidden'));
        this.setActiveNav('adventure');
    }

    // --- Inventory & Shop Modals ---

    toggleInventoryModal() {
        if (this.battleSystem.isActive || this.activeModal === 'gameover') return;
        if (this.activeModal === 'inventory') {
            this.closeModals();
        } else {
            this.closeModals();
            this.openInventoryModal();
        }
    }

    openInventoryModal() {
        this.activeModal = 'inventory';
        this.setActiveNav('inventory');
        audio.playSFX('click');
        const modal = document.getElementById('inventory-modal');
        this.renderInventoryUI();
        modal.classList.remove('hidden');
    }

    renderInventoryUI() {
        const p = this.player;

        // Player Stats readout
        document.getElementById('inv-stat-name').textContent = p.name;
        document.getElementById('inv-stat-level').textContent = `Level ${p.level}`;
        document.getElementById('inv-stat-hp').textContent = `${p.hp}/${p.maxHp}`;
        document.getElementById('inv-stat-mp').textContent = `${p.mp}/${p.maxMp}`;
        document.getElementById('inv-stat-atk').textContent = `${p.getTotalAtk()} (Base ${p.baseAtk})`;
        document.getElementById('inv-stat-def').textContent = `${p.getTotalDef()} (Base ${p.baseDef})`;
        document.getElementById('inv-stat-mag').textContent = `${p.getTotalMag()} (Base ${p.baseMag})`;
        document.getElementById('inv-stat-gold').textContent = `${p.gold} G`;
        document.getElementById('inv-stat-exp').textContent = `${p.exp}/${p.getExpNeeded()}`;

        // Equipment slots
        const equipSlots = document.getElementById('inv-equipment-slots');
        equipSlots.innerHTML = '';
        ['weapon', 'armor'].forEach(slot => {
            const item = p.equipment[slot];
            const div = document.createElement('div');
            div.className = 'flex items-center gap-2 p-2 rounded bg-gray-800 border border-gray-700';
            div.innerHTML = `
                <div class="text-xs text-gray-400 capitalize w-16">${slot}:</div>
                <div class="text-xs font-bold text-amber-300 flex-1">${item ? item.name : 'None'}</div>
            `;
            if (item) {
                const unequipBtn = document.createElement('button');
                unequipBtn.className = 'text-xs text-red-400 hover:text-red-300 px-2 py-0.5 rounded border border-red-800';
                unequipBtn.textContent = 'Unequip';
                unequipBtn.onclick = () => {
                    p.inventory.push(item.id);
                    p.equipment[slot] = null;
                    p.hp = Math.min(p.hp, p.maxHp);
                    this.saveGame(true);
                    audio.playSFX('click');
                    this.renderInventoryUI();
                    this.updateHUD();
                };
                div.appendChild(unequipBtn);
            }
            equipSlots.appendChild(div);
        });

        // Bag slots
        const bagContainer = document.getElementById('inv-bag-items');
        bagContainer.innerHTML = '';

        if (p.inventory.length === 0) {
            bagContainer.innerHTML = '<div class="text-xs text-gray-500 italic p-4 text-center">Your bag is empty.</div>';
            return;
        }

        // Count duplicates
        const counts = {};
        p.inventory.forEach(id => counts[id] = (counts[id] || 0) + 1);

        Object.keys(counts).forEach(id => {
            const item = ITEMS[id];
            if (!item) return;

            const row = document.createElement('div');
            row.className = 'flex items-center justify-between p-2 rounded bg-gray-900 border border-gray-800 hover:border-gray-700';

            const info = document.createElement('div');
            info.innerHTML = `
                <div class="text-xs font-semibold text-white">${item.name} <span class="text-amber-400 font-mono">x${counts[id]}</span></div>
                <div class="text-[10px] text-gray-400">${item.desc}</div>
            `;
            row.appendChild(info);

            const btnContainer = document.createElement('div');
            btnContainer.className = 'flex items-center gap-1';

            if (item.type === 'consumable') {
                const useBtn = document.createElement('button');
                useBtn.className = 'px-2 py-1 text-[11px] rounded bg-green-700 hover:bg-green-600 text-white';
                useBtn.textContent = 'Use';
                useBtn.onclick = () => {
                    const idx = p.inventory.indexOf(id);
                    if (idx !== -1) {
                        p.inventory.splice(idx, 1);
                        audio.playSFX('heal');
                        const res = item.effect(p);
                        this.saveGame(true);
                        this.addToast(res);
                        this.renderInventoryUI();
                        this.updateHUD();
                    }
                };
                btnContainer.appendChild(useBtn);
            } else if (item.type === 'weapon' || item.type === 'armor') {
                const equipBtn = document.createElement('button');
                equipBtn.className = 'px-2 py-1 text-[11px] rounded bg-blue-700 hover:bg-blue-600 text-white';
                equipBtn.textContent = 'Equip';
                equipBtn.onclick = () => {
                    const idx = p.inventory.indexOf(id);
                    if (idx !== -1) {
                        p.inventory.splice(idx, 1);
                        // Swap with currently equipped item
                        const slot = item.type;
                        if (p.equipment[slot]) {
                            p.inventory.push(p.equipment[slot].id);
                        }
                        p.equipment[slot] = item;
                        p.hp = Math.min(p.hp, p.maxHp);
                        this.saveGame(true);
                        audio.playSFX('click');
                        this.renderInventoryUI();
                        this.updateHUD();
                    }
                };
                btnContainer.appendChild(equipBtn);
            }

            row.appendChild(btnContainer);
            bagContainer.appendChild(row);
        });
    }

    openShopModal(shopType) {
        const shopData = SHOPS[shopType];
        if (!shopData) return;

        this.activeModal = 'shop';
        audio.playSFX('click');
        const modal = document.getElementById('shop-modal');
        document.getElementById('shop-title').textContent = shopData.title;

        const list = document.getElementById('shop-item-list');
        list.innerHTML = '';

        shopData.items.forEach(id => {
            const item = ITEMS[id];
            if (!item) return;

            const row = document.createElement('div');
            row.className = 'flex items-center justify-between p-2 rounded bg-gray-900 border border-gray-800';
            row.innerHTML = `
                <div>
                    <div class="text-xs font-bold text-white">${item.name}</div>
                    <div class="text-[10px] text-gray-400">${item.desc}</div>
                    <div class="text-xs text-amber-400 font-mono font-bold">${item.value} Gold</div>
                </div>
            `;

            const buyBtn = document.createElement('button');
            buyBtn.className = 'px-3 py-1.5 text-xs rounded bg-amber-600 hover:bg-amber-500 text-white font-bold';
            buyBtn.textContent = 'Buy';
            buyBtn.onclick = () => {
                if (this.player.gold >= item.value) {
                    this.player.gold -= item.value;
                    this.player.inventory.push(item.id);
                    this.saveGame(true);
                    audio.playSFX('coin');
                    this.addToast(`Purchased ${item.name}!`);
                    this.updateHUD();
                    document.getElementById('shop-gold-display').textContent = `${this.player.gold} G`;
                } else {
                    audio.playSFX('click');
                    this.addToast('Not enough gold!');
                }
            };

            row.appendChild(buyBtn);
            list.appendChild(row);
        });

        document.getElementById('shop-gold-display').textContent = `${this.player.gold} G`;
        modal.classList.remove('hidden');
    }

    toggleQuestModal() {
        if (this.battleSystem.isActive || this.activeModal === 'gameover') return;
        if (this.activeModal === 'quest') {
            this.closeModals();
        } else {
            this.closeModals();
            this.activeModal = 'quest';
            this.setActiveNav('journal');
            audio.playSFX('click');
            const modal = document.getElementById('quest-modal');
            const quest = QUESTS.main;
            const currentStep = quest.stages[Math.min(this.questState.main, quest.stages.length - 1)];

            document.getElementById('quest-title').textContent = quest.title;
            document.getElementById('quest-desc').textContent = currentStep.desc;
            document.getElementById('quest-objective').textContent = currentStep.objective;
            this.renderBountyJournal();

            modal.classList.remove('hidden');
        }
    }

    showVictoryModal() {
        this.activeModal = 'victory';
        const modal = document.getElementById('victory-modal');
        modal.classList.remove('hidden');
    }

    showGameOverModal() {
        this.activeModal = 'gameover';
        const modal = document.getElementById('gameover-modal');
        modal.classList.remove('hidden');
    }

    respawnAtVillage() {
        this.activeModal = null;
        this.closeModals();
        this.player.hp = this.player.maxHp;
        this.player.mp = this.player.maxMp;
        this.player.gold = Math.floor(this.player.gold * 0.7); // 30% penalty
        this.setupMap('village', 11, 10);
        this.addToast('Awakened in Oakhaven Village. 30% gold lost.');
        audio.playSFX('heal');
    }

    // --- Update & Movement Loop ---

    update(dt) {
        if (this.activeModal || this.battleSystem.isActive) return;

        // Animate timers
        this.animTimer++;
        if (this.locationBanner.timer > 0) {
            this.locationBanner.timer--;
        }

        // Handle Player Movement
        if (this.player.isMoving) {
            const dx = this.player.targetPixelX - this.player.pixelX;
            const dy = this.player.targetPixelY - this.player.pixelY;
            const dist = Math.hypot(dx, dy);

            if (dist <= this.player.moveSpeed) {
                this.player.pixelX = this.player.targetPixelX;
                this.player.pixelY = this.player.targetPixelY;
                this.player.isMoving = false;
                this.onStepComplete();
            } else {
                this.player.pixelX += (dx / dist) * this.player.moveSpeed;
                this.player.pixelY += (dy / dist) * this.player.moveSpeed;
                if (this.animTimer % 8 === 0) {
                    this.player.walkFrame = (this.player.walkFrame + 1) % 2;
                }
            }
        } else {
            // Check keys for next step
            let moveX = 0, moveY = 0;
            if (this.keys['KeyW'] || this.keys['ArrowUp']) {
                moveY = -1;
                this.player.direction = 'up';
            } else if (this.keys['KeyS'] || this.keys['ArrowDown']) {
                moveY = 1;
                this.player.direction = 'down';
            } else if (this.keys['KeyA'] || this.keys['ArrowLeft']) {
                moveX = -1;
                this.player.direction = 'left';
            } else if (this.keys['KeyD'] || this.keys['ArrowRight']) {
                moveX = 1;
                this.player.direction = 'right';
            }

            if (moveX !== 0 || moveY !== 0) {
                const targetX = this.player.x + moveX;
                const targetY = this.player.y + moveY;

                if (this.canMoveTo(targetX, targetY)) {
                    this.player.x = targetX;
                    this.player.y = targetY;
                    this.player.targetPixelX = targetX * this.TILE_SIZE;
                    this.player.targetPixelY = targetY * this.TILE_SIZE;
                    this.player.isMoving = true;
                    if (this.stepCounter % 3 === 0) {
                        audio.playSFX('step');
                    }
                }
            }
        }

        // Camera follow player
        const targetCamX = this.player.pixelX - this.canvas.width / 2 + this.TILE_SIZE / 2;
        const targetCamY = this.player.pixelY - this.canvas.height / 2 + this.TILE_SIZE / 2;

        const maxCamX = Math.max(0, this.currentMap.width * this.TILE_SIZE - this.canvas.width);
        const maxCamY = Math.max(0, this.currentMap.height * this.TILE_SIZE - this.canvas.height);

        this.camera.x = Math.max(0, Math.min(maxCamX, targetCamX));
        this.camera.y = Math.max(0, Math.min(maxCamY, targetCamY));
    }

    canMoveTo(tx, ty) {
        // Bounds
        if (tx < 0 || tx >= this.currentMap.width || ty < 0 || ty >= this.currentMap.height) {
            return false;
        }

        // Tile collision
        const tile = this.currentMap.layout[ty][tx];
        if (SOLID_TILES.has(tile)) {
            return false;
        }

        // Guard blocking northern gate if quest not accepted
        if (this.currentMapId === 'village' && (tx === 10 || tx === 11) && ty === 0) {
            if (this.questState.main === 0) {
                this.addToast('Guard Kael: Speak to Elder Raymond first!');
                return false;
            }
        }

        // NPC collision
        if (this.currentMap.npcs) {
            for (const npc of this.currentMap.npcs) {
                if (npc.x === tx && npc.y === ty) return false;
            }
        }

        // Chest collision
        if (this.currentMap.chests) {
            for (const chest of this.currentMap.chests) {
                if (chest.x === tx && chest.y === ty) return false;
            }
        }

        return true;
    }

    onStepComplete() {
        this.stepCounter++;
        if (this.stepCounter % 20 === 0) this.saveGame(true);

        // 1. Check Portals
        if (this.currentMap.portals) {
            for (const portal of this.currentMap.portals) {
                if (portal.x === this.player.x && portal.y === this.player.y) {
                    if (portal.requiresKey && !this.player.inventory.includes('key_dungeon')) {
                        this.addToast('Locked! You need the Ancient Crypt Key.');
                        return;
                    }
                    audio.playSFX('step');
                    this.setupMap(portal.targetMap, portal.targetX, portal.targetY);
                    return;
                }
            }
        }

        // 2. Check Map Enemies
        if (this.currentMap.enemies) {
            for (const enemy of this.currentMap.enemies) {
                if (!enemy.defeated && enemy.x === this.player.x && enemy.y === this.player.y) {
                    this.battleSystem.startBattle(enemy.type, enemy);
                    return;
                }
            }
        }

        // 3. Random Encounters in Wilderness & Crypt
        if (this.currentMapId === 'forest' || this.currentMapId === 'crypt_floor1') {
            if (this.stepCounter % 8 === 0) {
                const encounterRate = this.currentMapId === 'forest' ? 0.16 : 0.22;
                if (Math.random() < encounterRate) {
                    const pool = this.currentMapId === 'forest' ? ['slime', 'goblin'] : ['skeleton', 'wraith'];
                    const picked = pool[Math.floor(Math.random() * pool.length)];
                    this.battleSystem.startBattle(picked);
                }
            }
        }
    }

    // --- Rendering Loop ---

    prepareMapLayer() {
        this.mapLayers ||= {};
        if (this.mapLayers[this.currentMapId]) return;
        const canvas = document.createElement('canvas');
        canvas.width = this.currentMap.width * this.TILE_SIZE;
        canvas.height = this.currentMap.height * this.TILE_SIZE;
        const ctx = canvas.getContext('2d');
        ctx.imageSmoothingEnabled = false;
        const keys = ['grass', 'grass_flowers', 'dirt', 'cobble', 'water_0', 'wall_stone', 'tree', 'floor_wood', 'floor_dungeon', 'roof', 'stairs_down', 'torch_0', 'fountain'];
        const animated = [];
        this.currentMap.layout.forEach((row, y) => row.forEach((type, x) => {
            ctx.drawImage(sprites.get(keys[type] || 'grass'), x * this.TILE_SIZE, y * this.TILE_SIZE, this.TILE_SIZE, this.TILE_SIZE);
            if (type === TILE_TYPES.WATER || type === TILE_TYPES.TORCH) animated.push({ x, y, type });
        }));
        this.mapLayers[this.currentMapId] = { canvas, animated };
    }

    render() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        if (this.battleSystem.isActive) {
            this.battleSystem.renderBattleCanvas(this.ctx, this.canvas.width, this.canvas.height);
            return;
        }

        const cx = Math.round(this.camera.x);
        const cy = Math.round(this.camera.y);

        // Static terrain is cached once per map; animate only water and torches.
        this.ctx.drawImage(this.mapLayers[this.currentMapId].canvas, -cx, -cy);
        const waterFrame = Math.floor(this.animTimer / 25) % 2;
        const torchFrame = Math.floor(this.animTimer / 18) % 2;
        for (const tile of this.mapLayers[this.currentMapId].animated) {
            const key = tile.type === TILE_TYPES.WATER ? `water_${waterFrame}` : `torch_${torchFrame}`;
            this.ctx.drawImage(sprites.get(key), tile.x * this.TILE_SIZE - cx, tile.y * this.TILE_SIZE - cy, this.TILE_SIZE, this.TILE_SIZE);
        }

        // 2. Render Chests
        if (this.currentMap.chests) {
            for (const chest of this.currentMap.chests) {
                const isOpened = this.chestsOpened[chest.id];
                const chestImg = sprites.get(isOpened ? 'chest_open' : 'chest_closed');
                this.ctx.drawImage(
                    chestImg,
                    chest.x * this.TILE_SIZE - cx,
                    chest.y * this.TILE_SIZE - cy,
                    this.TILE_SIZE,
                    this.TILE_SIZE
                );
            }
        }

        // 3. Render NPCs
        if (this.currentMap.npcs) {
            for (const npc of this.currentMap.npcs) {
                const npcImg = sprites.get(npc.sprite);
                const nx = npc.x * this.TILE_SIZE - cx;
                const ny = npc.y * this.TILE_SIZE - cy;
                this.ctx.drawImage(npcImg, nx, ny, this.TILE_SIZE, this.TILE_SIZE);

                // NPC indicator icon above head
                if (Math.hypot(this.player.x - npc.x, this.player.y - npc.y) <= 1.5) {
                    this.ctx.font = 'bold 12px monospace';
                    this.ctx.fillStyle = '#ffbe0b';
                    this.ctx.fillText('[E]', nx + 4, ny - 6);
                } else if (npc.id === 'elder' && [0, 4].includes(this.questState.main)) {
                    this.ctx.font = 'bold 18px Georgia';
                    this.ctx.fillStyle = '#edcf86';
                    this.ctx.fillText('!', nx + 13, ny - 5);
                }
            }
        }

        // 4. Render Enemies on Map
        if (this.currentMap.enemies) {
            for (const enemy of this.currentMap.enemies) {
                if (enemy.defeated) continue;
                const ex = enemy.x * this.TILE_SIZE - cx;
                const ey = enemy.y * this.TILE_SIZE - cy;
                const template = ENEMY_TEMPLATES[enemy.type];
                const enemyImg = sprites.get(template.sprite);

                const size = enemy.isBoss ? this.TILE_SIZE * 2 : this.TILE_SIZE;
                this.ctx.drawImage(enemyImg, ex, ey, size, size);

                if (enemy.isBoss) {
                    this.ctx.font = 'bold 11px monospace';
                    this.ctx.fillStyle = '#ff0054';
                    this.ctx.fillText('💀 BOSS', ex + 8, ey - 6);
                }
            }
        }

        // 5. Render Player
        const pKey = `hero_${this.player.direction}_${this.player.walkFrame}`;
        const heroImg = sprites.get(pKey);
        const px = Math.round(this.player.pixelX - cx);
        const py = Math.round(this.player.pixelY - cy);
        this.ctx.drawImage(heroImg, px, py, this.TILE_SIZE, this.TILE_SIZE);

        // Atmospheric vignette and drifting fireflies, without external assets.
        const vignette = this.ctx.createRadialGradient(this.canvas.width / 2, this.canvas.height / 2, 130, this.canvas.width / 2, this.canvas.height / 2, 490);
        vignette.addColorStop(0, 'rgba(5, 18, 8, 0)');
        vignette.addColorStop(1, 'rgba(5, 18, 8, 0.35)');
        this.ctx.fillStyle = vignette;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        if (!this.currentMapId.includes('crypt')) {
            for (let i = 0; i < 12; i++) {
                const t = this.animTimer / 90;
                const x = ((i * 113 + Math.sin(t + i) * 13) % this.canvas.width + this.canvas.width) % this.canvas.width;
                const y = (i * 71 + Math.cos(t * .6 + i) * 10) % this.canvas.height;
                this.ctx.fillStyle = `rgba(237, 226, 151, ${.15 + (Math.sin(t + i * 2) + 1) * .2})`;
                this.ctx.fillRect(x, y, 2, 2);
            }
        }

        // 6. Location Name Banner
        if (this.locationBanner.timer > 0) {
            const alpha = Math.min(1.0, this.locationBanner.timer / 30);
            this.ctx.globalAlpha = alpha;
            this.ctx.fillStyle = 'rgba(20, 31, 18, 0.85)';
            this.ctx.fillRect(this.canvas.width / 2 - 160, 20, 320, 40);
            this.ctx.strokeStyle = '#9c9563';
            this.ctx.lineWidth = 1;
            this.ctx.strokeRect(this.canvas.width / 2 - 160, 20, 320, 40);

            this.ctx.font = 'bold 16px "Cinzel", "Press Start 2P", serif, sans-serif';
            this.ctx.fillStyle = '#dfd9b2';
            this.ctx.textAlign = 'center';
            this.ctx.fillText(this.locationBanner.text, this.canvas.width / 2, 46);
            this.ctx.textAlign = 'left';
            this.ctx.globalAlpha = 1.0;
        }

        // 7. Render Toast
        if (this.toastQueue.length > 0) {
            const toast = this.toastQueue[0];
            toast.timer--;

            this.ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
            this.ctx.fillRect(20, this.canvas.height - 56, this.canvas.width - 40, 36);
            this.ctx.strokeStyle = '#38bdf8';
            this.ctx.lineWidth = 1;
            this.ctx.strokeRect(20, this.canvas.height - 56, this.canvas.width - 40, 36);

            this.ctx.font = '13px monospace, sans-serif';
            this.ctx.fillStyle = '#f8fafc';
            this.ctx.fillText(`🔔 ${toast.text}`, 35, this.canvas.height - 33);

            if (toast.timer <= 0) {
                this.toastQueue.shift();
            }
        }
    }

    // --- HUD updates ---

    updateHUD() {
        const p = this.player;
        document.getElementById('hud-player-name').textContent = p.name;
        document.getElementById('hud-player-level').textContent = `Lv. ${p.level}`;
        document.getElementById('hud-gold').textContent = `${p.gold} G`;
        document.getElementById('hud-hp-bar').style.width = `${Math.max(0, (p.hp / p.maxHp) * 100)}%`;
        document.getElementById('hud-hp-text').textContent = `${p.hp}/${p.maxHp}`;
        document.getElementById('hud-mp-bar').style.width = `${Math.max(0, (p.mp / p.maxMp) * 100)}%`;
        document.getElementById('hud-mp-text').textContent = `${p.mp}/${p.maxMp}`;

        const quest = QUESTS.main;
        const currentStage = quest.stages[Math.min(this.questState.main, quest.stages.length - 1)];
        document.getElementById('hud-quest-obj').textContent = currentStage.objective;
        this.updateDashboard();
    }

    // --- Save & Load ---

    saveGame(silent = false) {
        if (this.battleSystem.isActive || this.player.hp <= 0) {
            if (!silent) this.addToast('Finish your battle before saving.');
            return false;
        }
        try {
            localStorage.setItem('aethelgard_save', JSON.stringify(SaveCodec.encode(this)));
            this.lastSave = new Date();
            const status = document.getElementById('save-status');
            if (status) status.textContent = 'All progress saved';
            if (!silent) { this.addToast('Your adventure has been saved.'); audio.playSFX('click'); }
            return true;
        } catch (e) {
            const status = document.getElementById('save-status');
            if (status) status.textContent = 'Storage unavailable · progress not saved';
            if (!silent) this.addToast('Could not save. Browser storage may be full or blocked.');
            return false;
        }
    }

    loadGame() {
        try {
            const raw = localStorage.getItem('aethelgard_save');
            if (!raw) return;
            const state = SaveCodec.decode(raw);
            this.player = state.player;
            this.questState = state.questState;
            this.chestsOpened = state.chestsOpened;
            this.currentMapId = state.currentMapId;
            this.progress = state.progress;
            for (const map of Object.values(MAP_DATA)) {
                for (const enemy of map.enemies) enemy.defeated = state.defeated.includes(enemy.id);
            }
            this.addToast('Welcome back, traveler. Your adventure continues.');
        } catch (e) {
            this.addToast('Save could not be loaded. Starting a fresh adventure.');
        }
    }

    resetGame() {
        if (!window.confirm('Start a new adventure? This replaces your saved progress.')) return;
        try { localStorage.removeItem('aethelgard_save'); } catch (e) { /* Storage may be disabled. */ }
        window.location.reload();
    }

    // --- Main Game Loop ---

    gameLoop(timestamp) {
        if (!this.lastFrame) this.lastFrame = timestamp;
        this.accumulator = Math.min((this.accumulator || 0) + timestamp - this.lastFrame, 100);
        this.lastFrame = timestamp;
        while (this.accumulator >= 1000 / 60) {
            this.update(1000 / 60);
            this.accumulator -= 1000 / 60;
        }
        this.render();
        requestAnimationFrame((ts) => this.gameLoop(ts));
    }
}

// Initialize on page load
let game;
window.addEventListener('DOMContentLoaded', () => {
    game = new GameEngine();
});
