# วิเคราะห์และแผนพัฒนาระบบ RPG

## ภาพรวมโครงสร้างเดิม

พื้นฐานเหมาะกับเกม single-player ขนาดเล็ก: แยกแผนที่, item/enemy templates, sprites, audio, combat และ controller ไว้แล้ว ใช้ข้อมูลแบบ tile ทำให้ตรวจ collision และเส้นทางได้ง่าย การสร้างภาพและเสียงด้วยโค้ดช่วยลดไฟล์ asset และปัญหาลิขสิทธิ์ asset จากภายนอก

ข้อจำกัดหลักไม่ใช่การขาด framework แต่เป็น state consistency: เควสต์/สเตตัส/ศัตรูที่ถูกปราบไม่สอดคล้องกันหลังโหลด บาง UI เรียก DOM หรือเมธอดที่ไม่มี และตำแหน่ง portal ทำให้เดินต่อไม่ได้ จึงแก้ correctness ก่อนเพิ่มระบบใหม่

## แนวทางที่ใช้ในรอบนี้

1. **รักษา engine เดิม** ไม่ย้ายไป framework ใหม่โดยไม่จำเป็น
2. **แยก persistence ออกจาก presentation** ผ่าน `SaveCodec` และ `dashboard.js`
3. **ใช้ข้อมูลเดิมเป็นแหล่งหลัก** HUD, battle และ equipment คำนวณจาก `Player` ตัวเดียวกัน ไม่สร้างค่าสเตตัสซ้ำใน UI
4. **ควบคุม state transitions** ไม่อนุญาต inventory/quick-use/rest/save หลบการต่อสู้หรือหน้าตาย
5. **เพิ่มระบบที่เกิดวงจรการเล่นจริง** bounty เชื่อมชัยชนะ → จำนวนปราบ → รางวัล → save; bestiary และ exploration เชื่อมกับ progress เดียวกัน
6. **ทดสอบข้อมูลแผนที่ด้วย BFS** ตรวจว่ามีเส้นทางเข้าถึง NPC/หีบ/ศัตรู/portal และ spawn ไม่ทับจุดพิเศษ
7. **ลด external runtime dependencies** ตัวเกมโหลดทุกอย่างจาก static files ในโปรเจกต์

## ขอบเขตของระบบเซฟ

- schema v2 บันทึก base stats แยกจาก equipment bonuses เพื่อไม่บวกโบนัส HP ซ้ำเมื่อโหลด
- validate/clamp ตัวเลข และตรวจ IDs กับ definitions ก่อนนำเข้าตัวเกม
- migration จากเซฟเดิม: คำนวณ growth stats ที่หายจากเลเวล และกลับไปหมู่บ้านเมื่อตำแหน่งไม่มี/ไม่ปลอดภัย
- ไม่บันทึกเทิร์นต่อสู้ครึ่งทางหรือสถานะตายที่ HP = 0
- autosave หลังเปลี่ยนพื้นที่ เปิดหีบ รับ/ส่งเควสต์ ซื้อ/ใช้/สวมอุปกรณ์ จบการต่อสู้ รับ bounty และทุก 20 ก้าว
- เมื่อ browser ปิดกั้น storage จะแจ้งว่ายังเซฟไม่ได้ ไม่แสดงว่าบันทึกสำเร็จ

การตรวจข้อมูลช่วยป้องกันข้อมูลเสีย ไม่ใช่ anti-cheat: เกมฝั่ง client ยังแก้ค่าผ่าน DevTools ได้ตามปกติ หากมีเศรษฐกิจออนไลน์ต้องย้าย authority ไป server

## สิ่งที่ควรพัฒนาต่อ (ยังไม่ได้ทำ)

### ลำดับ 1 — เนื้อหาและความสะดวก

- แปล UI/บทสนทนาเป็นไทยผ่าน dictionary และ language setting ไม่ hard-code ข้อความซ้ำ
- เพิ่ม NPC ผู้ดูแลที่พักและบทสนทนาหลายตัวเลือก
- เพิ่ม save slots, export/import และหน้า Continue/New Game
- ปรับสมดุลศัตรู/ราคา/EXP จากข้อมูล playtest จริง
- ทดสอบ accessibility, Safari/iOS และ Android บนอุปกรณ์จริง

### ลำดับ 2 — ระบบเติบโต

- skill tree แยกสาย Warrior/Mage/Guardian พร้อมจุดสกิลและ reset
- status effects แบบโครงสร้างกลาง: duration, stacking, tick timing แทน flag เฉพาะตัว
- ระบบขายของ/เปรียบเทียบอุปกรณ์ และ crafting ที่ใช้วัตถุดิบจาก loot table
- data-driven quest objectives (`kill`, `collect`, `visit`, `talk`) แทนเลข stage เฉพาะ main quest
- enemy AI แบบ telegraphed action เพื่อเพิ่มการวางแผน Defend/Stun

### ลำดับ 3 — ขยายโลกและสถาปัตยกรรม

- map editor หรือ import จาก Tiled เมื่อจำนวน map โตขึ้น
- event bus สำหรับ `enemy:defeated`, `item:received`, `area:entered` เพื่อแยก quest/achievement/UI ออกจาก combat
- explicit state machine สำหรับ exploring/dialog/battle/menu/dead
- automated balance simulations และ seeded RNG สำหรับ replayable tests
- cloud save ต้องมี identity, sync conflict handling และ privacy policy ก่อน
- พิจารณา Phaser เมื่อจำเป็นต้องใช้ asset pipeline/animation/camera ที่ซับซ้อน ไม่จำเป็นสำหรับ 4 แผนที่ปัจจุบัน

## การทดสอบ

`npm test` ตรวจ logic: equipment bonuses, save round-trip, migration, malformed data, gate conditions, map reachability, EXP, bounty, save guards และ dialog/victory transition

`npm run test:e2e` เปิดเกมจริงใน Chromium: inventory, navigation, main+side quest journal, Elder interaction, save/reload, portal/key progression, combat rewards, action guards, rest/potions/bounty, victory/death และ mobile pointer controls

ชุดทดสอบใช้สถานะ/ตำแหน่งที่จัดเตรียมไว้ในบางสถานการณ์ เพื่อให้ทดสอบแต่ละ regression ได้แน่นอน ไม่ใช่การรับรองว่าสมดุลเกมผ่านการเล่นธรรมชาติครบทั้งเกม
