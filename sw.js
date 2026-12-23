// おやこアーケード Service Worker
// オフラインでも全ゲームを遊べるように、初回アクセス時に全ファイルをキャッシュする。
//
// キャッシュの中身を変えたとき（画像やゲームの追加/更新）は、
// CACHE_VERSION の値を書き換えてデプロイすること（古いキャッシュを破棄して新しいものに切り替わる）。
const CACHE_VERSION = 'v305';
const CACHE_NAME = `oyako-arcade-${CACHE_VERSION}`;
const FONT_CACHE_NAME = 'oyako-arcade-fonts';

// アプリの起動に必要な全ファイル（ここに列挙したものはオフラインで確実に開ける）
const PRECACHE_URLS = [
  './',
  './index.html',
  './manifest.json',
  './pause-ui.js',
  './sound.js',
  './qrcode.js',
  './jukebox.html',
  './icons/apple-touch-icon.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/favicon-32.png',
  './games/choitashi-simon.html',
  './games/friends-masu.html',
  './games/hanbun-hanbun.html',
  './games/make10.html',
  './games/reaction-duel.html',
  './games/obake_mansion.html',
  './games/timing-duel.html',
  './games/minecraft_san.html',
  './games/kazuhint-takara.html',
  './games/kachikachi-bakudan.html',
  './games/seeno-don.html',
  './games/shittou-file.html',
  './games/img/shittou/bgm.mp3',
  './games/img/shittou/asst-normal.webp',
  './games/img/shittou/asst-praise.webp',
  './games/img/shittou/asst-alert.webp',
  './games/img/shittou/nurse-normal.webp',
  './games/img/shittou/nurse-praise.webp',
  './games/img/shittou/nurse-alert.webp',
  './games/img/shittou/nurse2-normal.webp',
  './games/img/shittou/nurse2-praise.webp',
  './games/img/shittou/nurse2-alert.webp',
  './games/img/shittou/nurse3-normal.webp',
  './games/img/shittou/nurse3-praise.webp',
  './games/img/shittou/nurse3-alert.webp',
  './games/jinmon-game.html',
  './games/shikakui-daibouken.html',
  './games/amida-mahoujin.html',
  './games/mikiri-tap-ken.html',
  './games/sliding-bakudan.html',
  './games/asa-no-konai-mura.html',
  './games/chain18.html',
  './games/moshimo-robo.html',
  './games/kuku-punch.html',
  './games/color-picross.html',
  './games/img/kuku-punch/enemies/brown-bear/attack.webp',
  './games/img/kuku-punch/enemies/brown-bear/hit.webp',
  './games/img/kuku-punch/enemies/brown-bear/idle.webp',
  './games/img/kuku-punch/enemies/brown-bear/ko.webp',
  './games/img/kuku-punch/enemies/dark-mage/attack.webp',
  './games/img/kuku-punch/enemies/dark-mage/hit.webp',
  './games/img/kuku-punch/enemies/dark-mage/idle.webp',
  './games/img/kuku-punch/enemies/dark-mage/ko.webp',
  './games/img/kuku-punch/enemies/dragon/attack.webp',
  './games/img/kuku-punch/enemies/dragon/hit.webp',
  './games/img/kuku-punch/enemies/dragon/idle.webp',
  './games/img/kuku-punch/enemies/dragon/ko.webp',
  './games/img/kuku-punch/enemies/fire-king/attack.webp',
  './games/img/kuku-punch/enemies/fire-king/hit.webp',
  './games/img/kuku-punch/enemies/fire-king/idle.webp',
  './games/img/kuku-punch/enemies/fire-king/ko.webp',
  './games/img/kuku-punch/enemies/keisuke/attack.webp',
  './games/img/kuku-punch/enemies/keisuke/hit.webp',
  './games/img/kuku-punch/enemies/keisuke/idle.webp',
  './games/img/kuku-punch/enemies/keisuke/ko.webp',
  './games/img/kuku-punch/enemies/swordsman/attack.webp',
  './games/img/kuku-punch/enemies/swordsman/hit.webp',
  './games/img/kuku-punch/enemies/swordsman/idle.webp',
  './games/img/kuku-punch/enemies/swordsman/ko.webp',
  './games/img/kuku-punch/enemies/weak-boxer/attack.webp',
  './games/img/kuku-punch/enemies/weak-boxer/hit.webp',
  './games/img/kuku-punch/enemies/weak-boxer/idle.webp',
  './games/img/kuku-punch/enemies/weak-boxer/ko.webp',
  './games/img/kuku-punch/enemies/zombie-f/attack.webp',
  './games/img/kuku-punch/enemies/zombie-f/hit.webp',
  './games/img/kuku-punch/enemies/zombie-f/idle.webp',
  './games/img/kuku-punch/enemies/zombie-f/ko.webp',
  './games/img/kuku-punch/enemies/zombie-fat/attack.webp',
  './games/img/kuku-punch/enemies/zombie-fat/hit.webp',
  './games/img/kuku-punch/enemies/zombie-fat/idle.webp',
  './games/img/kuku-punch/enemies/zombie-fat/ko.webp',
  './games/img/kuku-punch/enemies/zombie/attack.webp',
  './games/img/kuku-punch/enemies/zombie/hit.webp',
  './games/img/kuku-punch/enemies/zombie/idle.webp',
  './games/img/kuku-punch/enemies/zombie/ko.webp',
  './games/bgm/chip-fminor.js',
  './games/bgm/chain18-house.js',
  './games/bgm/chiptune-pack.js',
  './games/img/chain18/bg1.jpg',
  './games/img/chain18/bg2.jpg',
  './games/img/chain18/bg3.jpg',
  './games/img/chain18/bg4.jpg',
  './games/img/chain18/op1.jpg',
  './games/img/chain18/op2.jpg',
  './games/img/chain18/op3.jpg',
  './games/img/chain18/op4.jpg',
  './games/img/chain18/op5.jpg',
  './games/img/chain18/op-bgm.mp3',
  './games/img/jinmon/bgm.mp3',
  './games/img/chain18/m0.webp',
  './games/img/chain18/m1.webp',
  './games/img/chain18/m2.webp',
  './games/img/chain18/m3.webp',
  './games/img/chain18/m4.webp',
  './games/img/chain18/fire-atk.webp',
  './games/img/chain18/fire-boss.webp',
  './games/img/chain18/fire-eyes.webp',
  './games/img/chain18/green-atk.webp',
  './games/img/chain18/green-boss.webp',
  './games/img/chain18/green-eyes.webp',
  './games/img/chain18/water-atk.webp',
  './games/img/chain18/water-boss.webp',
  './games/img/chain18/water-eyes.webp',
  './games/img/chain18/light-boss.webp',
  './games/img/chain18/light-eyes.webp',
  './games/img/chain18/light-atk.webp',
  './games/img/chain18/keisuke-body.webp',
  './games/img/chain18/keisuke-eyes.webp',
  './games/img/chain18/masami-body.webp',
  './games/img/chain18/masami-eyes.webp',
  './games/img/chain18/yosuke-body.webp',
  './games/img/chain18/yosuke-eyes.webp',
  './games/img/chain18/keisuke-face.webp',
  './games/img/chain18/masami-face.webp',
  './games/img/chain18/yosuke-face.webp',
  './games/img/chain18/dark-atk.webp',
  './games/img/chain18/dark-boss.webp',
  './games/img/chain18/dark-eyes.webp',
  './games/obake-camera.html',
  './games/yurei-poc.html',
  './games/img/yurei/normal.webp',
  './games/img/yurei/shy.webp',
  './games/img/yurei/surprise.webp',
  './games/img/yurei/lie.webp',
  './games/img/yurei/voice/normal-1.mp3',
  './games/img/yurei/voice/normal-2.mp3',
  './games/img/yurei/voice/normal-3.mp3',
  './games/img/yurei/voice/normal-4.mp3',
  './games/img/yurei/voice/blush-1.mp3',
  './games/img/yurei/voice/blush-2.mp3',
  './games/img/yurei/voice/blush-3.mp3',
  './games/img/yurei/voice/blush-4.mp3',
  './games/img/yurei/voice/whisper-1.mp3',
  './games/img/yurei/voice/whisper-2.mp3',
  './games/img/yurei/voice/whisper-3.mp3',
  './games/img/yurei/voice/whisper-4.mp3',
  './games/img/yurei/voice/surprise-1.mp3',
  './games/img/yurei/voice/surprise-2.mp3',
  './games/img/yurei/voice/back-1.mp3',
  './games/img/yurei/voice/back-2.mp3',
  './games/img/yurei/voice/hello-1.mp3',
  './games/img/yurei/voice/call-1.mp3',
  './games/img/yurei/voice/call2-1.mp3',
  './games/img/yurei/voice/found-1.mp3',
  './games/img/yurei/voice/lie-1.mp3',
  './games/img/yurei/voice/lie-2.mp3',
  './games/img/yurei/voice/lie-3.mp3',
  './games/img/yurei/voice/lie-4.mp3',
  './games/img/yurei/voice/up-1.mp3',
  './games/img/yurei/voice/up-2.mp3',
  './games/img/yurei/voice/found-tail-1.mp3',
  './games/img/yurei/voice/found-tail-2.mp3',
  './games/img/yurei/voice/found-tail-3.mp3',
  './games/img/yurei-boy/normal.webp',
  './games/img/yurei-boy/shy.webp',
  './games/img/yurei-boy/surprise.webp',
  './games/img/yurei-boy/lie.webp',
  './games/img/yurei-boy/peek.webp',
  './games/img/yurei-boy/voice/normal-1.mp3',
  './games/img/yurei-boy/voice/normal-2.mp3',
  './games/img/yurei-boy/voice/normal-3.mp3',
  './games/img/yurei-boy/voice/normal-4.mp3',
  './games/img/yurei-boy/voice/blush-1.mp3',
  './games/img/yurei-boy/voice/blush-2.mp3',
  './games/img/yurei-boy/voice/blush-3.mp3',
  './games/img/yurei-boy/voice/blush-4.mp3',
  './games/img/yurei-boy/voice/whisper-1.mp3',
  './games/img/yurei-boy/voice/whisper-2.mp3',
  './games/img/yurei-boy/voice/whisper-3.mp3',
  './games/img/yurei-boy/voice/whisper-4.mp3',
  './games/img/yurei-boy/voice/surprise-1.mp3',
  './games/img/yurei-boy/voice/surprise-2.mp3',
  './games/img/yurei-boy/voice/back-1.mp3',
  './games/img/yurei-boy/voice/back-2.mp3',
  './games/img/yurei-boy/voice/call-1.mp3',
  './games/img/yurei-boy/voice/call2-1.mp3',
  './games/img/yurei-boy/voice/found-1.mp3',
  './games/img/yurei-boy/voice/hello-1.mp3',
  './games/img/yurei-boy/voice/lie-1.mp3',
  './games/img/yurei-boy/voice/lie-2.mp3',
  './games/img/yurei-boy/voice/lie-3.mp3',
  './games/img/yurei-boy/voice/lie-4.mp3',
  './games/img/yurei-boy/voice/up-1.mp3',
  './games/img/yurei-boy/voice/up-2.mp3',
  './games/img/yurei-boy/voice/peek-1.mp3',
  './games/img/yurei-boy/voice/peek_end-1.mp3',
  './games/img/yurei-boy2/normal.webp',
  './games/img/yurei-boy2/shy.webp',
  './games/img/yurei-boy2/think.webp',
  './games/img/yurei-boy2/lie.webp',
  './games/img/yurei-boy2/peek.webp',
  './games/img/yurei-boy2/voice/peek-1.mp3',
  './games/img/yurei-boy2/voice/peek_end-1.mp3',
  './games/img/yurei-names/names.json',
  './games/img/yurei-names/girl/keisuke-tap-1.mp3',
  './games/img/yurei-names/girl/yousuke-tap-1.mp3',
  './games/img/yurei-names/girl/yuudai-tap-1.mp3',
  './games/img/yurei-names/girl/susumu-tap-1.mp3',
  './games/img/yurei-names/girl/atsushi-tap-1.mp3',
  './games/img/yurei-names/girl/keisuke-lie-1.mp3',
  './games/img/yurei-names/girl/yousuke-lie-1.mp3',
  './games/img/yurei-names/girl/yuudai-lie-1.mp3',
  './games/img/yurei-names/girl/susumu-lie-1.mp3',
  './games/img/yurei-names/girl/atsushi-lie-1.mp3',
  './games/img/yurei-names/boy/masami-lie-1.mp3',
  './games/img/yurei-names/boy/masami-tap-1.mp3',
  './games/img/yurei-names/boy/masami-tap-2.mp3',
  './games/img/yurei-names/boy/masami-tap-3.mp3',
  './games/img/yurei-names/boy/masamiko-lie-1.mp3',
  './games/img/yurei-names/boy/masamiko-tap-1.mp3',
  './games/img/yurei-names/boy/masamiko-tap-2.mp3',
  './games/img/yurei-names/boy/masamiko-tap-3.mp3',
  './games/img/yurei-names/boy/sacchan-lie-1.mp3',
  './games/img/yurei-names/boy/sacchan-tap-1.mp3',
  './games/img/yurei-names/boy/sacchan-tap-2.mp3',
  './games/img/yurei-names/boy/sacchan-tap-3.mp3',
  './games/img/yurei-names/boy2/masami-tap-1.mp3',
  './games/obake-camera-data.js',
  './games/img/obake-camera/bg-gate.jpg',
  './games/img/obake-camera/bg-genkan.jpg',
  './games/img/obake-camera/bg-hiru-rouka.jpg',
  './games/img/obake-camera/bg-myroom.jpg',
  './games/img/obake-camera/bg-odoriba.jpg',
  './games/img/obake-camera/bg-kyo1.jpg',
  './games/img/obake-camera/bg-kyo2.jpg',
  './games/img/obake-camera/bg-ongaku.jpg',
  './games/img/obake-camera/bg-rika.jpg',
  './games/img/obake-camera/bg-rouka1.jpg',
  './games/img/obake-camera/bg-rouka2.jpg',
  './games/img/obake-camera/bg-rouka3.jpg',
  './games/img/obake-camera/bg-shoku.jpg',
  './games/img/obake-camera/bg-toilet.jpg',
  './games/img/obake-camera/boy.webp',
  './games/img/obake-camera/hanako.webp',
  './games/img/obake-camera/hanako/aura.webp',
  './games/img/obake-camera/hanako/left_arm.webp',
  './games/img/obake-camera/hanako/right_arm.webp',
  './games/img/obake-camera/hanako/skirt.webp',
  './games/img/obake-camera/hanako/head.webp',
  './games/img/obake-camera/hanako/torso.webp',
  './games/img/obake-camera/hanako/attack.webp',
  './games/img/obake-camera/jintai.webp',
  './games/img/obake-camera/jintai/lower.webp',
  './games/img/obake-camera/jintai/left_arm.webp',
  './games/img/obake-camera/jintai/right_arm.webp',
  './games/img/obake-camera/jintai/torso.webp',
  './games/img/obake-camera/jintai/head.webp',
  './games/img/obake-camera/jintai/attack.webp',
  './games/img/obake-camera/kama.webp',
  './games/img/obake-camera/kubi.webp',
  './games/img/obake-camera/mado.webp',
  './games/img/obake-camera/kage.webp',
  './games/img/obake-camera/riku.webp',
  './games/img/obake-camera/riku-wave.webp',
  './games/img/obake-camera/mimawari.webp',
  './games/img/obake-camera/tannin.webp',
  './games/img/obake-camera/kocho.webp',
  './games/img/obake-camera/robe.webp',
  './games/img/obake-camera/sensei.webp',
  './games/img/obake-camera/shozo.webp',
  './games/img/obake-camera/shozo/frame.webp',
  './games/img/obake-camera/shozo/left_arm.webp',
  './games/img/obake-camera/shozo/right_arm.webp',
  './games/img/obake-camera/shozo/torso.webp',
  './games/img/obake-camera/shozo/head.webp',
  './games/img/obake-camera/shozo/attack.webp',
  './games/img/obake-camera/twin.webp',
  './games/img/dragon.png',
  './games/img/dragon_atack.png',
  './games/img/fighter.png',
  './games/img/fighter_atack.png',
  './games/img/fireatack.mp3',
  './games/img/KSKMN.png',
  './games/img/magckatack.mp3',
  './games/img/magic.png',
  './games/img/magic_atack.png',
  './games/img/swordattak.mp3',
  './games/img/warrior.png',
  './games/img/warrior_atack.png',
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      // addAll は1件でも失敗すると全体が失敗するので、1件ずつ試して失敗しても続行する
      return Promise.allSettled(
        PRECACHE_URLS.map((url) =>
          cache.add(new Request(url, { cache: 'reload' })).catch((err) => {
            console.warn('[sw] precache failed:', url, err);
          })
        )
      );
    })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((names) =>
      Promise.all(
        names
          .filter((name) => name !== CACHE_NAME && name !== FONT_CACHE_NAME)
          .map((name) => caches.delete(name))
      )
    ).then(() => self.clients.claim())
  );
});

