/**
 * Chronicles of Aethelgard - Procedural 16-bit Pixel Art Sprite Generator
 * Renders authentic retro tiles, characters, enemies, and item icons directly to cached canvases.
 */

class SpriteSheet {
    constructor() {
        this.cache = {};
        this.TILE_SIZE = 16;
        this.initAllSprites();
    }

    createCanvas(w = 16, h = 16) {
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const ctx = c.getContext('2d');
        ctx.imageSmoothingEnabled = false;
        return { canvas: c, ctx: ctx };
    }

    initAllSprites() {
        this.buildTiles();
        this.buildCharacters();
        this.buildEnemies();
        this.buildItems();
    }

    // ==========================================
    // TILES (16x16)
    // ==========================================
    buildTiles() {
        // 1. Grass
        const grass = this.createCanvas(16, 16);
        const gCtx = grass.ctx;
        gCtx.fillStyle = '#489635';
        gCtx.fillRect(0, 0, 16, 16);
        // Highlights & blades
        gCtx.fillStyle = '#5fb344';
        const blades = [[2,3], [5,7], [11,4], [13,11], [3,12], [8,9], [14,2], [7,2]];
        blades.forEach(([x, y]) => {
            gCtx.fillRect(x, y, 1, 2);
            gCtx.fillRect(x+1, y-1, 1, 1);
        });
        gCtx.fillStyle = '#377728';
        const shadows = [[4,5], [10,8], [2,14], [12,13], [6,11]];
        shadows.forEach(([x, y]) => gCtx.fillRect(x, y, 1, 1));
        this.cache['grass'] = grass.canvas;

        // 1b. Grass with Flowers
        const grassFlowers = this.createCanvas(16, 16);
        const gfCtx = grassFlowers.ctx;
        gfCtx.drawImage(grass.canvas, 0, 0);
        gfCtx.fillStyle = '#ff4d6d';
        gfCtx.fillRect(4, 5, 2, 2);
        gfCtx.fillRect(11, 10, 2, 2);
        gfCtx.fillStyle = '#ffeb3b';
        gfCtx.fillRect(5, 6, 1, 1);
        gfCtx.fillRect(12, 11, 1, 1);
        this.cache['grass_flowers'] = grassFlowers.canvas;

        // 2. Dirt Path
        const dirt = this.createCanvas(16, 16);
        const dCtx = dirt.ctx;
        dCtx.fillStyle = '#a67c52';
        dCtx.fillRect(0, 0, 16, 16);
        dCtx.fillStyle = '#bfa074';
        const pebbles = [[3,2], [8,6], [13,4], [4,11], [10,13], [14,10]];
        pebbles.forEach(([x, y]) => dCtx.fillRect(x, y, 2, 1));
        dCtx.fillStyle = '#7a5433';
        const dirtShades = [[2,5], [9,3], [6,12], [12,14], [14,7]];
        dirtShades.forEach(([x, y]) => dCtx.fillRect(x, y, 1, 1));
        this.cache['dirt'] = dirt.canvas;

        // 3. Cobblestone
        const cobble = this.createCanvas(16, 16);
        const cCtx = cobble.ctx;
        cCtx.fillStyle = '#5a626f';
        cCtx.fillRect(0, 0, 16, 16);
        cCtx.fillStyle = '#7a8594';
        cCtx.fillRect(1, 1, 6, 6);
        cCtx.fillRect(9, 1, 6, 6);
        cCtx.fillRect(1, 9, 6, 6);
        cCtx.fillRect(9, 9, 6, 6);
        cCtx.fillStyle = '#9cb0c6'; // stone highlight
        cCtx.fillRect(1, 1, 5, 1);
        cCtx.fillRect(1, 1, 1, 5);
        cCtx.fillRect(9, 1, 5, 1);
        cCtx.fillRect(9, 1, 1, 5);
        cCtx.fillRect(1, 9, 5, 1);
        cCtx.fillRect(1, 9, 1, 5);
        cCtx.fillRect(9, 9, 5, 1);
        cCtx.fillRect(9, 9, 1, 5);
        this.cache['cobble'] = cobble.canvas;

        // 4. Water (frames 0 and 1)
        for (let frame = 0; frame < 2; frame++) {
            const water = this.createCanvas(16, 16);
            const wCtx = water.ctx;
            wCtx.fillStyle = '#1e6091';
            wCtx.fillRect(0, 0, 16, 16);
            wCtx.fillStyle = '#3a86c8';
            const offset = frame * 4;
            wCtx.fillRect((2 + offset) % 16, 3, 5, 1);
            wCtx.fillRect((8 + offset) % 16, 8, 6, 1);
            wCtx.fillRect((4 + offset) % 16, 13, 5, 1);
            wCtx.fillStyle = '#90e0ef';
            wCtx.fillRect((3 + offset) % 16, 3, 2, 1);
            wCtx.fillRect((10 + offset) % 16, 8, 2, 1);
            this.cache[`water_${frame}`] = water.canvas;
        }

        // 5. Stone Wall
        const wall = this.createCanvas(16, 16);
        const wlCtx = wall.ctx;
        wlCtx.fillStyle = '#404652';
        wlCtx.fillRect(0, 0, 16, 16);
        // Bricks
        wlCtx.fillStyle = '#656e7e';
        wlCtx.fillRect(0, 1, 7, 6);
        wlCtx.fillRect(8, 1, 8, 6);
        wlCtx.fillRect(0, 8, 15, 6);
        // Mortar lines
        wlCtx.fillStyle = '#22252c';
        wlCtx.fillRect(0, 0, 16, 1);
        wlCtx.fillRect(0, 7, 16, 1);
        wlCtx.fillRect(0, 15, 16, 1);
        wlCtx.fillRect(7, 0, 1, 7);
        wlCtx.fillRect(11, 7, 1, 8);
        this.cache['wall_stone'] = wall.canvas;

        // 6. Tree
        const tree = this.createCanvas(16, 16);
        const tCtx = tree.ctx;
        // Grass background
        tCtx.drawImage(grass.canvas, 0, 0);
        // Trunk
        tCtx.fillStyle = '#5c3a21';
        tCtx.fillRect(6, 10, 4, 6);
        tCtx.fillStyle = '#3a2414';
        tCtx.fillRect(9, 10, 1, 6);
        // Foliage
        tCtx.fillStyle = '#205c24';
        tCtx.fillRect(3, 1, 10, 10);
        tCtx.fillRect(1, 3, 14, 6);
        tCtx.fillStyle = '#2f8234';
        tCtx.fillRect(3, 2, 8, 7);
        tCtx.fillRect(2, 4, 12, 4);
        tCtx.fillStyle = '#49b04f';
        tCtx.fillRect(4, 3, 4, 2);
        tCtx.fillRect(3, 5, 2, 2);
        this.cache['tree'] = tree.canvas;

        // 7. Wood Floor
        const floorWood = this.createCanvas(16, 16);
        const fwCtx = floorWood.ctx;
        fwCtx.fillStyle = '#996633';
        fwCtx.fillRect(0, 0, 16, 16);
        fwCtx.fillStyle = '#b3773b';
        fwCtx.fillRect(0, 1, 16, 3);
        fwCtx.fillRect(0, 5, 16, 3);
        fwCtx.fillRect(0, 9, 16, 3);
        fwCtx.fillRect(0, 13, 16, 3);
        fwCtx.fillStyle = '#593a1c';
        fwCtx.fillRect(0, 0, 16, 1);
        fwCtx.fillRect(0, 4, 16, 1);
        fwCtx.fillRect(0, 8, 16, 1);
        fwCtx.fillRect(0, 12, 16, 1);
        fwCtx.fillRect(6, 1, 1, 3);
        fwCtx.fillRect(12, 5, 1, 3);
        fwCtx.fillRect(4, 9, 1, 3);
        this.cache['floor_wood'] = floorWood.canvas;

        // 8. Dungeon Floor
        const floorDung = this.createCanvas(16, 16);
        const fdCtx = floorDung.ctx;
        fdCtx.fillStyle = '#2b2d35';
        fdCtx.fillRect(0, 0, 16, 16);
        fdCtx.fillStyle = '#3c404b';
        fdCtx.fillRect(1, 1, 14, 14);
        fdCtx.fillStyle = '#1e1f25';
        fdCtx.fillRect(0, 0, 16, 1);
        fdCtx.fillRect(0, 0, 1, 16);
        // Crack
        fdCtx.fillStyle = '#18191e';
        fdCtx.fillRect(5, 5, 2, 1);
        fdCtx.fillRect(6, 6, 3, 1);
        fdCtx.fillRect(8, 7, 2, 1);
        this.cache['floor_dungeon'] = floorDung.canvas;

        // 9. Roof Tile
        const roof = this.createCanvas(16, 16);
        const rCtx = roof.ctx;
        rCtx.fillStyle = '#9e2a2b';
        rCtx.fillRect(0, 0, 16, 16);
        rCtx.fillStyle = '#be3a3b';
        rCtx.fillRect(0, 1, 16, 3);
        rCtx.fillRect(0, 5, 16, 3);
        rCtx.fillRect(0, 9, 16, 3);
        rCtx.fillRect(0, 13, 16, 3);
        rCtx.fillStyle = '#541214';
        rCtx.fillRect(0, 4, 16, 1);
        rCtx.fillRect(0, 8, 16, 1);
        rCtx.fillRect(0, 12, 16, 1);
        this.cache['roof'] = roof.canvas;

        // 10. Chest Closed
        const chestC = this.createCanvas(16, 16);
        const ccCtx = chestC.ctx;
        ccCtx.fillStyle = '#7a4f27';
        ccCtx.fillRect(2, 4, 12, 10);
        ccCtx.fillStyle = '#a6723e';
        ccCtx.fillRect(3, 5, 10, 4);
        ccCtx.fillRect(3, 10, 10, 3);
        // Gold trim & lock
        ccCtx.fillStyle = '#ffbe0b';
        ccCtx.fillRect(2, 8, 12, 2);
        ccCtx.fillRect(7, 7, 2, 3);
        ccCtx.fillStyle = '#222';
        ccCtx.fillRect(7, 9, 2, 1);
        this.cache['chest_closed'] = chestC.canvas;

        // 11. Chest Open
        const chestO = this.createCanvas(16, 16);
        const coCtx = chestO.ctx;
        coCtx.fillStyle = '#7a4f27';
        coCtx.fillRect(2, 2, 12, 5); // opened lid
        coCtx.fillStyle = '#4a2f17';
        coCtx.fillRect(3, 7, 10, 7); // inside
        // Shining gold inside
        coCtx.fillStyle = '#ffbe0b';
        coCtx.fillRect(4, 8, 8, 5);
        coCtx.fillStyle = '#fff';
        coCtx.fillRect(6, 9, 2, 2);
        this.cache['chest_open'] = chestO.canvas;

        // 12. Stairs Down
        const stairs = this.createCanvas(16, 16);
        const stCtx = stairs.ctx;
        stCtx.fillStyle = '#111318';
        stCtx.fillRect(0, 0, 16, 16);
        for (let i = 0; i < 4; i++) {
            const cVal = 40 + i * 20;
            stCtx.fillStyle = `rgb(${cVal},${cVal},${cVal})`;
            stCtx.fillRect(1, 1 + i * 3, 14, 3);
            stCtx.fillStyle = '#0a0a0c';
            stCtx.fillRect(1, 3 + i * 3, 14, 1);
        }
        this.cache['stairs_down'] = stairs.canvas;

        // 13. Animated Torch (frames 0 & 1)
        for (let frame = 0; frame < 2; frame++) {
            const torch = this.createCanvas(16, 16);
            const trCtx = torch.ctx;
            trCtx.drawImage(wall.canvas, 0, 0);
            // Sconce
            trCtx.fillStyle = '#8b5a2b';
            trCtx.fillRect(7, 8, 2, 6);
            trCtx.fillStyle = '#4a3b2c';
            trCtx.fillRect(6, 7, 4, 2);
            // Flame
            trCtx.fillStyle = '#fb8500';
            trCtx.fillRect(6, 4 - frame, 4, 4);
            trCtx.fillStyle = '#ffb703';
            trCtx.fillRect(7, 3 - frame, 2, 4);
            trCtx.fillStyle = '#fff';
            trCtx.fillRect(7, 4 - frame, 2, 2);
            this.cache[`torch_${frame}`] = torch.canvas;
        }

        // 14. Fountain (Village Centerpiece)
        const fountain = this.createCanvas(16, 16);
        const fnCtx = fountain.ctx;
        fnCtx.fillStyle = '#7a8594';
        fnCtx.fillRect(1, 1, 14, 14);
        fnCtx.fillStyle = '#219ebc';
        fnCtx.fillRect(3, 3, 10, 10);
        fnCtx.fillStyle = '#8ecae6';
        fnCtx.fillRect(5, 5, 6, 6);
        fnCtx.fillStyle = '#ffffff';
        fnCtx.fillRect(7, 7, 2, 2);
        this.cache['fountain'] = fountain.canvas;
    }

