param(
  [switch]$Force
)

$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$rosterPath = Join-Path $root 'js\roster.js'
$queuePath = Join-Path $PSScriptRoot 'art_queue.json'

if (-not (Test-Path $rosterPath)) {
  throw "Roster file not found: $rosterPath"
}

$existingDone = @{}
if (-not $Force -and (Test-Path $queuePath)) {
  try {
    $oldQueue = Get-Content -Path $queuePath -Raw -Encoding UTF8 | ConvertFrom-Json
    foreach ($t in $oldQueue.tasks) {
      if ($t.status -eq 'done') {
        $existingDone[$t.id] = $t
      }
    }
  } catch {
    Write-Warning "Could not read existing art_queue.json; rebuilding from scratch."
  }
}

$rosterText = Get-Content -Path $rosterPath -Raw -Encoding UTF8
$wmMarker = 'const WATER_MARGIN_ROWS = ['
$rcMarker = 'const RED_CHAMBER_ROWS = ['
$wmStart = $rosterText.IndexOf($wmMarker)
$rcStart = $rosterText.IndexOf($rcMarker)
if ($wmStart -lt 0 -or $rcStart -lt 0 -or $rcStart -le $wmStart) {
  throw "Could not locate WATER_MARGIN_ROWS / RED_CHAMBER_ROWS in js/roster.js"
}

$wmSection = $rosterText.Substring($wmStart, $rcStart - $wmStart)
$rcSection = $rosterText.Substring($rcStart)

$rowPattern = "\[\s*'([^']+)'\s*,\s*'([^']+)'\s*,\s*'([^']+)'\s*,\s*'([^']+)'\s*,\s*(\d+)\s*,\s*\[\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\]\s*,\s*\[\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\]\s*,\s*'([^']+)'\s*,\s*'([MF])'\s*\]"

function Parse-RosterRows([string]$section, [string]$role, [string]$prefix) {
  $matches = [regex]::Matches($section, $rowPattern)
  $list = @()
  $idx = 0
  foreach ($m in $matches) {
    $idx++
    $c1 = [int]$m.Groups[10].Value
    $c2 = [int]$m.Groups[11].Value
    $c3 = [int]$m.Groups[12].Value
    $c4 = [int]$m.Groups[13].Value
    $capAvg = ($c1 + $c2 + $c3 + $c4) / 4.0
    $list += [pscustomobject]@{
      index = $idx
      code = ("{0}_{1:D3}" -f $prefix, $idx)
      name = $m.Groups[1].Value
      nickname = $m.Groups[2].Value
      group = $m.Groups[3].Value
      trait = $m.Groups[4].Value
      fee = [int]$m.Groups[5].Value
      capAvg = [math]::Round($capAvg, 2)
      intro = $m.Groups[14].Value
      gender = $m.Groups[15].Value
      role = $role
    }
  }
  return $list
}

$waterMargin = @(Parse-RosterRows $wmSection 'chef' 'wm')
$redChamber = @(Parse-RosterRows $rcSection 'waiter' 'rc')

if ($waterMargin.Count -ne 108) {
  throw "Expected 108 Water Margin characters, parsed $($waterMargin.Count)"
}
if ($redChamber.Count -ne 72) {
  throw "Expected 72 Red Chamber characters, parsed $($redChamber.Count)"
}

$starterNames = @('白勝', '王定六', '傻大姐', '墜兒', '焦大')
$ssNames = @('盧俊義', '關勝', '公孫勝', '燕青', '賈元春', '平兒', '薛寶釵', '北靜王', '賈母', '王熙鳳', '探春', '鴛鴦')

$styleIcon = 'classic Chinese inn RPG game icon, warm hand-painted Song-Ming dynasty illustration style, crisp dark brown ink lineart, rich gouache and watercolor shading, antique gold and lacquer accents, centered single subject on clean solid neutral parchment background for clean cutout, strictly no text, no calligraphy, no Chinese characters, no logo, no watermark, no frame, blank wooden surfaces where present'
$stylePortrait = 'adorable cute 2-head-tall Q-version chibi anime RPG character bust portrait, big expressive sparkling glossy eyes, soft rosy cheeks, cute small nose and mouth, delicate hand-painted dark brown ink linework and soft cel-shaded watercolor gouache coloring, charming Song-Ming dynasty historical clothing, solo single chibi character head and shoulders centered, painted directly against a plain solid flat muted sage-umber studio wall background (#5d625a), natural seamless edge where dark hair and clothes meet the flat dark studio wall directly, warm soft portrait lighting'
$styleBoss = 'classic Chinese inn RPG enemy boss full upper-body portrait, warm hand-painted Song-Ming dynasty illustration style, dramatic crisp ink lineart, rich gouache shading, imposing martial aura, centered on clean solid dark neutral background for clean cutout, strictly no text, no calligraphy, no Chinese characters, no logo, no watermark'
$styleScene = 'classic Chinese inn RPG wide environmental illustration, warm hand-painted Song-Ming dynasty aesthetic, rich ink linework and lush gouache coloring, glowing red lanterns, warm timber eaves, cinematic depth, blank wooden signboards without writing, strictly no text, no calligraphy, no Chinese characters, no UI, no logo, no watermark'

$tasks = New-Object System.Collections.Generic.List[object]

function Add-Task {
  param(
    [string]$Id,
    [string]$Server,
    [int]$Block,
    [string]$Category,
    [string]$Title,
    [string]$OutputPath,
    [int]$Width,
    [int]$Height,
    [bool]$Transparent,
    [string]$Pipeline,
    [bool]$RequiresGguf,
    [string]$Prompt,
    [int]$Seed
  )
  $status = 'pending'
  $genAt = $null
  $srvUsed = $null
  $legacyId = if ($Id -like 'decoration_*') { 'decor_' + $Id.Substring(11) } else { $null }
  if ($existingDone.ContainsKey($Id)) {
    $old = $existingDone[$Id]
    $status = 'done'
    $genAt = $old.generatedAt
    $srvUsed = $old.serverUsed
  } elseif ($legacyId -and $existingDone.ContainsKey($legacyId)) {
    $old = $existingDone[$legacyId]
    $status = 'done'
    $genAt = $old.generatedAt
    $srvUsed = $old.serverUsed
  }
  $approvedMap = @{
    'dish' = 1
    'decoration' = 2
    'scene' = 3
    'texture' = 3
    'map_card' = 4
    'equipment' = 5
    'furniture' = 6
    'kitchen_area' = 7
    'interior_design' = 8
    'avatar_pilot' = 9
    'customer_movement' = 10
    'chef_movement' = 10
    'waiter_movement' = 10
    'ingredient' = 11
    'boss' = 11
    'fish' = 11
    'event' = 11
    'patron' = 12
    'role' = 12
    'rank' = 12
    'ui' = 12
    'currency' = 13
    'facility_scene' = 13
    'season_festival' = 14
    'system_ui' = 14
    'casino_ui' = 14
    'battle_skills' = 14
    'avatar_red_chamber' = 15
    'avatar_water_margin_1' = 16
    'avatar_water_margin_2' = 17
    'sprite_sheet' = 18
  }
  $isApproved = $approvedMap.ContainsKey($Category)
  $effBlock = if ($isApproved) { $approvedMap[$Category] } else { 18 }
  $tasks.Add([ordered]@{
    id = $Id
    server = $Server
    block = $effBlock
    approved = $isApproved
    category = $Category
    title = $Title
    outputPath = $OutputPath
    width = $Width
    height = $Height
    transparent = $Transparent
    pipeline = $Pipeline
    requiresGguf = $RequiresGguf
    prompt = $Prompt
    seed = $Seed
    status = $status
    generatedAt = $genAt
    serverUsed = $srvUsed
    note = ''
  })
}

# ── LIGHT DUTY (127.0.0.1:8188 · 512x512 · 68 tasks) ──
$seedCounter = 1000

