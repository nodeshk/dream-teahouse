# 有間茶樓 (Dream Teahouse Manager) — Project Specification

## 1. Visual Style & Technical Stack
- **Stack:** Zero-dependency static HTML5 / Canvas / CSS / vanilla JS. No frameworks, npm packages, build steps, CDN scripts, or backend servers required.
- **File Structure (classic `defer` scripts, compatible with `file://` preview):**
  - `index.html` — Semantic shell, Starting Page overlay (`#start-screen`), Top Lacquer HUD Bar (including Inventory, Farmland, conditional Event, and Settings triggers), Canvas stage overlays (`#bubbles-layer`, `#order-slip-layer`, `#event-toast-layer`), City Map view, Split Bottom Dock, and generic modal shell.
  - `style.css` — Warm ancient Chinese inn styling, responsive layouts across desktop, tablet (`1180px` / `960px`), mobile (`640px`), and short landscape (`max-height: 540px`) viewports using `100dvh`, scrollable HUD action rail, fluid Canvas/minigame sizing, Starting Page, HUD badges, floating parchment order slips, Overview modal, Inventory modal (with full-capacity gold pill/meter), Farmland `6×6` & 9×9 Sudoku styles, `10×20` Tetris styles, Settings modal, ledger, newspaper, City Map, and CTB battle UI.
  - `js/roster.js` — `window.TeahouseRoster` full classical character compendium containing **all 108 《水滸傳》 heroes** (`天罡三十六星` + `地煞七十二星`) and **72 《紅樓夢》 characters** (**180 unique characters**) with explicit `gender` (`'M'`/`'F'`: `122 M` / `58 F` for future avatars), `外號`, star/group tags, starting stats, `statCaps`, bios, and bail/hiring fees.
  - `js/state.js` — `window.TeahouseState` constants, initial state, `F → SS` ranking/salary/limit/farm-slot helpers, multi-ingredient ranked dish helpers (`getDishIngredients`, `isDishRankReached`, `hasDishStock`, `getDishMinStock`, `consumeDishStock`), dish upgrade math, classical Chinese calendar formatters (`formatChineseMonth`, `formatChineseWeek`, `formatChineseDate`), curated newspaper stories, random events, and `localStorage` persistence (`dream_teahouse_save_v1`) with backwards-compatible migration plus save/reset helpers (`hasSaveGame`, `getSaveSummary`, `resetGame`).
  - `js/floor.js` — `window.TeahouseFloor` HiDPI 2D isometric courtyard Canvas dining hall, autonomous patron & waiter AI, strict multi-ingredient stock reservation, patience timers, Picky VIP patrons, pooled DOM speech bubbles, clickable floating order slips, and auto-pause during Starting Page, Sudoku, or Tetris.
  - `js/battle.js` — `window.TeahouseBattle` FF10-style turn-based CTB RPG battle system, role-enforced skills, SP/CTB delay mechanics, boss telegraphs, and post-battle EXP/4-stat/rank-up rewards.
  - `js/farm.js` — `window.TeahouseFarm` 36-square (`6×6`) restaurant farmland for `瓜菜` (`plant`), rank-gated `+6` clickable squares per promotion, hourly automatic crop growth (`+1 瓜菜/小時`), and 5-minute 9×9 Sudoku unlock minigame.
  - `js/tetris.js` — `window.TeahouseTetris` `10×20` Tetris spice-increase trial (`0.2s`/drop speed, survive `5` minutes to gain immediate `香料` stock and permanently add `+1 香料/小時` production via `state.spiceWorkshop`).
  - `js/minesweeper.js` — `window.TeahouseMinesweeper` `20×20` Minesweeper dish-unlock trial (first-click safety, BFS flood-fill, chording, right-click/toggle flagging, rank-scaled mine counts `36 → 68`).
  - `js/pacman.js` — `window.TeahousePacman` `15×15` Pac-Man newspaper advertisement minigame (`5` completions per restaurant rank, refreshed on promotion; awards rank-scaled score & copper on clear).
  - `js/casino.js` — `window.TeahouseCasino` City Casino (`金玉賭坊`) featuring Blackjack (`< 50 銅`), Mahjong (`< 50 銀`), and Texas Hold'em (`> 50 金`).
  - `js/bank.js` — `window.TeahouseBank` Bank modal (`京華錢莊`) accessible from both the Top Bar wealth pill (`#money-pill`) and the **City Map (`京華錢莊` card)**, providing account details, a 5-supplier stock market (`五行商號股市`), and rank-scaled bank loans (`2` loans per rank, amount ↑ / interest rate ↓).
  - `js/fishpool.js` — `window.TeahouseFishPool` Restaurant Fish Pool (`茶樓魚塘`) with `5` spots playable every rank, Fishing Master (`釣魚大師`) Canvas minigame, `5` fish types (`1–5` pts), and `+1 海鮮/小時` auto-growth on scoring `20` within `2` minutes.
  - `js/festival.js` — `window.TeahouseFestival` seasonal **`中秋節`** event at **`立秋`** inside **`怡紅院`**, the exclusive recruitment pool for **all 12 `SS`-potential characters** (`4` 《水滸傳》 Chefs via `5`-question `燈謎` → `+1 SS 廚師聘書`, `8` 《紅樓夢》 Waiters via `5`-question multiple-choice `對詩` → `+1 SS 跑堂聘書`).
  - `js/main.js` — Starting Page, HUD & dock rendering, management modals (including Restaurant Overview, dedicated Inventory, Farmland, and Settings modals), cap-aware stock ordering, inline staff renaming, smooth weekly simulation clock, Month-End Settlement ledger & `茶樓風雲報`, Class Upgrade modal, City Map overworld, and delegated event wiring.
