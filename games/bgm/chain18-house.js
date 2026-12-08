/* 音楽素材「18パズル ハウス」（Web Audio で合成、音声ファイルなし）
   122 BPM / Eマイナー（ナチュラルマイナー）/ 16分音符ステップ。18パズル（games/chain18.html）のBGM。
   2つのループがある：
     ウェーブ曲 … 2小節ループ Em7 | Am7。段階 p で厚みが増える
       p 0 … 4つ打ちキック＋裏のオープンハット
       p 1 … ＋裏打ちベース・2拍4拍のクラップ
       p 2 … ＋シンコペーションのコードスタブ
       p 3 … ＋フック（メロディ）
     魔女曲（ボス）… 4小節ループ Em9 | Cmaj7 | Am9 | Bm7。最初からフル編成＋魔女のフック
       ウェーブ曲から魔女曲に変わるときは、1小節ライザー（盛り上げのノイズ）をはさむ
   フィーバー lv 1〜3 … フィルターが開き、サイドチェインが深くなり、ハットが細かく、リードが倍音付きに
     （ウェーブ曲は Lv2 からフックが前倒しで入る。魔女曲は Lv3 で毎小節クラッシュ＋2小節ごとにライザー）
   段階・ボスの切り替えは小節の頭で反映。フィーバーは16分ごとに反映（フィルターだけ小節の頭）。

   使い方：
     var bgm = Chain18House.create(audioContext, destinationNode, {
       want:    function(){ return { p: 0〜3, boss: bool }; },  // 小節の頭ごとに呼ばれる
       level:   function(){ return 0〜3; },                     // フィーバーLv（16分ごとに呼ばれる）
       enabled: function(){ return true; },                     // false のあいだは鳴らさない（戻ると小節の頭から）
       onBar:   function(bar){ ... },                           // 小節の頭ごと（want より先）
     });
     bgm.start(); bgm.stop();
     bgm.setVocal(audioBuffer);   // 魔女曲の頭から4小節ごとに流す声（null で消す）
     bgm.state()                  // { p, boss, brk } いま鳴っている状態 */
