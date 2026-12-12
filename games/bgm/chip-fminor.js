/* 音楽素材「チップ Fマイナー」（Web Audio で合成、音声ファイルなし）
   125 BPM / Fマイナー / コード D♭ | C | B♭m7 | A♭ の4小節ループ。
   フェーズで段階的に厚みが増える：
     p 0 … 矩形波のパルス（ディレイ付き）だけ
     p 1 … ＋キック・ノイズのハイハット
     p 2 … ＋三角波のベース
     p 3 … ＋メロディ（25%パルス）
     lv 1〜3 … フィーバー（Lv1 キラキラ・16分ハット／Lv2 ＋スネア・メロディ倍音／Lv3 ＋クラッシュ・ベース跳躍・太いキック）
   フェーズの切り替えは次の小節の頭で反映される。

   使い方：
     var bgm = ChipFminor.create(audioContext, destinationNode);
     bgm.setPhase(0, 0);      // p, lv
     bgm.start();
     bgm.setPhase(3, 2);      // 次の小節から p3・フィーバーLv2
     bgm.stop();
   通し再生など小節ごとに決めたいときは create の第3引数に { onBar: function(bar){ ... setPhase ... } }。
   オフライン書き出しは bgm.step(g, t) を 16分音符ごとに呼ぶ（g は 0 から数えた 16分の番号）。 */
