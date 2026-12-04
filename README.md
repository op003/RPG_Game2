# Chronicles of Aethelgard — Adventurer’s Edition

เกม RPG แบบ 16-bit บนเว็บ ใช้ **Vanilla JavaScript + Canvas 2D + Web Audio** ภาพและเสียงสร้างด้วยโค้ด ไม่ต้องโหลดรูป ฟอนต์ หรือเสียงจากบริการภายนอก

## เริ่มเล่น

เปิด Live Preview หรือรันจากโฟลเดอร์โปรเจกต์:

```sh
python3 -m http.server 8080 --bind 0.0.0.0
```

เปิด `http://localhost:8080` — ไม่ต้องติดตั้ง npm เพื่อเล่น ตัวเกมและ CSS ที่ build แล้วอยู่ใน repository ครบ

สำหรับพัฒนา:

```sh
npm ci
npm run dev        # ต้องมี Python 3
npm run build      # สร้าง styles/utilities.generated.css เมื่อแก้ utility classes
npm test           # unit / regression tests
npm run test:e2e    # Chromium browser tests, รวมหน้าจอมือถือจำลอง
```

บน Linux ชุดทดสอบใช้ Chromium ที่มากับ dev dependency จึงไม่ต้องดาวน์โหลด browser จาก Playwright CDN แยกต่างหาก บน macOS/Windows ให้รัน `npx playwright install chromium` ก่อนทดสอบ

## สิ่งที่อัปเกรดใน v2.0

- **Adventure dashboard** โทนป่า/ทอง พร้อม HP, MP, EXP, โบนัสอุปกรณ์, ทอง และเป้าหมายเควสต์
- **แผนที่ย่อ** แสดงตำแหน่งผู้เล่น ชาวบ้าน หีบที่ยังไม่เปิด และทางออก
- **World map** แสดงเส้นทางระหว่างทั้ง 4 พื้นที่ พร้อมสถานะพื้นที่ที่สำรวจแล้ว
- **Bestiary** เปิดเผยค่าสถานะศัตรูหลังชนะ และเก็บจำนวนที่ปราบได้
- **Side quest: A safer woodland** ปราบ Slime/Goblin รวม 3 ตัว รับ 75 Gold + Health Potion ได้ครั้งเดียว
- **Quick-use potions** ใช้ยาจากหน้าเกม ไม่เสียยาหาก HP/MP เต็ม และไม่สามารถใช้ลัดผ่านเทิร์นต่อสู้
- **พักฟื้นฟรีใน Oakhaven** ผ่านปุ่ม Rest หรือกดโต้ตอบกับน้ำพุ ฟื้น HP/MP เต็ม ไม่สามารถพักนอกหมู่บ้านหรือกลางการต่อสู้
- **Adventure log** แสดงเหตุการณ์ล่าสุด และคู่มือ Help & controls ในเกม
- **Save v2 + autosave** เก็บตำแหน่ง สเตตัส อุปกรณ์ หีบ เควสต์ ศัตรูที่ปราบ และความคืบหน้าระบบใหม่ ตรวจสอบข้อมูลก่อนโหลด และรองรับเซฟรูปแบบเดิมที่ไม่มี version
- **ควบคุมสัมผัส** ACT/BAG ใช้งานได้จริง ปล่อยปุ่ม/ยกเลิกสัมผัส/สลับหน้าต่างแล้วตัวละครไม่เดินค้าง
- **ประสิทธิภาพ** fixed-timestep movement และ cache ฉากแผนที่ แยกวาดเฉพาะน้ำ/คบเพลิงที่เคลื่อนไหว

## จุดสำคัญที่แก้จากต้นฉบับ

| ปัญหาเดิม | การแก้ไข |
| --- | --- |
| HTML โหลด `js/*.js` แต่ไฟล์แนบอยู่ระดับ root | จัดโครงสร้างไฟล์ให้ตรงกับ dependency order |
| Inventory อ้างถึง `inv-stat-mp` ที่ไม่มี | เพิ่มช่อง MP และทดสอบเปิดหน้ากระเป๋าจริง |
| Elder เรียกเมธอด `addMessage` ที่ไม่มี | ใช้ระบบข้อความที่มีอยู่ ไม่ทำให้รับเควสต์แล้วหยุดทำงาน |
| ทางเข้า Crypt เป็น solid wall | เปลี่ยนเป็นบันไดที่เดินได้ |
| ทางออกหมู่บ้านอีกช่องหลบเงื่อนไขเควสต์ได้ | ตรวจเงื่อนไขทั้ง 2 ช่อง |
| จุดกลับจากป่าทับ Guard / จุดเข้า Sanctum ทับ portal กลับ | แยก spawn ออกจาก NPC และ portal |
| ศัตรูป่าตัวหนึ่งอยู่บนต้นไม้ | ย้ายไปช่องที่เข้าถึงได้ และตรวจ reachability ทั้งแผนที่ |
| EXP ไม่ถูกหักเมื่อเลเวลอัป | หัก EXP ของแต่ละระดับ เก็บส่วนที่เหลือไว้ |
| โบนัส HP/ATK/MAG/DEF บางชิ้นไม่ถูกใช้จริง | รวมโบนัสทุก equipment slot และ clamp HP เมื่อถอดเกราะ |
| Thunder มีค่า stun แต่ไม่เคยใช้ | ทำให้ศัตรูเสียเทิร์นเมื่อสุ่ม stun สำเร็จ |
| เซฟไม่เก็บตำแหน่ง/สเตตัสเติบโต/ศัตรูที่ตาย | เก็บครบใน schema v2 พร้อม migration เซฟเดิม |
| การปิด dialog ลบหน้าชนะที่เพิ่งเปิด | ปิด dialog ก่อนเรียก action เปิดหน้าชนะ |
| เปิดกระเป๋าหรือ Escape หลบหน้าตายได้ | ล็อกสถานะตายจนเลือกเกิดใหม่/เริ่มใหม่ |
| CSS/ฟอนต์ต้องเรียก CDN | เก็บ utility CSS ไว้ในโปรเจกต์และใช้ system fonts |

