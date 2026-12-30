# 有間茶樓 (Dream Teahouse Manager) — Incremental Build Tasks

> **Instructions for AI / Antigravity:**
> Keep everything as zero-dependency static HTML5 / CSS / vanilla JS deployable directly to **GitHub Pages**, **Netlify**, or **Cloudflare Pages**. Point any future sprite/image paths to `./assets/`.

---

## Task 1: Project Scaffold & Visual Shell
**Goal:** Set up the folder structure and warm ancient Chinese inn HUD.
- [x] Create `index.html`, `style.css`, `js/state.js`, and `js/main.js` (zero external dependencies, classic `defer` scripts, injected Kaspersky script removed).
- [x] Apply the warm isometric Chinese inn palette:
  - Deep Lacquer Wood: `#3B2318` / `#5C3422`
  - Warm Parchment: `#F6EBD4` (borders `#C9A462`)
  - Antique Gold: `#D9A74A`
  - Lantern Crimson: `#B83227`
  - Jade Green: `#2E6F5E`
- [x] Build the **Top Lacquer HUD Bar**:
  - Clickable restaurant nameplate (default: `有間茶樓`) opening the **Restaurant Overview (`茶樓總覽`)** modal with inline renaming
  - Date pill in classical Chinese solar-term style (`立春 第一週`) + week progress bar
  - Copper/Cash pill (`銅錢`)
  - Clickable Restaurant Score & `F → SS` Class Badge pill
  - Round antique-gold icon buttons: `供應商`, `庫存`, `農田`, `廚房`, `跑堂`, conditional `突發事件` (`#event-hud-btn`, shown only when an event is active), `報紙`, `城鎮地圖`, `速度` (`1x / 2x / 暫停`), `設定`, plus `結算本週 ▶`
- [x] Build the **Split Bottom Dock**:
  - Left: Dish cards showing stock badge, `Lv.X` badge, and newspaper trend arrow (`▲` / `▼`)
  - Right: Chibi staff portrait cards with task icon orb and `F → SS` rank badge

---

## Task 2: Isometric Dining Hall & Autonomous Floor Loop
**Goal:** Create the live 2D HTML5 Canvas restaurant floor (`js/floor.js`).
- [x] Render a HiDPI isometric stone courtyard floor, wooden mezzanine rails, hanging glowing red lanterns, wooden staircase (`雅座樓梯`), owned decorations, and a steaming brick-hearth kitchen stove counter (`後廚灶台`).
- [x] Place Y-sorted round wooden tables with stools and table number tags (`1桌`–`10桌`, scaled by restaurant class).
- [x] Implement autonomous customer arrival, seating, ordering classic Chinese dishes, eating, and paying.
- [x] Implement roaming Waiter AI walking between tables with bobbing stride animations and carrying plates with steam curls.
- [x] Add pooled DOM **speech bubbles** (`真美味！`, `上菜真快！`, `結帳！`, coin & angry variants) and clickable **floating parchment order slips** when clicking a table.

---

## Task 3: The 3 Management Pillars & Literary Rosters
**Goal:** Build the 3 core management modals and unified `F → SS` ranking system.
- [x] Implement unified rank calculation (`F, E, D, C, B, A, S, SS`) from each staff member's 4 stats (`0–100` scale) with rank-scaled salaries (`RANK_SALARY`).
- [x] **Modal 1 — Suppliers (供應商與裝潢):**
  - Core ingredients: **海鮮 (`fish`), 豬肉 (`pig`), 牛肉 (`cow`), 瓜菜 (`plant`), 香料 (`spice`)**.
  - Separate Resource Suppliers (initially locked until City Map quests are solved) and Decoration Suppliers unlocked every 2 restaurant ranks (`F`: `蘇州花燈坊`, `D`: `江南屏風社`, `B`: `姑蘇雅樂齋`, `S`: `景德鎮茶器坊`) with passive ambience & score bonuses.
  - All supplier and decoration orders accrue to `pendingSupplierBill` for month-end billing.
