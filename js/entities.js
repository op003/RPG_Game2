/**
 * Chronicles of Aethelgard - Items, NPCs, Enemies & Quest Definitions
 */

const ITEMS = {
    // Consumables
    potion_hp: {
        id: 'potion_hp',
        name: 'Health Potion',
        type: 'consumable',
        sprite: 'item_potion_hp',
        desc: 'Restores 60 HP.',
        value: 20,
        effect: (player) => {
            const healed = Math.min(60, player.maxHp - player.hp);
            player.hp += healed;
            return `Healed ${healed} HP!`;
        }
    },
    potion_mp: {
        id: 'potion_mp',
        name: 'Mana Potion',
        type: 'consumable',
        sprite: 'item_potion_mp',
        desc: 'Restores 45 MP.',
        value: 25,
        effect: (player) => {
            const restored = Math.min(45, player.maxMp - player.mp);
            player.mp += restored;
            return `Restored ${restored} MP!`;
        }
    },
    item_elixir: {
        id: 'item_elixir',
        name: 'Divine Elixir',
        type: 'consumable',
        sprite: 'item_elixir',
        desc: 'Fully restores HP and MP.',
        value: 120,
        effect: (player) => {
            player.hp = player.maxHp;
            player.mp = player.maxMp;
            return `Fully restored HP & MP!`;
        }
    },

    // Weapons
    sword_iron: {
        id: 'sword_iron',
        name: 'Iron Broadsword',
        type: 'weapon',
        sprite: 'item_sword_iron',
        desc: '+8 Attack power.',
        atk: 8,
        def: 0,
        mag: 0,
        value: 60
    },
    sword_mythril: {
        id: 'sword_mythril',
        name: 'Mythril Edge',
        type: 'weapon',
        sprite: 'item_sword_mythril',
        desc: '+20 Attack, +8 Magic.',
        atk: 20,
        def: 0,
        mag: 8,
        value: 180
    },
    sword_sunfire: {
        id: 'sword_sunfire',
        name: 'Sunfire Blade',
        type: 'weapon',
        sprite: 'item_sword_sunfire',
        desc: 'Legendary radiant blade! +38 Attack, +18 Magic, +10% Crit.',
        atk: 38,
        def: 5,
        mag: 18,
        crit: 10,
        value: 600
    },

    // Armors
    armor_leather: {
        id: 'armor_leather',
        name: 'Leather Tunic',
        type: 'armor',
        sprite: 'item_armor_leather',
        desc: '+6 Defense, +10 Max HP.',
        atk: 0,
        def: 6,
        hpBonus: 10,
        value: 40
    },
    armor_steel: {
        id: 'armor_steel',
        name: 'Knight Plate Mail',
        type: 'armor',
        sprite: 'item_armor_steel',
        desc: '+16 Defense, +35 Max HP.',
        atk: 0,
        def: 16,
        hpBonus: 35,
        value: 160
    },
    armor_dragon: {
        id: 'armor_dragon',
        name: 'Dragon Scale Mail',
        type: 'armor',
        sprite: 'item_armor_dragon',
        desc: '+28 Defense, +60 Max HP, +10 Magic.',
        atk: 2,
        def: 28,
        hpBonus: 60,
        mag: 10,
        value: 380
    },

    // Quest Items
    key_dungeon: {
        id: 'key_dungeon',
        name: 'Ancient Crypt Key',
        type: 'quest',
        sprite: 'item_key',
        desc: 'Opens the locked iron gate leading deeper into the crypt.',
        value: 0
    },
    item_relic: {
        id: 'item_relic',
        name: 'Sacred Sun Relic',
        type: 'quest',
        sprite: 'item_relic',
        desc: 'The ancient holy artifact that seals darkness away forever.',
        value: 0
    }
};

const ENEMY_TEMPLATES = {
    slime: {
        name: 'Forest Slime',
        sprite: 'enemy_slime_0',
        maxHp: 38,
        hp: 38,
        atk: 9,
        def: 2,
        mag: 0,
        spd: 5,
        exp: 18,
        gold: 12,
        loot: [{ item: 'potion_hp', chance: 0.35 }],
        skills: [{ name: 'Bounce Attack', power: 1.0, isMagic: false }]
    },
    goblin: {
        name: 'Goblin Scout',
        sprite: 'enemy_goblin',
        maxHp: 65,
        hp: 65,
        atk: 15,
        def: 6,
        mag: 2,
        spd: 8,
        exp: 35,
        gold: 24,
        loot: [{ item: 'potion_hp', chance: 0.3 }, { item: 'sword_iron', chance: 0.08 }],
        skills: [{ name: 'Stab', power: 1.1, isMagic: false }, { name: 'Quick Slice', power: 0.9, isMagic: false }]
    },
    skeleton: {
        name: 'Skeleton Warrior',
        sprite: 'enemy_skeleton',
        maxHp: 95,
        hp: 95,
        atk: 24,
        def: 12,
        mag: 4,
        spd: 7,
        exp: 55,
        gold: 38,
        loot: [{ item: 'potion_mp', chance: 0.35 }, { item: 'armor_leather', chance: 0.12 }],
        skills: [{ name: 'Bone Slash', power: 1.2, isMagic: false }, { name: 'Shield Bash', power: 1.0, isMagic: false }]
    },
    wraith: {
        name: 'Shadow Wraith',
        sprite: 'enemy_wraith',
        maxHp: 80,
        hp: 80,
        atk: 18,
        def: 8,
        mag: 32,
        spd: 10,
        exp: 75,
        gold: 50,
        loot: [{ item: 'potion_mp', chance: 0.4 }, { item: 'item_elixir', chance: 0.1 }],
        skills: [{ name: 'Soul Leech', power: 1.3, isMagic: true }, { name: 'Shadow Blast', power: 1.4, isMagic: true }]
    },
    boss_lich: {
        name: 'Dread Lich Malakor',
        sprite: 'enemy_boss',
        isBoss: true,
        maxHp: 380,
        hp: 380,
        atk: 32,
        def: 16,
        mag: 44,
        spd: 9,
        exp: 400,
        gold: 300,
        loot: [{ item: 'item_elixir', chance: 1.0 }, { item: 'item_relic', chance: 1.0 }],
        skills: [
            { name: 'Dark Oblivion', power: 1.6, isMagic: true, msg: 'unleashes terrifying dark void!' },
            { name: 'Soul Siphon', power: 1.2, isMagic: true, msg: 'drains your life essence!', heals: true },
            { name: 'Hellfire Strike', power: 1.4, isMagic: true, msg: 'summons pillars of nether flame!' },
            { name: 'Skeletal Cleave', power: 1.3, isMagic: false, msg: 'cleaves with an ancient deathblade!' }
        ]
    }
};

