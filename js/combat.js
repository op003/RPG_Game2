/**
 * Chronicles of Aethelgard - Turn-Based Combat Engine
 * Manages battles, turn order, abilities, animations, loot, and experience.
 */

class BattleSystem {
    constructor(game) {
        this.game = game;
        this.isActive = false;
        this.enemy = null;
        this.originalEnemyRef = null;
        this.isPlayerTurn = true;
        this.isDefending = false;
        this.turnBusy = false;

        // Visual effects state
        this.floatingTexts = [];
        this.shakeTimer = 0;
        this.flashColor = null;
        this.flashTimer = 0;
        this.enemyAnimTimer = 0;

        // Dom battle elements
        this.container = document.getElementById('battle-screen');
        this.logElem = document.getElementById('battle-log');
    }

    startBattle(enemyTemplateKey, originalEnemyRef = null) {
        const template = ENEMY_TEMPLATES[enemyTemplateKey];
        if (!template || this.isActive || this.game.activeModal) return;

        this.enemy = JSON.parse(JSON.stringify(template));
        this.enemyType = enemyTemplateKey;
        this.enemyStunned = false;
        this.game.keys = {};
        this.originalEnemyRef = originalEnemyRef;
        this.isActive = true;
        this.isPlayerTurn = true;
        this.isDefending = false;
        this.turnBusy = false;
        this.floatingTexts = [];
        this.logElem.innerHTML = '';

        // Switch to Battle or Boss BGM
        if (this.enemy.isBoss) {
            audio.playBGM('boss');
        } else {
            audio.playBGM('battle');
        }

        this.addLog(`A wild ${this.enemy.name} emerges!`, 'info');
        this.container.classList.remove('hidden');
        this.updateUI();
        this.renderSubMenu('main');
    }

    addLog(msg, type = 'normal') {
        const p = document.createElement('div');
        p.className = `battle-log-entry battle-log-${type}`;
        p.textContent = msg;
        this.logElem.appendChild(p);
        this.logElem.scrollTop = this.logElem.scrollHeight;
    }

    addFloatingText(text, x, y, color = '#ffeb3b') {
        this.floatingTexts.push({
            text: text,
            x: x,
            y: y,
            color: color,
            alpha: 1.0,
            vy: -1.2,
            life: 45
        });
    }

    screenShake(intensity = 6) {
        this.shakeTimer = intensity;
    }

    // --- Action Handlers ---

    executePlayerAttack() {
        if (!this.isActive || !this.isPlayerTurn || this.turnBusy) return;
        this.turnBusy = true;
        audio.playSFX('slash');

        setTimeout(() => {
            const player = this.game.player;
            const totalAtk = player.getTotalAtk();
            const critBonus = (player.equipment.weapon ? (player.equipment.weapon.crit || 0) : 0);
            const isCrit = Math.random() < (0.12 + critBonus * 0.01);
            
            let dmg = Math.max(3, Math.round((totalAtk * (isCrit ? 1.8 : 1.0)) - (this.enemy.def * 0.4) + (Math.random() * 4 - 2)));
            this.enemy.hp = Math.max(0, this.enemy.hp - dmg);

            audio.playSFX(isCrit ? 'crit' : 'hit');
            this.screenShake(isCrit ? 9 : 4);
            this.addFloatingText((isCrit ? `CRIT! -${dmg}` : `-${dmg}`), 180, 160, isCrit ? '#ff4d6d' : '#ffea00');
            this.addLog(`${player.name} attacks for ${dmg} damage!${isCrit ? ' A CRITICAL HIT!' : ''}`, isCrit ? 'crit' : 'player');

            this.updateUI();

            if (this.checkBattleEnd()) return;

            setTimeout(() => {
                this.isPlayerTurn = false;
                this.turnBusy = false;
                this.executeEnemyTurn();
            }, 800);
        }, 150);
    }