    // ==========================================
    // CHARACTERS (16x16)
    // ==========================================
    buildCharacters() {
        // Player: 4 directions, 2 walk frames (0 = standing/step1, 1 = step2)
        const dirs = ['down', 'up', 'left', 'right'];
        dirs.forEach(dir => {
            for (let f = 0; f < 2; f++) {
                const char = this.createCanvas(16, 16);
                const ctx = char.ctx;

                // Skin
                const skin = '#fcd5b5';
                const hair = '#d4a373';
                const tunic = '#2a6f97';
                const tunicTrim = '#014f86';
                const pants = '#495057';
                const boots = '#38220f';
                const sword = '#ced4da';

                if (dir === 'down') {
                    // Hair & Face
                    ctx.fillStyle = hair;
                    ctx.fillRect(4, 1, 8, 4);
                    ctx.fillStyle = skin;
                    ctx.fillRect(5, 4, 6, 4);
                    // Eyes
                    ctx.fillStyle = '#1d3557';
                    ctx.fillRect(6, 5, 1, 1);
                    ctx.fillRect(9, 5, 1, 1);
                    // Tunic
                    ctx.fillStyle = tunic;
                    ctx.fillRect(4, 8, 8, 4);
                    ctx.fillStyle = tunicTrim;
                    ctx.fillRect(7, 8, 2, 4);
                    // Arms
                    ctx.fillStyle = skin;
                    ctx.fillRect(3, 8, 1, 3);
                    ctx.fillRect(12, 8, 1, 3);
                    // Legs / Boots with walk animation
                    ctx.fillStyle = pants;
                    ctx.fillRect(5, 12, 2, 2);
                    ctx.fillRect(9, 12, 2, 2);
                    ctx.fillStyle = boots;
                    if (f === 0) {
                        ctx.fillRect(5, 14, 2, 2);
                        ctx.fillRect(9, 13, 2, 2);
                    } else {
                        ctx.fillRect(5, 13, 2, 2);
                        ctx.fillRect(9, 14, 2, 2);
                    }
                    // Sword hilt
                    ctx.fillStyle = '#ffb703';
                    ctx.fillRect(2, 9, 1, 2);
                } else if (dir === 'up') {
                    // Back of hair
                    ctx.fillStyle = hair;
                    ctx.fillRect(4, 1, 8, 7);
                    // Tunic
                    ctx.fillStyle = tunic;
                    ctx.fillRect(4, 8, 8, 4);
                    // Boots
                    ctx.fillStyle = boots;
                    if (f === 0) {
                        ctx.fillRect(5, 13, 2, 3);
                        ctx.fillRect(9, 12, 2, 3);
                    } else {
                        ctx.fillRect(5, 12, 2, 3);
                        ctx.fillRect(9, 13, 2, 3);
                    }
                    // Sword back
                    ctx.fillStyle = sword;
                    ctx.fillRect(11, 7, 2, 6);
                } else if (dir === 'left') {
                    // Side hair
                    ctx.fillStyle = hair;
                    ctx.fillRect(4, 1, 7, 4);
                    ctx.fillStyle = skin;
                    ctx.fillRect(4, 4, 5, 4);
                    ctx.fillStyle = '#1d3557';
                    ctx.fillRect(4, 5, 1, 1); // Eye
                    // Body
                    ctx.fillStyle = tunic;
                    ctx.fillRect(5, 8, 6, 4);
                    // Sword in front
                    ctx.fillStyle = sword;
                    ctx.fillRect(2, 8, 3, 2);
                    ctx.fillStyle = '#ffb703';
                    ctx.fillRect(4, 7, 1, 4);
                    // Legs
                    ctx.fillStyle = boots;
                    if (f === 0) {
                        ctx.fillRect(5, 13, 2, 3);
                        ctx.fillRect(8, 12, 2, 3);
                    } else {
                        ctx.fillRect(4, 12, 2, 3);
                        ctx.fillRect(7, 13, 2, 3);
                    }
                } else if (dir === 'right') {
                    // Side hair
                    ctx.fillStyle = hair;
                    ctx.fillRect(5, 1, 7, 4);
                    ctx.fillStyle = skin;
                    ctx.fillRect(7, 4, 5, 4);
                    ctx.fillStyle = '#1d3557';
                    ctx.fillRect(11, 5, 1, 1); // Eye
                    // Body
                    ctx.fillStyle = tunic;
                    ctx.fillRect(5, 8, 6, 4);
                    // Sword in front
                    ctx.fillStyle = sword;
                    ctx.fillRect(11, 8, 3, 2);
                    ctx.fillStyle = '#ffb703';
                    ctx.fillRect(11, 7, 1, 4);
                    // Legs
                    ctx.fillStyle = boots;
                    if (f === 0) {
                        ctx.fillRect(6, 12, 2, 3);
                        ctx.fillRect(9, 13, 2, 3);
                    } else {
                        ctx.fillRect(7, 13, 2, 3);
                        ctx.fillRect(10, 12, 2, 3);
                    }
                }
                this.cache[`hero_${dir}_${f}`] = char.canvas;
            }
        });

        // NPCs
        // 1. Village Elder Raymond
        const elder = this.createCanvas(16, 16);
        const eCtx = elder.ctx;
        eCtx.fillStyle = '#e5e5e5'; // White hair
        eCtx.fillRect(4, 1, 8, 4);
        eCtx.fillStyle = '#fcd5b5';
        eCtx.fillRect(5, 4, 6, 3);
        eCtx.fillStyle = '#222';
        eCtx.fillRect(6, 5, 1, 1);
        eCtx.fillRect(9, 5, 1, 1);
        eCtx.fillStyle = '#ffffff'; // Big beard
        eCtx.fillRect(5, 7, 6, 4);
        eCtx.fillStyle = '#7f4f24'; // Robe
        eCtx.fillRect(4, 9, 8, 6);
        // Wooden Staff
        eCtx.fillStyle = '#5c3a21';
        eCtx.fillRect(12, 3, 1, 12);
        eCtx.fillStyle = '#48cae4'; // Blue crystal atop staff
        eCtx.fillRect(11, 2, 3, 2);
        this.cache['npc_elder'] = elder.canvas;

        // 2. Blacksmith Vorn
        const smith = this.createCanvas(16, 16);
        const smCtx = smith.ctx;
        smCtx.fillStyle = '#261c14'; // Dark hair
        smCtx.fillRect(4, 1, 8, 3);
        smCtx.fillStyle = '#e0a96d'; // Tan skin
        smCtx.fillRect(4, 4, 8, 4);
        smCtx.fillStyle = '#111';
        smCtx.fillRect(6, 5, 1, 1);
        smCtx.fillRect(9, 5, 1, 1);
        // Apron
        smCtx.fillStyle = '#6b4423';
        smCtx.fillRect(4, 8, 8, 7);
        // Hammer
        smCtx.fillStyle = '#8d99ae';
        smCtx.fillRect(11, 6, 4, 3);
        smCtx.fillStyle = '#5c3a21';
        smCtx.fillRect(12, 8, 2, 6);
        this.cache['npc_blacksmith'] = smith.canvas;

        // 3. Alchemist Mirra
        const alch = this.createCanvas(16, 16);
        const aCtx = alch.ctx;
        aCtx.fillStyle = '#38b000'; // Green witch/scholar hood
        aCtx.fillRect(3, 1, 10, 6);
        aCtx.fillStyle = '#fcd5b5';
        aCtx.fillRect(5, 4, 6, 3);
        aCtx.fillStyle = '#2d6a4f';
        aCtx.fillRect(4, 7, 8, 8);
        // Glowing potion bottle in hand
        aCtx.fillStyle = '#7209b7';
        aCtx.fillRect(11, 9, 3, 4);
        aCtx.fillStyle = '#b5179e';
        aCtx.fillRect(12, 10, 1, 2);
        this.cache['npc_alchemist'] = alch.canvas;

        // 4. Guard Kael
        const guard = this.createCanvas(16, 16);
        const gdCtx = guard.ctx;
        gdCtx.fillStyle = '#ced4da'; // Steel helmet
        gdCtx.fillRect(4, 1, 8, 6);
        gdCtx.fillStyle = '#d90429'; // Red helmet plume
        gdCtx.fillRect(7, 0, 2, 2);
        gdCtx.fillStyle = '#111'; // Visor slit
        gdCtx.fillRect(5, 4, 6, 2);
        gdCtx.fillStyle = '#adb5bd'; // Steel plate
        gdCtx.fillRect(4, 7, 8, 7);
        // Spear
        gdCtx.fillStyle = '#6c757d';
        gdCtx.fillRect(12, 1, 1, 14);
        gdCtx.fillStyle = '#f8f9fa';
        gdCtx.fillRect(11, 0, 3, 3);
        this.cache['npc_guard'] = guard.canvas;
    }