const QUESTS = {
    main: {
        id: 'main',
        title: 'The Shadow of Malakor',
        stages: [
            {
                step: 0,
                desc: 'Speak with Elder Raymond in Oakhaven Village.',
                objective: 'Talk to Elder Raymond'
            },
            {
                step: 1,
                desc: 'Pass through Whispering Woods and enter the Ancient Crypt to the north.',
                objective: 'Reach the Ancient Crypt'
            },
            {
                step: 2,
                desc: 'Find the Ancient Crypt Key inside the dungeon and unlock the inner sanctum.',
                objective: 'Find the Crypt Key'
            },
            {
                step: 3,
                desc: 'Defeat Dread Lich Malakor in the Sanctum of Dread!',
                objective: 'Defeat Malakor'
            },
            {
                step: 4,
                desc: 'Return the Sacred Sun Relic to Elder Raymond in Oakhaven Village!',
                objective: 'Return to Elder Raymond'
            },
            {
                step: 5,
                desc: 'The realm is saved! You are celebrated as the True Hero of Aethelgard.',
                objective: 'Hero of Aethelgard (Complete)'
            }
        ]
    }
};

const NPC_DIALOGS = {
    elder: (game) => {
        const quest = game.questState.main;
        if (quest === 0) {
            return {
                speaker: 'Elder Raymond',
                portrait: 'npc_elder',
                text: 'Greetings, brave traveler! A dark blight creeps from the ancient catacombs to the north. Dread Lich Malakor has awakened and gathers an army of the undead. Take these 50 gold pieces to equip yourself at the forge, and tell Guard Kael I sent you!',
                action: () => {
                    game.player.gold += 50;
                    game.questState.main = 1;
                    game.addToast('Received 50 Gold from Elder Raymond!');
                    audio.playSFX('coin');
                }
            };
        } else if (quest >= 1 && quest < 4) {
            return {
                speaker: 'Elder Raymond',
                portrait: 'npc_elder',
                text: 'Hurry, traveler. Venture through Whispering Woods to the Ancient Crypt. Find the crypt key and seal Malakor once and for all!'
            };
        } else if (quest === 4) {
            return {
                speaker: 'Elder Raymond',
                portrait: 'npc_elder',
                text: 'By the gods! You hold the Sacred Sun Relic! The skies brighten and the foul undead crumble to ash. All of Aethelgard owes you their lives. You are our champion!',
                action: () => {
                    game.questState.main = 5;
                    game.player.gold += 300;
                    audio.playSFX('victory');
                    game.showVictoryModal();
                }
            };
        } else {
            return {
                speaker: 'Elder Raymond',
                portrait: 'npc_elder',
                text: 'Peace has returned to Oakhaven. Our songs will remember your valor for centuries to come, Champion!'
            };
        }
    },

    smith: (game) => {
        return {
            speaker: 'Blacksmith Vorn',
            portrait: 'npc_blacksmith',
            text: 'Need cold steel or sturdy armor? My forge burns hot and my blade edges are razor sharp. Take a look at my wares!',
            isShop: true,
            shopType: 'blacksmith'
        };
    },

    alch: (game) => {
        return {
            speaker: 'Alchemist Mirra',
            portrait: 'npc_alchemist',
            text: 'Careful in the catacombs, adventurer. The undead show no mercy. Stock up on healing draughts and mana tinctures before you go!',
            isShop: true,
            shopType: 'alchemist'
        };
    },

    guard: (game) => {
        const quest = game.questState.main;
        if (quest === 0) {
            return {
                speaker: 'Guard Kael',
                portrait: 'npc_guard',
                text: 'Halt! The Whispering Woods to the north are far too perilous. Speak to Elder Raymond in the western house before venturing out.'
            };
        } else {
            return {
                speaker: 'Guard Kael',
                portrait: 'npc_guard',
                text: 'The Elder gave his word. Pass through the northern gate with caution, hero. May fortune favor your blade!'
            };
        }
    }
};

const SHOPS = {
    blacksmith: {
        title: "Vorn's Ironforge",
        items: ['sword_iron', 'sword_mythril', 'armor_leather', 'armor_steel', 'armor_dragon']
    },
    alchemist: {
        title: "Mirra's Herbal Elixirs",
        items: ['potion_hp', 'potion_mp', 'item_elixir']
    }
};