    executePlayerMagic(spellKey) {
        if (!this.isActive || !this.isPlayerTurn || this.turnBusy) return;
        const player = this.game.player;
        const spells = {
            fireball: { name: 'Fireball', cost: 12, power: 2.2, type: 'magic' },
            thunder: { name: 'Thunder Arc', cost: 16, power: 2.7, type: 'magic', stunChance: 0.35 },
            heal: { name: 'Holy Radiance', cost: 14, power: 2.4, type: 'heal' },
            cleave: { name: 'Bladestorm', cost: 18, power: 2.6, type: 'physical' }
        };

        const spell = spells[spellKey];
        if (!spell) return;

        if (player.mp < spell.cost) {
            this.addLog(`Not enough MP to cast ${spell.name}!`, 'warn');
            audio.playSFX('click');
            return;
        }

        player.mp -= spell.cost;
        this.turnBusy = true;
        this.updateUI();

        if (spell.type === 'heal') {
            audio.playSFX('heal');
            const totalMag = player.getTotalMag();
            const healAmt = Math.round(totalMag * spell.power + 25);
            player.hp = Math.min(player.maxHp, player.hp + healAmt);
            this.addFloatingText(`+${healAmt} HP`, 420, 240, '#38b000');
            this.addLog(`${player.name} casts ${spell.name} and heals for ${healAmt} HP!`, 'heal');
            this.updateUI();

            setTimeout(() => {
                this.isPlayerTurn = false;
                this.turnBusy = false;
                this.executeEnemyTurn();
            }, 800);
        } else {
            audio.playSFX('magic');
            setTimeout(() => {
                const totalPowerStat = spell.type === 'magic'
                    ? player.getTotalMag()
                    : player.getTotalAtk();
                
                let dmg = Math.max(5, Math.round(totalPowerStat * spell.power - this.enemy.def * 0.3 + (Math.random() * 5 - 2)));
                this.enemy.hp = Math.max(0, this.enemy.hp - dmg);
                if (spell.stunChance && Math.random() < spell.stunChance) {
                    this.enemyStunned = true;
                    this.addLog(`${this.enemy.name} is stunned!`, 'magic');
                }

                audio.playSFX('crit');
                this.screenShake(7);
                this.addFloatingText(`-${dmg}`, 180, 160, '#ff0054');
                this.addLog(`${player.name} casts ${spell.name} inflicting ${dmg} elemental damage!`, 'magic');
                this.updateUI();

                if (this.checkBattleEnd()) return;

                setTimeout(() => {
                    this.isPlayerTurn = false;
                    this.turnBusy = false;
                    this.executeEnemyTurn();
                }, 800);
            }, 250);
        }
    }

    executePlayerDefend() {
        if (!this.isActive || !this.isPlayerTurn || this.turnBusy) return;
        this.turnBusy = true;
        this.isDefending = true;
        audio.playSFX('click');

        const mpGain = 8;
        this.game.player.mp = Math.min(this.game.player.maxMp, this.game.player.mp + mpGain);
        this.addFloatingText(`+${mpGain} MP`, 420, 240, '#00b4d8');
        this.addLog(`${this.game.player.name} assumes a defensive guard and recovers ${mpGain} MP!`, 'defend');
        this.updateUI();

        setTimeout(() => {
            this.isPlayerTurn = false;
            this.turnBusy = false;
            this.executeEnemyTurn();
        }, 700);
    }

    executePlayerItem(itemKey) {
        if (!this.isActive || !this.isPlayerTurn || this.turnBusy) return;
        const player = this.game.player;
        const itemObj = ITEMS[itemKey];
        if (!itemObj || itemObj.type !== 'consumable') return;

        const idx = player.inventory.indexOf(itemKey);
        if (idx === -1) return;

        // Use item
        player.inventory.splice(idx, 1);
        this.turnBusy = true;
        audio.playSFX('heal');
        const msg = itemObj.effect(player);
        this.addLog(`${player.name} used ${itemObj.name}! ${msg}`, 'item');
        this.updateUI();

        setTimeout(() => {
            this.isPlayerTurn = false;
            this.turnBusy = false;
            this.executeEnemyTurn();
        }, 800);
    }

    executePlayerFlee() {
        if (!this.isActive || !this.isPlayerTurn || this.turnBusy) return;
        if (this.enemy.isBoss) {
            audio.playSFX('click');
            this.addLog(`You cannot escape from Dread Lich Malakor!`, 'warn');
            return;
        }

        this.turnBusy = true;
        const fleeChance = 0.75;
        if (Math.random() < fleeChance) {
            audio.playSFX('flee');
            this.addLog(`Got away safely!`, 'info');
            setTimeout(() => {
                this.endBattle(false);
            }, 800);
        } else {
            audio.playSFX('click');
            this.addLog(`Could not escape!`, 'warn');
            setTimeout(() => {
                this.isPlayerTurn = false;
                this.turnBusy = false;
                this.executeEnemyTurn();
            }, 700);
        }
    }