- **Deployment:** Directly deployable to **GitHub Pages**, **Netlify**, or **Cloudflare Pages** (all relative `./` paths). Future custom PNG sprites and backgrounds should point to `./assets/`.
- **Aesthetic:** Warm, hand-drawn isometric ancient Chinese inn/teahouse (inspired by *夢幻西餐廳* & *仙劍客棧*):
  - Deep Lacquer Wood: `#3B2318` / `#5C3422` (deepest `#24130b`, light `#7A472E`)
  - Warm Parchment: `#F6EBD4` (deep `#EAD6B0`, borders `#C9A462`)
  - Antique Gold: `#D9A74A` (bright `#F0CA72`)
  - Lantern Crimson: `#B83227`
  - Jade Green: `#2E6F5E`
  - Courtyard Stone: `#C8BBA6`
- **HUD Layout:** Full-bleed Canvas dining hall with floating HTML/CSS overlays:
  - **Top Bar:** Clickable restaurant nameplate (default: `有間茶樓`) opening the **Restaurant Overview (`茶樓總覽`)** modal with inline name editing and recent event log, clickable **Class Badge & Score pill** (`F → SS`, glows gold when ready to promote), clickable **Date pill** (`#date-pill`, `data-modal="calendar"`) in classical Chinese solar-term style (`立春 第一週`; months `立春`–`小寒` with `元年`/`二年`… from Year 2 onward, weeks `第一週`–`第四週`, glowing lantern badge during `立秋` `中秋節`) opening the **Annual Solar-Term Calendar (`歲時年曆與城鎮節慶`)** modal showing all 12 months, weekly pips, and City Festival events (`CITY_FESTIVALS`, direct link to `怡紅院`) + live week progress bar, Cash (`財富`, clickable `#money-pill` opening `京華錢莊`), antique-gold icon buttons (`供應商`, `庫存` with pulsing crimson out-of-stock alert dot, `農田` with pulsing ready-harvest alert dot, `魚塘` with pulsing ready-harvest alert dot, `菜譜` dedicated menu management, `廚房` chefs & kitchen equipment only, `外堂` waiters & decorations only, conditional crimson `突發事件` button `#event-hud-btn` shown only when an event is active, `報紙`, `城鎮地圖`, `速度` `1x / 2x / 暫停`, `設定` for Manual Save / Return to Title / Restart), and `結算本週 ▶`.
  - **Starting Page (`#start-screen`):** Full-screen title overlay displaying existing save summary, `繼續經營`, optional new-game signboard name input, `開張營業` / `重新開張` with inline overwrite confirmation, and automatic floor/clock pause until entering the game.
  - **Bottom Dock:** Split between Dish Cards (stock badge / `缺料 0`, `Lv.X` badge, and newspaper trend arrow `▲` / `▼`) on the left and clickable Chibi Staff Portrait Cards (compact gold-shining `外號`, task icon orb, `Lv.X`, and `F → SS` rank badge; clicking opens that character's full Character Card modal) on the right.

## 2. Core Time Loop & Economy
- **Smooth Weekly Cycle:** Weeks 1–4 = 1 Month. Real-time simulation clock runs at `18s` per week at `1x`, `9s` at `2x`, and pauses at `暫停` (auto-pauses while the Starting Page `#start-screen`, any modal, or the City Map is open).
- **Classical Chinese Calendar Display:** Formatted consistently across the HUD, Overview, Newspaper (`茶樓風雲報`), Month-End Settlement, Events, Settings, Starting Page save summary, and logs via `formatChineseMonth`, `formatChineseWeek`, and `formatChineseDate` using the **12 solar terms** (`立春`, `驚蟄`, `清明`, `立夏`, `芒種`, `小暑`, `立秋`, `白露`, `寒露`, `立冬`, `大雪`, `小寒`, with `元年`/`二年`… and `第一週`–`第四週`).
- **Manual Week Advance (`結算本週 ▶`):** Scales simulated weekly demand by remaining week progress and current active table count (`0.65 + tables × 0.12`). Awards `0` score if zero dishes could be cooked due to missing ingredients. Guards against double-collecting while a weekly random event is awaiting resolution.
- **Month-End Settlement (after Week 4):**
  - Displays an itemized financial ledger:
    - **Monthly Revenue** (`monthlyRevenue`: live dining hall sales + weekly settlement + event/battle copper rewards, plus total dishes sold).
    - **Chef Salaries** & **Waiter Salaries** (scaled by each staff member's `F → SS` rank; Chefs carry a `+40` base premium).
    - **Rent** (scaled by restaurant class: `F: 500` → `SS: 7500`).
    - **Accrued Supplier Bills** (`pendingSupplierBill`, covering both Resource & Decoration supplier orders).
    - **Net Profit** and deficit warning if cash falls below `0`.
  - Resets `pendingSupplierBill`, `monthlyRevenue`, `monthlyDishesSold`, and `weekProgress`, and advances to next month, Week 1.
- **Month-End Newspaper (`茶樓風雲報`):**
  - Publishes curated headlines/sublines and preference multipliers across the **5 core ingredient categories** (`海鮮`, `豬肉`, `牛肉`, `瓜菜`, `香料`): 1 hot (`▲ +40%`), 1 warm (`▲ +15%`), 2 neutral (`持平`), and 1 cold (`▼ -20%`).
  - **Newspaper Advertisement (`頭版廣告`, `js/pacman.js`):** Allows **`5` successful ads per restaurant rank** (`NEWSPAPER_AD_PER_RANK = 5`, refreshed on promotion; failed runs do not consume uses) via a `15×15` **Pac-Man** minigame (`3` lives, `3` ghosts, power-lantern frightened mode, warp tunnel). Clearing all pellets awards rank-scaled Restaurant Score (`12 + rankIdx × 2`) and copper (`180 + rankIdx × 60`).

## 3. Unified Ranking System (`F → SS`), 3-Tier Currency & Capacity Scaling
- **3-Tier Currency System (`1,000 銅 = 1 銀`, `1,000 銀 = 1 金`):** Internally stored in canonical copper integer (`state.money`); displayed via `formatCurrency()` (`X金 Y銀 Z銅`).
  - **Rank-Tiered Upgrade Currencies:** Upgrades **below `C`** (`F`, `E`, `D`) use **Copper (`銅`)**; upgrades **from `C` to `A`** (below `S`) use **Silver (`銀`)**; upgrades at **`S`–`SS`** use **Gold (`金`)**. Applies to both Class Promotion and Dish Upgrades (`formatTierCost()`).
  - **Bank (`京華錢莊`, `js/bank.js`):** Accessible from both the Top Bar wealth pill (`#money-pill`, `data-modal="bank"`) and the City Map (`京華錢莊` card). Shows live cash breakdown (`金/銀/銅`), deposit balance & monthly interest, stock portfolio value & P&L, active debt & monthly interest, and Net Worth.
    - **5-Supplier Stock Market (`五行商號股市`):** Live trading (`買 1/10/100`, `賣 1/10/全賣`) across `浪裡魚行`, `張記肉舖`, `塞北牧場`, `青翠農莊`, and `天香商行` with SVG sparklines. **Directly linked to `茶樓風雲報` news**: hot/warm news strictly pushes supplier stocks **up** (`+8%–16%` / `+4%–9%` at month-end, `+3%–8%` / `+1.5%–4.5%` per tick), cold news strictly pushes stocks **down** (`-8%–16%` at month-end, `-3%–7%` per tick), and both modals cross-link via news banners and `商號股行快報`.
    - **Bank Deposits (`錢莊存款`):** Supports custom amount (`銅`/`銀`/`金`) and quick percentage (`25% / 50% / 100%`) deposit & withdrawal with no lock-up. Monthly interest rates (`BANK_DEPOSIT_RATES`: `F: 0.5%`, `E: 0.6%`, `D: 0.8%`, `C: 1%`, `B: 1.1%`, `A: 1.2%`, `S: 1.4%`, `SS: 1.5%`) are **strictly lower than loan interest rates across every rank** (`12% → 2%`, preventing arbitrage) and compound automatically into `state.bank.deposit` at Month-End settlement.
    - **Rank-Scaled Bank Loans (`錢莊借貸`):** Strictly **`2` loans per rank** (`BANK_LOANS_PER_RANK = 2`, refreshed on promotion). Loan amount strictly rises and monthly interest rate strictly falls from **`F` (`800 銅`, `12%`)** through **`SS` (`5 金`, `2%`)** (`E: 1銀500銅 / 10.5%`, `D: 3銀 / 9%`, `C: 10銀 / 7.5%`, `B: 30銀 / 6%`, `A: 100銀 / 4.5%`, `S: 1金500銀 / 3%`). Interest is billed at Month-End settlement; supports half or full repayment.
- Scale: `F -> E -> D -> C -> B -> A -> S -> SS`
- Used uniformly across **Restaurant Class**, **Suppliers**, and **Staff**.
- **Staff Rank Calculation & Character Cards (`STAFF_PROFILES`):** Automatically calculated from the clamped `0–100` average of their **4 stats** (each tier spans `12.5` points). Every named 《水滸傳》 chef (108) and 《紅樓夢》 waiter (72) — starting with 5 classic staff (`白勝` `B`, `王定六` `B` chefs; plus the 3 lowest-potential waiters `傻大姐` `C`, `墜兒` `C`, `焦大` `C`), while higher-potential characters (including `小紅` `S`, `秋紋` `A`, `麝月` `S`, `魯智深`, `武松`, `林黛玉`, `賈寶玉`, etc.) are recruited through `官牙十三行`, and all **12 `SS`-potential characters** are exclusive to `怡紅院` — has a dedicated **Character Card modal** (`openStaffCardModal`, opened from bottom dock portraits or the `人物卡` button in Kitchen/Waiters) displaying:
  - **Gold Shining `外號`** (`.staff-nickname-shine` animated metallic gold shimmer gradient, also displayed in the bottom dock, roster rows, Yamen bail list, and Peony Pavilion preview).
  - **Character Intro (`人物小傳`)**, source badge (`《水滸傳》`/`《紅樓夢》`), current rank → theoretical potential ceiling (`潛力上限`), and Prev/Next staff navigation.
  - **Leveling Status:** `Lv.X` (persisted across saves, incremented on each `100`-EXP level-up), visual EXP bar (`EXP X / 100`), monthly salary, and next-level readout.
  - **Staff Dismissal (`解僱`) & Release Back to Pool:** Every staff row (`廚房` / `外堂`) and Character Card includes an inline-confirmed `解僱` button (minimum `1` chef and `1` waiter kept on duty). Dismissing a staff member immediately releases them back into the `官牙十三行` recruitment pool (for `F–S` potential staff, including starters `白勝`, `王定六`, `傻大姐`, `墜兒`, `焦大`), or back to `怡紅院` for any of the **12 `SS`-potential characters** (`FESTIVAL_SS_CHEFS` / `FESTIVAL_SS_WAITERS`).
  - **Ability Limitations (`statCaps`):** Per-stat `0–100` talent ceilings visualized with hatched locked-ceiling zones, vertical cap boundary ticks, `val/cap` labels, and `已達天賦上限` pills; **mechanically enforced** in `js/battle.js` so stat gains and level-ups cannot exceed a character's `statCaps`. `profileKey` is preserved across inline renames.
- **Rank-Scaled Salaries (`RANK_SALARY`):** `F: 180`, `E: 220`, `D: 270`, `C: 340`, `B: 430`, `A: 550`, `S: 700`, `SS: 900` (`+40` for Chefs).
- **Restaurant Class Capacity (`CLASS_LIMITS`):** Every promotion expands active dining hall tables, maximum employable staff, and per-ingredient pantry capacity (`maxStock`) (existing over-cap saves are preserved without deleting staff or stock; only hiring or ordering above cap is blocked, and top-off orders bill strictly for the actual quantity added):

| Rank | Active Tables | Max Chefs | Max Waiters | Total Staff | Max Stock / Ing. | Farm Slots | Score Cap | Upgrade Cost | Monthly Rent |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **F** | 3 (`1桌`–`3桌`) | 2 | 3 | 5 | 20 (100 total) | 6 (Row 1) | 100 | 500 銅 | 500 銅 |
| **E** | 4 (`1桌`–`4桌`) | 3 | 4 | 7 | 30 (150 total) | 12 (Rows 1–2) | 180 | 750 銅 | 800 銅 |
| **D** | 5 (`1桌`–`5桌`) | 3 | 5 | 8 | 40 (200 total) | 18 (Rows 1–3) | 280 | 950 銅 | 1,200 銅 |
| **C** | 6 (`1桌`–`6桌`) | 4 | 5 | 9 | 55 (275 total) | 24 (Rows 1–4) | 400 | 5 銀 | 1,800 銅 |
| **B** | 7 (`1桌`–`7桌`) | 4 | 6 | 10 | 70 (350 total) | 30 (Rows 1–5) | 550 | 18 銀 | 2,600 銅 |
| **A** | 8 (`1桌`–`8桌`) | 5 | 6 | 11 | 90 (450 total) | 36 (All) | 720 | 50 銀 | 3,800 銅 |
| **S** | 9 (`1桌`–`9桌`) | 5 | 7 | 12 | 115 (575 total) | 36 (All) | 920 | 2 金 | 5,200 銅 |
| **SS** | 10 (`1桌`–`10桌`) | 6 | 8 | 14 | 150 (750 total) | 36 (All) | 9,999 | — | 7,500 銅 |

- **Class Upgrade Modal:** Score rises from satisfied guests, events, decorations, and victories, and drops on event failures, battle defeats, and disappointed storm-outs. Reaching the current cap lights up `#class-pill` and opens the dedicated Class Upgrade modal (auto-prompted once per tier, reopenable anytime via `#class-pill`).

## 4. The 3 Core Management Pillars
1. **Suppliers (Resource & Decoration):**
   - Strictly **5 core ingredients**: **海鮮 (Seafood / `fish`), 豬肉 (Pork / `pig`), 牛肉 (Beef / `cow`), 瓜菜 (Produce / `plant`), 香料 (Spice / `spice`)**.
   - Live 5-column stock & trend summary strip showing `qty/maxStock` against the current rank's per-ingredient pantry capacity.
   - **Resource Suppliers** start locked and are unlocked permanently by solving quests/battles on the **City Map**. Unlocked suppliers offer cap-aware `+qty` and `+2×qty` orders (second button hidden when remaining room `<= s.qty`, disabled `庫房已滿` state when full, and top-off orders bill strictly `actualQty * unitCost`).
   - **Dedicated Inventory Modal (`庫存`):** Quick-access `食材庫存總覽` modal showing total stock vs. total capacity, per-ingredient `maxStock` limit, empty/low/full/ok status pills (`缺料停炊` / `庫存偏低` / `庫房已滿` / `庫存充裕`), `maxStock`-scaled progress meters, linked dishes, and cap-aware reorder buttons.
   - **Decoration Suppliers (unlocked every 2 restaurant ranks — `F → D → B → S`):** `蘇州花燈坊` (`F` / `大紅宮燈`), `江南屏風社` (`D` / `山水屏風`), `姑蘇雅樂齋` (`B` / `古箏雅座`), `景德鎮茶器坊` (`S` / `青花名瓷茶具`) provide passive ambience and Restaurant Score bonuses (rendered visibly on the dining hall Canvas when owned). Legacy saves keep already-bought decorations while enforcing unlock rank on new orders.
   - All resource and decoration orders accrue into `pendingSupplierBill` and settle at month-end.
2. **Kitchen (`廚房`), Menu (`菜譜`) & Chefs:**
   - **`廚房` tab (`openModal('kitchen')`)** displays **Kitchen Station Roles & Seats (`後廚崗位與席位編排`), Chef status, & Kitchen Equipment status**:
     - **4 Kitchen Roles (`KITCHEN_ROLES`):** `炒鍋` (`wok`, `skill`/`spd`), `執碼` (`prep`, `spd`/`skill`), `打荷` (`sauce`, `knowledge`/`skill`), and `傳菜口` (`pass`, `teamwork`/`spd`, directly accelerates waiter pickup & delivery speed).
     - **Rank-Scaled Seats (`KITCHEN_ROLE_SEATS`):** Total station seats scale cleanly from **`F` (5 seats: `2/1/1/1`)** through **`SS` (13 seats: `4/3/3/3`)**, always providing sufficient slots for every chef (`maxChefs: 2 → 6`).
     - **Per-Dish Required Roles (`requiredRoles`):** Starter `F`-rank dishes require fewer roles (`清炒時蔬`: `['wok']`, `麻婆豆腐`: `['wok', 'prep']`, 100% covered by starting chefs `白勝` & `王定六`), scaling up to 3–4 roles on `C–SS` dishes (`水煮魚` / `十三香小龍蝦`: all 4 roles). Missing required roles cause measurable cooking/delivery slowdowns, while filled/multi-chef roles boost live speed on `js/floor.js` and appear on the floating Order Slip & Menu modal.
     - **Kitchen Equipment:** `磚砌猛火灶`, `玄鐵大炒鍋`, `精鋼片菜刀`, `冰窖保鮮櫃`, each **`Lv.1 → Lv.10`** with **`2` total upgrades allowed per restaurant rank**, refreshed on promotion; live cook-speed reduction `-4%`/`-3%` & dish quality income multipliers `+3%`/`+2%` per level applied on `js/floor.js`.
   - **Outer Hall (`外堂`) & Waiter Station Roles (`WAITER_ROLES`):**
     - **4 Waiter Service Roles:** `迎賓知客` (`greet`, `teamwork`/`management`), `跑堂端菜` (`serve`, `spd`/`skill`), `茶藝奉茶` (`tea`, `skill`/`teamwork`), and `帳房收銀` (`cashier`, `management`/`spd`).
     - **Rank-Scaled Seats (`WAITER_ROLE_SEATS`):** Scales cleanly from **`F` (5 seats: `1/2/1/1`)** through **`SS` (13 seats: `3/4/3/3`)**, always providing sufficient slots for every waiter (`maxWaiters: 3 → 8`).
     - **Live Service Speed Effects (`getWaiterServiceStats()`):** Drives `orderSpeedMult`, `serveSpeedMult` (stacking with `傳菜口` pass speed on dish pickup/delivery), `billSpeedMult` (also scaling auto-checkout delay), `patienceMult` (patron patience ceiling), and role-aware task prioritization in `js/floor.js` with fallback coverage so waiters never stall.
   - **`菜譜` tab (`openModal('menu')`, also clickable from the bottom dock `招牌菜譜` label)** manages the **10 classic Chinese dishes ranked `F → SS` by culinary complication & ingredient involvement** (starting with **only 2 `F`-rank dishes unlocked**: `清炒時蔬`, `麻婆豆腐`):
     - `F` (Unlocked at start): `清炒時蔬` (`plant`), `麻婆豆腐` (`plant`, `spice`)
     - `E`: `糖醋排骨` (`pig`, `spice`)
     - `D`: `東坡肉` (`pig`, `plant`, `spice`)
     - `C`: `椒麻口水雞` (`spice`, `plant`), `紅燒牛肉麵` (`cow`, `plant`, `spice`)
     - `B`: `蔥爆牛肉` (`cow`, `plant`, `spice`)
     - `A`: `西湖醋魚` (`fish`, `plant`, `spice`)
     - `S`: `水煮魚` (`fish`, `plant`, `spice`, `pig`)
     - `SS`: `十三香小龍蝦` (`fish`, `spice`, `plant`, `pig`, `cow`)
   - **Multi-Ingredient Stock & Dish Unlock Trial (`js/minesweeper.js`):** Cooking requires `> 0` stock of **every** ingredient in a dish and deducts `1` from each ingredient. Once the restaurant reaches a locked dish's rank, players can click `挑戰 20×20 踩地雷解鎖` to clear a **`20×20` Minesweeper board** (rank-scaled mines `36 → 68`, first-click safe, BFS flood-fill, chording, right-click/toggle flag mode) to permanently unlock and enable the dish.
   - **Spice Workshop (`香料增香`, `js/tetris.js`):** Accessible strictly from the `香料` supplier row in **Suppliers** via `俄羅斯方塊增香` (alongside hourly capacity readout and `領取待收香料` button). Limited to **`2` completions per restaurant rank** (`SPICE_TETRIS_PER_RANK = 2`, refreshed on promotion; failed attempts do not consume uses). Surviving **`5` minutes (`05:00`)** on the **`10×20` Tetris board (`0.2s`/drop)** grants immediate `香料` (`+10` base + line-clear bonus, overflow held safely as pending harvest) and permanently increases hourly `香料` production by **`+1 份/小時`**.
   - Dishes can be upgraded (`Lv.1 → Lv.10`) to increase selling price; unlocked cards display live cookable min stock and `缺料無法製作` when any ingredient is empty.
   - **Chef Roster:** Named after classic **《水滸傳》** characters (`魯智深`, `武松`, `宋江`, `林沖`, `燕青`, `孫二娘`, etc.) with **true inline renaming** (`Enter` saves, `Escape` cancels only the edit), `0–100` stat bars, `EXP X/100`, rank-scaled salary, and class cap enforcement (`X/maxChefs`). Because all Water Margin heroes are outlaws, new chefs **must be hired via `僱傭罪囚` at `開封衙門` on the City Map** (paying bail to the magistrate).
   - **Chef 4 Stats:** `spd`, `skill`, `knowledge`, `teamwork`.
3. **Restaurant Farmland (`農田`) & 9×9 Sudoku (`js/farm.js`):**
   - **36-square (`6×6`) farmland** dedicated to growing `瓜菜` (`plant`), unlocked **+6 squares (1 row) per rank upgrade** (`F: 6`, `E: 12`, `D: 18`, `C: 24`, `B: 30`, `A/S/SS: 36`).
   - Clicking an available square launches a **9×9 Sudoku minigame** using **formal Chinese numerals (`壹`–`玖`, `零` for 0)** with a **5-minute (`05:00`) countdown** (full keyboard `1–9` mapped to `壹–玖` & click/numpad support; auto-pauses dining hall floor). Solving in time permanently unlocks that square to automatically grow **`+1 瓜菜` every real-time hour**, delivered into pantry stock up to `maxStock` (excess waits safely on the plot for `一鍵收成`).
4. **Restaurant Fish Pool (`魚塘`) & Fishing Master (`js/fishpool.js`):**
   - Accessible from the Top Bar **`魚塘`** button (`data-modal="fishpool"`). Features **5 fishing spots** (`淺灣石灘`, `蘆葦水榭`, `荷花深潭`, `碧波漁台`, `龍門金淵`), **refreshed every restaurant rank**.
   - **Fishing Master Minigame:** Swinging pendulum hook Canvas game featuring **5 fish types worth 1–5 points** (`小銀魚 1分`, `花斑鯽 2分`, `青尾鱸 3分`, `赤鱗鯛 4分`, `金龍鯉 5分`). Scoring **`20` points within `2` minutes (`02:00`)** permanently adds **`+1 海鮮 (`fish`) per real-time hour`** (`maxStock`-safe auto-delivery with `一鍵收成`).
5. **Outer Hall (`外堂`), Waiters & Decoration Status:**
   - **`外堂` tab (`openModal('waiters')`, renamed from `跑堂`)** displays **only Waiter status & Decoration status** (all 4 `state.decorations` with ambience/score bonuses, unlock rank pills, and cap-free order buttons returning directly to `外堂`). Recent event log moved to **`茶樓總覽`**, and sudden events are handled exclusively through `#event-hud-btn` and `#event-toast-layer`.
   - **Waiter Roster:** Named after classic **《紅樓夢》** characters (`林黛玉`, `賈寶玉`, `王熙鳳`, `薛寶釵`, `晴雯`, `襲人`, etc.) with **true inline renaming**, `0–100` stat bars, `EXP X/100`, rank-scaled salary, and class cap enforcement (`X/maxWaiters`).
   - **Waiter 4 Stats:** `spd`, `skill`, `management`, `teamwork`.
   - **7 Random Restaurant Events** (`食神密探突訪`, `醉漢大鬧茶樓`, `官府衛生稽查`, `商幫包場設宴`, `名士題詩雅集`, `灶台突發火勢`, `行商推銷陳年珍茗`) featuring 6 staff stat checks (`chef_skill`, `chef_know`, `chef_team`, `waiter_mgmt`, `waiter_spd`, `waiter_team`), paid solutions, and safe options.
   - Displays live best candidate vs. target preview, a floating stage toast banner (`立即處理`) and conditional Top Bar `#event-hud-btn` (`突發事件`) shown only while an event is active, event log, and direct **Restaurant Score deduction** on failure.

## 5. Isometric Dining Hall, Strict Stock & Customer Patience
- **HiDPI Canvas Scene:** Upper lacquer wall with warm lattice windows and live signboard, diamond isometric stone courtyard (`#C8BBA6`), wooden mezzanine rails, right-side wooden staircase (`雅座樓梯`), 6 swaying glowing red lanterns (8 when `大紅宮燈` is owned), steaming brick-hearth kitchen stove (`後廚灶台`) with up to 6 chefs, and **3–10 Y-sorted round tables** (`1桌`–`10桌`) with stools.
- **Strict Ingredient Enforcement (No Dishes Without Resources):**
  - No unlimited fallback dish: patrons can only order enabled dishes whose ingredient stock is `> 0`.
  - Stock is **reserved/deducted (`-1`) immediately when cooking begins** to prevent overselling across concurrent tables.
  - If all enabled dishes lack stock, tables enter `no_stock` (`缺料停炊`, crimson `缺` badge), the stove fire dims, steam stops, chefs stand idle, the kitchen displays a `缺料停炊` banner, and the order slip links straight to Suppliers (`前往採購食材`). Restocking mid-wait automatically resumes ordering.
- **Customer Patience, Angry Storm-Outs & Picky VIPs:**
  - **Normal Patrons** (8 archetypes): `19.0–22.5s` patience, `×1.0` pay, `+1` score reward, `-3` timeout penalty, `-2` out-of-stock penalty.
  - **Picky VIP Patrons (`貴`)** (`美食評論家`, `京城挑嘴貴公子`, `御廚世家千金`, gold crown/hairpin, spawn chance `22%` at `F` up to `39.5%` at `SS`): **`11.5–13.5s` patience**, **`×1.6` pay + `+15文` VIP tip**, `+2` score reward, `-6` timeout penalty, `-4` out-of-stock penalty.
  - Patience ticks while waiting (`seated_waiting_order`, `waiting_food`, `no_stock`) with warning bubbles (`≤48%`), angry bubbles & shaking crimson `怒` table badge (`≤24%`), and direct Restaurant Score loss on storm-out. Patience stops draining while `eating` or `paying`.
  - Waiters automatically **prioritize the lowest-patience tables first**. Clicking a table opens a clamped floating parchment **Order Slip** supporting `招呼入座`, `催促點菜`, `催促上菜` (grants a one-time `+2.5s` patience calm boost while cooking), `立即結帳`, and `前往採購食材`.
  - Plated dish colors distinguish meat/fish (`#B83227`), vegetables (`#2E6F5E`), and spices (`#ea580c`).

## 6. City Map & FF10-Style CTB RPG Battle
- **City Map (`城鎮地圖`):** Illustrated parchment overworld toggled from the top HUD bar (`返回茶樓` / `城鎮地圖`) with SVG river/trade roads/compass rose, summary bar (unlock progress & expedition team), live stock (`庫存：qty / maxStock 份`) & trend badges, quest narratives, and cap-aware quick-restock buttons on unlocked districts (disabled `庫房已滿` when full; top-offs bill exact added quantity) across **5 districts**:
  1. `南灣碼頭` → **海鮮 (`fish`)** / `浪裡魚行` (`D`) — Quest: `碼頭漁霸之亂` — Boss: `漁霸黑龍`
  2. `青石市集` → **豬肉 (`pig`)** / `張記肉舖` (`E`) — Quest: `市集惡霸收租` — Boss: `市集惡霸`
  3. `邊關牛市` → **牛肉 (`cow`)** / `塞北牧場` (`C`) — Quest: `狂暴牛王闖關` — Boss: `草原牛王`
  4. `百草菜園` → **瓜菜 (`plant`)** / `青翠農莊` (`E`) — Quest: `山野毒菇作祟` — Boss: `山野毒菇怪`
  5. `西域香市` → **香料 (`spice`)** / `天香商行` (`D`) — Quest: `香道商隊遇劫` — Boss: `大漠盜賊頭目`
  6. `金玉賭坊` (**City Casino**, `js/casino.js`) — Three-tier wagering hall: **廿一點 Blackjack (`< 50 銅`, 1–49 銅)**, **麻將 Mahjong (`< 50 銀`, 1–49 銀, 136-tile with pung/tsumo/ron/tenpai hints)**, and **德州撲克 Texas Hold'em (`> 50 金`, ≥ 51 金, full 5-card community showdown)**.
  7. `京華錢莊` (**City Bank**, `js/bank.js`) — Also accessible via the Top Bar wealth pill (`#money-pill`); shows live deposit balance, portfolio value, outstanding debt, deposit/loan monthly interest rates, and remaining loan quota, with direct buttons to **`五行商號股市`**, **`錢莊存款`**, and **`錢莊借貸`**.
  8. `廣南東道九龍司衙門` (**City Hall / Yamen** in **`九龍城`**) — Dedicated to **`懸賞通緝榜` (Per-Boss 100% Wanted List & Rank-Matched Bounties)**: every City Map battle victory adds **`+20%`** to that **specific boss's** progress bar (`5` wins = `100%`). Each of the **5 boss bounties** requires **both `100%` of that boss AND meeting the required restaurant rank** (`市集惡霸` `F`, `山野毒菇怪` `D`, `草原牛王` `C`, `漁霸黑龍` `B`, `大漠盜賊頭目` `S`). Claiming awards **rank-scaled cash** (`WANTED_RANK_BASE_AWARD`: `F: 600銅 → SS: 4金`) plus **permanent decoration upgrades** (`鎏金大紅宮燈`, `描金山水屏風`, `御賜金龍匾額` signboard plaque trophy, `紫檀鳳首古箏`, `御窯描金青花瓷`) with bonus ambience, Restaurant Score, gilded floor rendering, and `★ 衙門永久升級` badges in `外堂` & `供應商`.
  9. `官牙十三行` (**Official Staff Brokerage**) — Three-tab hiring & compendium hall backed by `js/roster.js` (**108 《水滸傳》 + 72 《紅樓夢》 = 180 characters**), rotating **3 random `F–S` potential candidates per month** per hiring tab (`GUILD_MONTHLY_CANDIDATES = 3`, persisted in `state.guildOffer`, refreshed at Month-End, and scrubbed of any legacy `SS` names):
     - **`延攬官奴` (`RED_CHAMBER_RECRUITS`):** Exclusive hiring channel for the **64** non-`SS` `《紅樓夢》` waiters (all **8 `SS`-potential** characters excluded to `怡紅院`), displaying current rank, gold-shining `外號`, `潛力` ceiling, starting stats, salary, and hiring fee.
     - **`僱傭罪囚` (`WATER_MARGIN_INMATES`):** Exclusive hiring channel (moved from `開封衙門`) for the **104** non-`SS` `《水滸傳》` outlaw chefs (all **4 `SS`-potential** characters excluded to `怡紅院`), listing titles, `潛力` ceiling, crime records, 4 stats, estimated monthly salary, and bail fees.
     - **`名冊圖鑑`:** Read-only compendium listing all **108 《水滸傳》** heroes and all **72 《紅樓夢》** characters with `#order`, current/potential ranks, gold-shining `外號`, starting/cap stats, fees, bios, and live ownership status (`怡紅院 SS 限定` for all 12 `SS` characters).
  10. `怡紅院` (**Exclusive `SS` Pool & Mid-Autumn Festival / `中秋節`**, `js/festival.js`) — Exclusive recruitment hall for **all 12 `SS`-potential characters** (`statCaps` avg `>= 87.5`: **4 《水滸傳》 Chefs** `盧俊義`/`關勝`/`公孫勝`/`燕青` and **8 《紅樓夢》 Waiters** `賈元春`/`平兒`/`薛寶釵`/`北靜王`/`賈母`/`王熙鳳`/`探春`/`鴛鴦`). Opens every **`立秋`** (`(month - 1) % 12 === 6`) with two repeatable 5-question multiple-choice games: **`燈謎`** (5/5 grants `+1 SS 廚師聘書` `riddleTickets`) and **`對詩`** (5/5 grants `+1 SS 跑堂聘書` `poetryTickets`). Tickets persist permanently and can be spent to hire any unhired `SS` character from the `怡紅院` roster using their roster bail/fee.
- **FF10-Style Turn-Based CTB Battle (`js/battle.js`):**
  - Right-side **CTB Turn Order Bar** dynamically displays the next 8 turns sorted by each alive unit's `spd`-based ticks, with role-colored borders.
  - **Chefs = Defenders (護衛 / 坦克, up to 2):** High HP/DEF; `護衛` (taunt + 60% damage reduction + +15 SP + +10 HP), `鐵鍋震擊` (20 SP, damages & delays boss CTB by +24), `鐵鏟重擊` (basic attack + +20 SP).
  - **Waiters = Attackers (先鋒 / 輸出, up to 2):** High SPD/ATK; `迅捷攻擊` (fast CTB recovery, crit chance, +25 SP), `跑堂絕技` (30 SP defense-ignoring combo), `上菜補給` (shared 3-use team heal + SP).
  - Includes a safe `撤退` button and **boss charge telegraphs** every 3rd turn (`⚠ 蓄力重擊中`).
  - **Post-Battle Rewards:** Unlocks the district's Resource Supplier on first victory, awards copper (added to `monthlyRevenue`), Restaurant Score, **EXP** (`100` EXP level-up gives `+2` all stats), **permanent role-weighted 4-stat upgrades** (`+1` all on first clear), and automatic **`F → SS` rank & salary recalculation**. Defeat deducts `-10` score, grants `+15` consolation EXP, and offers `再戰一場` / `返回城鎮地圖`.