# Light Block 1 (19): 5 ingredients + 10 dishes + 4 kitchen equipment
$ingredients = @(
  @{ id = 'fish'; name = '海鮮'; desc = 'fresh gleaming silver river fish and plump shrimp on crushed ice wrapped in bamboo leaves' },
  @{ id = 'pig'; name = '豬肉'; desc = 'marbled fresh pork belly cut tied with hemp twine on a small wooden butcher tag' },
  @{ id = 'cow'; name = '牛肉'; desc = 'prime deep-red tender beef loin steaks garnished with a sprig of scallion' },
  @{ id = 'plant'; name = '瓜菜'; desc = 'crisp bok choy, emerald cucumbers, mushrooms and leafy seasonal vegetables in a bamboo basket' },
  @{ id = 'spice'; name = '香料'; desc = 'star anise, Sichuan peppercorns, dried red chilies, cinnamon bark and saffron in a brass mortar' }
)
foreach ($ing in $ingredients) {
  $seedCounter += 17
  Add-Task -Id ("ing_{0}" -f $ing.id) -Server 'remote' -Block 1 -Category 'ingredient' -Title ("食材·{0}" -f $ing.name) `
    -OutputPath ("assets/icons/ingredients/{0}.png" -f $ing.id) -Width 512 -Height 512 -Transparent $true `
    -Pipeline 'z_image_turbo' -RequiresGguf $false `
    -Prompt ("{0}, {1}" -f $ing.desc, $styleIcon) -Seed $seedCounter
}

$dishes = @(
  @{ id = 'd8'; name = '清炒時蔬'; rank = 'F'; desc = 'glossy stir-fried emerald greens with minced garlic in a celadon ceramic plate' },
  @{ id = 'd7'; name = '麻婆豆腐'; rank = 'F'; desc = 'steaming mapo tofu shimmering with crimson chili oil, minced pork and green scallions in a dark clay dish' },
  @{ id = 'd4'; name = '糖醋排骨'; rank = 'E'; desc = 'glazed amber sweet-and-sour pork ribs sprinkled with toasted sesame seeds on an ivory porcelain plate' },
  @{ id = 'd3'; name = '東坡肉'; rank = 'D'; desc = 'mahogany braised Dongpo pork belly glistening with rich soy glaze tied neatly in a blue-and-white bowl' },
  @{ id = 'd9'; name = '椒麻口水雞'; rank = 'C'; desc = 'poached sliced chicken bathed in aromatic red chili oil, crushed peanuts and Sichuan peppercorn sauce' },
  @{ id = 'd5'; name = '紅燒牛肉麵'; rank = 'C'; desc = 'steaming bowl of braised beef noodle soup with tender beef chunks, bok choy and golden broth with chopsticks' },
  @{ id = 'd6'; name = '蔥爆牛肉'; rank = 'B'; desc = 'sizzling wok-seared beef strips tossed with charred scallions and glossy brown sauce on an ornate dish' },
  @{ id = 'd1'; name = '西湖醋魚'; rank = 'A'; desc = 'whole poached West Lake carp glazed in dark tangy vinegar sauce with julienned ginger on a gilded platter' },
  @{ id = 'd2'; name = '水煮魚'; rank = 'S'; desc = 'fiery boiled fish slices bubbling in bright red chili broth filled with dried chilies and peppercorns in a grand bowl' },
  @{ id = 'd10'; name = '十三香小龍蝦'; rank = 'SS'; desc = 'grand royal platter of glossy crimson thirteen-spice crayfish with aromatic herbs and subtle golden steam aura' }
)
foreach ($d in $dishes) {
  $seedCounter += 19
  Add-Task -Id ("dish_{0}" -f $d.id) -Server 'remote' -Block 1 -Category 'dish' -Title ("菜品({0})·{1}" -f $d.rank, $d.name) `
    -OutputPath ("assets/icons/dishes/{0}.png" -f $d.id) -Width 512 -Height 512 -Transparent $true `
    -Pipeline 'z_image_turbo' -RequiresGguf $false `
    -Prompt ("appetizing Chinese cuisine dish, {0}, soft appetizing steam curls, {1}" -f $d.desc, $styleIcon) -Seed $seedCounter
}

$equipment = @(
  @{ id = 'stove'; name = '磚砌猛火灶'; desc = 'traditional Chinese brick masonry double hearth stove glowing with roaring warm fire and clay chimney' },
  @{ id = 'wok'; name = '玄鐵大炒鍋'; desc = 'heavy forged black-iron round-bottom Chinese wok with wooden handle and faint golden sheen' },
  @{ id = 'knife'; name = '精鋼片菜刀'; desc = 'master-crafted rectangular Chinese cleaver knife with gleaming steel blade and lacquered rosewood handle' },
  @{ id = 'icebox'; name = '冰窖保鮮櫃'; desc = 'antique carved wooden ice-chest cabinet lined with brass corners and cool misty frost wisps' }
)
foreach ($eq in $equipment) {
  $seedCounter += 23
  Add-Task -Id ("eq_{0}" -f $eq.id) -Server 'remote' -Block 1 -Category 'equipment' -Title ("設備·{0}" -f $eq.name) `
    -OutputPath ("assets/icons/equipment/{0}.png" -f $eq.id) -Width 512 -Height 512 -Transparent $true `
    -Pipeline 'z_image_turbo' -RequiresGguf $false `
    -Prompt ("{0}, {1}" -f $eq.desc, $styleIcon) -Seed $seedCounter
}

# Light Block 2 (21): 9 decorations + 5 fish + 7 random event medallions
$decors = @(
  @{ id = 'lantern'; name = '大紅宮燈'; desc = 'traditional crimson silk Chinese palace lantern with wooden ribs and red tassel glowing warmly' },
  @{ id = 'lantern_gilded'; name = '鎏金大紅宮燈'; desc = 'luxurious imperial crimson palace lantern inlaid with ornate gilded gold dragon filigree and radiant glow' },
  @{ id = 'screen'; name = '山水屏風'; desc = 'four-panel folding wooden Chinese room screen painted with misty mountains and bamboo ink wash' },
  @{ id = 'screen_gilded'; name = '描金山水屏風'; desc = 'lavish royal folding screen lacquered in deep ebony with gold-leaf mountains, cranes and glowing sunset mist' },
  @{ id = 'guzheng'; name = '古箏雅座'; desc = 'elegant traditional Chinese guzheng zither resting on carved wooden trestles beside a celadon tea cup' },
  @{ id = 'guzheng_gilded'; name = '紫檀鳳首古箏'; desc = 'precious rosewood guzheng zither adorned with golden phoenix-head carvings and jade tuning pegs' },
  @{ id = 'porcelain'; name = '青花名瓷茶具'; desc = 'refined blue-and-white Jingdezhen porcelain teapot and matching teacups on a dark bamboo tray' },
  @{ id = 'porcelain_gilded'; name = '御窯描金青花瓷'; desc = 'imperial kiln blue-and-white porcelain tea set accented with delicate gold-leaf rims and luminous glaze' },
  @{ id = 'dragon_plaque'; name = '御賜金龍匾額'; desc = 'ornate imperial horizontal wooden signboard plaque framed by twin sculpted golden dragons and silk tassels' }
)
foreach ($dc in $decors) {
  $seedCounter += 29
  Add-Task -Id ("decoration_{0}" -f $dc.id) -Server 'remote' -Block 2 -Category 'decoration' -Title ("裝潢·{0}" -f $dc.name) `
    -OutputPath ("assets/icons/decoration/{0}.png" -f $dc.id) -Width 512 -Height 512 -Transparent $true `
    -Pipeline 'z_image_turbo' -RequiresGguf $false `
    -Prompt ("{0}, {1}" -f $dc.desc, $styleIcon) -Seed $seedCounter
}

$fishes = @(
  @{ id = 'fish_1'; name = '小銀魚'; desc = 'small slender shimmering silver river minnow leaping gracefully with tiny water droplets' },
  @{ id = 'fish_2'; name = '花斑鯽'; desc = 'plump dappled bronze-and-amber crucian carp with delicate fan fins' },
  @{ id = 'fish_3'; name = '青尾鱸'; desc = 'sleek jade-tailed river perch with glossy olive scales and energetic posture' },
  @{ id = 'fish_4'; name = '赤鱗鯛'; desc = 'vibrant crimson-scaled sea bream gleaming with bright vermilion and pearl highlights' },
  @{ id = 'fish_5'; name = '金龍鯉'; desc = 'mythical golden dragon koi carp with flowing silk-like fins, long whiskers and shimmering gold aura' }
)
foreach ($fi in $fishes) {
  $seedCounter += 31
  Add-Task -Id ("fish_{0}" -f $fi.id) -Server 'remote' -Block 2 -Category 'fish' -Title ("魚塘·{0}" -f $fi.name) `
    -OutputPath ("assets/icons/fish/{0}.png" -f $fi.id) -Width 512 -Height 512 -Transparent $true `
    -Pipeline 'z_image_turbo' -RequiresGguf $false `
    -Prompt ("{0}, {1}" -f $fi.desc, $styleIcon) -Seed $seedCounter
}

$events = @(
  @{ id = 'ev_critic'; name = '食神密探'; desc = 'circular ornate medallion emblem showing a mysterious hooded gourmet holding a golden tasting spoon and folded fan' },
  @{ id = 'ev_drunk'; name = '醉漢鬧場'; desc = 'circular ornate medallion emblem showing a tilted wine gourd splashing liquor beside a cracked ceramic bowl' },
  @{ id = 'ev_inspect'; name = '衛生稽查'; desc = 'circular ornate medallion emblem showing an official magistrate red seal, brass scale and bamboo tally scroll' },
  @{ id = 'ev_guild'; name = '商幫包場'; desc = 'circular ornate medallion emblem showing a gleaming heap of silver sycee ingots, golden abacus and silk banner' },
  @{ id = 'ev_poet'; name = '名士雅集'; desc = 'circular ornate medallion emblem showing a calligraphy brush, jade inkstone and blooming plum branch scroll' },
  @{ id = 'ev_fire'; name = '灶台火勢'; desc = 'circular ornate medallion emblem showing dramatic stylized golden-crimson flames bursting above an iron wok' },
  @{ id = 'ev_tea'; name = '珍茗行商'; desc = 'circular ornate medallion emblem showing an antique clay tea caddy emitting luminous jade aroma leaves' }
)
foreach ($ev in $events) {
  $seedCounter += 37
  Add-Task -Id ("event_{0}" -f $ev.id) -Server 'remote' -Block 2 -Category 'event' -Title ("事件·{0}" -f $ev.name) `
    -OutputPath ("assets/icons/events/{0}.png" -f $ev.id) -Width 512 -Height 512 -Transparent $true `
    -Pipeline 'z_image_turbo' -RequiresGguf $false `
    -Prompt ("{0}, {1}" -f $ev.desc, $styleIcon) -Seed $seedCounter
}