    // --- Enemy Turn AI ---

    executeEnemyTurn() {
        if (!this.isActive || this.enemy.hp <= 0) return;
        if (this.enemyStunned) {
            this.enemyStunned = false;
            this.isPlayerTurn = true;
            this.turnBusy = false;
            this.addLog(`${this.enemy.name} is stunned and loses a turn!`, 'info');
            this.renderSubMenu('main');
            return;
        }

        setTimeout(() => {
            // Pick a skill
            const skills = this.enemy.skills || [{ name: 'Attack', power: 1.0, isMagic: false }];
            const skill = skills[Math.floor(Math.random() * skills.length)];

            audio.playSFX(skill.isMagic ? 'magic' : 'hit');

            const player = this.game.player;
            const totalDef = player.getTotalDef();
            
            const rawDmg = skill.isMagic
                ? (this.enemy.mag * skill.power)
                : (this.enemy.atk * skill.power);
            
            let finalDmg = Math.max(2, Math.round(rawDmg - (totalDef * 0.45) + (Math.random() * 4 - 2)));
            if (this.isDefending) {
                finalDmg = Math.max(1, Math.round(finalDmg * 0.4));
            }

            player.hp = Math.max(0, player.hp - finalDmg);
            this.screenShake(finalDmg > 18 ? 8 : 4);
            audio.playSFX('hit');
            this.addFloatingText(`-${finalDmg}`, 420, 240, '#ef233c');
            this.addLog(`${this.enemy.name} uses ${skill.name} dealing ${finalDmg} damage!`, 'enemy');

            if (skill.heals) {
                const healAmt = Math.round(finalDmg * 0.5);
                this.enemy.hp = Math.min(this.enemy.maxHp, this.enemy.hp + healAmt);
                this.addFloatingText(`+${healAmt} HP`, 180, 160, '#38b000');
                this.addLog(`${this.enemy.name} absorbed ${healAmt} HP!`, 'heal');
            }

            this.isDefending = false;
            this.updateUI();

            if (player.hp <= 0) {
                this.handlePlayerDefeat();
                return;
            }

            this.isPlayerTurn = true;
            this.turnBusy = false;
            this.renderSubMenu('main');
        }, 500);
    }

    // --- Battle Victory & Defeat ---

    checkBattleEnd() {
        if (this.enemy.hp <= 0) {
            this.handlePlayerVictory();
            return true;
        }
        return false;
    }

    handlePlayerVictory() {
        this.turnBusy = true;
        this.isPlayerTurn = false;
        this.game.progress.kills[this.enemyType] = (this.game.progress.kills[this.enemyType] || 0) + 1;
        audio.playSFX('victory');
        this.addLog(`Victory! Defeated ${this.enemy.name}!`, 'victory');

        const player = this.game.player;
        player.gold += this.enemy.gold;
        player.exp += this.enemy.exp;
        this.addLog(`Earned ${this.enemy.exp} EXP and ${this.enemy.gold} Gold!`, 'info');

        // Loot drops
        if (this.enemy.loot) {
            this.enemy.loot.forEach(drop => {
                if (Math.random() < drop.chance) {
                    player.inventory.push(drop.item);
                    const itemData = ITEMS[drop.item];
                    this.addLog(`Found loot: ${itemData ? itemData.name : drop.item}!`, 'loot');
                }
            });
        }

        // Level Up check
        let didLevelUp = false;
        while (player.exp >= player.getExpNeeded()) {
            player.exp -= player.getExpNeeded();
            player.levelUp();
            didLevelUp = true;
            audio.playSFX('levelup');
            this.addLog(`⭐ LEVEL UP! You reached Level ${player.level}! All stats increased!`, 'levelup');
        }

        // Boss defeat quest trigger
        if (this.enemy.isBoss) {
            this.game.questState.main = 4; // Ready to return relic to Elder!
            this.addLog(`The Dread Lich has fallen! You obtained the Sacred Sun Relic!`, 'victory');
        }

        // Mark map enemy as defeated
        if (this.originalEnemyRef) {
            this.originalEnemyRef.defeated = true;
        }

        setTimeout(() => {
            this.endBattle(true);
        }, 2200);
    }