- [x] **Modal 2 — Kitchen, Menu & Chefs (廚房、菜單與廚師):**
  - 10 classic Chinese dishes mapped to the 5 core ingredients (`西湖醋魚`, `水煮魚`, `東坡肉`, `糖醋排骨`, `紅燒牛肉麵`, `蔥爆牛肉`, `麻婆豆腐`, `清炒時蔬`, `椒麻口水雞`, `十三香小龍蝦`).
  - Dish upgrade button (`Lv.1 → Lv.10`) increasing selling price.
  - Chefs use **《水滸傳》** names with true **inline renaming** (`Enter` saves, `Escape` cancels edit), `0–100` stat bars, and `EXP X/100`.
  - Chef 4 stats: `spd`, `skill`, `knowledge`, `teamwork`.
- [x] **Modal 3 — Waiters & Random Events (跑堂管理與突發事件):**
  - Waiters use **《紅樓夢》** names with true **inline renaming**, `0–100` stat bars, and `EXP X/100`.
  - Waiter 4 stats: `spd`, `skill`, `management`, `teamwork`.
  - Display active random event choices and event log (sudden-event buttons appear only when an event is active).

---

## Task 4: Weekly Cycle, Month-End Settlement & Newspaper
**Goal:** Connect the simulation time loop, economy, and progression.
- [x] Advance smoothly through **Week 1 → Week 4** (`18s`/week at `1x`, `9s` at `2x`, paused at `暫停`, auto-paused while modals/map are open).
- [x] At **Month-End (after Week 4)**:
  - Render itemized financial ledger (`monthlyRevenue`, chef salaries, waiter salaries, class-scaled rent, `pendingSupplierBill`, net profit, deficit warning).
  - Deduct salaries, rent, and accrued supplier bills; reset `pendingSupplierBill`, `monthlyRevenue`, `monthlyDishesSold`, and `weekProgress`; advance to next month, Week 1.
- [x] Publish the **Month-End Newspaper (`茶樓風雲報`)** modal with curated headlines/sublines and multipliers across `海鮮`, `豬肉`, `牛肉`, `瓜菜`, and `香料`.
- [x] Trigger a dedicated **Class Upgrade Modal** when `score` reaches the current class cap (and keep `#class-pill.upgrade-ready` clickable if deferred).

---

## Task 5: City Map & Random Events
**Goal:** Add the overworld exploration map and risk/reward restaurant events.
- [x] Add an illustrated parchment **City Map (城鎮地圖)** view toggled from the top HUD bar (`返回茶樓` / `城鎮地圖`) with SVG river, trade roads, compass rose, unlock progress bar, and quick restocking for unlocked districts.
- [x] Create 5 districts tied to the 5 core ingredients:
  1. `南灣碼頭` (`fish` — `海鮮`)
  2. `青石市集` (`pig` — `豬肉`)
  3. `邊關牛市` (`cow` — `牛肉`)
  4. `百草菜園` (`plant` — `瓜菜`)
  5. `西域香市` (`spice` — `香料`)
- [x] Gate each district's Resource Supplier behind solving that district's quest/event.
- [x] Expand to **7 Random Restaurant Events** with 6 staff stat checks, paid options, safe choices, live best-candidate previews, stage toast alert banner, and direct Restaurant Score deduction on failure.

---

## Task 6: FF10-Style CTB RPG Battle & 4-Stat Upgrades
**Goal:** Build the turn-based RPG battle system (`js/battle.js`) for City Map events.
- [x] Launch a turn-based **CTB Battle Modal** when challenging a City Map district boss/event.
- [x] Render a right-side **CTB Turn Order Bar** dynamically displaying the next 8 turns calculated from each unit's `spd` stat with role-colored accents.
- [x] Enforce staff combat roles:
  - **Chefs (廚師) = Defenders (護衛 / 坦克):** High HP/DEF, `護衛` (taunt + 60% reduction + +15 SP + +10 HP), `鐵鍋震擊` (20 SP + CTB delay `+24`), `鐵鏟重擊` (+20 SP).
  - **Waiters (跑堂) = Attackers (先鋒 / 輸出):** High SPD/ATK, `迅捷攻擊` (fast recovery + crit + +25 SP), `跑堂絕技` (30 SP defense-ignoring combo), `上菜補給` (shared 3-use team heal + SP).