# Exact 8 PATRON_TYPES + 3 PICKY_PATRON_TYPES matched verbatim to js/floor.js
$patrons = @(
  @{ id = 'patron_1'; name = '文人墨客'; desc = 'refined male Chinese scholar wearing slate-blue robe with pale cyan collar trim holding a folded paper fan, gentle literary smile' },
  @{ id = 'patron_2'; name = '行商掌櫃'; desc = 'prosperous cheerful Chinese traveling merchant shopkeeper in warm russet-brown silk robe with amber gold trim' },
  @{ id = 'patron_3'; name = '江湖俠客'; desc = 'heroic wandering male martial artist in deep forest-jade tunic with antique gold trim, confident gallant gaze' },
  @{ id = 'patron_4'; name = '大家閨秀'; desc = 'graceful young aristocratic lady wearing rose-plum silk dress with soft blush ribbon trim and delicate hairpin' },
  @{ id = 'patron_5'; name = '富家公子'; desc = 'wealthy young nobleman in royal violet brocade robe with pale lilac collar trim, jaunty refined smile' },
  @{ id = 'patron_6'; name = '說書先生'; desc = 'wise expressive elder Chinese storyteller with silver beard wearing warm walnut-brown robe with parchment collar holding small wooden clappers' },
  @{ id = 'patron_7'; name = '茶客老翁'; desc = 'kindly elderly Chinese teahouse regular with silver-white hair and beard wearing muted charcoal-gray cotton robe, peaceful smile' },
  @{ id = 'patron_8'; name = '女俠'; desc = 'spirited poised Chinese martial heroine in crimson-wine tunic with pale gold trim and tied ponytail, sharp confident gaze' },
  @{ id = 'vip_critic'; name = '美食評論家'; desc = 'discerning aristocratic imperial food critic in deep crimson silk robe with golden trim and small gold crown headpiece' },
  @{ id = 'vip_noble'; name = '京城挑嘴貴公子'; desc = 'haughty wealthy capital young master in deep imperial purple brocade robe with bright gold trim holding a gilded folding fan' },
  @{ id = 'vip_heiress'; name = '御廚世家千金'; desc = 'noble culinary family heiress in rich ruby silk palace attire with pale gold trim and ornate golden phoenix hairpin' }
)
foreach ($pt in $patrons) {
  $seedCounter += 41
  Add-Task -Id ("patron_{0}" -f $pt.id) -Server 'remote' -Block 3 -Category 'patron' -Title ("茶客·{0}" -f $pt.name) `
    -OutputPath ("assets/patrons/{0}.png" -f $pt.id) -Width 512 -Height 512 -Transparent $true `
    -Pipeline 'z_image_turbo' -RequiresGguf $false `
    -Prompt ("{0}, {1}" -f $pt.desc, $stylePortrait) -Seed $seedCounter
}

$roles = @(
  @{ id = 'role_wok'; name = '炒鍋'; desc = 'circular badge emblem of an iron wok tossing bright flame arcs' },
  @{ id = 'role_prep'; name = '執碼'; desc = 'circular badge emblem of a chef cleaver neatly slicing scallions on a bamboo cutting board' },
  @{ id = 'role_sauce'; name = '打荷'; desc = 'circular badge emblem of ceramic spice bowls, ladle and garnish herbs' },
  @{ id = 'role_pass'; name = '傳菜口'; desc = 'circular badge emblem of a steaming covered serving platter crossing a wooden pass window' },
  @{ id = 'role_greet'; name = '迎賓知客'; desc = 'circular badge emblem of a decorative red lantern and welcoming folded silk fan' },
  @{ id = 'role_serve'; name = '跑堂端菜'; desc = 'circular badge emblem of a nimble hand tray carrying two steaming porcelain dishes' },
  @{ id = 'role_tea'; name = '茶藝奉茶'; desc = 'circular badge emblem of a delicate purple-clay teapot pouring glowing amber tea stream' },
  @{ id = 'role_cashier'; name = '帳房收銀'; desc = 'circular badge emblem of a carved wooden abacus beside silver sycee and account ledger' }
)
foreach ($rl in $roles) {
  $seedCounter += 43
  Add-Task -Id ("role_{0}" -f $rl.id) -Server 'remote' -Block 3 -Category 'role' -Title ("崗位·{0}" -f $rl.name) `
    -OutputPath ("assets/icons/roles/{0}.png" -f $rl.id) -Width 512 -Height 512 -Transparent $true `
    -Pipeline 'z_image_turbo' -RequiresGguf $false `
    -Prompt ("{0}, {1}" -f $rl.desc, $styleIcon) -Seed $seedCounter
}