    // ==========================================
    // ENEMIES (16x16 & Boss 32x32)
    // ==========================================
    buildEnemies() {
        // 1. Forest Slime (Animated bounce 0 & 1)
        for (let f = 0; f < 2; f++) {
            const slime = this.createCanvas(16, 16);
            const ctx = slime.ctx;
            ctx.fillStyle = '#55a630';
            const h = f === 0 ? 8 : 7;
            const y = f === 0 ? 7 : 8;
            ctx.fillRect(3 - f, y, 10 + f*2, h);
            ctx.fillRect(4 - f, y - 2, 8 + f*2, 2);
            // Cute eyes
            ctx.fillStyle = '#d90429';
            ctx.fillRect(5 - f, y + 2, 2, 2);
            ctx.fillRect(9 + f, y + 2, 2, 2);
            // Shine
            ctx.fillStyle = '#80b918';
            ctx.fillRect(5, y - 1, 3, 2);
            this.cache[`enemy_slime_${f}`] = slime.canvas;
        }

        // 2. Goblin Scout
        const goblin = this.createCanvas(16, 16);
        const gbCtx = goblin.ctx;
        gbCtx.fillStyle = '#588157'; // Skin
        gbCtx.fillRect(5, 3, 6, 5);
        // Big ears
        gbCtx.fillRect(3, 4, 2, 2);
        gbCtx.fillRect(11, 4, 2, 2);
        // Red eyes
        gbCtx.fillStyle = '#e63946';
        gbCtx.fillRect(6, 5, 1, 1);
        gbCtx.fillRect(9, 5, 1, 1);
        // Leather rag
        gbCtx.fillStyle = '#7f5539';
        gbCtx.fillRect(4, 8, 8, 5);
        // Rusty dagger
        gbCtx.fillStyle = '#9c6644';
        gbCtx.fillRect(12, 7, 2, 5);
        this.cache['enemy_goblin'] = goblin.canvas;

        // 3. Skeleton Warrior
        const skel = this.createCanvas(16, 16);
        const skCtx = skel.ctx;
        skCtx.fillStyle = '#e9ecef'; // Bone skull
        skCtx.fillRect(5, 2, 6, 5);
        // Dark sockets
        skCtx.fillStyle = '#212529';
        skCtx.fillRect(6, 4, 1, 2);
        skCtx.fillRect(9, 4, 1, 2);
        // Ribcage
        skCtx.fillStyle = '#ced4da';
        skCtx.fillRect(6, 8, 4, 4);
        skCtx.fillStyle = '#212529';
        skCtx.fillRect(7, 9, 2, 1);
        // Bone legs
        skCtx.fillStyle = '#ced4da';
        skCtx.fillRect(5, 12, 2, 4);
        skCtx.fillRect(9, 12, 2, 4);
        // Rusty sword
        skCtx.fillStyle = '#b08968';
        skCtx.fillRect(2, 6, 2, 8);
        this.cache['enemy_skeleton'] = skel.canvas;

        // 4. Shadow Wraith
        const wraith = this.createCanvas(16, 16);
        const wrCtx = wraith.ctx;
        wrCtx.fillStyle = '#3a0ca3'; // Dark purple hood & robe
        wrCtx.fillRect(4, 2, 8, 10);
        wrCtx.fillRect(3, 5, 10, 6);
        wrCtx.fillStyle = '#10002b';
        wrCtx.fillRect(5, 4, 6, 4);
        // Glowing cyan eye flames
        wrCtx.fillStyle = '#4cc9f0';
        wrCtx.fillRect(6, 5, 1, 2);
        wrCtx.fillRect(9, 5, 1, 2);
        // Floating vapor
        wrCtx.fillStyle = '#7209b7';
        wrCtx.fillRect(4, 12, 2, 3);
        wrCtx.fillRect(8, 13, 2, 2);
        wrCtx.fillRect(10, 11, 2, 3);
        this.cache['enemy_wraith'] = wraith.canvas;

        // 5. BOSS: Dread Lich Malakor (32x32 size!)
        const boss = this.createCanvas(32, 32);
        const bCtx = boss.ctx;
        // Horned Crown
        bCtx.fillStyle = '#ffb703';
        bCtx.fillRect(10, 2, 12, 5);
        bCtx.fillRect(8, 0, 3, 5);
        bCtx.fillRect(21, 0, 3, 5);
        bCtx.fillRect(14, 0, 4, 3);
        // Skull Face
        bCtx.fillStyle = '#edf2f4';
        bCtx.fillRect(10, 7, 12, 8);
        bCtx.fillStyle = '#d90429'; // Glowing Crimson Eyes
        bCtx.fillRect(12, 10, 3, 2);
        bCtx.fillRect(17, 10, 3, 2);
        bCtx.fillStyle = '#2b2d42'; // Nostrils & jaw
        bCtx.fillRect(14, 12, 4, 1);
        bCtx.fillRect(11, 14, 10, 2);
        // Imperial Robes of the Damned
        bCtx.fillStyle = '#560bad';
        bCtx.fillRect(6, 15, 20, 15);
        bCtx.fillStyle = '#7209b7';
        bCtx.fillRect(8, 16, 16, 13);
        bCtx.fillStyle = '#b5179e';
        bCtx.fillRect(14, 15, 4, 15); // Center stole
        // Dark Aura Orbs
        bCtx.fillStyle = '#f72585';
        bCtx.fillRect(3, 10, 4, 4);
        bCtx.fillRect(25, 10, 4, 4);
        bCtx.fillStyle = '#ffffff';
        bCtx.fillRect(4, 11, 2, 2);
        bCtx.fillRect(26, 11, 2, 2);
        this.cache['enemy_boss'] = boss.canvas;
    }