    handlePlayerDefeat() {
        this.turnBusy = true;
        audio.playSFX('gameover');
        this.addLog(`You have fallen in battle...`, 'crit');

        setTimeout(() => {
            this.endBattle(false);
            this.game.showGameOverModal();
        }, 1500);
    }

    endBattle(won) {
        this.isActive = false;
        this.container.classList.add('hidden');
        this.game.updateHUD();
        if (won) this.game.addToast(`Victory · ${this.enemy.name} · +${this.enemy.exp} EXP · +${this.enemy.gold} G`);
        this.game.saveGame(true);
        // Restore map background music
        const currentMap = MAP_DATA[this.game.currentMapId];
        if (currentMap && currentMap.bgm) {
            audio.playBGM(currentMap.bgm);
        }
    }

    // --- UI Rendering ---

    updateUI() {
        const player = this.game.player;

        // Player elements
        document.getElementById('battle-player-name').textContent = player.name;
        document.getElementById('battle-player-level').textContent = `Lv. ${player.level}`;
        document.getElementById('battle-player-hp-text').textContent = `${player.hp}/${player.maxHp}`;
        document.getElementById('battle-player-hp-bar').style.width = `${Math.max(0, (player.hp / player.maxHp) * 100)}%`;
        document.getElementById('battle-player-mp-text').textContent = `${player.mp}/${player.maxMp}`;
        document.getElementById('battle-player-mp-bar').style.width = `${Math.max(0, (player.mp / player.maxMp) * 100)}%`;

        this.game.updateHUD();

        // Enemy elements
        if (this.enemy) {
            document.getElementById('battle-enemy-name').textContent = this.enemy.name;
            document.getElementById('battle-enemy-hp-text').textContent = `${this.enemy.hp}/${this.enemy.maxHp}`;
            document.getElementById('battle-enemy-hp-bar').style.width = `${Math.max(0, (this.enemy.hp / this.enemy.maxHp) * 100)}%`;
        }
    }

    renderSubMenu(menuName) {
        const cmdContainer = document.getElementById('battle-commands');
        cmdContainer.innerHTML = '';

        if (!this.isPlayerTurn || this.turnBusy) {
            cmdContainer.innerHTML = `<div class="text-sm text-gray-400 py-2 italic text-center w-full">Resolving turn...</div>`;
            return;
        }

        if (menuName === 'main') {
            const actions = [
                { id: 'attack', label: 'Attack', fn: () => this.executePlayerAttack() },
                { id: 'magic', label: 'Magic', fn: () => this.renderSubMenu('magic') },
                { id: 'item', label: 'Items', fn: () => this.renderSubMenu('items') },
                { id: 'defend', label: 'Defend', fn: () => this.executePlayerDefend() },
                { id: 'flee', label: 'Flee', fn: () => this.executePlayerFlee() }
            ];

            actions.forEach(act => {
                const btn = document.createElement('button');
                btn.className = 'btn-battle-cmd';
                const icons = { attack: 'sword', magic: 'star', item: 'bag', defend: 'shield', flee: 'chevron' };
                btn.innerHTML = `<svg class="icon" aria-hidden="true"><use href="#i-${icons[act.id]}"/></svg>${act.label}`;
                btn.onclick = () => {
                    audio.playSFX('click');
                    act.fn();
                };
                cmdContainer.appendChild(btn);
            });
        } else if (menuName === 'magic') {
            const spells = [
                { id: 'fireball', label: 'Fireball (12 MP)', fn: () => this.executePlayerMagic('fireball') },
                { id: 'thunder', label: 'Thunder (16 MP)', fn: () => this.executePlayerMagic('thunder') },
                { id: 'heal', label: 'Heal (14 MP)', fn: () => this.executePlayerMagic('heal') },
                { id: 'cleave', label: 'Bladestorm (18 MP)', fn: () => this.executePlayerMagic('cleave') }
            ];

            spells.forEach(s => {
                const btn = document.createElement('button');
                btn.className = 'btn-battle-cmd';
                btn.innerHTML = s.label;
                btn.onclick = () => {
                    audio.playSFX('click');
                    s.fn();
                };
                cmdContainer.appendChild(btn);
            });

            const backBtn = document.createElement('button');
            backBtn.className = 'btn-battle-cmd bg-gray-700 hover:bg-gray-600';
            backBtn.innerHTML = 'Back';
            backBtn.onclick = () => {
                audio.playSFX('click');
                this.renderSubMenu('main');
            };
            cmdContainer.appendChild(backBtn);
        } else if (menuName === 'items') {
            const usableItems = this.game.player.inventory.filter(id => ITEMS[id] && ITEMS[id].type === 'consumable');
            if (usableItems.length === 0) {
                const emptyMsg = document.createElement('div');
                emptyMsg.className = 'text-xs text-gray-400 py-1 col-span-2 text-center';
                emptyMsg.textContent = 'No consumable items in inventory!';
                cmdContainer.appendChild(emptyMsg);
            } else {
                // Group duplicates
                const itemCounts = {};
                usableItems.forEach(id => {
                    itemCounts[id] = (itemCounts[id] || 0) + 1;
                });

                Object.keys(itemCounts).forEach(id => {
                    const itemData = ITEMS[id];
                    const btn = document.createElement('button');
                    btn.className = 'btn-battle-cmd';
                    btn.innerHTML = `${itemData.name} (${itemCounts[id]})`;
                    btn.onclick = () => {
                        this.executePlayerItem(id);
                    };
                    cmdContainer.appendChild(btn);
                });
            }

            const backBtn = document.createElement('button');
            backBtn.className = 'btn-battle-cmd bg-gray-700 hover:bg-gray-600';
            backBtn.innerHTML = 'Back';
            backBtn.onclick = () => {
                audio.playSFX('click');
                this.renderSubMenu('main');
            };
            cmdContainer.appendChild(backBtn);
        }
    }