# Light Block 4 (9): 8 rank seal crests + 1 signboard frame overlay
$ranks = @(
  @{ id = 'F'; color = 'weathered dark slate-iron seal stamp with simple rope border' },
  @{ id = 'E'; color = 'warm hammered bronze octagonal seal crest with modest geometric trim' },
  @{ id = 'D'; color = 'aged copper-and-jade circular seal crest with subtle bamboo leaf engraving' },
  @{ id = 'C'; color = 'polished celadon-jade and silver crest badge with cloud scroll rim' },
  @{ id = 'B'; color = 'deep sapphire-and-silver crest emblem with swirling wave ornaments' },
  @{ id = 'A'; color = 'rich crimson lacquer and burnished gold seal badge with lotus petals' },
  @{ id = 'S'; color = 'radiant imperial scarlet-and-gold medallion crest with phoenix wings border' },
  @{ id = 'SS'; color = 'supreme mythical golden dragon imperial jade seal crest radiating soft light beams' }
)
foreach ($rk in $ranks) {
  $seedCounter += 47
  Add-Task -Id ("rank_{0}" -f $rk.id) -Server 'remote' -Block 4 -Category 'rank' -Title ("階級印章·{0}" -f $rk.id) `
    -OutputPath ("assets/icons/ranks/rank_{0}.png" -f $rk.id) -Width 512 -Height 512 -Transparent $true `
    -Pipeline 'z_image_turbo' -RequiresGguf $false `
    -Prompt ("ornate blank Chinese game rank badge seal, {0}, empty smooth center for overlaying text later, no letters, no characters, {1}" -f $rk.color, $styleIcon) -Seed $seedCounter
}

$seedCounter += 53
Add-Task -Id 'ui_signboard_frame' -Server 'remote' -Block 4 -Category 'ui' -Title 'UI·招牌木框裝飾' `
  -OutputPath 'assets/ui/signboard_frame.png' -Width 512 -Height 512 -Transparent $true `
  -Pipeline 'z_image_turbo' -RequiresGguf $false `
  -Prompt ("ornate antique horizontal lacquered rosewood Chinese teahouse signboard frame with golden cloud corner brackets and small crimson silk side tassels, blank dark wood center, no text, {0}" -f $styleIcon) -Seed $seedCounter

# ── HEAVY DUTY (172.18.30.155:8188 · 211 tasks) ──
function Build-CharPrompt($ch, [bool]$isSS, [bool]$isStarter) {
  $genderWord = if ($ch.gender -eq 'F') { 'female' } else { 'male' }
  $palettes = @(
    'crimson lacquer and antique gold embroidered trim',
    'celadon jade and deep teal silk accents',
    'indigo navy and brushed silver weave',
    'warm plum burgundy and ivory linen collar',
    'burnished bronze ochre and chestnut brown sash',
    'emerald forest green and pale gold piping'
  )
  $maleChefLooks = @(
    'neat tied-back topknot with cloth headband, resolute brow',
    'braided side-lock with wooden hair pin, warm hearty grin',
    'folded linen chef wrap cap, calm focused gaze',
    'short tousled bangs with dark silk bandana, spirited smirk',
    'tidy bearded jawline and scholar-hero hair bun, steady expression',
    'youthful clean-shaven face with ribboned ponytail, eager smile'
  )
  $femaleChefLooks = @(
    'spirited high ponytail with red cloth ribbon, confident smile',
    'neat braided hair buns with jade hair pin, lively bright eyes',
    'folded linen chef wrap cap with soft side bangs, warm cheerful grin',
    'sleek martial topknot with silk scarf tie, playful determined gaze',
    'twin braided locks tucked behind ears, bright energetic expression',
    'tied-back hair with floral cloth headband, friendly eager smile'
  )
  $maleWaiterLooks = @(
    'tidy scholar cap with silk cord and polite welcoming smile',
    'neat topknot with simple jade headband, cheerful bright eyes',
    'clean-shaven youthful face with dark cloth headscarf, gentle smile',
    'refined short hair bun with plain wooden pin, calm friendly bearing',
    'tidy braided tail with subtle silver cord, warm attentive grin',
    'elderly-styled neat cap and dignified brows, honest loyal expression'
  )
  $femaleWaiterLooks = @(
    'graceful coiled bun with delicate jade hairpin, serene smile',
    'soft side-swept hair with pearl comb ornament, bright attentive eyes',
    'classic refined silk hair ribbon and gentle dimpled expression',
    'elegant low chignon with tiny gold plum blossom pin, poised bearing',
    'sweet soft bangs with flowing silk ribbon, polite welcoming smile',
    'neat youthful twin-loop coiffure with coral bead pin, lively charm'
  )
  $pIdx = ([int]$ch.index) % $palettes.Count
  $palette = $palettes[$pIdx]
  $lookPool = if ($ch.role -eq 'chef') {
    if ($ch.gender -eq 'F') { $femaleChefLooks } else { $maleChefLooks }
  } else {
    if ($ch.gender -eq 'F') { $femaleWaiterLooks } else { $maleWaiterLooks }
  }
  $look = $lookPool[([int]$ch.index) % $lookPool.Count]
  $moodDesc = if ($ch.group -like '天*星') {
    'charismatic senior martial commander presence'
  } elseif ($ch.group -like '地*星') {
    'resourceful spirited martial hero presence'
  } elseif ($ch.group -eq '金陵十二釵') {
    'poetic noble aristocratic lady demeanor'
  } elseif ($ch.group -eq '副冊名姝' -or $ch.group -eq '又副冊名姝') {
    'graceful quick-witted classic mansion attendant demeanor'
  } elseif ($ch.group -eq '榮寧公子' -or $ch.group -eq '京華名士') {
    'refined handsome classical Chinese noble scholar demeanor'
  } elseif ($ch.group -eq '府中長輩') {
    'dignified wise elder matriarch or senior steward demeanor'
  } else {
    'lively warm classical Song-Ming teahouse character demeanor'
  }
  $roleAttire = if ($ch.role -eq 'chef') {
    if ($isSS) {
      "legendary grandmaster Song-dynasty outlaw hero chef in ornate $palette martial tunic, embroidered apron and heroic aura"
    } elseif ($isStarter) {
      "humble spirited Song-dynasty rookie tavern cook wearing neat linen tunic with $palette trim, cloth headscarf and cotton apron"
    } else {
      "Song-dynasty outlaw master chef wearing sturdy martial tunic in $palette, leather belt, folded cloth apron and confident expression"
    }
  } else {
    if ($isSS) {
      "prestigious noble Qing-dynasty mansion figure wearing exquisite silk hanfu in $palette, jade hair ornaments and graceful luminous aura"
    } elseif ($isStarter) {
      "friendly humble Qing-dynasty teahouse attendant wearing clean modest cloth robe with $palette trim and tidy hairdo"
    } else {
      "elegant Qing-dynasty classic mansion attendant wearing refined silk hanfu attire in $palette, subtle floral embroidery and welcoming smile"
    }
  }
  $seriesHint = if ($ch.role -eq 'chef') { 'inspired by classic Water Margin hero archetype' } else { 'inspired by classic Dream of the Red Chamber mansion archetype' }
  return ("{0} {1}, {2}, {3}, {4}, {5}" -f $genderWord, $roleAttire, $look, $seriesHint, $moodDesc, $stylePortrait)
}

# Heavy Block 1 (22): 5 starters + 12 SS legends + 5 bosses
$allChars = @()
$allChars += $waterMargin
$allChars += $redChamber

foreach ($ch in $allChars) {
  $isStarter = $starterNames -contains $ch.name
  $isSS = ($ssNames -contains $ch.name) -or ($ch.capAvg -ge 87.5)
  if ($isStarter -or $isSS) {
    $seedCounter += 59
    $folder = if ($ch.role -eq 'chef') { 'water_margin' } else { 'red_chamber' }
    $tag = if ($isSS) { 'SS傳奇' } else { '初始夥伴' }
    Add-Task -Id ("avatar_{0}" -f $ch.code) -Server 'remote' -Block 1 -Category 'avatar_pilot' -Title ("立繪({0})·{1}「{2}」" -f $tag, $ch.name, $ch.nickname) `
      -OutputPath ("assets/avatars/{0}/{1}.png" -f $folder, $ch.code) -Width 768 -Height 768 -Transparent $true `
      -Pipeline 'z_image_turbo' -RequiresGguf $false `
      -Prompt (Build-CharPrompt $ch $isSS $isStarter) -Seed $seedCounter
  }
}

$bosses = @(
  @{ id = 'market_bully'; name = '市集惡霸'; desc = 'burly sneering ancient Chinese marketplace bully leader wielding a thick wooden club with patched leather vest and bandanna' },
  @{ id = 'mushroom_fiend'; name = '山野毒菇怪'; desc = 'menacing mischievous forest mushroom spirit monster with spotted crimson-purple cap, glowing amber eyes and curling vine arms' },
  @{ id = 'cattle_king'; name = '草原牛王'; desc = 'towering furious armored steppe bull king beast with huge curved bronze-tipped horns, billowing steam breath and martial red sash' },
  @{ id = 'fish_overlord'; name = '漁霸黑龍'; desc = 'fierce dark-scaled river pier warlord wearing soaked midnight lacquer armor holding a heavy iron trident, menacing grin' },
  @{ id = 'desert_bandit'; name = '大漠盜賊頭目'; desc = 'dramatic western-regions desert bandit chief in flowing crimson cloak and turban wielding twin curved scimitars amidst swirling sand' }
)
foreach ($bs in $bosses) {
  $seedCounter += 61
  Add-Task -Id ("boss_{0}" -f $bs.id) -Server 'remote' -Block 1 -Category 'boss' -Title ("首領·{0}" -f $bs.name) `
    -OutputPath ("assets/bosses/{0}.png" -f $bs.id) -Width 1024 -Height 1024 -Transparent $true `
    -Pipeline 'z_image_turbo' -RequiresGguf $false `
    -Prompt ("{0}, {1}" -f $bs.desc, $styleBoss) -Seed $seedCounter
}

# Heavy Block 2 (14): 3 core backdrops + 10 city map cards + 1 isometric courtyard texture
$backdrops = @(
  @{ id = 'start_hero'; name = '遊戲首頁主視覺'; w = 1344; h = 768; desc = 'bustling golden-hour exterior and open courtyard of a magnificent ancient Chinese timber teahouse glowing with strings of warm red lanterns, steaming teapots, cherry blossoms and distant misty Kowloon mountains' },
  @{ id = 'battle_arena'; name = 'CTB 戰鬥擂台背景'; w = 1344; h = 768; desc = 'dramatic lantern-lit stone courtyard stage of an ancient Chinese harbor town at dusk, carved wooden railings, glowing red lanterns swaying in the breeze, open center clearing for RPG battle sprites' },
  @{ id = 'festival_banner'; name = '中秋節怡紅院橫幅'; w = 1344; h = 768; desc = 'enchanting Mid-Autumn Festival garden pavilion draped in glowing silk riddle lanterns beneath a huge luminous full moon, osmanthus blossoms drifting over a reflective lotus pond' }
)
foreach ($bd in $backdrops) {
  $seedCounter += 67
  Add-Task -Id ("scene_{0}" -f $bd.id) -Server 'remote' -Block 2 -Category 'scene' -Title ("場景·{0}" -f $bd.name) `
    -OutputPath ("assets/scenes/{0}.png" -f $bd.id) -Width $bd.w -Height $bd.h -Transparent $false `
    -Pipeline 'z_image_turbo' -RequiresGguf $false `
    -Prompt ("{0}, {1}" -f $bd.desc, $styleScene) -Seed $seedCounter
}

$mapCards = @(
  @{ id = 'south_pier'; name = '南灣碼頭'; desc = 'lively ancient Chinese wooden harbor pier with fishing junk boats, hanging drying nets, baskets of fresh seafood and lantern posts over emerald water' },
  @{ id = 'stone_market'; name = '青石市集'; desc = 'busy bluestone-paved morning street market filled with red-awning meat butcher stalls, wicker baskets and warm steam rising in sunlight' },
  @{ id = 'border_cattle'; name = '邊關牛市'; desc = 'frontier wooden corral cattle market framed by distant mountain passes, banners fluttering in crisp golden autumn wind' },
  @{ id = 'herb_garden'; name = '百草菜園'; desc = 'lush terraced traditional Chinese vegetable farm and bamboo irrigation wheel beside stone cottages in morning mist' },
  @{ id = 'spice_bazaar'; name = '西域香市'; desc = 'vibrant exotic Silk Road spice bazaar covered in crimson and saffron canopies with towering woven sacks of aromatic chilies and star anise' },
  @{ id = 'jade_casino'; name = '金玉賭坊'; desc = 'opulent warm-lit ancient Chinese gambling pavilion with ornate golden lattice doors, swaying lanterns and red silk banners at twilight' },
  @{ id = 'capital_bank'; name = '京華錢莊'; desc = 'grand dignified traditional Chinese bank hall courtyard with carved gray-brick archway, brass plaques and steady warm golden lantern light' },
  @{ id = 'kowloon_yamen'; name = '廣南東道九龍司衙門'; desc = 'imposing imperial magistrate yamen government hall with vermilion columns, stone lion statues, wooden notice board and tiled upturned eaves' },
  @{ id = 'guild_hall'; name = '官牙十三行'; desc = 'spacious bustling Thirteen Hongs brokerage guild courtyard with arched wooden colonnades, crates of tea and hanging merchant lanterns' },
  @{ id = 'red_pavilion'; name = '怡紅院'; desc = 'dreamy exquisite garden courtyard pavilion surrounded by blooming weeping crabapple trees, carved balustrades and warm silk lanterns' }
)
foreach ($mc in $mapCards) {
  $seedCounter += 71
  Add-Task -Id ("map_{0}" -f $mc.id) -Server 'remote' -Block 2 -Category 'map_card' -Title ("地圖·{0}" -f $mc.name) `
    -OutputPath ("assets/map/{0}.png" -f $mc.id) -Width 1024 -Height 576 -Transparent $false `
    -Pipeline 'z_image_turbo' -RequiresGguf $false `
    -Prompt ("{0}, {1}" -f $mc.desc, $styleScene) -Seed $seedCounter
}

$seedCounter += 73
Add-Task -Id 'scene_courtyard_tile' -Server 'remote' -Block 2 -Category 'texture' -Title '材質·等角石板地面與木格牆' `
  -OutputPath 'assets/scenes/courtyard_tile.png' -Width 1024 -Height 1024 -Transparent $false `
  -Pipeline 'z_image_turbo' -RequiresGguf $false `
  -Prompt ("seamless top-down isometric game tileable texture sheet showing warm beige worn courtyard flagstones, dark lacquer timber railing trim and warm lattice paper screen pattern, {0}" -f $styleScene) -Seed $seedCounter

# Heavy Block 3 (61): Remaining Red Chamber Waiter Avatars
$remRC = @($redChamber | Where-Object { ($starterNames -notcontains $_.name) -and ($ssNames -notcontains $_.name) -and ($_.capAvg -lt 87.5) })
foreach ($ch in $remRC) {
  $seedCounter += 13
  Add-Task -Id ("avatar_{0}" -f $ch.code) -Server 'remote' -Block 3 -Category 'avatar_red_chamber' -Title ("紅樓跑堂·{0}「{1}」" -f $ch.name, $ch.nickname) `
    -OutputPath ("assets/avatars/red_chamber/{0}.png" -f $ch.code) -Width 768 -Height 768 -Transparent $true `
    -Pipeline 'z_image_turbo' -RequiresGguf $false `
    -Prompt (Build-CharPrompt $ch $false $false) -Seed $seedCounter
}

# Approved Block 11 (52) & Block 12 (50): Remaining Water Margin Chef Avatars
$remWM = @($waterMargin | Where-Object { ($starterNames -notcontains $_.name) -and ($ssNames -notcontains $_.name) -and ($_.capAvg -lt 87.5) })
for ($i = 0; $i -lt $remWM.Count; $i++) {
  $ch = $remWM[$i]
  $wmCat = if ($i -lt 52) { 'avatar_water_margin_1' } else { 'avatar_water_margin_2' }
  $blk = if ($i -lt 52) { 11 } else { 12 }
  $seedCounter += 13
  Add-Task -Id ("avatar_{0}" -f $ch.code) -Server 'remote' -Block $blk -Category $wmCat -Title ("水滸廚師·{0}「{1}」" -f $ch.name, $ch.nickname) `
    -OutputPath ("assets/avatars/water_margin/{0}.png" -f $ch.code) -Width 768 -Height 768 -Transparent $true `
    -Pipeline 'z_image_turbo' -RequiresGguf $false `
    -Prompt (Build-CharPrompt $ch $false $false) -Seed $seedCounter
}

# ── APPROVED BLOCKS 13..15: Movement Icons (Customer 8, Chef 6, Waiter 6) ──
$customerMoves = @(
  @{ id = 'cust_move_enter'; name = '進店行走'; desc = 'action pose icon of a cheerful ancient Chinese teahouse patron stepping briskly forward waving a hand, crisp dynamic motion lines' },
  @{ id = 'cust_move_seat'; name = '入座招手點菜'; desc = 'action pose icon of a seated ancient Chinese diner raising one hand enthusiastically to order from a wooden table' },
  @{ id = 'cust_move_wait'; name = '候菜張望'; desc = 'action pose icon of an expectant ancient Chinese patron leaning forward resting chin on hand looking sideways with tiny patience hourglass symbol' },
  @{ id = 'cust_move_eat'; name = '品茶用餐'; desc = 'action pose icon of a delighted ancient Chinese diner holding chopsticks and a warm celadon teacup savoring steaming noodles' },
  @{ id = 'cust_move_pay'; name = '付銀結帳'; desc = 'action pose icon of a smiling ancient Chinese customer handing over gleaming silver ingot coins with both hands' },
  @{ id = 'cust_move_happy'; name = '滿意歡喜'; desc = 'action pose icon of a blissful ancient Chinese patron clasping hands happily surrounded by warm golden blossom sparkle marks' },
  @{ id = 'cust_move_angry'; name = '催菜發怒'; desc = 'action pose icon of an impatient furious ancient Chinese diner pounding fist beside a steaming red anger vein mark' },
  @{ id = 'cust_move_vip_enter'; name = '挑剔貴客駕臨'; desc = 'action pose icon of a wealthy aristocratic VIP patron in crimson-gold silk sweeping a gilded folding fan proudly with golden halo sparkles' }
)
foreach ($cm in $customerMoves) {
  $seedCounter += 101
  Add-Task -Id $cm.id -Server 'remote' -Block 13 -Category 'customer_movement' -Title ("茶客動作·{0}" -f $cm.name) `
    -OutputPath ("assets/icons/movement/customer/{0}.png" -f $cm.id) -Width 512 -Height 512 -Transparent $true `
    -Pipeline 'z_image_turbo' -RequiresGguf $false `
    -Prompt ("{0}, {1}" -f $cm.desc, $styleIcon) -Seed $seedCounter
}

$chefMoves = @(
  @{ id = 'chef_move_idle'; name = '灶前待命'; desc = 'action pose icon of a confident Song-dynasty teahouse chef standing ready with folded arms holding a wooden ladle beside rising hearth steam' },
  @{ id = 'chef_move_wok'; name = '猛火顛勺炒鍋'; desc = 'action pose icon of an energetic Song-dynasty chef tossing a heavy black-iron wok over leaping golden orange flames with dramatic motion arcs' },
  @{ id = 'chef_move_prep'; name = '執碼快刀切配'; desc = 'action pose icon of a focused Song-dynasty chef swiftly chopping fresh scallions with a gleaming cleaver creating crisp speed streaks' },
  @{ id = 'chef_move_sauce'; name = '打荷調味勾芡'; desc = 'action pose icon of a skilled Song-dynasty chef sprinkling aromatic spices and pouring savory glaze from a small ladle with swirling steam' },
  @{ id = 'chef_move_pass'; name = '裝盤傳菜出鍋'; desc = 'action pose icon of a smiling Song-dynasty chef presenting a steaming porcelain dish held forward proudly on both hands' },
  @{ id = 'chef_move_rest'; name = '歇息回體'; desc = 'action pose icon of a relaxed Song-dynasty chef sitting comfortably wiping forehead with a cloth beside a steaming cup of herbal tea' }
)
foreach ($cfm in $chefMoves) {
  $seedCounter += 103
  Add-Task -Id $cfm.id -Server 'remote' -Block 14 -Category 'chef_movement' -Title ("廚師動作·{0}" -f $cfm.name) `
    -OutputPath ("assets/icons/movement/chef/{0}.png" -f $cfm.id) -Width 512 -Height 512 -Transparent $true `
    -Pipeline 'z_image_turbo' -RequiresGguf $false `
    -Prompt ("{0}, {1}" -f $cfm.desc, $styleIcon) -Seed $seedCounter
}

$waiterMoves = @(
  @{ id = 'waiter_move_walk'; name = '疾步穿梭走動'; desc = 'action pose icon of a nimble Qing-dynasty teahouse waiter dashing briskly forward with flowing shoulder towel and swift motion lines' },
  @{ id = 'waiter_move_greet'; name = '迎賓知客行禮'; desc = 'action pose icon of a graceful Qing-dynasty teahouse attendant bowing warmly in welcoming gesture with gentle inviting smile' },
  @{ id = 'waiter_move_order'; name = '提筆記單點菜'; desc = 'action pose icon of an attentive Qing-dynasty teahouse attendant holding a brush pen over a small open blank order slip notebook' },
  @{ id = 'waiter_move_serve'; name = '高舉托盤上菜'; desc = 'action pose icon of an agile Qing-dynasty teahouse waiter balancing a steaming wooden tray of porcelain dishes high on one palm while striding' },
  @{ id = 'waiter_move_tea'; name = '長嘴壺奉茶'; desc = 'action pose icon of an elegant Qing-dynasty tea attendant pouring glowing amber tea from a long-spouted brass teapot into a tiny cup' },
  @{ id = 'waiter_move_bill'; name = '帳房收銀結算'; desc = 'action pose icon of a clever Qing-dynasty cashier attendant flicking beads on a carved wooden abacus beside silver ingots' }
)
foreach ($wm in $waiterMoves) {
  $seedCounter += 107
  Add-Task -Id $wm.id -Server 'remote' -Block 15 -Category 'waiter_movement' -Title ("跑堂動作·{0}" -f $wm.name) `
    -OutputPath ("assets/icons/movement/waiter/{0}.png" -f $wm.id) -Width 512 -Height 512 -Transparent $true `
    -Pipeline 'z_image_turbo' -RequiresGguf $false `
    -Prompt ("{0}, {1}" -f $wm.desc, $styleIcon) -Seed $seedCounter
}

# ── NEW APPROVED BLOCKS 6..8: Furniture (10), Kitchen Areas (6), Interior Design (6) ──
$furnitureItems = @(
  @{ id = 'round_table'; name = '圓木八仙桌'; desc = 'traditional round dark lacquered wooden Chinese dining table with carved cloud apron and warm polished tabletop grain, isometric 3/4 view' },
  @{ id = 'square_table'; name = '雕花方茶桌'; desc = 'refined square carved rosewood Chinese tea table inlaid with antique bronze corner brackets and smooth satin surface, isometric 3/4 view' },
  @{ id = 'wooden_stool'; name = '圓木高凳'; desc = 'sturdy round ancient Chinese tavern wooden stool with curved mortise legs and subtle brass footrest ring, isometric 3/4 view' },
  @{ id = 'armchair'; name = '官帽太師椅'; desc = 'classic Song-Ming dynasty carved rosewood scholar armchair with crimson silk seat cushion and graceful arched backrest, isometric 3/4 view' },
  @{ id = 'cashier_desk'; name = '掌櫃高櫃檯'; desc = 'tall antique lacquered wooden innkeeper counter desk with lattice front paneling, wooden abacus, brush holder and blank ledger book, isometric 3/4 view' },
  @{ id = 'tea_cabinet'; name = '多寶格茶櫃'; desc = 'tall antique dark wood curio display shelf cabinet neatly holding celadon teapots, purple clay canisters and ceramic bowls, isometric 3/4 view' },
  @{ id = 'staircase'; name = '雅座木樓梯'; desc = 'crafted traditional Chinese timber indoor staircase with carved dark lacquer balustrades and warm brass post caps, isometric 3/4 view' },
  @{ id = 'wood_railing'; name = '雕花木欄杆'; desc = 'modular ancient Chinese wooden mezzanine railing section featuring delicate geometric lattice fretwork and warm amber highlights, isometric 3/4 view' },
  @{ id = 'rest_daybed'; name = '羅漢歇息榻'; desc = 'cozy antique Chinese wooden luohan daybed couch with folded jade-green silk quilt, embroidered bolster pillows and low side armrest, isometric 3/4 view' },
  @{ id = 'serving_cart'; name = '木製傳菜推車'; desc = 'two-tier traditional wooden restaurant serving cart on iron-rimmed wheels carrying bamboo steamer baskets and porcelain plates, isometric 3/4 view' }
)
foreach ($fn in $furnitureItems) {
  $seedCounter += 83
  Add-Task -Id ("furn_{0}" -f $fn.id) -Server 'remote' -Block 6 -Category 'furniture' -Title ("家具·{0}" -f $fn.name) `
    -OutputPath ("assets/icons/furniture/{0}.png" -f $fn.id) -Width 512 -Height 512 -Transparent $true `
    -Pipeline 'z_image_turbo' -RequiresGguf $false `
    -Prompt ("{0}, {1}" -f $fn.desc, $styleIcon) -Seed $seedCounter
}

$kitchenAreas = @(
  @{ id = 'kitchen_main_scene'; name = '後廚全景'; w = 1344; h = 768; desc = 'spacious warm-lit ancient Chinese teahouse back kitchen overview featuring brick masonry double hearth woks with rising steam, sturdy wooden prep chopping tables, neatly stacked spice jars, hanging iron ladles, steaming bamboo baskets and open serving pass window' },
  @{ id = 'kitchen_station_wok'; name = '炒鍋灶台區'; w = 768; h = 768; desc = 'cozy close-up view of a traditional Chinese brick hearth wok cooking station with roaring orange fire flames beneath heavy forged black-iron woks, aromatic steam wisps and ceramic oil pitchers' },
  @{ id = 'kitchen_station_prep'; name = '執碼案台區'; w = 768; h = 768; desc = 'organized ancient Chinese kitchen chopping and prep station with thick round wooden butcher block, gleaming steel cleaver, freshly sliced emerald scallions, bamboo baskets of vegetables and tidy mise-en-place bowls' },
  @{ id = 'kitchen_station_sauce'; name = '打荷配料區'; w = 768; h = 768; desc = 'aromatic traditional Chinese seasoning and garnish station packed with glazed earthenware jars of chili oil, soy sauce, star anise, Sichuan peppercorns, ginger roots and brass measuring spoons' },
  @{ id = 'kitchen_station_pass'; name = '傳菜窗口區'; w = 768; h = 768; desc = 'warm wooden kitchen pass-through serving window framed by carved lattice trim where steaming porcelain dishes and bamboo dim-sum steamers await pickup under hanging amber paper lanterns' },
  @{ id = 'kitchen_pantry_cellar'; name = '後廚食材庫房'; w = 768; h = 768; desc = 'cool tidy ancient Chinese teahouse pantry cellar lined with timber shelving holding woven grain sacks, pickled vegetable crocks, hanging dried sausages, garlic braids and a carved wooden icebox chest' }
)
foreach ($ka in $kitchenAreas) {
  $seedCounter += 89
  Add-Task -Id ("kitchen_{0}" -f $ka.id) -Server 'remote' -Block 7 -Category 'kitchen_area' -Title ("廚房區域·{0}" -f $ka.name) `
    -OutputPath ("assets/kitchen/{0}.png" -f $ka.id) -Width $ka.w -Height $ka.h -Transparent $false `
    -Pipeline 'z_image_turbo' -RequiresGguf $false `
    -Prompt ("{0}, {1}" -f $ka.desc, $styleScene) -Seed $seedCounter
}

$interiorDesigns = @(
  @{ id = 'interior_main_hall'; name = '茶樓一樓大堂'; desc = 'grand inviting interior wide view of an ancient Chinese two-story teahouse ground-floor dining hall, warm flagstone floor, round wooden tables and stools, glowing red silk palace lanterns, carved lattice windows streaming golden afternoon sunbeams and steaming ceramic teapots' },
  @{ id = 'interior_mezzanine'; name = '二樓雅座迴廊'; desc = 'elegant upper mezzanine wooden balcony gallery inside a classic Chinese teahouse overlooking the lantern-lit hall below, carved wood railings, folding ink-landscape screens, low tea tables and warm hanging amber paper lanterns' },
  @{ id = 'interior_vip_box'; name = '天字號貴賓包廂'; desc = 'luxurious private VIP dining chamber inside an imperial-style Chinese teahouse featuring gilded folding landscape screen, rosewood round table with silk-cushioned armchairs, antique guzheng zither, blue-and-white porcelain tea service and golden dragon ceiling lantern' },
  @{ id = 'interior_restroom_lounge'; name = '員工休息室'; desc = 'peaceful cozy ancient Chinese teahouse staff rest lounge room with timber plank flooring, warm wooden luohan daybeds layered with jade silk quilts, low tea stool holding a clay teapot, warm paper screen window and soft comforting dusk lantern light' },
  @{ id = 'interior_front_counter'; name = '前堂帳房與櫃檯'; desc = 'detailed interior view of an antique Chinese teahouse cashier and reception corner with tall carved rosewood counter, brass abacus, neat blank cloth-bound ledger, tall curio tea cabinet filled with porcelain jars and warm swaying red entrance lantern' },
  @{ id = 'interior_entrance_foyer'; name = '茶樓正門玄關'; desc = 'welcoming interior foyer of a classical Chinese teahouse looking outward through carved open lattice double doors onto a warm courtyard, stone threshold, potted bamboo, glowing twin palace lanterns, blank wooden signboard frame and warm golden welcoming ambiance' }
)
foreach ($idn in $interiorDesigns) {
  $seedCounter += 97
  Add-Task -Id ("interior_{0}" -f $idn.id) -Server 'remote' -Block 8 -Category 'interior_design' -Title ("室內裝修·{0}" -f $idn.name) `
    -OutputPath ("assets/interior/{0}.png" -f $idn.id) -Width 1344 -Height 768 -Transparent $false `
    -Pipeline 'z_image_turbo' -RequiresGguf $false `
    -Prompt ("{0}, {1}" -f $idn.desc, $styleScene) -Seed $seedCounter
}

# ── APPROVED BLOCK 13: Currency Icons (3) + Facility Scenes (5) ──
$currencies = @(
  @{ id = 'copper'; name = '銅錢'; desc = 'antique round bronze Chinese copper cash coins with square center holes tied neatly with a red silk cord' },
  @{ id = 'silver'; name = '白銀元寶'; desc = 'gleaming boat-shaped traditional Chinese silver sycee tael ingots stacked neatly with crisp metallic highlights' },
  @{ id = 'gold'; name = '黃金元寶'; desc = 'radiant imperial boat-shaped Chinese gold sycee ingots shining with warm amber golden luster' }
)
foreach ($cu in $currencies) {
  $seedCounter += 109
  Add-Task -Id ("curr_{0}" -f $cu.id) -Server 'remote' -Block 13 -Category 'currency' -Title ("貨幣·{0}" -f $cu.name) `
    -OutputPath ("assets/icons/currency/{0}.png" -f $cu.id) -Width 512 -Height 512 -Transparent $true `
    -Pipeline 'z_image_turbo' -RequiresGguf $false `
    -Prompt ("{0}, {1}" -f $cu.desc, $styleIcon) -Seed $seedCounter
}

$facilityScenes = @(
  @{ id = 'farmland'; name = '茶樓農田'; desc = 'serene lush ancient Chinese teahouse backyard vegetable garden with neat terraced crop beds, bamboo fence, wooden watering bucket and warm morning sunlight' },
  @{ id = 'fishpool'; name = '茶樓魚塘'; desc = 'tranquil lotus-filled ancient Chinese teahouse fish pond with wooden fishing pier, swaying reed banks, stone lanterns and shimmering koi ripples' },
  @{ id = 'newspaper'; name = '茶樓風雲報報頭'; desc = 'vintage warm parchment wide decorative woodblock header illustration showing ancient teahouse glowing lanterns, swirling tea steam and carrier pigeons framing a clean blank center band' },
  @{ id = 'casino'; name = '金玉賭坊牌桌'; desc = 'ornate lantern-lit carved rosewood ancient Chinese gaming parlor table with blank ivory tile stacks, crimson silk cloth, antique brass coins and warm twilight glow' },
  @{ id = 'bank'; name = '京華錢莊帳房'; desc = 'dignified classical Chinese bank treasury counter interior with polished rosewood abacus, neat silver sycee trays, ironbound wooden ledger chest and warm golden lantern light' }
)
foreach ($fs in $facilityScenes) {
  $seedCounter += 113
  Add-Task -Id ("scene_{0}" -f $fs.id) -Server 'remote' -Block 13 -Category 'facility_scene' -Title ("設施場景·{0}" -f $fs.name) `
    -OutputPath ("assets/scenes/{0}.png" -f $fs.id) -Width 1024 -Height 576 -Transparent $false `
    -Pipeline 'z_image_turbo' -RequiresGguf $false `
    -Prompt ("{0}, {1}" -f $fs.desc, $styleScene) -Seed $seedCounter
}

# ── APPROVED BLOCK 14: Full-Coverage Season/Festival (5), System UI (9), Casino (3), Battle Skills (6) ──
$seasonIcons = @(
  @{ id = 'season_spring'; name = '春節氣徽章'; desc = 'circular ornate medallion emblem showing blooming pink plum blossoms, green willow shoots and gentle spring breeze ribbon' },
  @{ id = 'season_summer'; name = '夏節氣徽章'; desc = 'circular ornate medallion emblem showing radiant emerald lotus leaves, blooming pink lotus flower and sparkling summer ripples' },
  @{ id = 'season_autumn'; name = '秋節氣徽章'; desc = 'circular ornate medallion emblem showing golden osmanthus branches, amber maple leaves and warm harvest twilight glow' },
  @{ id = 'season_winter'; name = '冬節氣徽章'; desc = 'circular ornate medallion emblem showing delicate silver frost snowflakes, red winter plum blossoms and steaming clay cup' },
  @{ id = 'festival_midautumn'; name = '中秋節盛會徽章'; desc = 'circular ornate festive medallion emblem showing a luminous full golden moon, glowing silk palace lanterns, white jade rabbit silhouette and drifting osmanthus petals' }
)
foreach ($si in $seasonIcons) {
  $seedCounter += 127
  Add-Task -Id $si.id -Server 'remote' -Block 14 -Category 'season_festival' -Title ("節氣·{0}" -f $si.name) `
    -OutputPath ("assets/icons/seasons/{0}.png" -f $si.id) -Width 512 -Height 512 -Transparent $true `
    -Pipeline 'z_image_turbo' -RequiresGguf $false `
    -Prompt ("{0}, {1}" -f $si.desc, $styleIcon) -Seed $seedCounter
}

$systemIcons = @(
  @{ id = 'sys_yamen_wanted_scroll'; name = '衙門通緝榜卷軸'; desc = 'antique rolled parchment bounty scroll with crimson silk tie, official red wax seal stamp and wooden scroll rods, blank parchment surface' },
  @{ id = 'sys_guild_seal'; name = '官牙十三行牙牌'; desc = 'carved dark rosewood merchant guild tally tablet with antique brass cloud border, crimson tassel and blank smooth center' },
  @{ id = 'sys_riddle_lantern'; name = '燈謎紅燈籠'; desc = 'festive crimson octagonal silk riddle lantern hung with a blank ivory paper tag and delicate golden tassel glowing softly' },
  @{ id = 'sys_poetry_scroll'; name = '對詩雅集書卷'; desc = 'open antique bamboo-and-silk scroll beside a sleek calligraphy brush, celadon inkstone and tiny blooming plum sprig, blank paper' },
  @{ id = 'sys_farm_sudoku_tile'; name = '農田開墾土畦'; desc = 'neat isometric square garden plot tile of rich tilled dark soil with fresh emerald vegetable sprouts and wooden corner pegs' },
  @{ id = 'sys_spice_tetris_jar'; name = '香料增香罐'; desc = 'ornate glazed amber ceramic spice apothecary jar surrounded by floating star anise, red chilies and glowing aromatic spice swirls' },
  @{ id = 'sys_dish_minesweeper_cloche'; name = '菜譜研發銀罩'; desc = 'polished antique silver-and-gold dome dish cloche lifting slightly to release appetizing golden steam swirls and sparkle flecks' },
  @{ id = 'sys_news_pacman_horn'; name = '頭版廣告銅鑼'; desc = 'gleaming hammered brass announcer hand gong with crimson ribbon-wrapped mallet emitting lively golden sound wave rings' },
  @{ id = 'sys_restroom_pillow'; name = '員工休息室茶歇'; desc = 'cozy embroidered jade silk headrest pillow beside a steaming purple-clay teacup and folded warm cotton towel on a tiny wooden tray' }
)
foreach ($sy in $systemIcons) {
  $seedCounter += 131
  Add-Task -Id $sy.id -Server 'remote' -Block 14 -Category 'system_ui' -Title ("系統·{0}" -f $sy.name) `
    -OutputPath ("assets/icons/systems/{0}.png" -f $sy.id) -Width 512 -Height 512 -Transparent $true `
    -Pipeline 'z_image_turbo' -RequiresGguf $false `
    -Prompt ("{0}, {1}" -f $sy.desc, $styleIcon) -Seed $seedCounter
}

$casinoIcons = @(
  @{ id = 'casino_blackjack'; name = '廿一點牌局'; desc = 'fanned pair of vintage lacquered ivory-and-gold ornamental playing cards resting beside antique bronze cash coins on crimson silk' },
  @{ id = 'casino_mahjong'; name = '麻將雀局'; desc = 'pair of gleaming carved ivory and jade-backed traditional Chinese mahjong tiles with subtle bamboo motif, no text or numerals' },
  @{ id = 'casino_texas'; name = '德州撲克籌碼'; desc = 'neatly stacked royal crimson, jade green and gilded gold lacquered gaming chip tokens beside gleaming golden sycee ingot' }
)
foreach ($ci in $casinoIcons) {
  $seedCounter += 137
  Add-Task -Id $ci.id -Server 'remote' -Block 14 -Category 'casino_ui' -Title ("賭坊·{0}" -f $ci.name) `
    -OutputPath ("assets/icons/casino/{0}.png" -f $ci.id) -Width 512 -Height 512 -Transparent $true `
    -Pipeline 'z_image_turbo' -RequiresGguf $false `
    -Prompt ("{0}, {1}" -f $ci.desc, $styleIcon) -Seed $seedCounter
}

$battleSkills = @(
  @{ id = 'skill_guard'; name = '廚師·護衛'; desc = 'circular RPG combat skill icon showing a sturdy golden-rimmed iron wok lid raised as a protective shield emitting warm amber barrier aura' },
  @{ id = 'skill_iron_wok'; name = '廚師·鐵鍋震擊'; desc = 'circular RPG combat skill icon showing a heavy forged black-iron wok crashing down unleashing blazing orange shockwave rings' },
  @{ id = 'skill_chef_strike'; name = '廚師·鐵鏟重擊'; desc = 'circular RPG combat skill icon showing a gleaming broad steel cooking spatula slashing diagonally with fiery gold motion arc' },
  @{ id = 'skill_swift_attack'; name = '跑堂·迅捷攻擊'; desc = 'circular RPG combat skill icon showing swift emerald wind-blade streaks flashing across a white porcelain serving saucer' },
  @{ id = 'skill_waiter_art'; name = '跑堂·穿花上菜連擊'; desc = 'circular RPG combat skill icon showing dazzling swirling crimson-and-gold ribbon combo arcs encircling a flying serving tray' },
  @{ id = 'skill_serve_heal'; name = '跑堂·上菜補給'; desc = 'circular RPG combat skill icon showing a steaming emerald-jade herbal soup bowl radiating soft healing golden droplets and leaves' }
)
foreach ($bsk in $battleSkills) {
  $seedCounter += 139
  Add-Task -Id $bsk.id -Server 'remote' -Block 14 -Category 'battle_skills' -Title ("戰技·{0}" -f $bsk.name) `
    -OutputPath ("assets/icons/battle/{0}.png" -f $bsk.id) -Width 512 -Height 512 -Transparent $true `
    -Pipeline 'z_image_turbo' -RequiresGguf $false `
    -Prompt ("{0}, {1}" -f $bsk.desc, $styleIcon) -Seed $seedCounter
}

# Approved Block 18 (12): Animated Sprite Sheets (requires ComfyUI-GGUF on 172.18.30.155:8188)
$sprites = @(
  @{ id = 'chef_m_wok'; name = '男廚師·炒鍋動作序列'; desc = 'male Song-dynasty chef tossing an iron wok' },
  @{ id = 'chef_m_prep'; name = '男廚師·執碼傳菜序列'; desc = 'male Song-dynasty chef prepping and carrying dishes' },
  @{ id = 'chef_f_wok'; name = '女廚師·炒鍋動作序列'; desc = 'female Song-dynasty chef tossing an iron wok' },
  @{ id = 'chef_f_prep'; name = '女廚師·執碼傳菜序列'; desc = 'female Song-dynasty chef prepping and carrying dishes' },
  @{ id = 'waiter_m_walk'; name = '男跑堂·端菜行走序列'; desc = 'male Qing-dynasty waiter walking with serving tray' },
  @{ id = 'waiter_m_tea'; name = '男跑堂·奉茶收銀序列'; desc = 'male Qing-dynasty waiter pouring tea and tending counter' },
  @{ id = 'waiter_f_walk'; name = '女跑堂·端菜行走序列'; desc = 'female Qing-dynasty waitress walking with serving tray' },
  @{ id = 'waiter_f_tea'; name = '女跑堂·奉茶收銀序列'; desc = 'female Qing-dynasty waitress pouring tea and tending counter' },
  @{ id = 'patron_m_sheet'; name = '一般男茶客·行走入座序列'; desc = 'male ancient Chinese teahouse patron walking and sitting' },
  @{ id = 'patron_f_sheet'; name = '一般女茶客·行走入座序列'; desc = 'female ancient Chinese teahouse patron walking and sitting' },
  @{ id = 'vip_m_sheet'; name = '挑剔貴客男·動作序列'; desc = 'wealthy male noble VIP patron holding a folding fan' },
  @{ id = 'vip_f_sheet'; name = '挑剔貴客女·動作序列'; desc = 'wealthy female noble VIP patron in silk attire' }
)
foreach ($sp in $sprites) {
  $seedCounter += 79
  Add-Task -Id ("sprite_{0}" -f $sp.id) -Server 'remote' -Block 6 -Category 'sprite_sheet' -Title ("精靈圖·{0}" -f $sp.name) `
    -OutputPath ("assets/sprites/{0}.png" -f $sp.id) -Width 1024 -Height 1024 -Transparent $true `
    -Pipeline 'sprite_generator' -RequiresGguf $true `
    -Prompt ("isometric 4x4 game character animation sprite sheet, {0}, warm hand-painted Song-Ming dynasty RPG sprite art, crisp dark outline, transparent background, consistent proportions across frames, strictly no text, no watermark" -f $sp.desc) -Seed $seedCounter
}

$localTasks = @($tasks | Where-Object { $_.server -eq 'local' })
$remoteTasks = @($tasks | Where-Object { $_.server -eq 'remote' })
$avatarTasks = @($tasks | Where-Object { $_.category -like 'avatar_*' })
$approvedTasks = @($tasks | Where-Object { $_.approved -eq $true })
$heldTasks = @($tasks | Where-Object { $_.approved -ne $true })

$payload = [ordered]@{
  version = 6
  style = '仙劍客棧風 (visual-only English prompt)'
  generatedAt = (Get-Date).ToString('o')
  approvedCategories = @('dish', 'decoration', 'scene', 'texture', 'map_card', 'equipment', 'furniture', 'kitchen_area', 'interior_design', 'avatar_pilot', 'customer_movement', 'chef_movement', 'waiter_movement', 'ingredient', 'boss', 'fish', 'event', 'patron', 'role', 'rank', 'ui', 'currency', 'facility_scene', 'season_festival', 'system_ui', 'casino_ui', 'battle_skills', 'avatar_red_chamber', 'avatar_water_margin_1', 'avatar_water_margin_2', 'sprite_sheet')
  servers = [ordered]@{
    local = 'http://127.0.0.1:8188'
    remote = 'http://172.18.30.155:8188'
  }
  totals = [ordered]@{
    all = $tasks.Count
    approved = $approvedTasks.Count
    unapproved = $heldTasks.Count
    local = $localTasks.Count
    remote = $remoteTasks.Count
    characters = $avatarTasks.Count
  }
  tasks = $tasks
}

$json = $payload | ConvertTo-Json -Depth 6
[System.IO.File]::WriteAllText($queuePath, $json, [System.Text.UTF8Encoding]::new($false))

Write-Output ("Queue built: {0}" -f $queuePath)
Write-Output ("Totals -> All: {0} | Approved: {1} | Held: {2} | Characters: {3}" -f $tasks.Count, $approvedTasks.Count, $heldTasks.Count, $avatarTasks.Count)
for ($b = 1; $b -le 18; $b++) {
  $grp = @($approvedTasks | Where-Object { $_['block'] -eq $b })
  $doneN = @($grp | Where-Object { $_['status'] -eq 'done' }).Count
  $pendN = @($grp | Where-Object { $_['status'] -eq 'pending' }).Count
  $cats = (($grp | ForEach-Object { $_['category'] } | Select-Object -Unique) -join ',')
  Write-Output ("  Approved Block {0,2} ({1}): total={2} (done={3}, pending={4})" -f $b, $cats, $grp.Count, $doneN, $pendN)
}