- [x] Add boss charge telegraphs every 3rd turn (`⚠ 蓄力重擊中`) and safe `撤退` option.
- [x] **Post-Battle Rewards:**
  - Unlock that district's Resource Supplier on first victory.
  - Award **copper** (logged to `monthlyRevenue`), **score**, **EXP** (100-EXP level-up `+2` all stats), and **permanent role-weighted 4-stat upgrades**.
  - Recalculate staff `F → SS` ranks and salaries automatically and display `晉升 X ➔ Y` badges.

---

## Post-Roadmap Enhancements (Completed)
- [x] **F → SS Capacity Scaling (`CLASS_LIMITS`):** Scales active serving tables (`3 → 10`), worker caps (`2–6` chefs, `3–8` waiters; `5 → 14` total staff), and per-ingredient pantry capacity (`maxStock`: `20 → 150`, total `100 → 750`) across every restaurant promotion. Enforces cap-aware ordering across Suppliers, Inventory, and City Map (strict `actualQty * unitCost` top-off billing, `庫房已滿` gold pill/meter & disabled state, legacy over-cap save preservation), shown in HUD tooltips, Kitchen/Waiters/Overview modals, and the Class Upgrade modal.
- [x] **Strict Ingredient Stock Enforcement:** Removed unlimited fallback tea (`HOUSE_TEA`); chefs cannot cook without stock. Ingredients reserve (`-1`) at cook start, exhausted kitchens shut down (`缺料停炊`, dimmed fire, no steam, idle chefs, crimson table badge & slip link to Suppliers), zero-sale weeks award `0` score, and bottom dock cards display `缺料 0`.
- [x] **Customer Patience, Angry Storm-Outs & Picky VIPs:** Added waiting patience bars on tables and order slips, warning/angry bubbles (`≤48%` / `≤24%`), shaking `怒` badges, urgency-sorted waiter AI, one-time `+2.5s` calm boost on `催促上菜`, high-paying/impatient **Picky VIP patrons (`貴`, `×1.6` pay + `+15文` tip)**, and direct Restaurant Score penalties when patrons leave disappointed (timeout or out-of-stock).
- [x] **Spices (`香料`) as the 5th Core Ingredient:** Added `ING_KEYS`, `spice` stock/trends/newspaper stories, `西域香市` (`天香商行` / `大漠盜賊頭目`), `椒麻口水雞` & `十三香小龍蝦`, distinct `#ea580c` table plate rendering, dynamic 5-column Suppliers strip & City Map grid, and backwards-compatible `localStorage` menu migration.
- [x] **Restaurant Overview Modal (`茶樓總覽`) & Inline Signboard Rename:** Clicking the restaurant nameplate opens an overview modal displaying key stats, capacity & inventory summary (`食材庫存 / 總庫容`), estimated month-end expenses, quick modal links, and an inline signboard rename form (zero native browser dialogs).
- [x] **Dedicated Inventory Button & Modal (`庫存`):** Added a Top Bar `庫存` button with a pulsing crimson out-of-stock alert dot opening `食材庫存總覽` with total/per-ingredient capacity readouts, empty/low/full/ok status pills, `maxStock`-scaled progress meters, linked dishes, and cap-aware reorder buttons.
- [x] **Starting Page (`#start-screen`) & In-Game Settings (`設定`):** Added a full-screen title overlay showing existing save summary, `繼續經營`, optional new-game signboard name input, and inline-confirmed new game/overwrite while auto-pausing floor/clock simulation. Added an in-game `設定` modal for `立即存檔`, `儲存並返回首頁`, and inline-confirmed restart.
- [x] **Classical Chinese Calendar Display:** Added `formatChineseMonth`, `formatChineseWeek`, and `formatChineseDate` rendering the 12 solar terms (`立春`, `驚蟄`, `清明`, `立夏`, `芒種`, `小暑`, `立秋`, `白露`, `寒露`, `立冬`, `大雪`, `小寒`), `元年`/`二年`…, and `第一週`–`第四週` across the HUD, Overview, Newspaper (`茶樓風雲報`), Month-End ledger, Events, Settings, Starting Page save summary, and logs.
- [x] **Decoration Supplier Unlock Cadence (Every 2 Ranks):** Gated the 4 Decoration Suppliers across `F → D → B → S` (`isDecorUnlocked` helper, `unlockRank` fields) with locked button/notice enforcement in `openModal('suppliers')` & `buyDecor()`, unlock counts in Overview, and unlock previews/announcements in the Class Upgrade modal.
- [x] **Restaurant Farmland (`農田`) + 5-Minute 9×9 Sudoku (`js/farm.js`):** Added a 36-square (`6×6`) farmland for `瓜菜` (`plant`) unlocking `+6` clickable squares per rank (`F: 6 → A: 36`). Clicking an available square opens a 9×9 Sudoku minigame displaying formal Chinese numerals (`壹`–`玖`, `零` for 0; 5-minute limit, keyboard `1–9` + numpad, auto-paused dining hall); winning permanently unlocks `+1 瓜菜/小時` auto-growth with `maxStock`-safe auto-harvest & `一鍵收成`.
- [x] **Ranked Multi-Ingredient Dishes (`F → SS`) + `20×20` Minesweeper Unlock (`js/minesweeper.js`):** Ranked all 10 dishes `F → SS` by complexity and ingredient involvement (`1–5` ingredients), starting with only 2 `F`-rank dishes unlocked (`清炒時蔬`, `麻婆豆腐`). Reaching a dish's rank enables a `20×20` Minesweeper trial (first-click safe, flood-fill, chording, right-click/toggle flags, `36–68` mines) to unlock & enable it; multi-ingredient stock is checked and deducted across all required ingredients.
- [x] **Spice Workshop (`香料增香`) + 5-Minute `10×20` Tetris (`js/tetris.js`):** Repurposed the `10×20` Tetris trial (`0.2s`/drop, survive `5` minutes) for increasing `香料` (`spice`), accessible strictly from **Suppliers** (not Inventory) and limited to **`2` completions per rank** (`SPICE_TETRIS_PER_RANK = 2`, refreshed on promotion; failed runs do not consume attempts). Winning grants immediate spice (`+10 + floor(lines/2)`) and permanently adds `+1 香料/小時` auto-production (`state.spiceWorkshop`, persisted and `maxStock`-safe).
- [x] **Newspaper Advertisements (`頭版廣告`) + Pac-Man Minigame (`js/pacman.js`):** Added `5` successful ad runs per restaurant rank (`NEWSPAPER_AD_PER_RANK = 5`, refreshed on promotion; failed runs do not consume uses) accessible from the `茶樓風雲報` modal. Features a symmetric `15×15` Pac-Man maze (`3` lives, `3` ghosts, power-lantern frightened mode, warp tunnel), awarding rank-scaled Restaurant Score (`12 + rankIdx × 2`) and copper (`180 + rankIdx × 60`).
- [x] **3-Tier Currency System & City Casino (`金玉賭坊`, `js/casino.js`):** Added `1,000 銅 = 1 銀`, `1,000 銀 = 1 金` (`splitCurrency`, `formatCurrency`, `getUpgradeCurrencyTier`, `formatTierCost`). All upgrades below `C` (`F–D`) cost Copper, below `S` (`C–A`) cost Silver, and `S–SS` cost Gold (both class promotion & dish upgrades). Added `金玉賭坊` to the City Map with **Blackjack (`< 50 銅`)**, **Mahjong (`< 50 銀`, 136-tile full win/tenpai logic)**, and **Texas Hold'em (`> 50 金`, full 7-card evaluator & showdown)**.
- [x] **Bank (`京華錢莊`, `js/bank.js`), 5-Supplier Stock Market & Rank-Scaled Loans:** Clicking `#money-pill` opens the Bank modal showing cash (`金/銀/銅`), portfolio value/P&L, debt/interest, and net worth. Includes live trading for all 5 suppliers (**deterministically linked to `茶樓風雲報` news** — hot/warm strictly rise, cold strictly fall, cross-linked banners + SVG sparklines + active opening Month 1 news) and **2 loans per rank** (`BANK_LOANS_PER_RANK = 2`) where loan limits strictly rise (`800 銅 → 5 金`) and monthly interest strictly drops (`12% → 2%`) across `F → SS`, with Month-End interest deduction and half/full repayment.
- [x] **Restaurant Fish Pool (`茶樓魚塘`, `js/fishpool.js`) & Fishing Master (`釣魚大師`):** Added Top Bar `魚塘` button with **5 fishing spots refreshed every rank**. Features a swinging-hook Canvas fishing minigame with **5 fish types worth 1–5 points** (`小銀魚`–`金龍鯉`); scoring **`20` points within `2` minutes** permanently adds **`+1 海鮮/小時`** auto-production (`state.fishPool`, persisted and `maxStock`-safe with `一鍵收成`).
- [x] **City Hall / Yamen (`開封衙門` — `僱傭罪囚`):** Moved all `《水滸傳》` chef hiring out of Kitchen into `開封衙門` on the City Map. Added `WATER_MARGIN_INMATES` (10 named outlaws with titles, crime records, 4 stats, and bail fees); direct `hireStaff('chef')` redirects to `openModal('yamen')`.
- [x] **Seasonal `中秋節` Event at `立秋` & `怡紅院` (`js/festival.js`):** Automatically announces and opens during every `立秋` month (`(month - 1) % 12 === 6`) on the City Map (`怡紅院`). Completing **5 `燈謎`** questions unlocks `SS` Chef `盧俊義`, and completing **5 multiple-choice `對詩`** questions unlocks `SS` Waiter `賈元春` (unlocked hire rights persist permanently).
- [x] **Staff Character Cards (`STAFF_PROFILES`), Gold-Shining `外號` & Ability Caps:** Added profiles for all 27 named characters (13 《水滸傳》 chefs + 14 《紅樓夢》 waiters, plus safe fallbacks), featuring animated metallic gold-shining `外號` (`.staff-nickname-shine`), `人物小傳`, persisted `Lv.X` & EXP bar leveling status, and per-stat `statCaps` ability ceilings visually marked on roster/card tracks and mechanically enforced in `js/battle.js`. Added dedicated Character Card modal (`openStaffCardModal`) with Prev/Next navigation, accessible from clickable bottom dock staff cards and `人物卡` buttons in Kitchen/Waiters rosters (`profileKey` preserved across inline renames).
- [x] **Clickable Time Pill → Annual Solar-Term Calendar (`歲時年曆與城鎮節慶`):** Converted `#date-pill` into a clickable button (`data-modal="calendar"`) displaying a glowing `🏮` indicator during `立秋` (`中秋節`). Opens a 12-month solar-term calendar grid (`春`/`夏`/`秋`/`冬`, live current-month week pips, festival markers) plus a **City Festival Events** panel (`CITY_FESTIVALS`) showing `中秋節盛會` status (`猜燈謎`/`對詩雅集`) and direct navigation into `怡紅院`.
- [x] **Refactored `廚房` (Chefs + Equipment Only), `外堂` (Renamed from `跑堂`, Waiters + Decor Only) & Dedicated `菜譜` Tab:** Added 4 upgradeable kitchen equipment items (`磚砌猛火灶`, `玄鐵大炒鍋`, `精鋼片菜刀`, `冰窖保鮮櫃`, **`Lv.1–10`**, limited to **`2` upgrades per rank** refreshed on promotion) persisted in `state.kitchenEquipment` & `state.equipmentUpgradesByRank` with live cook-speed & quality income bonuses applied in `js/floor.js`. Focused `廚房` exclusively on Chef & Equipment status, renamed `跑堂` to `外堂` focusing exclusively on Waiter & Decoration status, moved Menu/Recipes to its own `菜譜` HUD tab (and clickable dock label), moved the event log to `茶樓總覽`, and kept sudden events exclusively in `#event-hud-btn` / `#event-toast-layer` with standalone resolution feedback.
- [x] **City Hall (`開封衙門`) Per-Boss 100% Wanted List & Rank-Matched Bounty Upgrades:** Upgraded `state.wantedBoard` so each of the **5 City Map bosses** tracks its own **`0% → 100%`** progress (`+20%` per victory, `5` wins each). Claiming each bounty requires **both `100%` of that boss AND meeting the required restaurant rank** (`F`/`D`/`C`/`B`/`S`). Cash rewards scale dynamically to the current restaurant rank (`WANTED_RANK_BASE_AWARD`: `F: 600銅 → SS: 4金`), and rewards permanently upgrade decorations (`鎏金大紅宮燈`, `描金山水屏風`, `御賜金龍匾額`, `紫檀鳳首古箏`, `御窯描金青花瓷`) with gilded Canvas rendering (including the `御賜金龍匾額` signboard aura in `js/floor.js`) and `★ 衙門永久升級` badges in `外堂` & `供應商`.
- [x] **Below-`C` (`D`-Potential) Starters & Iconic Heroes Moved to Recruit Pools:** Replaced starting staff with 5 minor characters whose potential is strictly below `C` (`D` rank: `白勝`, `王定六`, `小紅`, `秋紋`, `麝月`, avg `34.5–36.0`). Moved `魯智深` & `武松` into `WATER_MARGIN_INMATES` (12 total) and `林黛玉`, `賈寶玉`, `王熙鳳` into `RED_CHAMBER_POOL` (13 total) with their full `S`/`SS` potentials intact (32 total named `STAFF_PROFILES`).
- [x] **City Map `官牙十三行` (`延攬官奴` & `僱傭罪囚`):** Added `官牙十三行` to the City Map with two tabs rotating **3 random candidates per month** per tab (`GUILD_MONTHLY_CANDIDATES = 3`, persisted in `state.guildOffer` and refreshed at Month-End): **`延攬官奴`** (`RED_CHAMBER_RECRUITS`) and **`僱傭罪囚`** (`WATER_MARGIN_INMATES`, moved from `開封衙門`). Updated `外堂` & `廚房` buttons to route to `官牙十三行`, leaving `開封衙門` focused solely on the **懸賞通緝榜**.
- [x] **Complete 108 《水滸傳》 + 72 《紅樓夢》 Roster (`js/roster.js`) & `名冊圖鑑` Tab:** Generated all 108 Liangshan heroes (`天罡三十六星` + `地煞七十二星`) and 72 《紅樓夢》 characters (180 unique characters total) with `外號`, star/group tags, starting stats, `statCaps`, bail/hiring fees, and classical bios. Preserved below-`C` (`D`-potential) starters (`白勝`, `王定六`, `小紅`, `秋紋`, `麝月`) and `SS` festival legends (`盧俊義`, `賈元春`), and added a read-only `📖 名冊圖鑑` tab in `官牙十三行` to browse all 180 characters and their statuses.
- [x] **Staff Fire (`解僱`) Button & Release Back to Pool:** Added inline-confirmed `解僱` buttons on every staff card in `廚房`, `外堂`, and the Character Card modal (enforcing a minimum of `1` chef and `1` waiter). Dismissed staff (including starters) return cleanly to `官牙十三行` (`WATER_MARGIN_INMATES`: 104 / `RED_CHAMBER_RECRUITS`: 64), and fired `SS` legends return to `怡紅院`.
- [x] **All `SS`-Potential Characters Exclusive to `怡紅院` Pool:** Added `isSSPotential()` (`statCaps` avg `>= 87.5`) in `js/roster.js` so all **12 `SS`-potential characters** (**4 《水滸傳》 Chefs**: `盧俊義`, `關勝`, `公孫勝`, `燕青`; **8 《紅樓夢》 Waiters**: `賈元春`, `平兒`, `薛寶釵`, `北靜王`, `賈母`, `王熙鳳`, `探春`, `鴛鴦`) are tagged `'festival'`, excluded from `官牙十三行`, and exported via `FESTIVAL_SS_CHEFS` / `FESTIVAL_SS_WAITERS`. Upgraded `js/festival.js` into a full SS recruitment hall using permanent recruitment tickets (`riddleTickets` / `poetryTickets`, earned per 5/5 `燈謎`/`對詩` clear, with legacy save migration in `js/state.js`), added stale-SS scrubbing in `ensureMonthlyGuildOffer()`, and updated `fireStaff()`, City Map, Guild Compendium, and Calendar UI in `js/main.js`.
- [x] **Bank (`京華錢莊`) Added to City Map:** Added a `京華錢莊` location card (`bank-card`) to the City Map showing live portfolio value, outstanding debt, and current rank loan terms (amount, monthly rate, remaining quota), with direct buttons (`open-bank`) into both `五行股市` and `錢莊借貸` alongside the existing Top Bar wealth pill (`#money-pill`).
- [x] **Bank Deposit (`錢莊存款`) Function:** Added `BANK_DEPOSIT_RATES` (`F: 0.5% → SS: 1.5%`, strictly lower than all loan rates `12% → 2%`) in `js/state.js` with save migration (`deposit`, `totalDepositInterest`), implemented custom (`銅`/`銀`/`金`) & quick (`25%/50%/100%`) deposit/withdraw controls plus rate-spread comparison table in `js/bank.js`, integrated deposit balance/button into the City Map Bank card & Overview modal, and compounded monthly deposit interest at Month-End settlement in `doMonthEnd()`.
- [x] **Responsive Layout System:** Added `viewport-fit=cover` in `index.html`, `ResizeObserver`-backed Canvas resizing and dynamic order-slip clamping in `js/floor.js`, and comprehensive responsive CSS (`100dvh` shell, non-clipping City Map scroll container, `min-width: 0` dock scroll rails, fluid aspect-ratio minigame canvases, scrollable start screen, and breakpoints for `≤ 1180px`, `≤ 960px`, `≤ 640px`, and `max-height: 540px`) in `style.css`.
- [x] **City & City Hall Renamed (`九龍城` / `廣南東道九龍司衙門`):** Updated all display labels, headers, tooltips, modals, battle prompts, and festival/bank/guild descriptions across `index.html`, `js/main.js`, `js/battle.js`, `js/casino.js`, `js/state.js`, and docs to use **`九龍城`** as the city name and **`廣南東道九龍司衙門`** as the city hall name.
- [x] **Restored 5 Starter Natural Potentials:** Restored `statCaps` and bios for the 5 starting staff in `js/roster.js` (`王定六`: `61.0 B`, `白勝`: `58.0 B`, `小紅`: `76.0 S`, `秋紋`: `67.0 A`, `麝月`: `77.5 S`) while keeping starting stats unchanged and keeping all `SS` characters exclusive to `怡紅院`.
- [x] **Unified `客棧` → `茶樓` Naming:** Replaced all in-game `客棧` labels (`夢幻茶樓模擬經營`, `返回茶樓`, `茶樓風雲報`, and `孫二娘` bio) across `index.html`, `js/bank.js`, `js/main.js`, `js/pacman.js`, `js/roster.js`, and docs.
- [x] **Lowest-Potential Starting Waiters:** Replaced starting waiters with the 3 lowest-potential characters in the 《紅樓夢》 roster (`傻大姐` `46.5 C`, `墜兒` `47.5 C`, `焦大` `49.0 C`) in `js/state.js` and `js/roster.js`, moving `小紅` (`S`), `秋紋` (`A`), and `麝月` (`S`) into the `官牙十三行` recruit pool.
- [x] **Explicit Character Gender Tagging (`'M'` / `'F'`) for Future Avatars:** Marked every one of the **180 characters** in `js/roster.js` (Water Margin: `105 M / 3 F` — `扈三娘`, `顧大嫂`, `孫二娘`; Red Chamber: `17 M / 55 F`; total `122 M / 58 F`). Propagated `gender` through `WATER_MARGIN_ALL`, `RED_CHAMBER_ALL`, `STAFF_PROFILES`, and `getStaffProfile()` in `js/state.js`, added `data-gender="M|F"` hooks on bottom dock & Character Card avatars, and rendered `♂ 男` / `♀ 女` badges across `廚房`/`外堂`, Character Cards, `官牙十三行`, and `怡紅院`.
- [x] **Kitchen Station Roles, Rank-Scaled Seats & Dish Required Roles:** Added 4 traditional kitchen roles (`炒鍋`/`執碼`/`打荷`/`傳菜口`) with rank-scaled seats (`F: 2/1/1/1` → `SS: 4/3/3/3`), per-dish `requiredRoles` (starter dishes `清炒時蔬` 1 role, `麻婆豆腐` 2 roles, scaling to 4 roles on `S`/`SS`), auto-assignment on load/hire/fire (`ensureChefKitchenRoles`), live role-picker UI & station board in `廚房`, required-role tags & speed stats in `菜譜` & Order Slips, and live cooking (`getDishCookSpeedInfo`) + waiter delivery (`getKitchenDeliverySpeedMult`) speed multipliers in `js/floor.js`.
- [x] **Outer Hall / Waiter Station Roles & Rank-Scaled Seats:** Added 4 traditional waiter service roles (`迎賓知客`/`跑堂端菜`/`茶藝奉茶`/`帳房收銀`) with rank-scaled seats (`F: 1/2/1/1` → `SS: 3/4/3/3`), starter defaults (`傻大姐` → `greet`, `墜兒` → `serve`, `焦大` → `cashier`), auto-assignment on load/hire/fire (`ensureWaiterRoles`), station board + 1-click role-picker UI in `外堂`, role badges in Character Cards, and live `orderSpeedMult`, `serveSpeedMult`, `billSpeedMult`, `patienceMult`, and role-aware task prioritization in `js/floor.js`.
- [x] **Staff Rest Room (`員工休息室`) & Trainable Stamina (`體力` `100–200`):** Added `STAMINA_MIN = 100` / `STAMINA_MAX = 200` across `js/roster.js` and `js/state.js` (`maxStamina`, `stamina`, `onDuty`, `state.restRoom.autoRotate`), trainable `+3` per battle victory / `+5` per level-up in `js/battle.js`, live stamina drain/recovery and auto-rotation in `js/floor.js`, `#restroom-hud-btn` in `index.html`, live-refreshing `員工休息室` modal with manual toggle / **`立即自動排班`** / **`自動輪班`** toggle, stamina bars in `廚房`, `外堂`, Character Cards, and bottom dock.
- [x] **CTB Battle Stamina (`體力`) Integration:** Added shared `getBattleParty()` (`onDuty` first, then highest stamina ratio) in `js/state.js` used by both `js/battle.js` and City Map `出戰編隊`; scaled battle `maxHp` from trained `maxStamina` (`+0.7` chef / `+0.45` waiter per point above `100`); dynamically scaled live `ATK`/`DEF`/`SPD`/starting `SP` via `getStaffStaminaFactor()`; added per-action (`4–10`) and hit (`1–3`) stamina costs, `+15` team stamina recovery on `上菜補給`, live battle unit stamina bars + `疲勞`/`力竭` tags, post-battle stamina spent/remaining summaries, falsy-zero fix in `finishBattle()`, and immediate HUD/save sync on battle close/flee.
- [x] **Start Screen → Teahouse APNG Scene Transition (`js/transition.js`):** Generated and bundled `./assets/transitions/start-teahouse.png` (`1280×720`, transparent play-once APNG, `2.70s` via **文字画像APNGメーカー / くま。TRPG WEBツール観測所**), added `window.TeahouseTransition` overlay player with Blob-cache replay, dynamic HTML badge/subtitle (`繼續經營`/`新店開張` + tea house name & date), click/Escape/Space/Enter skip, floor & clock pause sync, fallback title on error, and credit attribution in Start Screen and Settings.
- [x] **Sudoku `1–9`, Minesweeper `10:00` Countdown & Global Auto-Pause:** Reverted 9×9 Sudoku in `js/farm.js` back to standard `1–9` digits; added a `10`-minute (`600s`) countdown starting on first click with timeout handling and `.urgent` warning in `js/minesweeper.js`; expanded `isFloorPaused()` in `js/floor.js` (exported as `isPaused`) and `data-pause-sim` + `PAUSE_MODAL_TYPES` in `js/main.js` to automatically pause dining hall simulation, patron patience, staff stamina, weekly clock, and market auto-ticks during **every minigame (including result screens)** and **every scene change** (`#start-screen`, `#city-map-view`, `#scene-transition`, CTB battle, and city location modals) with a live `⏸ 自動暫停` HUD speed badge that restores the player's previous `1x`/`2x` speed on return.
- [x] **Classical Chinese Rank Titles (`凡夫`–`絕代`):** Added `RANK_LABELS` & `formatRankLabel()` in `js/state.js` (`F: 凡夫`, `E: 庸人`, `D: 平實`, `C: 能手`, `B: 出眾`, `A: 超群`, `S: 名家`, `SS: 絕代`) and replaced all user-facing rank badges, tooltips, table cells, festival labels, notices, and logs across `index.html`, `style.css`, `js/roster.js`, `js/bank.js`, `js/battle.js`, `js/farm.js`, `js/festival.js`, `js/fishpool.js`, `js/minesweeper.js`, `js/pacman.js`, `js/tetris.js`, and `js/main.js` while keeping internal `'F'`–`'SS'` keys and save compatibility intact.