รายละเอียดแนวทางพัฒนาต่ออยู่ใน [docs/ANALYSIS.md](docs/ANALYSIS.md)

## การควบคุม

| ปุ่ม | การทำงาน |
| --- | --- |
| WASD / ลูกศร | เดิน |
| E / Space / Enter | โต้ตอบ / ยืนยันบทสนทนา |
| I | กระเป๋าและอุปกรณ์ |
| Q | เควสต์หลัก + เควสต์เสริม |
| G | World map |
| C | Bestiary |
| M | เปิด/ปิดเสียง |
| Escape | ปิดหน้าต่าง (ยกเว้นหน้าตาย) |

บนมือถือใช้ D-pad, ACT และ BAG ใต้ฉากเกม ปุ่มต่อสู้เลือกได้ด้วยการแตะ

## เส้นทางเนื้อเรื่อง

1. คุยกับ **Elder Raymond** หน้ากระท่อมด้านตะวันตกของ Oakhaven รับ 50 Gold และเควสต์หลัก
2. ซื้ออุปกรณ์จาก **Vorn** หรือยาจาก **Mirra** ตามต้องการ
3. ออกจากหมู่บ้านทางเหนือ เข้า **Whispering Woods** เก็บเลเวล/ทำเควสต์เสริม
4. เข้าทางเหนือของป่าสู่ **Ancient Crypt** เปิดหีบด้านตะวันตกเฉียงเหนือเพื่อรับ Crypt Key
5. ใช้กุญแจที่บันไดสู่ **Sanctum of Dread** ปราบ **Malakor** และรับ Sacred Sun Relic
6. กลับมาคุยกับ Elder เพื่อจบเนื้อเรื่อง แล้วยังสำรวจต่อได้

**การต่อสู้:** Attack, Fireball (12 MP), Thunder Arc (16 MP, โอกาส stun 35%), Holy Radiance (14 MP), Bladestorm (18 MP), Items, Defend (ลดความเสียหาย 60% + ฟื้น 8 MP), Flee (ใช้ไม่ได้กับบอส)

## โครงสร้าง

```text
index.html                    หน้าจอเกมและหน้าต่างหลัก
style.css                     theme / responsive / battle & modal styles
styles/utilities.css          Tailwind utilities entry
styles/utilities.generated.css CSS ที่ build แล้ว ใช้เล่นได้ทันที
js/
  audio.js                    ตัวสร้างเสียงและเพลง Web Audio
  sprites.js                  procedural pixel-art sprites
  maps.js                     tile data / NPC / chest / portal / enemy positions
  entities.js                 items / enemy templates / NPC dialogs / quest definitions
  combat.js                   turn-based combat / loot / EXP / effects
  persistence.js              save schema / validation / legacy migration
  game.js                     Player / movement / collision / rendering / main controller
  dashboard.js                HUD / minimap / world map / bestiary / bounty / help
 tests/
  game.test.cjs               logic และ regression tests
  browser/adventure.spec.cjs  browser integration + mobile viewport tests
```

## ข้อจำกัดที่ควรทราบ

- เป็นเกมเล่นคนเดียว เซฟใน **localStorage ของ browser และ origin นั้น** เท่านั้น ไม่ใช่ cloud save และไม่ย้ายข้ามอุปกรณ์/URL อัตโนมัติ
- เซฟเดิมที่ไม่เคยบันทึกตำแหน่งจะเริ่มในหมู่บ้าน สเตตัสที่ไม่ได้บันทึกคำนวณคืนจากเลเวล
- เสียงเริ่มหลังคลิก/แตะ/กดปุ่มตามข้อกำหนดของ browser
- UI/บทสนทนายังคงภาษาอังกฤษ ยังไม่ได้เพิ่มระบบแปลไทย
- ทดสอบอัตโนมัติบน Chromium และ mobile viewport จำลอง ไม่ได้ยืนยันบนมือถือจริงทุกระบบ
- ยังไม่มี multiplayer, crafting, skill tree, cloud save หรือระบบสุ่มดันเจียน

## Deploy บน Vercel

`vercel.json` ตั้งค่าให้ติดตั้งด้วย `npm ci` และ build ด้วย `npm run build` ผลลัพธ์อยู่ใน `dist/` โดยคัดลอกเฉพาะ HTML, CSS และ JavaScript ที่ตัวเกมใช้ ไม่เผยแพร่ tests, docs, tooling หรือไฟล์ Git

เมื่อเชื่อม Vercel กับ repository ให้ใช้ Framework Preset **Other** และ Root Directory เป็น root ของ repository การ build จะอ่านค่าจาก `vercel.json` อัตโนมัติ ไม่ต้องใช้ environment variables