// HTML と JS は「ネットワーク優先」。デプロイした内容がその場で反映される。
// ただし圏外のときはネットワークを一切試さず、すぐキャッシュを返す（タブレットは
// オフラインで使うことが多いので、ここで待たせない）。電波が悪いだけのときは
// NET_TIMEOUT で打ち切ってキャッシュに切り替える。
// 画像・音声・フォントは中身が変わらないので「キャッシュ優先」のまま（表示が速い）。
const NET_TIMEOUT = 2500;
function isFreshFirst(req, url) {
  if (req.mode === 'navigate') return true;
  return /\.(html|js|json)$/i.test(url.pathname) || url.pathname.endsWith('/');
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  const isGoogleFonts = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  const isSameOrigin = url.origin === self.location.origin;

  if (!isSameOrigin && !isGoogleFonts) return; // それ以外の外部リソースはSWを介さない

  event.respondWith(
    (async () => {
      const cacheName = isGoogleFonts ? FONT_CACHE_NAME : CACHE_NAME;
      const cache = await caches.open(cacheName);
      const offlineNow = self.navigator.onLine === false;

      // 取ってきたものは req をキーにしてキャッシュへ入れておく
      const pull = (request) =>
        fetch(request)
          .then((res) => {
            if (res && res.ok) cache.put(req, res.clone());
            return res;
          })
          .catch(() => null);

      const offline = async () => {
        // ページ遷移でキャッシュにも無ければ、トップページを代わりに返す
        if (req.mode === 'navigate') {
          const fallback = await cache.match('./index.html');
          if (fallback) return fallback;
        }
        return new Response('オフラインのため表示できません。', {
          status: 503,
          statusText: 'Offline',
          headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        });
      };

      if (isSameOrigin && isFreshFirst(req, url)) {
        if (!offlineNow) {
          // cache:'no-cache' でブラウザのHTTPキャッシュを素通りさせ、必ずサーバーに確認する。
          // 変わっていなければ 304 で返るだけなので通信量はほぼ増えない。
          const nf = pull(new Request(url.href, { cache: 'no-cache', credentials: 'same-origin' }));
          const timeout = new Promise((resolve) => setTimeout(() => resolve(null), NET_TIMEOUT));
          const res = await Promise.race([nf, timeout]);
          if (res && res.ok) return res;
          event.waitUntil(nf); // 間に合わなかった分は裏で取り込んでおく
          const cached = await cache.match(req);
          if (cached) return cached;
          const late = await nf;
          if (late) return late;
          return offline();
        }
        const cached = await cache.match(req);
        if (cached) return cached;
        return offline();
      }

      const cached = await cache.match(req);
      if (cached) {
        if (!offlineNow) event.waitUntil(pull(req));
        return cached;
      }
      if (offlineNow) return offline();
      const fresh = await pull(req);
      if (fresh) return fresh;
      return offline();
    })()
  );
});
