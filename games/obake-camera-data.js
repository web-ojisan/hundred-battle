/* おばけカメラ：あめの よるの がっこうたんけん — データ
   セリフ・画面・タッチ場所・おばけ・進行は、すべてこのファイルで直せます。
   （index.html をファイルから直接開いても読めるように、JSON ではなく JS にしています）

   ■ セリフの書き方（scripts の中の文字列）
     "N：…"            ナレーション（名前なし）
     "きみ：「…」"      話す人の名前つき（「」は表示のときに外します）
                       ※「きみ」は しゅじんこう。タイトルで きめた なまえ（さいしょは けいすけ）で 表示します
     "（…）"            ト書き。そのまま小さく表示します（表示したくない演出は命令だけにする）
     【…】              ボタン名などの強調（黄色）
     1行は20文字以内。長いと画面で折り返します（空白のところで折り返し）。

   ■ 命令（{do:'…'}）
     scene     画面を切りかえる（暗転つき・ここで自動セーブ）   {do:'scene', id:'gate'}
     thunder   カミナリ（far:true でとおくのゴロゴロだけ）
     sfx       効果音 name: knock / piano / steps / click / rainstop
     rain      雨音 on:true / false
     wait      ms だけ待つ
     hide/show 小道具（props）や光（glows）を消す／出す（props に img を書くと 絵で 出る）        {do:'show', id:'win2'}
     item      アイテムを光らせて見せる（読むパート用）         {do:'item', label:'…'}
     items_off 見せたアイテムを片づける
     light_btn 【かいちゅうでんとう】ボタンを出して、押されるまで待つ
     explore   たんけん。spots の中から need か所しらべたら次へ
     pass      かげが通りすぎる                                   {do:'pass', ghost, from:[x,y], to:[x,y], ms}
     shine     ライトで spot を照らすまで待つ
     camera_btn【カメラ】ボタンを出して、押されたらカメラをかまえる（look:[x,y] を見る）
     ghost     おばけのかげを出す                                 {do:'ghost', id, at:[x,y], scale}
     tilt      おばけが かおを かたむける
     banner    大きな文字
     battle    カメラパート（既存）。guide はバトル中に上に出す説明
     photo_btn 【しゃしんを みる】ボタン → とった写真を出す（以降のセリフは写真の上に出る）
     photo_off 写真をとじる
     note      かんさつノートを出す（lines を書く）
     title     タイトルコール
     goto      じゆうに あるける 画面へ（ここから先は scenes の exits / spots / ghost で動く）
     end       ここまでの しさくばん（つづく）

   ■ じゆうに あるける 画面（ろうか・へや）
     exits   ドアの ふだ。ライトで てらすと 見えて、タッチで いどう。{to, x,y,w,h, label, need:'ひつようなもの', msg:'たりないときの セリフ'}
             need は flags（sora など）か items の名前。行き先が まだ ない ときは「じゅんびちゅう」と出る
     spots   しらべる 場所。lines：しらべた ときの セリフ
             give:'item名'（もちものを てにいれる）/ num:{n:8, where:'…'}（すうじを メモする）
             again：てにいれた あとに もういちど しらべた ときの セリフ
     ghost   この へやの おばけ（いなければ 書かない）
     enter   おばけが いるとき、カメラパートの まえの セリフ
     won     おばけを とった あとの セリフ
     lose    にげかえった ときの セリフ（なければ common.lose）
     first   おばけの いない へやに はじめて 入ったときの セリフ
     revisit 2かいめ いこうに 入ったときの セリフ（なくてもよい）
     thunder [さいしょう, さいだい] びょうごとに カミナリ

   ■ 座標
     背景は横2400×たて900 のパノラマ座標。view はその画面の まん中の x。
*/
window.OBAKE_DATA = {

/* ===== 画面 ===== */
scenes: {
  day_hall: {
    name: 'ひるやすみの ろうか', sub: 'きんようび',
    img: 'img/obake-camera/bg-hiru-rouka.jpg',
    view: 1200, amb: 'quiet', bright: true,
    props: [
      { id: 'riku', img: 'img/obake-camera/riku.webp', x: 1500, y: 290, w: 240, h: 600 },   /* リクくん（4ねんせい） */
    ],
  },
  my_room: {
    name: 'じぶんの へや', sub: 'その よる',
    img: 'img/obake-camera/bg-myroom.jpg',
    view: 1200, amb: 'room',   /* 絵が スタンドの あかりだけなので dark は つけない */
  },
  gate: {
    name: 'こうもんの まえ', sub: 'よるの 8じ',
    img: 'img/obake-camera/bg-gate.jpg',
    view: 1200, amb: 'outside',
    /* glows はマスクの外でも見える光（絵の こうしゃの まどに あわせてある） */
    glows: [
      { id: 'win1', x: 976, y: 343, w: 64, h: 32, color: '#ffe9a8', on: true },    /* 3かいの まど */
      { id: 'win2', x: 1236, y: 419, w: 52, h: 32, color: '#c9f0ff', on: false },  /* 2かいの まど */
    ],
  },
  entrance: {
    name: 'しょうこうぐち', sub: 'よるの がっこう',
    img: 'img/obake-camera/bg-genkan.jpg',
    view: 1000, amb: 'genkan', dark: true, lightOff: true,   /* lightOff：まっくらから はじまる */
    props: [
      { id: 'kasa', x: 1420, y: 560, w: 130, h: 190, color: '#3c6e8f', label: 'かさたて' },
      { id: 'board', x: 1230, y: 150, w: 110, h: 170, color: '#7d6a3d', label: 'けいじばん' },
    ],
    glows: [
      { id: 'exit', x: 1380, y: 110, w: 150, h: 44, color: '#3dff8a', on: true, label: 'ひじょうぐち' },
    ],
    spots: {
      getabako: { x: 480, y: 420, w: 480, h: 300, label: 'げたばこ',
        lines: ['N：ぬれた くつが 1そく。', 'N：……ほかにも だれか きてる？'] },
      kasa: { x: 1400, y: 540, w: 170, h: 230, label: 'かさたて',
        lines: ['N：かさから、まだ しずくが おちてる。'] },
      board: { x: 1210, y: 130, w: 150, h: 210, label: 'けいじばん',
        lines: ['N：『ろうかは はしらない』', 'N：……よるも まもろう。'] },
      window: { x: 580, y: 20, w: 620, h: 360, label: 'まど', lines: [] },
    },
  },

  /* ---------- ここから じゆうに あるける 画面（セリフは （かり） です） ---------- */
  hall1: {
    name: '1かいの ろうか', sub: 'よるの がっこう',
    img: 'img/obake-camera/bg-rouka1.jpg', view: 1200, amb: 'rouka', dark: true, thunder: [12, 25],
    exits: [
      { to: 'room1', x: 520, y: 330, w: 150, h: 260, label: '← きょうしつ1' },   /* ひだりの おくへ のびる ろうか */
      { to: 'room2', x: 1048, y: 330, w: 100, h: 300, label: 'きょうしつ2' },     /* まん中の ドア */
      { to: 'hall2', x: 1310, y: 470, w: 290, h: 260, label: '↑ 2かいへ' },       /* みぎの かいだん */
    ],
    first: [
      'N：（かり）1かいの ろうか。',
      'N：（かり）ドアの ふだを タッチすると、そこへ いけるよ。',
    ],
  },
  room1: {
    name: 'きょうしつ1', sub: '1かい',
    img: 'img/obake-camera/bg-kyo2.jpg', view: 1200, amb: 'def', dark: true, thunder: [15, 30],
    exits: [ { to: 'hall1', x: 586, y: 186, w: 218, h: 454, label: '← ろうかへ' } ],
    first: [
      'N：（かり）きょうしつ1。だれも いない。',
      'N：（かり）ライトで てらして、しらべてみよう。',
    ],
    spots: {
      locker: { x: 840, y: 300, w: 980, h: 310, label: 'ロッカー',
        lines: ['N：（かり）ランドセルが ならんでいる。'] },
      art: { x: 840, y: 160, w: 980, h: 110, label: 'え',
        lines: ['N：（かり）みんなの かいた えだ。'] },
      desk: { x: 1480, y: 690, w: 300, h: 200, label: 'つくえ',
        lines: ['N：（かり）つくえの うえに プリントが ある。'], give: 'print',
        again: ['N：（かり）もう なにも ない。'] },
    },
  },
  room2: {
    name: 'きょうしつ2', sub: '1かい',
    img: 'img/obake-camera/bg-kyo1.jpg', view: 1200, amb: 'def', dark: true, thunder: [15, 30],
    exits: [ { to: 'hall1', x: 586, y: 186, w: 218, h: 454, label: '← ろうかへ' } ],
    ghost: 'keshikeshi',
    enter: [
      'N：（かり）こくばんの まえで、なにかが うごいた。',
      'きみ：「（かり）カメラを かまえよう！」',
    ],
    won: [
      'N：（かり）ケシケシは、しずかに きえていった。',
      'きみ：「（かり）しょうこ、2まいめ！」',
      'N：（かり）へやを しらべてみよう。',
    ],
    revisit: ['N：（かり）きょうしつ2。もう しずかだ。'],
    spots: {
      board: { x: 850, y: 130, w: 800, h: 310, label: 'こくばん',
        lines: ['N：（かり）こくばんに 大きく「8」と かいてある。', 'きみ：「（かり）メモしておこう。」'],
        num: { n: 8, where: 'きょうしつ2の こくばん' },
        again: ['N：（かり）「8」と かいてある。'] },
      desk: { x: 1140, y: 460, w: 240, h: 180, label: 'きょうたく',
        lines: ['N：（かり）きょうたくの なかに、しろい シーツが ある。'], give: 'sheet',
        again: ['N：（かり）もう なにも ない。'] },
      clock: { x: 1210, y: 40, w: 90, h: 90, label: 'とけい',
        lines: ['N：（かり）とけいの はりは、8じを さしている。'] },
    },
  },
  /* トイレ：花子さん（パーツで うごく おばけ）の どうさ かくにん用。
     まだ ろうかから つながっていない。obake-camera.html?room=toilet で ちょくせつ 入れる */
  toilet: {
    name: '3がいの トイレ', sub: 'よるの がっこう',
    img: 'img/obake-camera/bg-toilet.jpg', view: 1450, amb: 'toilet', dark: true, thunder: [15, 30],
    exits: [ { to: 'hall1', x: 600, y: 200, w: 200, h: 440, label: '← ろうかへ' } ],
    ghost: 'hanako',
    enter: [
      'N：（かり）3ばんめの ドアが、ひとりでに あいた。',
      'きみ：「（かり）は、はなこさん……？」',
    ],
    won: [
      'N：（かり）はなこさんは、しずかに きえていった。',
      'きみ：「（かり）しょうこ、とれた……！」',
    ],
    revisit: ['N：（かり）トイレ。もう しずかだ。'],
    spots: {
      mirror: { x: 860, y: 160, w: 400, h: 240, label: 'かがみ',
        lines: ['N：（かり）かがみに、じぶんの かおが うつっている。'] },
    },
  },
  /* りかしつ：じんたいもけい（パーツで うごく おばけ）の どうさ かくにん用。
     まだ ろうかから つながっていない。obake-camera.html?room=rika で ちょくせつ 入れる */
  rika: {
    name: 'りかしつ', sub: 'よるの がっこう',
    img: 'img/obake-camera/bg-rika.jpg', view: 1300, amb: 'def', dark: true, thunder: [15, 30],
    exits: [ { to: 'hall1', x: 590, y: 190, w: 210, h: 450, label: '← ろうかへ' } ],
    ghost: 'jintai',
    enter: [
      'N：（かり）たなの よこで、カタ……と おとが した。',
      'きみ：「（かり）じんたいもけいが、うごいた……！？」',
    ],
    won: [
      'N：（かり）じんたいもけいは、もとの ばしょで うごかなくなった。',
      'きみ：「（かり）しょうこ、とれた……！」',
    ],
    revisit: ['N：（かり）りかしつ。もう しずかだ。'],
    spots: {
      shelf: { x: 870, y: 130, w: 640, h: 450, label: 'たな',
        lines: ['N：（かり）くすりの びんが ならんでいる。'] },
    },
  },
  /* おんがくしつ：しょうぞうが（パーツで うごく おばけ）の どうさ かくにん用。
     まだ ろうかから つながっていない。obake-camera.html?room=ongaku で ちょくせつ 入れる */
  ongaku: {
    name: 'おんがくしつ', sub: 'よるの がっこう',
    img: 'img/obake-camera/bg-ongaku.jpg', view: 1350, amb: 'def', dark: true, thunder: [15, 30],
    exits: [ { to: 'hall1', x: 590, y: 200, w: 205, h: 440, label: '← ろうかへ' } ],
    ghost: 'shozo',
    enter: [
      'N：（かり）ポロン……。だれも いない ピアノが なった。',
      'きみ：「（かり）かべの えが、こっちを みてる……！」',
    ],
    won: [
      'N：（かり）しょうぞうがは、もとの かべに もどった。',
      'きみ：「（かり）しょうこ、とれた……！」',
    ],
    revisit: ['N：（かり）おんがくしつ。もう しずかだ。'],
    spots: {
      piano: { x: 1580, y: 300, w: 500, h: 320, label: 'ピアノ',
        lines: ['N：（かり）ふたの あいた グランドピアノ。'] },
    },
  },
},

/* ===== もちもの（なまえと、メモちょうに 出す せつめい） ===== */
items: {
  light:  { label: 'かいちゅうでんとう' },
  note:   { label: 'かんさつノート' },
  camera: { label: 'ふるい カメラ' },
  print:  { label: 'プリント', text: '（かり）「こくばん → ロッカー → ピアノ」と かいてある。' },
  sheet:  { label: 'シーツ' },
},

/* ===== すうじ（ダイヤルじょう）：ぜんぶで いくつ あるか ===== */
numbers: { total: 3 },

/* ===== どこでも つかう セリフ ===== */
common: {
  lose: ['N：こわくて、ろうかへ にげだした……。', 'N：なんどでも はいりなおせるよ。'],
},

/* ===== おばけ =====
   img / shadow：あとで差しかえる画像（null の間は仮の絵）
   hits：シャッターを何回 当てたら かげが はがれるか（ふつうは3）
   approach：ちかづく はやさ（0 だと ちかづかない）
   x, y：バトルの まんなか / sway：左右に ゆれる はば / fq：ゆれる はやさ
   size：おおきさ（1 で たかさ 400）/ face：かおの たかさ（0=あたま 1=あし）

   ■ パーツで うごく おばけ（rig）
     rig を 書くと、1まい絵の かわりに パーツを かさねて うごかす。
       dir    パーツ画像の フォルダ
       stage  もとの 絵の 大きさ（layout.json の stage）
       parts  layout.json の parts を そのまま。うしろに かさなる ものから じゅんに 書く。
              [ファイル名, left, top, width, height, かんせつの x, y]（かんせつ なしは 書かない）
              名前が aura / left_arm / right_arm / skirt / lower / head / torso なら、きまった うごきが つく
              aura と frame（がくぶち）は、かげの あいだも 黒く ならない
       attack おそいかかる しゅんかんの 1まい絵（しろい 背景）。ちかづききったとき 画面いっぱいに 出る
              （こわさ「ひかえめ」の ときは 出ない）
       kind   うごきの しゅるい（なければ ふわふわ）。'mokei' ＝ かんせつが カクカク けいれんする
              'gaku' ＝ かべの がくぶちが ゆれて、中の 人が うでを のばしてくる
              'yura' ＝ 1まい絵が ういて ゆっくり ゆれるだけ（おそってこない おばけ用）
       tint   うしろに ただよう もやの 色（なければ むらさき）*/
ghosts: {
  mado: {
    name: 'まどの おばけ', img: null, color: '#bfe8ff',
    hits: 1, approach: 0, x: 890, y: 225, sway: 200, dash: 0, fq: 1.4, size: .78, face: .42,
    /* 男の子の れい：1まい絵。おそってこないので、ういて すこし ゆれるだけ */
    rig: {
      dir: 'img/obake-camera/', kind: 'yura', tint: 'rgba(120,190,230,.45)',
      stage: { width: 786, height: 1081 },
      parts: { figure: ['mado.webp', 0, 0, 786, 1081, 393, 1081] },
    },
  },
  keshikeshi: {
    name: 'ケシケシ', img: null, color: '#ffd3e2',
    hits: 3, approach: .10, x: 1200, y: 430, sway: 220, dash: 240, fq: 2.2, size: 1, face: .38,
  },
  hanako: {
    name: 'トイレの はなこさん', img: null, color: '#c9b8e8',
    hits: 3, approach: .10, x: 1900, y: 430, sway: 160, dash: 200, fq: 2.2, size: 1, face: .16,
    rig: {
      dir: 'img/obake-camera/hanako/',
      stage: { width: 1080, height: 1438 },
      parts: {
        aura:      ['aura.webp',      28,  33, 1038, 1358],
        left_arm:  ['left_arm.webp',  64, 368,  357,  465, 315,  32],
        right_arm: ['right_arm.webp', 621, 365,  391,  454,  44,  32],
        skirt:     ['skirt.webp',    247, 643,  555,  724, 280,  19],
        head:      ['head.webp',     379,  55,  282,  317, 144, 295],
        torso:     ['torso.webp',    406, 365,  232,  298],
      },
      attack: 'attack.webp',
    },
  },
  jintai: {
    name: 'じんたいもけい', img: null, color: '#b8d8e8',
    hits: 3, approach: .10, x: 1700, y: 420, sway: 150, dash: 220, fq: 2.2, size: 1.05, face: .12,
    rig: {
      dir: 'img/obake-camera/jintai/', kind: 'mokei', tint: 'rgba(40,150,190,.55)',
      stage: { width: 770, height: 1022 },
      parts: {
        lower:     ['lower.webp',     172, 463, 361, 559, 180,  20],
        left_arm:  ['left_arm.webp',    0, 228, 274, 364, 250,  30],
        right_arm: ['right_arm.webp', 440, 226, 330, 333,  28,  32],
        torso:     ['torso.webp',     248, 200, 214, 284],
        head:      ['head.webp',      259,   0, 173, 233,  86, 215],
      },
      attack: 'attack.webp',
    },
  },
  shozo: {
    name: 'しょうぞうがの おばけ', img: null, color: '#d8d8e8',
    hits: 3, approach: .10, x: 1650, y: 360, sway: 150, dash: 200, fq: 2.0, size: 1.1, face: .31,
    rig: {
      dir: 'img/obake-camera/shozo/', kind: 'gaku', tint: 'rgba(90,170,220,.5)',
      stage: { width: 899, height: 992 },
      parts: {
        frame:     ['frame.webp',      69,   0, 711, 942, 355,  10],
        left_arm:  ['left_arm.webp',    0, 471, 309, 521, 270,  45],
        right_arm: ['right_arm.webp', 534, 478, 365, 505,  45,  45],
        torso:     ['torso.webp',     275, 429, 313, 520],
        head:      ['head.webp',      267, 133, 320, 358, 165, 330],
      },
      attack: 'attack.webp',
    },
  },
},

/* ===== ストーリー ===== */
scripts: {
  intro: [
    /* --- プロローグ1　金曜日の昼休み --- */
    { do: 'scene', id: 'day_hall' },
    'N：きんようびの ひるやすみ。',
    'リク：「なあ、しってるか？」',
    'N：ミニじどうかいかんで いっしょの、4ねんせいの リクくんだ。',
    'リク：「よるの がっこうにはな、おばけが でるんだぜ。」',
    'リク：「おんがくしつの ピアノが、ひとりでに なるんだって。」',
    'リク：「3がいの トイレからは、こえが きこえるんだって……。」',
    'きみ：「……っ。」',
    'リク：「あ、いま ビクッて した！ こわがり〜！」',
    'きみ：「こ、こわくないよ！」',
    'きみ：「おばけなんて、かがくてきに いないもん！」',
    'リク：「じゃあ、よるの がっこうで しゃしん とってこいよ。」',
    'リク：「できなかったら、こわがりで けってい〜！」',
    'きみ：「……とってくるよ！」',
    'きみ：「なにも うつらなかったら……」',
    'きみ：「おばけは いないって、しょうめい できる！」',
    { do: 'hide', id: 'riku' },
    '（リクくんは わらいながら いってしまう）',
    'きみ：「……いって しまった。」',
    { do: 'thunder', far: true },
    '（ゴロゴロ……とおくで カミナリ）',

    /* --- プロローグ2　その夜、じぶんのへや --- */
    { do: 'scene', id: 'my_room' },
    'N：その よる。あめが ふりだした。',
    'N：つくえの うえに、じゅんびした ものが ならんでいる。',
    { do: 'item', label: 'かいちゅうでんとう', icon: 'light' },
    'N：かいちゅうでんとう。',
    { do: 'item', label: 'かんさつノート', icon: 'note' },
    'N：かんさつノート。',
    { do: 'item', label: 'ふるい カメラ', icon: 'camera' },
    'N：おじいちゃんに もらった、ふるい カメラ。',
    'きみ：「おじいちゃんは いつも いってた。」',
    'きみ：「かがくしゃは、じぶんの めで たしかめるんだって。」',
    'N：カメラの ケースに、おじいちゃんの メモが はさまっている。',
    'N：『みえない ものも、うつる ことが ある』',
    'きみ：「……どういう いみだろう。」',
    'きみ：「よし。いってきます……こっそり。」',
    { do: 'items_off' },

    /* --- ① 校門前 --- */
    { do: 'scene', id: 'gate' },
    'N：ザー ザー ザー。',
    'N：よるの 8じ。',
    'きみ：「よるの がっこうって、こんなに くらいんだ……。」',
    { do: 'thunder' },
    '（ピカッ！ ゴロゴロ……）',
    'きみ：「ひゃっ！」',
    { do: 'show', id: 'win2' },
    'N：そのとき、2かいの まどが ぼんやり ひかった。',
    'きみ：「……だれか、いるの？」',
    'N：もんは、すこしだけ あいていた。',
    'きみ：「か、かがくしゃは にげない……！」',

    /* --- ② 昇降口（チュートリアル） --- */
    { do: 'scene', id: 'entrance' },
    'N：しょうこうぐちに はいった。',
    'N：まっくらで、なにも みえない。',
    'N：【かいちゅうでんとう】を タッチしよう。',
    { do: 'light_btn' },
    'きみ：「ちょっとだけ、みえた……。」',
    'N：ゆびで うごかすと、てらす ばしょが かわるよ。',
    'N：きになる ところを てらして、タッチしてみよう。',
    { do: 'explore', spots: ['getabako', 'kasa', 'board'], need: 2 },
    { do: 'rain', on: false },
    { do: 'wait', ms: 900 },
    { do: 'pass', ghost: 'mado', from: [300, 200], to: [1300, 230], ms: 1600 },
    'きみ：「……いま、なにか うごいた？」',
    'N：まどを てらしてみよう。',
    { do: 'shine', spot: 'window' },
    'きみ：「なにも いない……。きのせい、だよね。」',
    { do: 'sfx', name: 'knock' },
    '（コン……コン……）',
    'N：まどを、そとから だれかが たたいている。',
    'きみ：「……っ！」',
    'N：そのとき、メモの ことばを おもいだした。',
    'N：『みえない ものも、うつる ことが ある』',
    'きみ：「……カメラ。」',
    'N：【カメラ】を タッチして、のぞいてみよう。',
    { do: 'ghost', id: 'mado', at: [890, 225], scale: .82 },
    { do: 'camera_btn', look: [890, 230] },
    'きみ：「で……でたあああ！」',
    { do: 'tilt' },
    '（かげが ゆっくり かおを かたむける）',
    'きみ：「ほ、ほんとに いた……！」',
    'きみ：「お、おちつけ……。かがくしゃは……」',
    'きみ：「しょうこを、とるんだ！」',
    { do: 'banner', text: 'しゃしんを とって、\nしょうこを のこせ！' },
    { do: 'battle', ghost: 'mado', tutorial: true,
      guide: ['わくを ゆびで うごかして、', 'おばけを わくの なかに いれよう。', 'はいったら【パシャ】！'] },
    { do: 'rain', on: true },
    'きみ：「き……きえた？」',
    'N：【しゃしんを みる】を タッチしよう。',
    { do: 'photo_btn' },
    'きみ：「うつってる……！」',
    'きみ：「しょうこ、ゲット！」',
    { do: 'photo_off' },
    { do: 'note', title: 'きろく1',
      lines: ['おばけは、めでは みえない。', 'カメラだと みえる。しゃしんに うつる。', 'フラッシュを あびると、きえる。'] },
    'N：かんさつノートに かいた。',
    'N：『きろく1：おばけは、めでは みえない。』',
    'N：『カメラだと みえる。しゃしんに うつる。』',
    'N：『フラッシュを あびると、きえる。』',
    { do: 'note_off' },
    'きみ：「カメラで とったら、おばけが きえた……？」',
    'きみ：「じゃあ、カメラが あれば……」',
    'きみ：「こわく ない……かも？」',
    { do: 'sfx', name: 'piano' },
    '（ポロン……2かいから ピアノの音）',
    'きみ：「……やっぱり、ちょっと こわい。」',
    'きみ：「でも、しょうこを たくさん あつめたら……」',
    'きみ：「リクくんだって、みとめるはず！」',
    { do: 'sfx', name: 'steps' },
    '（足音が ろうかの おくへ むかう）',

    /* --- タイトルコール --- */
    { do: 'title', text: 'あめの よるの\nがっこうたんけん' },   /* \n で改行 */
    { do: 'goto', id: 'hall1' },
  ],
},
};