(function(){
var BPM=125, STEP=60/BPM/4;
var ROOT=[37,36,34,32];                                                   // Db2 C2 Bb1 Ab1
var CH=[[61,65,68,72],[60,64,67,70],[58,61,65,68],[56,60,63,67]];          // Dbmaj7 C7 Bbm7 Abmaj7
var LEAD=[                                                                 // 8 bars: [step, midi, 16ths]
 [[0,68,2],[2,72,4],[9,68,2],[11,70,2],[13,72,1],[14,70,2]],
 [[0,72,4],[4,68,1],[5,67,1],[6,65,3],[10,64,2],[12,67,4]],
 [[0,65,2],[2,70,2],[4,73,3],[8,72,2],[10,70,2],[12,68,4]],
 [[0,67,2],[2,68,2],[4,72,6],[12,75,4]],
 [[0,68,2],[2,72,4],[9,68,2],[11,70,2],[13,72,1],[14,70,2]],
 [[0,71,1],[1,72,3],[6,70,2],[8,72,3],[11,73,1],[12,72,2],[14,68,1],[15,67,1]],
 [[0,65,4],[6,68,2],[8,70,4],[12,72,4]],
 [[0,72,2],[2,68,2],[4,67,4],[8,64,2],[10,67,2],[12,72,4]]
];
var ARP=[0,2,1,3,2,1,3,2];
function hz(m){ return 440*Math.pow(2,(m-69)/12); }

function create(ac,out,opts){
  opts=opts||{};
  var S={STEP:STEP,BPM:BPM,p:0,lv:0,want:[0,0],leadBar:0,ending:false};
  S.mix=ac.createGain(); S.mix.gain.value=.65; S.mix.connect(out);
  // feedback delay (dotted 8th)
  var dly=ac.createDelay(1), fb=ac.createGain(), wet=ac.createGain(), lp=ac.createBiquadFilter(), send=ac.createGain();
  dly.delayTime.value=STEP*3; fb.gain.value=.3; wet.gain.value=.35; lp.type='lowpass'; lp.frequency.value=3500;
  send.connect(dly); dly.connect(lp); lp.connect(fb); fb.connect(dly); lp.connect(wet); wet.connect(S.mix);
  function pw(d){ var n=32,re=new Float32Array(n),im=new Float32Array(n);
    for(var k=1;k<n;k++){ re[k]=Math.sin(2*Math.PI*k*d)/(k*Math.PI); im[k]=(1-Math.cos(2*Math.PI*k*d))/(k*Math.PI); }
    return ac.createPeriodicWave(re,im); }
  var p25=pw(.25), p12=pw(.125);
  var nb=ac.createBuffer(1,ac.sampleRate,ac.sampleRate), nd=nb.getChannelData(0);
  for(var i=0;i<nd.length;i++) nd[i]=Math.random()*2-1;

  function tone(t,type,f,vol,len,sendAmt){
    var o=ac.createOscillator(), g=ac.createGain();
    if(type==='p25') o.setPeriodicWave(p25); else if(type==='p12') o.setPeriodicWave(p12); else o.type=type;
    o.frequency.setValueAtTime(f,t);
    g.gain.setValueAtTime(vol,t); g.gain.setValueAtTime(vol,t+Math.max(.005,len-.02)); g.gain.linearRampToValueAtTime(0,t+len);
    o.connect(g); g.connect(S.mix);
    if(sendAmt){ var s=ac.createGain(); s.gain.value=sendAmt; g.connect(s); s.connect(send); }
    o.start(t); o.stop(t+len+.02);
  }
  function noise(t,vol,len,type,fq){
    var s=ac.createBufferSource(), f=ac.createBiquadFilter(), g=ac.createGain();
    s.buffer=nb; f.type=type; f.frequency.value=fq;
    g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(.0001,t+len);
    s.connect(f); f.connect(g); g.connect(S.mix); s.start(t,Math.random()*.5); s.stop(t+len+.02);
  }
  function kick(t,big){
    var o=ac.createOscillator(), g=ac.createGain();
    o.frequency.setValueAtTime(big?160:140,t); o.frequency.exponentialRampToValueAtTime(40,t+.15);
    g.gain.setValueAtTime(big?.9:.75,t); g.gain.exponentialRampToValueAtTime(.001,t+(big?.32:.22));
    o.connect(g); g.connect(S.mix); o.start(t); o.stop(t+.35);
  }

  // one 16th step; g counts 16ths from the start
  S.step=function(g,t){
    var bar=g>>4, st=g&15;
    if(st===0){
      if(opts.onBar) opts.onBar(bar);
      if(S.want[0]>=3&&S.p<3) S.leadBar=bar;               // the melody starts from its first bar
      S.p=S.want[0]; S.lv=S.want[1];
      fb.gain.setValueAtTime(S.lv>=1?.5:.3,t); wet.gain.setValueAtTime(S.lv>=2?.45:.35,t);
    }
    var p=S.p, lv=S.lv, c=bar&3, ch=CH[c], root=ROOT[c];
    if(S.ending){                                           // last bar: half a bar of pulse, then a long F
      if(st<8&&st%2===0) tone(t,'square',hz(ch[ARP[st>>1]]),.045,STEP*.9,.6);
      if(st===8) tone(t,'square',hz(65),.05,STEP*8,.8);
      return;
    }
    // p0: square pulse arpeggio with delay
    if(st%2===0) tone(t,'square',hz(ch[ARP[st>>1]]),.045,STEP*.9,.6);
    // p1: kick + noise hat
    if(p>=1){
      if(st%4===0) kick(t,lv>=3);
      if(st%4===2) noise(t,.12,.05,'highpass',7000);
      if(lv>=1&&st%2===1) noise(t,.06,.03,'highpass',9000);
    }
    // p2: triangle bass, square overtone so it reads on tablet speakers
    if(p>=2&&st%2===0){
      var oct=(st===14||(lv>=3&&st%4===2))?12:0;
      tone(t,'triangle',hz(root+oct),.5,STEP*1.7,0);
      tone(t,'square',hz(root+oct+12),.035,STEP*1.4,0);
      if(lv>=2&&(st===4||st===12)) noise(t,.22,.12,'bandpass',1800);
    }
    // p3: 25% pulse lead (octave double from fever Lv2)
    if(p>=3){
      LEAD[(bar-S.leadBar)&7].forEach(function(n){ if(n[0]===st){
        tone(t,'p25',hz(n[1]),.07,n[2]*STEP*.95,.45);
        if(lv>=2) tone(t,'p12',hz(n[1]+12),.03,n[2]*STEP*.9,.3);
      }});
    }
    // fever: 16th sparkle arpeggio, crash every 2 bars at Lv3
    if(lv>=1) tone(t,lv>=3?'p12':'triangle',hz(ch[st%4]+24),lv>=3?.03:.035,STEP*.6,.4);
    if(lv>=3&&st===0&&(bar&1)===0) noise(t,.18,.9,'highpass',5000);
  };

  S.setPhase=function(p,lv){ S.want=[p|0,lv|0]; };
  S.end=function(){ S.ending=true; };                       // play the closing bar from the next bar line

  // realtime playback (look-ahead scheduler)
  var timer=0, g=0, nextT=0;
  S.start=function(){
    if(timer) return;
    g=0; S.ending=false; nextT=ac.currentTime+.08; S.startTime=nextT;
    S.p=S.want[0]; S.lv=S.want[1]; S.leadBar=0;
    S.mix.gain.cancelScheduledValues(ac.currentTime); S.mix.gain.setValueAtTime(.65,ac.currentTime);
    timer=setInterval(tick,25); tick();
  };
  function tick(){
    if(ac.state!=='running') return;
    if(nextT<ac.currentTime) { var miss=Math.ceil((ac.currentTime-nextT)/STEP); nextT+=miss*STEP; g+=miss; }
    while(nextT<ac.currentTime+.3){ S.step(g,nextT); nextT+=STEP; g++; }
  }
  S.stop=function(){
    clearInterval(timer); timer=0;
    S.mix.gain.setTargetAtTime(0,ac.currentTime,.05);
  };
  S.playing=function(){ return !!timer; };
  return S;
}
window.ChipFminor={create:create,BPM:BPM,STEP:STEP};
})();