(function(){
var BPM=122, STEP=60/BPM/4;
var E2=82.41, E3=164.81, E4=329.63;
// wave loop, 2 bars: Em7 | Am7
var WROOT=[0,5], WCH=[[3,7,10,12],[5,8,12,15]];          // chord tones from E3
var WHOOK=[[0,7,2],[3,10,1],[4,12,3],[8,10,1],[10,7,2],[12,3,1],[14,5,2],
           [16,8,3],[19,7,1],[20,5,2],[23,8,1],[24,12,3],[28,10,1],[30,7,2]];   // [step, semitones from E4, 16ths]
// witch loop, 4 bars: Em9 | Cmaj7 | Am9 | Bm7
var BROOT=[0,-4,5,-5], BCH=[[3,7,10,14],[3,7,8,12],[5,8,12,15,19],[7,10,14,17]];
var BHOOK=[[0,7,2],[3,10,1],[4,12,2],[7,14,2],[10,12,2],[12,10,2],[14,7,2],
           [16,8,2],[19,12,1],[20,15,3],[24,14,2],[26,12,2],[28,7,4],
           [32,8,2],[35,7,1],[36,5,2],[39,7,2],[42,8,2],[44,12,4],
           [48,10,2],[51,14,1],[52,17,2],[55,14,2],[58,10,2],[60,7,4]];
function mapOf(a){ var m={}; a.forEach(function(n){ m[n[0]]=n; }); return m; }
var WMAP=mapOf(WHOOK), BMAP=mapOf(BHOOK);
function semi(base,n){ return base*Math.pow(2,n/12); }
/* free a voice's nodes as soon as its last source stops; Safari otherwise keeps every finished
   oscillator/filter/gain alive in the graph, and over a long session the audio thread chokes (stutter). */
function freeOnEnd(srcs,nodes){
  var left=srcs.length;
  srcs.forEach(function(s){ s.onended=function(){
    try{ s.disconnect(); }catch(e){}
    if(--left===0) nodes.forEach(function(n){ try{ n.disconnect(); }catch(e){} });
  }; });
}
function env(g,t,vol,len){
  g.gain.setValueAtTime(0.0001,t);
  g.gain.linearRampToValueAtTime(vol,t+.006);
  g.gain.exponentialRampToValueAtTime(.0001,t+len);
}

function create(ac,out,opts){
  opts=opts||{};
  var want=opts.want||function(){ return {p:3,boss:false}; };
  var level=opts.level||function(){ return 0; };
  var enabled=opts.enabled||function(){ return true; };
  var M={BPM:BPM,STEP:STEP};
  var mus={p:-1,boss:false,brk:false,b0:0}, vocalBuf=null;

  // graph: voices -> mbus -> lowpass -> sidechain pump -> mix -> out ; lead also through a delay ; riser/vocal straight to mix
  var mix=ac.createGain(); mix.connect(out);
  var pump=ac.createGain(); pump.connect(mix);
  var bfilt=ac.createBiquadFilter(); bfilt.type='lowpass'; bfilt.frequency.value=6000; bfilt.Q.value=0.5; bfilt.connect(pump);
  var mbus=ac.createGain(); mbus.connect(bfilt);
  var vocalBus=ac.createGain(); vocalBus.gain.value=0.8; vocalBus.connect(mix);
  var leadBus=ac.createGain(); leadBus.connect(mbus);
  var dl=ac.createDelay(1), fb=ac.createGain(), wet=ac.createGain();
  dl.delayTime.value=0.369; fb.gain.value=0.32; wet.gain.value=0.35;
  leadBus.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(wet); wet.connect(mbus);
  var noiseBuf=ac.createBuffer(1,Math.floor(ac.sampleRate*0.5),ac.sampleRate);
  var nd=noiseBuf.getChannelData(0); for(var i=0;i<nd.length;i++) nd[i]=Math.random()*2-1;

  function osc(dest,type,f0,f1,t,vol,len){
    var o=ac.createOscillator(), g=ac.createGain();
    o.type=type; o.frequency.setValueAtTime(f0,t);
    if(f1) o.frequency.exponentialRampToValueAtTime(f1,t+len);
    env(g,t,vol,len); o.connect(g); g.connect(dest);
    o.start(t); o.stop(t+len+.03); freeOnEnd([o],[g]);
  }
  function noise(dest,t,vol,len,type,freq){
    var src=ac.createBufferSource(), f=ac.createBiquadFilter(), g=ac.createGain();
    src.buffer=noiseBuf; f.type=type; f.frequency.value=freq;
    env(g,t,vol,len); src.connect(f); f.connect(g); g.connect(dest);
    src.start(t); src.stop(t+len+.03); freeOnEnd([src],[f,g]);
  }
  // house pluck: two detuned saws through a closing low-pass
  function pluck(t,f,dur,vol,bright){
    var flt=ac.createBiquadFilter(), g=ac.createGain();
    flt.type='lowpass'; flt.Q.value=3;
    flt.frequency.setValueAtTime(bright||2800,t); flt.frequency.exponentialRampToValueAtTime(500,t+Math.max(.12,dur));
    g.gain.setValueAtTime(0.0001,t); g.gain.linearRampToValueAtTime(vol,t+.005);
    g.gain.setValueAtTime(vol,t+Math.max(.02,dur-.03)); g.gain.exponentialRampToValueAtTime(.0001,t+dur+.12);
    flt.connect(g); g.connect(leadBus);
    var srcs=[-9,9].map(function(d){
      var o=ac.createOscillator(); o.type='sawtooth'; o.frequency.value=f; o.detune.value=d;
      o.connect(flt); o.start(t); o.stop(t+dur+.15); return o;
    });
    freeOnEnd(srcs,[flt,g]);
  }
  // organ-ish chord stab
  function stab(t,freqs,vol,len){
    var flt=ac.createBiquadFilter(), g=ac.createGain();
    flt.type='lowpass'; flt.frequency.value=2200; flt.Q.value=1;
    env(g,t,vol,len); flt.connect(g); g.connect(mbus);
    var srcs=[];
    freqs.forEach(function(f){
      ['square','sine'].forEach(function(ty){
        var o=ac.createOscillator(); o.type=ty; o.frequency.value=ty==='sine'?f*2:f;
        o.connect(flt); o.start(t); o.stop(t+len+.03); srcs.push(o);
      });
    });
    freeOnEnd(srcs,[flt,g]);
  }
  function kick(t,big){ osc(mbus,'sine',150,42,t,.7,.2); if(big) osc(mbus,'sine',52,0,t,.25,.35); }
  function clap(t,vol){ noise(mbus,t,vol,.1,'bandpass',1500); noise(mbus,t+.012,vol*.7,.08,'bandpass',2200); }
  function hat(t,open,vol){ noise(mbus,t,vol,open?.16:.035,'highpass',open?6500:8500); }
  function bassNote(t,f,len){ osc(mbus,'triangle',f,0,t,.26,len); osc(mbus,'square',f,0,t,.04,len*.8); }
  function riser(t,len){
    var src=ac.createBufferSource(), f=ac.createBiquadFilter(), g=ac.createGain();
    src.buffer=noiseBuf; src.loop=true; f.type='bandpass'; f.Q.value=4;
    f.frequency.setValueAtTime(300,t); f.frequency.exponentialRampToValueAtTime(7000,t+len);
    g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(.16,t+len*.95); g.gain.linearRampToValueAtTime(0.0001,t+len);
    src.connect(f); f.connect(g); g.connect(mix); src.start(t); src.stop(t+len+.05); freeOnEnd([src],[f,g]);
  }
  function playVocal(t){
    if(!vocalBuf) return;
    var len=Math.min(vocalBuf.duration,STEP*64), src=ac.createBufferSource(), g=ac.createGain();
    src.buffer=vocalBuf;
    g.gain.setValueAtTime(1,t); g.gain.setValueAtTime(1,t+len-.12); g.gain.linearRampToValueAtTime(0.0001,t+len);
    src.connect(g); g.connect(vocalBus); src.start(t); src.stop(t+len+.02); freeOnEnd([src],[g]);
  }

  // one 16th step; g counts 16ths from the start
  function step(g,t){
    var lv=level()|0, st=g&15;
    // apply wave changes on the bar line; one bar of riser before the witch walks in
    if(st===0){
      if(opts.onBar) opts.onBar(g>>4);
      var w=want();
      if(mus.brk){ mus.brk=false; mus.boss=true; mus.p=3; mus.b0=g; }
      else if(w.boss&&!mus.boss&&mus.p>=0){ mus.brk=true; riser(t,STEP*16); }
      else { if(w.boss&&!mus.boss) mus.b0=g; mus.boss=!!w.boss; mus.p=w.p; }
      bfilt.frequency.setTargetAtTime(lv>=1?17000:(mus.boss?9000:5000),t,.08);
    }
    if(mus.brk){ if(st%4===0&&st<12) kick(t,false); return; }
    // sidechain pump: light once the bass is in, deep during fever
    if(st%4===0){
      var depth=lv>=2?.35:(lv>=1||mus.p>=1||mus.boss)?.65:1;
      pump.gain.setValueAtTime(depth,t); pump.gain.linearRampToValueAtTime(1,t+STEP*2.5);
    }
    if(mus.boss) bossStep(g,t,lv); else waveStep(g,t,lv);
  }
  function waveStep(g,t,lv){
    var p=mus.p<0?0:mus.p, pos=g&31, bar=pos>>4, st=pos&15, ch=WCH[bar];
    // W1: four-on-the-floor + offbeat open hat
    if(st%4===0) kick(t,lv>=3);
    if(st%4===2) hat(t,true,.07);
    if(lv>=1&&st%2===1) hat(t,false,.04);
    if(lv>=2&&st%4===0) hat(t,false,.05);
    // W2: offbeat bass + clap on 2 and 4
    if(p>=1){
      if(st%4===2) bassNote(t,semi(E2,WROOT[bar]),STEP*1.6);
      if(st===15) bassNote(t,semi(E2,WROOT[bar]+12),STEP*.8);
      if(st===4||st===12) clap(t,lv>=2?.2:.15);
    }
    // W3: syncopated chord stabs
    if(p>=2&&(st===3||st===6||st===10||st===14)) stab(t,ch.map(function(n){return semi(E3,n)}),.02,STEP*1.4);
    // W4 (or fever Lv2 earlier): the hook
    var n=WMAP[pos];
    if(n&&(p>=3||lv>=2)){
      var f=semi(E4,n[1]), d=n[2]*STEP;
      pluck(t,f,d,.06,lv>=1?4200:2800);
      if(lv>=3) pluck(t,f*2,d,.03,5000);
    }
    // fever sparkle: 16th arpeggio of the chord
    if(lv>=1) osc(mbus,'sine',semi(E4*2,ch[st%ch.length]),0,t,lv>=3?.03:.02,.09);
  }
  function bossStep(g,t,lv){
    var pos=(g-mus.b0)&63, bar=pos>>4, st=pos&15, ch=BCH[bar];
    if(pos===0) playVocal(t);
    // drums: big kick, offbeat open hat, 16th shaker, clap 2 & 4
    if(st%4===0) kick(t,true);
    if(st%4===2) hat(t,true,.09);
    if(st%2===1||lv>=2) hat(t,false,.045);
    if(st===4||st===12) clap(t,.2);
    if(lv>=3&&st===0) noise(mbus,t,.08,.6,'highpass',5000);          // crash every bar at Lv3
    // rolling offbeat bass with octave pops
    if(st%4===2) bassNote(t,semi(E2,BROOT[bar]),STEP*1.6);
    if(st===7||st===15) bassNote(t,semi(E2,BROOT[bar]+12),STEP*.8);
    // big stabs on the house rhythm + bell arpeggio
    if(st===0||st===3||st===6||st===10||st===13) stab(t,ch.map(function(n){return semi(E3,n)}),.024,STEP*1.3);
    osc(mbus,'sine',semi(E4*2,ch[st%ch.length]-12),0,t,.022,.1);
    // the witch hook; doubled an octave up from fever Lv2
    var n=BMAP[pos];
    if(n){
      var f=semi(E4,n[1]), d=n[2]*STEP;
      pluck(t,f,d,.075,lv>=1?5000:3200);
      if(lv>=2) pluck(t,f*2,d,.035,6000);
    }
    if(lv>=3&&pos%32===16) riser(t,STEP*16);
  }

  // realtime playback; look ahead far enough to ride out a busy main thread (chain/fever effects) without gaps
  var LOOKAHEAD=0.4, timer=0, gstep=0, nextT=0;
  function tick(){
    if(ac.state!=='running'||!enabled()){ nextT=0; return; }
    var now=ac.currentTime;
    if(!nextT){ nextT=now+0.06; gstep=Math.ceil(gstep/16)*16; if(M.startTime==null) M.startTime=nextT; }  // (re)start on a bar line
    else if(nextT<now+0.01){                                              // timer ran late: drop only the missed steps, stay on the beat grid
      var miss=Math.ceil((now+0.01-nextT)/STEP); nextT+=miss*STEP; gstep+=miss;
    }
    try{
      while(nextT<now+LOOKAHEAD){ step(gstep,nextT); nextT+=STEP; gstep++; }
    }catch(e){}
  }
  M.step=step;
  M.start=function(){
    if(timer) return;
    gstep=0; nextT=0; M.startTime=null; mus={p:-1,boss:false,brk:false,b0:0};
    mix.gain.cancelScheduledValues(ac.currentTime); mix.gain.setValueAtTime(1,ac.currentTime);
    timer=setInterval(tick,25); tick();
  };
  M.stop=function(){
    clearInterval(timer); timer=0;
    try{ mix.gain.setTargetAtTime(0,ac.currentTime,.05); }catch(e){}
  };
  M.playing=function(){ return !!timer; };
  M.setVocal=function(b){ vocalBuf=b||null; };
  M.state=function(){ return {p:mus.p,boss:mus.boss,brk:mus.brk}; };
  return M;
}
window.Chain18House={create:create,BPM:BPM,STEP:STEP};
})();