    renderBattleCanvas(ctx, width, height) {
        if (!this.isActive) return;

        // Background gradient based on map
        const isDungeon = this.game.currentMapId.includes('crypt');
        const grad = ctx.createLinearGradient(0, 0, 0, height);
        if (isDungeon) {
            grad.addColorStop(0, '#100c1c');
            grad.addColorStop(0.65, '#22193b');
            grad.addColorStop(1, '#0d0914');
        } else {
            grad.addColorStop(0, '#1e3c72');
            grad.addColorStop(0.55, '#2a5298');
            grad.addColorStop(0.7, '#2f5d2f');
            grad.addColorStop(1, '#1b3a1b');
        }
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);

        // Ground platform ellipse
        ctx.fillStyle = isDungeon ? '#362b48' : '#3e6b35';
        ctx.beginPath();
        ctx.ellipse(160, 220, 110, 36, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = isDungeon ? '#423359' : '#4f8544';
        ctx.beginPath();
        ctx.ellipse(width - 160, 260, 110, 36, 0, 0, Math.PI * 2);
        ctx.fill();

        // Screen shake offset
        let sx = 0, sy = 0;
        if (this.shakeTimer > 0) {
            sx = (Math.random() - 0.5) * this.shakeTimer * 2;
            sy = (Math.random() - 0.5) * this.shakeTimer * 2;
            this.shakeTimer--;
        }

        // Draw Enemy
        if (this.enemy) {
            const enemyCanvas = sprites.get(this.enemy.sprite);
            const scale = this.enemy.isBoss ? 4.5 : 5.5;
            const ew = (enemyCanvas.width || 16) * scale;
            const eh = (enemyCanvas.height || 16) * scale;

            // Idle breathing bob
            const bob = Math.sin(Date.now() / 250) * 4;
            const ex = 160 - ew / 2 + sx;
            const ey = 210 - eh + bob + sy;

            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(enemyCanvas, ex, ey, ew, eh);
        }

        // Draw Player (Facing Right/Battle Stance)
        const heroCanvas = sprites.get('hero_right_0');
        const pw = 16 * 5.5;
        const ph = 16 * 5.5;
        const px = width - 160 - pw / 2;
        const py = 250 - ph;

        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(heroCanvas, px, py, pw, ph);

        // Render Floating Texts
        for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
            const ft = this.floatingTexts[i];
            ctx.font = 'bold 20px "Press Start 2P", monospace, sans-serif';
            ctx.fillStyle = ft.color;
            ctx.globalAlpha = Math.max(0, ft.alpha);
            ctx.fillText(ft.text, ft.x, ft.y);
            ctx.globalAlpha = 1.0;

            ft.y += ft.vy;
            ft.alpha -= 0.022;
            ft.life--;
            if (ft.life <= 0) {
                this.floatingTexts.splice(i, 1);
            }
        }
    }
}