    // ==========================================
    // ITEM ICONS (16x16)
    // ==========================================
    buildItems() {
        // Health Potion
        const hpPot = this.createCanvas(16, 16);
        const hpCtx = hpPot.ctx;
        hpCtx.fillStyle = '#c77dff'; // Cork
        hpCtx.fillRect(7, 2, 2, 2);
        hpCtx.fillStyle = '#ffffff'; // Glass neck
        hpCtx.fillRect(6, 4, 4, 2);
        // Crimson potion
        hpCtx.fillStyle = '#e63946';
        hpCtx.fillRect(4, 6, 8, 8);
        hpCtx.fillStyle = '#ff758f';
        hpCtx.fillRect(5, 7, 3, 4);
        this.cache['item_potion_hp'] = hpPot.canvas;

        // Mana Potion
        const mpPot = this.createCanvas(16, 16);
        const mpCtx = mpPot.ctx;
        mpCtx.fillStyle = '#c77dff';
        mpCtx.fillRect(7, 2, 2, 2);
        mpCtx.fillStyle = '#ffffff';
        mpCtx.fillRect(6, 4, 4, 2);
        // Sapphire potion
        mpCtx.fillStyle = '#0077b6';
        mpCtx.fillRect(4, 6, 8, 8);
        mpCtx.fillStyle = '#90e0ef';
        mpCtx.fillRect(5, 7, 3, 4);
        this.cache['item_potion_mp'] = mpPot.canvas;

        // Elixir
        const elix = this.createCanvas(16, 16);
        const elCtx = elix.ctx;
        elCtx.fillStyle = '#ffd166';
        elCtx.fillRect(7, 1, 2, 2);
        elCtx.fillStyle = '#7209b7';
        elCtx.fillRect(4, 5, 8, 9);
        elCtx.fillStyle = '#f72585';
        elCtx.fillRect(5, 6, 6, 7);
        elCtx.fillStyle = '#fff';
        elCtx.fillRect(6, 7, 2, 2);
        this.cache['item_elixir'] = elix.canvas;

        // Iron Sword
        const swdIron = this.createCanvas(16, 16);
        const siCtx = swdIron.ctx;
        siCtx.fillStyle = '#adb5bd'; // Blade
        for (let i = 0; i < 7; i++) {
            siCtx.fillRect(13 - i, 2 + i, 2, 2);
        }
        siCtx.fillStyle = '#ffd166'; // Crossguard
        siCtx.fillRect(5, 9, 4, 2);
        siCtx.fillStyle = '#5c3a21'; // Grip
        siCtx.fillRect(4, 11, 2, 2);
        this.cache['item_sword_iron'] = swdIron.canvas;

        // Mythril Blade
        const swdMyth = this.createCanvas(16, 16);
        const smCtx = swdMyth.ctx;
        smCtx.fillStyle = '#48cae4'; // Glowing blue edge
        for (let i = 0; i < 8; i++) {
            smCtx.fillRect(14 - i, 1 + i, 2, 2);
        }
        smCtx.fillStyle = '#caf0f8';
        for (let i = 0; i < 6; i++) {
            smCtx.fillRect(13 - i, 2 + i, 1, 1);
        }
        smCtx.fillStyle = '#023e8a'; // Guard
        smCtx.fillRect(4, 9, 4, 3);
        smCtx.fillStyle = '#03045e';
        smCtx.fillRect(3, 12, 2, 2);
        this.cache['item_sword_mythril'] = swdMyth.canvas;

        // Sunfire Edge (Legendary Sword)
        const swdSun = this.createCanvas(16, 16);
        const ssCtx = swdSun.ctx;
        ssCtx.fillStyle = '#f77f00';
        for (let i = 0; i < 8; i++) {
            ssCtx.fillRect(14 - i, 1 + i, 3, 3);
        }
        ssCtx.fillStyle = '#fcbf49';
        for (let i = 0; i < 7; i++) {
            ssCtx.fillRect(14 - i, 1 + i, 1, 1);
        }
        ssCtx.fillStyle = '#d62828';
        ssCtx.fillRect(4, 9, 5, 3);
        this.cache['item_sword_sunfire'] = swdSun.canvas;

        // Leather Armor
        const armL = this.createCanvas(16, 16);
        const alCtx = armL.ctx;
        alCtx.fillStyle = '#7f5539';
        alCtx.fillRect(3, 3, 10, 10);
        alCtx.fillStyle = '#b08968';
        alCtx.fillRect(5, 4, 6, 8);
        alCtx.fillStyle = '#ddb892'; // Buckles
        alCtx.fillRect(7, 5, 2, 1);
        alCtx.fillRect(7, 8, 2, 1);
        this.cache['item_armor_leather'] = armL.canvas;

        // Steel Plate
        const armS = this.createCanvas(16, 16);
        const asCtx = armS.ctx;
        asCtx.fillStyle = '#ced4da';
        asCtx.fillRect(3, 3, 10, 11);
        asCtx.fillStyle = '#f8f9fa';
        asCtx.fillRect(4, 4, 8, 4);
        asCtx.fillStyle = '#6c757d';
        asCtx.fillRect(7, 3, 2, 10);
        this.cache['item_armor_steel'] = armS.canvas;

        // Dragon Scale Armor
        const armD = this.createCanvas(16, 16);
        const adCtx = armD.ctx;
        adCtx.fillStyle = '#9b2226';
        adCtx.fillRect(3, 3, 10, 11);
        adCtx.fillStyle = '#ae2012';
        adCtx.fillRect(4, 4, 8, 9);
        adCtx.fillStyle = '#ffb703'; // Dragon crest
        adCtx.fillRect(7, 6, 2, 3);
        adCtx.fillRect(6, 5, 4, 1);
        this.cache['item_armor_dragon'] = armD.canvas;

        // Dungeon Key
        const key = this.createCanvas(16, 16);
        const kCtx = key.ctx;
        kCtx.fillStyle = '#ffb703';
        // Ring handle
        kCtx.fillRect(3, 3, 5, 5);
        kCtx.fillStyle = '#00000000';
        kCtx.clearRect(5, 5, 1, 1);
        // Shaft & Teeth
        kCtx.fillStyle = '#ffb703';
        kCtx.fillRect(7, 7, 6, 2);
        kCtx.fillRect(11, 9, 2, 3);
        this.cache['item_key'] = key.canvas;

        // Sacred Relic (Sun Orb)
        const relic = this.createCanvas(16, 16);
        const rCtx = relic.ctx;
        rCtx.fillStyle = '#ffb703';
        rCtx.fillRect(4, 4, 8, 8);
        rCtx.fillStyle = '#ffe6a7';
        rCtx.fillRect(6, 6, 4, 4);
        rCtx.fillStyle = '#ffffff';
        rCtx.fillRect(7, 7, 2, 2);
        // Radiance rays
        rCtx.fillStyle = '#fb8500';
        rCtx.fillRect(7, 1, 2, 2);
        rCtx.fillRect(7, 13, 2, 2);
        rCtx.fillRect(1, 7, 2, 2);
        rCtx.fillRect(13, 7, 2, 2);
        this.cache['item_relic'] = relic.canvas;
    }

    get(name) {
        return this.cache[name] || this.cache['grass'];
    }
}

// Global sprite sheet instance
const sprites = new SpriteSheet();
