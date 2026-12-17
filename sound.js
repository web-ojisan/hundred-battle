// おやこアーケード 共通サウンド（効果音＋BGM）
// 各ゲームで <script src="../sound.js"></script> を読み込むと、window.Sound が使える。
//
// ■ 効果音
//   Sound.play('pinpon');                 // ライブラリの効果音を名前で鳴らす
//   Sound.play('finish', { timeUp: true }); // オプション付き
//   Sound.tone(880, .1);                   // 単音: tone(周波数, 長さ, 遅延, 波形, 音量)
//   Sound.sfx.define('myhit', S => { S.tone(220, .2, 0, 'sawtooth', .1); }); // ゲーム固有の音を追加
//   Sound.sfx.define('sword', { src: 'games/img/swordattak.mp3', vol: .8 });  // mp3（パスはサイトのルート基準）
//
// ■ BGM
//   Sound.bgm.play('race', { danger: () => timeLeft <= 10 ? 2 : timeLeft <= 30 ? 1 : 0 });
//   Sound.bgm.stop();
//   danger（0〜2）で テンポ・キーが上がり、2 でラストの警告ピコピコが鳴る。
//   tempo / pitch を関数で渡せば個別に上書きできる。
//   mp3 の曲は Sound.bgm.define('name', { src: 'audio/xxx.mp3', vol: .6 }) で登録して同じ play() で鳴らす。
//
// ■ その他
//   Sound.unlock()            … iPad/iPhone 用。最初のタップで自動で呼ばれるので普段は不要。
//   Sound.enable('sfx'|'bgm', bool) / Sound.volume('sfx'|'bgm'|'master', 0〜1)
//   Sound.preload('sword', ...) … mp3 を先に読み込んでおく（効果音名 or BGM名）
//
// ※ 新しい音を作ったら、ほかのゲームでも使えるようにこのファイルのライブラリに足していくこと。
//   一覧は jukebox.html（トップのフッターの🎵）で試聴できる。
(function () {
  'use strict';

  // sound.js の置き場所（＝サイトのルート）。mp3 のパスはここからの相対で解決する。
  var BASE = (function () {
    var s = document.currentScript && document.currentScript.src;
    return s ? s.replace(/[^/]*$/, '') : '';
  })();
  function resolve(src) { return /^(https?:|data:|blob:|\/)/.test(src) ? src : BASE + src; }

  var ctx = null, master = null, buses = {}, enabled = { sfx: true, bgm: true }, vols = {};

  // iPad/iPhone：マナーモード（消音スイッチ）中でも効果音が鳴るようにする（対応している Safari だけ）
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}

  function getCtx() {
    try {
      if (!ctx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
        master = ctx.createGain(); master.connect(ctx.destination);
        buses.master = master;
        buses.sfx = ctx.createGain(); buses.sfx.connect(master);
        buses.bgm = ctx.createGain(); buses.bgm.connect(master);
        Object.keys(vols).forEach(function (k) { if (buses[k]) buses[k].gain.value = vols[k]; });
      }
      // iOS は画面ロック・アプリ切り替え・通知音などのあと 'suspended' か 'interrupted' で止まるので、どちらでも再開を頼む
      if (ctx.state !== 'running' && ctx.state !== 'closed') { var pr = ctx.resume(); if (pr && pr.catch) pr.catch(function () {}); }
      return ctx;
    } catch (e) { return null; }
  }
  function bus(name) { getCtx(); return buses[name] || buses.sfx; }

  // iOS はユーザー操作の中でないと音を出させてくれない。最初の1回だけでなく、止まっていればタップのたびに
  // その場で再開して無音を1サンプル鳴らす（途中で止められても、次のタップで戻る）
  var unlocked = false, rebuildT = 0;
  function unlock() {
    var c = getCtx(); if (!c) return;
    if (unlocked && c.state === 'running') return;
    try {
      var b = c.createBuffer(1, 1, 22050), s = c.createBufferSource();
      s.buffer = b; s.connect(c.destination); s.start(0);
      unlocked = true;
    } catch (e) {}
    // それでも動き出さないときは（iOS で中断のあと戻らなくなることがある）、BGM が鳴っていなければ作り直す
    clearTimeout(rebuildT);
    rebuildT = setTimeout(function () {
      if (!ctx || ctx.state === 'running' || cur) return;
      try { ctx.close(); } catch (e) {}
      ctx = null; buses = {}; master = null; unlocked = false;
    }, 600);
  }
  ['pointerdown', 'touchend', 'keydown'].forEach(function (ev) {
    document.addEventListener(ev, function () { if (!ctx || ctx.state !== 'running' || !unlocked) unlock(); }, true);
  });
  // 画面に戻ってきたときも再開を試す（ここで戻らなくても、次のタップで戻る）
  function wake() { if (ctx && document.visibilityState === 'visible') getCtx(); }
  document.addEventListener('visibilitychange', wake);
  window.addEventListener('pageshow', wake);
  window.addEventListener('focus', wake);

  // ---------- 音の部品 ----------
  // 単音（減衰する矩形波など）。delay は今からの秒数。
  function tone(freq, dur, delay, type, vol, busName) {
    if (!enabled[busName || 'sfx']) return;
    try {
      var c = getCtx(); if (!c) return;
      var t = c.currentTime + (delay || 0);
      var o = c.createOscillator(), g = c.createGain();
      o.type = type || 'square'; o.frequency.value = freq;
      g.gain.setValueAtTime(vol == null ? .12 : vol, t);
      g.gain.exponentialRampToValueAtTime(.001, t + dur);
      o.connect(g); g.connect(bus(busName)); o.start(t); o.stop(t + dur);
    } catch (e) { /* 音が出せない環境でもゲームは止めない */ }
  }
  // 周波数スイープ（ピューン系）。t は絶対時刻（省略で今）。
  function sweep(f0, f1, dur, opt) {
    opt = opt || {};
    if (!enabled[opt.bus || 'sfx']) return;
    try {
      var c = getCtx(); if (!c) return;
      var t = opt.t != null ? opt.t : c.currentTime + (opt.delay || 0);
      var o = c.createOscillator(), g = c.createGain();
      o.type = opt.type || 'sawtooth';
      o.frequency.setValueAtTime(f0, t);
      o.frequency.exponentialRampToValueAtTime(f1, t + dur * (opt.bend || .93));
      g.gain.setValueAtTime(.001, t);
      g.gain.exponentialRampToValueAtTime(opt.vol == null ? .16 : opt.vol, t + (opt.attack || .05));
      g.gain.exponentialRampToValueAtTime(.001, t + dur);
      o.connect(g); g.connect(bus(opt.bus)); o.start(t); o.stop(t + dur);
    } catch (e) {}
  }
  var noiseBuf = null;
  function noise() {
    var c = getCtx(); if (!c) return null;
    if (!noiseBuf) {
      noiseBuf = c.createBuffer(1, c.sampleRate * .2 | 0, c.sampleRate);
      var d = noiseBuf.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    return noiseBuf;
  }
  // フィルタを通したノイズ（ドラム・ブブー音など）。t は絶対時刻。
  function noiseHit(t, filterType, freq, vol, dur, busName) {
    if (!enabled[busName || 'sfx']) return;
    try {
      var c = getCtx(); if (!c) return;
      var s = c.createBufferSource(); s.buffer = noise();
      var f = c.createBiquadFilter(); f.type = filterType; f.frequency.value = freq;
      var g = c.createGain();
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
      s.connect(f); f.connect(g); g.connect(bus(busName)); s.start(t); s.stop(t + dur);
    } catch (e) {}
  }
  function hat(t, vol, dur, busName) { noiseHit(t, 'highpass', 6500, vol == null ? .03 : vol, dur || .03, busName); }
  function snare(t, vol, busName) { noiseHit(t, 'bandpass', 2000, vol == null ? .07 : vol, .1, busName); }
  function kick(t, vol, busName) {
    if (!enabled[busName || 'sfx']) return;
    try {
      var c = getCtx(); if (!c) return;
      var o = c.createOscillator(), g = c.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(45, t + .12);
      g.gain.setValueAtTime(vol == null ? .13 : vol, t); g.gain.exponentialRampToValueAtTime(.001, t + .15);
      o.connect(g); g.connect(bus(busName)); o.start(t); o.stop(t + .16);
    } catch (e) {}
  }

  // ---------- mp3 などの音声ファイル ----------
  var bufCache = {};
  function load(src) {
    var url = resolve(src);
    if (bufCache[url]) return bufCache[url];
    var c = getCtx();
    if (!c) return Promise.reject(new Error('no audio'));
    bufCache[url] = fetch(url)
      .then(function (r) { if (!r.ok) throw new Error(r.status + ' ' + url); return r.arrayBuffer(); })
      .then(function (ab) {
        // 古い Safari はコールバック形式しか無いので両対応
        return new Promise(function (ok, ng) { var p = c.decodeAudioData(ab, ok, ng); if (p && p.then) p.then(ok, ng); });
      });
    bufCache[url].catch(function () { delete bufCache[url]; });
    return bufCache[url];
  }
  function playBuffer(buf, opt) {
    var c = getCtx(); if (!c) return null;
    var s = c.createBufferSource(), g = c.createGain();
    s.buffer = buf; s.loop = !!opt.loop;
    if (opt.rate) s.playbackRate.value = opt.rate;
    g.gain.value = opt.vol == null ? 1 : opt.vol;
    s.connect(g); g.connect(bus(opt.bus));
    s.start(c.currentTime + (opt.delay || 0));
    return { source: s, gain: g };
  }

  // ---------- 効果音ライブラリ ----------
  var sfxLib = {};
  function defineSfx(name, def) { sfxLib[name] = def; }
  function play(name, opt) {
    if (!enabled.sfx) return;
    var def = sfxLib[name];
    if (!def) { console.warn('[Sound] 未登録の効果音: ' + name); return; }
    if (typeof def === 'function') { if (getCtx()) def(Sound, opt || {}); return; }
    var o = Object.assign({}, def, opt || {}, { bus: 'sfx' });
    load(def.src).then(function (buf) { if (enabled.sfx) playBuffer(buf, o); })
      .catch(function (e) { console.warn('[Sound]', e); });
  }

  // ---------- BGM ----------
  var bgmLib = {};
  var DANGER_TEMPO = [1, 1.18, 1.35], DANGER_PITCH = [1, 1.122, 1.26];
  var cur = null; // 再生中の曲 { name, timer, ... }

  function defineBgm(name, def) { bgmLib[name] = def; }

  function bgmPlay(name, opt) {
    bgmStop();
    if (!enabled.bgm || !name || name === 'off') return;
    var def = bgmLib[name];
    if (!def) { console.warn('[Sound] 未登録のBGM: ' + name); return; }
    var c = getCtx(); if (!c) return;
    opt = opt || {};
    var me = { name: name, opt: opt };
    cur = me;

    if (def.src) { // 音声ファイルのループ
      load(def.src).then(function (buf) {
        if (cur !== me) return;
        me.node = playBuffer(buf, { loop: def.loop !== false, vol: (def.vol == null ? 1 : def.vol) * (opt.vol == null ? 1 : opt.vol), rate: opt.rate, bus: 'bgm' });
      }).catch(function (e) { console.warn('[Sound]', e); });
      return;
    }

    // ステップシーケンサ（16分音符ごとに def.step を呼ぶ。少し先まで予約して鳴らす）
    var level = function () { return opt.danger ? opt.danger() | 0 : 0; };
    var tempo = opt.tempo || function () { return DANGER_TEMPO[level()] || 1; };
    var pitch = opt.pitch || function () { return DANGER_PITCH[level()] || 1; };
    var gain = opt.vol == null ? 1 : opt.vol;
    var steps = def.steps || 16;
    var m = {
      step: 0,
      // 音程もの（danger でキーが上がる）
      note: function (f, t, dur, type, vol) { m.fixed(f * pitch(), t, dur, type, vol); },
      // キーが上がらない音（警告音など）
      fixed: function (f, t, dur, type, vol) {
        try {
          var o = c.createOscillator(), g = c.createGain();
          o.type = type || 'square'; o.frequency.value = f;
          g.gain.setValueAtTime((vol == null ? .04 : vol) * gain, t);
          g.gain.exponentialRampToValueAtTime(.001, t + dur);
          o.connect(g); g.connect(buses.bgm); o.start(t); o.stop(t + dur);
        } catch (e) {}
      },
      kick: function (t, vol) { kick(t, (vol == null ? .13 : vol) * gain, 'bgm'); },
      hat: function (t, vol, dur) { hat(t, (vol == null ? .03 : vol) * gain, dur, 'bgm'); },
      snare: function (t, vol) { snare(t, (vol == null ? .07 : vol) * gain, 'bgm'); },
      get danger() { return level(); },
    };
    var next = c.currentTime + .05;
    function tick() {
      if (cur !== me) return;
      var dt = 60 / (def.bpm * tempo()) / 4; // 16分音符の長さ
      while (next < c.currentTime + .12) {
        var s = m.step % steps;
        // ラストの警告ピコピコ（どの曲でも共通）
        if (opt.warning !== false && level() >= 2) {
          if (s === 0) m.fixed(1568, next, .07, 'square', .05);
          if (s === 8) m.fixed(1244, next, .07, 'square', .05);
        }
        def.step(s, next, dt, m);
        next += dt; m.step++;
      }
    }
    me.timer = setInterval(tick, 25);
  }

  function bgmStop(opt) {
    var me = cur; cur = null;
    if (!me) return;
    if (me.timer) clearInterval(me.timer);
    if (me.node) {
      var fade = opt && opt.fade;
      try {
        if (fade && ctx) {
          var t = ctx.currentTime, g = me.node.gain.gain;
          g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0.0001, t + fade);
          me.node.source.stop(t + fade + .05);
        } else me.node.source.stop();
      } catch (e) {}
    }
  }

  function preload() {
    for (var i = 0; i < arguments.length; i++) {
      var def = sfxLib[arguments[i]] || bgmLib[arguments[i]];
      if (def && def.src) load(def.src).catch(function () {});
    }
  }

  var Sound = window.Sound = {
    ctx: getCtx, now: function () { var c = getCtx(); return c ? c.currentTime : 0; },
    unlock: unlock,
    tone: tone, sweep: sweep, noise: noise, noiseHit: noiseHit, kick: kick, hat: hat, snare: snare,
    load: load, preload: preload,
    play: play,
    sfx: { define: defineSfx, list: function () { return Object.keys(sfxLib); } },
    bgm: {
      define: defineBgm, play: bgmPlay, stop: bgmStop,
      list: function () { return Object.keys(bgmLib); },
      get current() { return cur ? cur.name : null; },
    },
    enable: function (which, on) {
      enabled[which] = !!on;
      if (which === 'bgm' && !on) bgmStop();
    },
    isEnabled: function (which) { return !!enabled[which]; },
    volume: function (which, v) { vols[which] = v; var b = bus(which); if (b) b.gain.value = v; },
  };

  // =====================================================================
  //  効果音ライブラリ（名前 → 鳴らし方）
  //  使い回せるように、ゲーム名ではなく「どんな音か」で名前をつける。
  // =====================================================================
  var S = Sound;

  // ピコン♪ 正解（friends-masu / hanbun-hanbun）
  defineSfx('pinpon', function () { S.tone(880, .09); S.tone(1318, .14, .07); });
  // ブブッ 不正解（friends-masu / hanbun-hanbun）
  defineSfx('bubu', function () { S.tone(150, .22, 0, 'sawtooth', .1); });
  // シャキーン かっこいい正解（friends-masu 修行モード）
  defineSfx('shakin', function () {
    S.tone(1046.5, .07, 0, 'square', .12);
    S.tone(1568, .1, .05, 'square', .13);
    S.tone(2093, .16, .1, 'triangle', .09);
  });
  // ブブー！ 激しいミス音（friends-masu 修行モード）
  defineSfx('buzzer', function () {
    S.tone(90, .28, 0, 'sawtooth', .16);
    S.tone(60, .32, .04, 'sawtooth', .14);
    S.noiseHit(S.now(), 'lowpass', 800, .18, .3);
  });
  // デ・デ・デーン 不穏な3連打（お邪魔アタック）。heavy: true で1オクターブ下を重ねて重く
  defineSfx('dedeen', function (o) {
    var hit = function (f, dur, d) {
      S.tone(f, dur, d, 'sawtooth', .14);
      S.tone(f * 1.189, dur, d, 'sawtooth', .09); // 短3度上を重ねて不穏な響きに
      if (o.heavy) S.tone(f / 2, dur, d, 'square', .1);
    };
    hit(196, .18, 0); hit(196, .18, .22); hit(155.6, .8, .44);
  });
  // ボス登場（下降→ジャジャーン）
  defineSfx('boss-appear', function () {
    [[220, .08, 0, 'sawtooth'], [196, .08, .1, 'sawtooth'], [164.8, .08, .2, 'sawtooth'],
     [130.8, .3, .32, 'square'], [196, .18, .72, 'square'], [261.6, .32, .96, 'square']]
      .forEach(function (n) { S.tone(n[0], n[1], n[2], n[3], .11); });
  });
  // ボス撃破！上昇スイープ＋達成の和音
  defineSfx('boss-clear', function () {
    S.sweep(130.8, 1046.5, .3, { vol: .16 });
    [523.3, 659.3, 784, 1046.5].forEach(function (f) { S.tone(f, .6, .3, 'square', .13); S.tone(f / 2, .6, .3, 'triangle', .08); });
    S.tone(1568, .5, .34, 'square', .1);
  });
  // しゅうりょう（ピッピー＋ドミソド）。timeUp: true で時間切れの高いホイッスル
  defineSfx('finish', function (o) {
    if (o.timeUp) { S.tone(2093, .12, 0, 'square', .11); S.tone(2093, .4, .18, 'square', .11); }
    else { S.tone(1568, .15, 0, 'square', .1); S.tone(1568, .15, .2, 'square', .1); }
    [[523.3, .12, .65], [659.3, .12, .78], [784, .12, .91], [1046.5, .55, 1.04]]
      .forEach(function (n) { S.tone(n[0], n[1], n[2], 'square', .09); S.tone(n[0] / 2, n[1], n[2], 'triangle', .07); });
  });
  // カウントダウン「3・2・1」と「GO!」
  defineSfx('count', function () { S.tone(440, .09); });
  defineSfx('go', function () { S.tone(880, .35, 0, 'square', .1); });
  // パッパカパーン！ 大きな達成のファンファーレ（color-picross の全パネル完成）
  defineSfx('fanfare', function () {
    [[523.3, 0, .12], [523.3, .14, .12], [523.3, .28, .12], [659.3, .42, .3], [587.3, .76, .12], [659.3, .9, .12]]
      .forEach(function (n) { S.tone(n[0], n[2], n[1], 'square', .08); });
    [1046.5, 1318.5, 1568, 2093].forEach(function (f, i) { S.tone(f, .9, 1.06 + i * .02, 'square', .05); });
    [261.6, 329.6, 392].forEach(function (f) { S.tone(f, 1, 1.06, 'triangle', .08); });
  });
  // コッ ✕をつける・メモを置くときの軽い音（color-picross）。何度鳴っても耳ざわりにならないよう短く小さく
  defineSfx('peke', function () { S.tone(330, .045, 0, 'triangle', .09); S.tone(660, .03, 0, 'sine', .04); });

  // ---- 音声ファイルの効果音 ----
  defineSfx('sword', { src: 'games/img/swordattak.mp3' });
  defineSfx('fire', { src: 'games/img/fireatack.mp3' });
  defineSfx('magic', { src: 'games/img/magckatack.mp3' });

  // =====================================================================
  //  BGM ライブラリ（16ステップ＝1小節のループ）
  //  step(s, t, dt, m): s=0〜15, t=鳴らす時刻, dt=16分音符の長さ, m=楽器
  // =====================================================================
  // 8bitレーシング（Aマイナー）
  var raceBass = [55, 0, 55, 65.41, 73.42, 0, 55, 65.41, 82.41, 0, 73.42, 65.41, 55, 65.41, 73.42, 82.41];
  var raceArp = [220, 261.6, 329.6, 440, 329.6, 261.6];
  defineBgm('race', {
    bpm: 152, title: '8bitレーシング',
    step: function (s, t, dt, m) {
      m.hat(t, s % 4 === 0 ? .05 : .03);
      if (s % 4 === 0) m.kick(t, .11);
      var b = raceBass[s]; if (b) m.note(b, t, dt * 1.7, 'square', .05);
      if (s % 2 === 1) m.note(raceArp[(m.step >> 1) % raceArp.length], t, dt * 1.2, 'triangle', .025);
    },
  });
  // カウントダウン（時計の針＋心臓の鼓動）
  defineBgm('panic', {
    bpm: 118, title: 'カウントダウン',
    step: function (s, t, dt, m) {
      if (s === 0) { m.fixed(1800, t, .025, 'square', .05); m.note(55, t, dt * 15, 'sawtooth', .02); }
      if (s === 8) m.fixed(1400, t, .025, 'square', .05);
      if (s === 0) m.kick(t, .13); // ドッ
      if (s === 3) m.kick(t, .09); // クン
      if (m.danger >= 1 && (s === 4 || s === 12)) m.hat(t, .04);
    },
  });
  // ロック（Eのパワーコード）
  var rockRiff = [82.41, 82.41, 98, 82.41, 110, 98, 82.41, 73.42];
  defineBgm('rock', {
    bpm: 144, title: 'ロック',
    step: function (s, t, dt, m) {
      if (s % 2 === 0) {
        var f = rockRiff[(s / 2) | 0];
        m.note(f, t, dt * 1.6, 'sawtooth', .055);
        m.note(f * 1.5, t, dt * 1.6, 'sawtooth', .035); // 5度重ねパワーコード
      }
      if (s % 4 === 0) m.kick(t, .11);
      if (s === 4 || s === 12) m.snare(t);
      if (s % 2 === 0) m.hat(t, .025);
    },
  });
})();
