/* 音楽素材「チップチューン集」（Web Audio で合成、音声ファイルなし）
   もとは Tone.js 製のテストプレイヤー（チップチューン プレイヤー）の4曲。曲データと音色の設定をそのまま移し、
   Tone.js なしの素の Web Audio で鳴らす（18パズルの BGM と同じつなぎ方で使える）。
     waltz   … CHIP WALTZ   イ短調・3/4・144 BPM・8小節（しっとりめのワルツ）
     field   … GREEN FIELD  ハ長調・4/4・160 BPM・8小節（冒険に出るフィールド曲）
     house   … NIGHT HOUSE  イ短調・4/4・124 BPM・8小節。楽器が6段で重なる
                 1 KICK / 2 CLAP HAT / 3 BASS / 4 CHORD / 5 ARP 16TH（＋16分ハット）/ 6 LEAD
     journey … DEPARTURE    ニ長調・4/4・96 BPM・16小節（8bit風ストリングスの旅立ちの曲）

   使い方：
     var bgm = ChipTunePack.create(audioContext, destinationNode, {
       song:    'field' か function(){ return 'field'; },   // 小節の頭ごとに見て、変わったら次の小節から切り替え
       layers:  function(){ return 1〜6; },                 // NIGHT HOUSE の重なり（省略時は8小節ごとに1段ずつ増える）
       enabled: function(){ return true; },                 // false のあいだは鳴らさない（戻ると小節の頭から）
     });
     bgm.start(); bgm.stop();
     bgm.state()  // { song, bar, loop, layers }
   ChipTunePack.SONGS に曲の一覧（id / title / sub / bpm / ts / bars）。 */
(function(){
var SONGS = [
  { id:'waltz', engine:'chip', title:'CHIP WALTZ', sub:'イ短調・三拍子・しっとりめのワルツ', bpm:144, ts:3,
    chords:[['Am','A','C','E','A2'],['F','F','A','C','F2'],['C','C','E','G','C3'],['G','G','B','D','G2'],
            ['Am','A','C','E','A2'],['F','F','A','C','F2'],['G','G','B','D','G2'],['E','E','G#','B','E2']],
    arp:[0,1,2,3,2,1], bass:'r.o.f.', drum:'khshsh',
    mel:[[0,0,'E5',1],[0,1,'A5',1],[0,2,'B5',1],[1,0,'C6',1.5],[1,1.5,'B5',.5],[1,2,'A5',1],
         [2,0,'G5',2],[2,2,'E5',1],[3,0,'D5',1],[3,1,'G5',1],[3,2,'B5',1],
         [4,0,'C6',1],[4,1,'B5',.5],[4,1.5,'A5',.5],[4,2,'E5',1],[5,0,'F5',1.5],[5,1.5,'A5',.5],[5,2,'C6',1],
         [6,0,'B5',1],[6,1,'D6',1],[6,2,'B5',1],[7,0,'G#5',1.5],[7,1.5,'B5',.5],[7,2,'E5',1]] },
  { id:'field', engine:'chip', title:'GREEN FIELD', sub:'ハ長調・四拍子・冒険に出るフィールド曲', bpm:160, ts:4,
    chords:[['C','C','E','G','C3'],['Am','A','C','E','A2'],['F','F','A','C','F2'],['G','G','B','D','G2'],
            ['C','C','E','G','C3'],['Em','E','G','B','E2'],['F','F','A','C','F2'],['G','G','B','D','G2']],
    arp:[0,1,2,3], bass:'rorofofo', drum:'khshkksh',
    mel:[[0,0,'E5',.5],[0,.5,'G5',.5],[0,1,'C6',1],[0,2,'B5',.5],[0,2.5,'C6',.5],[0,3,'G5',1],
         [1,0,'A5',1.5],[1,1.5,'G5',.5],[1,2,'E5',1],[1,3,'C5',1],
         [2,0,'F5',.5],[2,.5,'A5',.5],[2,1,'C6',1],[2,2,'D6',.5],[2,2.5,'C6',.5],[2,3,'A5',1],
         [3,0,'G5',2],[3,2,'B5',1],[3,3,'D6',1],
         [4,0,'E6',1],[4,1,'D6',.5],[4,1.5,'C6',.5],[4,2,'G5',1],[4,3,'E5',1],
         [5,0,'G5',1],[5,1,'B5',1],[5,2,'E5',1],[5,3,'G5',1],
         [6,0,'A5',.5],[6,.5,'C6',.5],[6,1,'F6',1],[6,2,'E6',.5],[6,2.5,'D6',.5],[6,3,'C6',1],
         [7,0,'B5',1],[7,1,'D6',1],[7,2,'G5',2]] },
  { id:'house', engine:'house', title:'NIGHT HOUSE', sub:'イ短調・四つ打ち・楽器が6段で重なるハウス', bpm:124, ts:4,
    layers:['KICK','CLAP HAT','BASS','CHORD','ARP 16TH','LEAD'],
    chords:[['Am9',['C4','E4','G4','B4'],'A1'],['Am9',['C4','E4','G4','B4'],'A1'],
            ['Dm9',['C4','E4','F4','A4'],'D2'],['Dm9',['C4','E4','F4','A4'],'D2'],
            ['Fmaj7',['C4','E4','F4','A4'],'F1'],['Fmaj7',['A3','C4','E4','G4'],'F1'],
            ['Em7',['B3','D4','E4','G4'],'E2'],['Em7',['B3','D4','G4','A4'],'E2']],
    stab:[2,6,10,13], arp:[0,2,1,3,2,0,3,1],
    mel:[[0,.5,'E5',.5],[0,1,'A5',.75],[0,2,'G5',.5],[0,2.5,'E5',.5],[0,3,'D5',1],
         [1,.5,'E5',.5],[1,1,'C5',1],[1,2.5,'A4',1.5],
         [2,.5,'D5',.5],[2,1,'F5',.75],[2,2,'A5',.5],[2,2.5,'G5',.5],[2,3,'F5',1],
         [3,0,'E5',1],[3,1,'D5',.5],[3,1.5,'C5',.5],[3,2,'D5',2],
         [4,.5,'C5',.5],[4,1,'E5',.75],[4,2,'G5',.5],[4,2.5,'A5',.5],[4,3,'C6',1],
         [5,0,'B5',1],[5,1,'A5',.5],[5,1.5,'G5',.5],[5,2,'E5',2],
         [6,.5,'D5',.5],[6,1,'E5',.5],[6,1.5,'G5',.5],[6,2,'B5',1],[6,3,'A5',.5],[6,3.5,'G5',.5],
         [7,0,'E5',3]] },
  { id:'journey', engine:'strings', title:'DEPARTURE', sub:'ニ長調・四拍子・8bit風ストリングスの旅立ちの曲', bpm:96, ts:4,
    chords:[['D',['F#4','A4'],'D2'],['A',['C#4','E4'],'A2'],['Bm',['D4','F#4'],'B2'],['F#m',['A4','C#5'],'F#2'],
            ['G',['B4','D5'],'G2'],['D',['F#4','A4'],'D2'],['Em',['G4','B4'],'E2'],['A',['C#4','E4'],'A2'],
            ['D',['F#4','A4'],'D2'],['A',['C#4','E4'],'A2'],['Bm',['D4','F#4'],'B2'],['F#m',['A4','C#5'],'F#2'],
            ['G',['B4','D5'],'G2'],['A',['C#4','E4'],'A2'],['D',['F#4','A4'],'D2'],['D',['F#4','A4'],'D2']],
    mel:[[0,0,'F#5',1.5],[0,1.5,'G5',.5],[0,2,'A5',2],
         [1,0,'E5',1],[1,1,'F#5',.5],[1,1.5,'E5',.5],[1,2,'C#5',2],
         [2,0,'D5',1.5],[2,1.5,'E5',.5],[2,2,'F#5',1],[2,3,'B5',1],
         [3,0,'A5',3],[3,3,'F#5',1],
         [4,0,'G5',1.5],[4,1.5,'F#5',.5],[4,2,'E5',1],[4,3,'D5',1],
         [5,0,'F#5',2],[5,2,'A5',2],
         [6,0,'B5',1.5],[6,1.5,'A5',.5],[6,2,'G5',1],[6,3,'E5',1],
         [7,0,'C#5',1],[7,1,'E5',1],[7,2,'A5',2],
         [8,0,'D6',1.5],[8,1.5,'C#6',.5],[8,2,'A5',2],
         [9,0,'C#6',1],[9,1,'B5',.5],[9,1.5,'A5',.5],[9,2,'E5',2],
         [10,0,'F#5',1.5],[10,1.5,'G5',.5],[10,2,'A5',1],[10,3,'D6',1],
         [11,0,'C#6',3],[11,3,'A5',1],
         [12,0,'B5',1.5],[12,1.5,'A5',.5],[12,2,'G5',1],[12,3,'B5',1],
         [13,0,'A5',1],[13,1,'G5',1],[13,2,'E5',1],[13,3,'C#5',1],
         [14,0,'D5',4],
         [15,3,'D5',.5],[15,3.5,'E5',.5]] }
];
var BY={}; SONGS.forEach(function(s){ s.bars=s.chords.length; BY[s.id]=s; });

var NOTE={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
function midi(n){ var m=/^([A-G])(#|b)?(-?\d)$/.exec(n); return 12*(+m[3]+1)+NOTE[m[1]]+(m[2]==='#'?1:m[2]==='b'?-1:0); }
function hz(n){ return 440*Math.pow(2,((typeof n==='number'?n:midi(n))-69)/12); }
function db(x){ return Math.pow(10,x/20); }
// Tone.js durations, in beats (quarter notes)
var D={'64n':1/16,'32n':1/8,'16n':1/4,'8n':1/2,'4n':1};

/* every event of one loop of a song, bucketed by 16th step: [step] -> [[part, ...args]] */
function compile(s){
  var ts=s.ts, len=s.bars*ts*4, ev=[];
  for(var i=0;i<len;i++) ev.push([]);
  var at=function(beat,e){ var k=Math.round(beat*4); if(k>=0&&k<len) ev[k].push(e); };
  s.mel.forEach(function(m){ at(m[0]*ts+m[1],['lead',m[2],m[3]]); });
  s.chords.forEach(function(c,i){
    var b0=i*ts, x, e;
    if(s.engine==='chip'){
      var tones=[c[1]+'4',c[2]+'4',c[3]+'4',c[1]+'5'], root=midi(c[4]);
      for(x=0;x<ts*4;x++) at(b0+x/4,['arp',tones[s.arp[x%s.arp.length]]]);
      for(e=0;e<s.bass.length;e++){
        var p=s.bass[e]; if(p==='.') continue;
        var l=1; while(s.bass[e+l]==='.') l++;
        at(b0+e/2,['bass',p==='r'?root:p==='o'?root+12:root+7,l/2]);
      }
      for(e=0;e<s.drum.length;e++) if(s.drum[e]!=='.') at(b0+e/2,['drum',s.drum[e]]);
    }else if(s.engine==='house'){
      var v=c[1], r=midi(c[2]);
      for(var b=0;b<4;b++){ at(b0+b,['kick']); at(b0+b+.5,['ohat']); if(b%2) at(b0+b,['clap']); }
      for(x=0;x<16;x++) at(b0+x/4,['hat',x%4===2?1:.45]);
      for(e=1;e<8;e+=2) at(b0+e/2,['bass',e===7?r+12:r]);
      s.stab.forEach(function(x){ at(b0+x/4,['stab',v]); });
      var up=v.map(function(n){ return midi(n)+12; });
      for(x=0;x<16;x++) at(b0+x/4,['pluck',up[s.arp[x%s.arp.length]%up.length]]);
    }else{
      var h=c[1], rt=midi(c[2]);
      at(b0,['harm',h[0],2]); at(b0+2,['harm',h[1],2]);
      at(b0,['bass',rt,2]); at(b0+2,['bass',rt+7,2]);
      at(b0,['kick']); at(b0+1,['brush']); at(b0+3,['brush']);
    }
  });
  return ev;
}

/* free a voice's nodes once its sources stop (Safari otherwise keeps them alive and stutters over time) */
function freeOnEnd(srcs,nodes){
  var left=srcs.length;
  srcs.forEach(function(s){ s.onended=function(){
    try{ s.disconnect(); }catch(e){}
    if(--left===0) nodes.forEach(function(n){ try{ n.disconnect(); }catch(e){} });
  }; });
}

function create(ac,out,opts){
  opts=opts||{};
  var songOf=typeof opts.song==='function'?opts.song:function(){ return opts.song||'field'; };
  var enabled=opts.enabled||function(){ return true; };
  var M={SONGS:SONGS};
  var EV={}; SONGS.forEach(function(s){ EV[s.id]=compile(s); });

  // master (Tone's Volume(-8)) -> out
  var mix=ac.createGain(); mix.connect(out);
  var master=ac.createGain(); master.gain.value=db(-8)*.56; master.connect(mix);   // 18パズルのハウスと同じくらいの音量に合わせた
  // pulse waves (Tone's 'pulse' width w)
  function pw(d){ var n=48,re=new Float32Array(n),im=new Float32Array(n);
    for(var k=1;k<n;k++){ re[k]=Math.sin(2*Math.PI*k*d)/(k*Math.PI); im[k]=(1-Math.cos(2*Math.PI*k*d))/(k*Math.PI); }
    return ac.createPeriodicWave(re,im); }
  var P={'pulse.75':pw(.75),'pulse.25':pw(.25),'pulse.125':pw(.125)};
  var nb=ac.createBuffer(1,ac.sampleRate,ac.sampleRate), nd=nb.getChannelData(0);
  for(var i=0;i<nd.length;i++) nd[i]=Math.random()*2-1;
  function pan(x,dest){ if(!ac.createStereoPanner) return dest; var p=ac.createStereoPanner(); p.pan.value=x; p.connect(dest); return p; }
  function delay(dest,time,fbAmt,wetAmt){   // FeedbackDelay / PingPongDelay (mono): dry + wet
    var inp=ac.createGain(), d=ac.createDelay(2), fb=ac.createGain(), wet=ac.createGain();
    d.delayTime.value=time; fb.gain.value=fbAmt; wet.gain.value=wetAmt;
    inp.connect(dest); inp.connect(d); d.connect(fb); fb.connect(d); d.connect(wet); wet.connect(dest);
    inp.dt=d; return inp;
  }
  // vibrato LFOs (shared): chip lead 6 Hz, strings 5.5 Hz
  function lfo(f){ var o=ac.createOscillator(); o.frequency.value=f; o.start(); return o; }
  var lfo6=lfo(6), lfo55=lfo(5.5);

  /* one synth note: Tone.Synth / MonoSynth-like (ADSR amp; optional filter envelope; detuned stack for fat*) */
  function note(t,o){
    var dur=Math.max(.01,o.dur), a=Math.min(o.a,dur*.9), r=o.r, end=t+dur+r*5+.02;
    var g=ac.createGain(), peak=o.vol, last=g, nodes=[g], srcs=[];
    g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(peak,t+a);
    g.gain.setTargetAtTime(peak*o.s,t+a,Math.max(.005,o.d/3));
    g.gain.setTargetAtTime(0,t+dur,Math.max(.005,r/3));
    g.connect(o.dest);
    if(o.filt){
      var f=ac.createBiquadFilter(); f.type='lowpass'; f.Q.value=o.filt.Q;
      var fe=o.filt, top=fe.base*Math.pow(2,fe.oct), sus=fe.base*Math.pow(2,fe.oct*fe.s);
      f.frequency.setValueAtTime(fe.base,t); f.frequency.linearRampToValueAtTime(top,t+fe.a);
      f.frequency.setTargetAtTime(sus,t+fe.a,Math.max(.005,fe.d/3)); f.frequency.setTargetAtTime(fe.base,t+dur,Math.max(.005,fe.r/3));
      f.connect(g); last=f; nodes.push(f);
    }
    (o.spread||[0]).forEach(function(cents){
      var s=ac.createOscillator();
      if(P[o.type]) s.setPeriodicWave(P[o.type]); else s.type=o.type;
      s.frequency.value=o.f; s.detune.value=cents; s.connect(last); s.start(t); s.stop(end); srcs.push(s);
      if(o.vib){ var vg=ac.createGain(); nodes.push(vg);
        vg.gain.setValueAtTime(o.vib.fixed?o.vib.depth:0,t);
        if(!o.vib.fixed&&dur>.35) vg.gain.linearRampToValueAtTime(o.vib.depth,t+Math.min(dur*.6,.5));
        o.vib.lfo.connect(vg); vg.connect(s.detune);
        s.addEventListener('ended',function(){ try{ o.vib.lfo.disconnect(vg); }catch(e){} });
      }
    });
    freeOnEnd(srcs,nodes);
  }
  // MembraneSynth: a sine that drops `oct` octaves down to the note over `pd`
  function membrane(t,f,oct,pd,decay,vol,dest){
    var s=ac.createOscillator(), g=ac.createGain();
    s.frequency.setValueAtTime(f*Math.pow(2,oct),t); s.frequency.exponentialRampToValueAtTime(f,t+pd);
    g.gain.setValueAtTime(vol,t); g.gain.setTargetAtTime(0,t+.001,decay/4);
    s.connect(g); g.connect(dest); s.start(t); s.stop(t+decay*1.6+.05); freeOnEnd([s],[g]);
  }
  function noise(t,decay,vol,dest,ftype,fq,Q){
    var s=ac.createBufferSource(), g=ac.createGain(), last=g, nodes=[g];
    s.buffer=nb;
    g.gain.setValueAtTime(vol,t); g.gain.setTargetAtTime(0,t+.002,decay/4);
    if(ftype){ var f=ac.createBiquadFilter(); f.type=ftype; f.frequency.value=fq; if(Q) f.Q.value=Q; f.connect(g); last=f; nodes.push(f); }
    s.connect(last); g.connect(dest); s.start(t,Math.random()*.5); s.stop(t+decay*1.6+.05); freeOnEnd([s],nodes);
  }

  // ---- chip engine (waltz / field) ----
  var C={lead:pan(0,master), arp:master, bass:master, drum:master};
  // ---- house engine: each layer through a gate, bass / chords+arp / lead ducked on every kick ----
  var H={gate:[]};
  for(i=0;i<6;i++){ var gg=ac.createGain(); gg.gain.value=0; gg.connect(master); H.gate.push(gg); }
  var hBass=ac.createGain(); hBass.connect(H.gate[2]);
  var chordDuck=ac.createGain(); chordDuck.connect(H.gate[3]);
  var pluckDuck=ac.createGain(); pluckDuck.connect(H.gate[4]);
  var hLead=ac.createGain(); hLead.connect(H.gate[5]);
  var stabDl=delay(chordDuck,0,.3,.22), stabF=ac.createBiquadFilter(); stabF.type='lowpass'; stabF.frequency.value=2400; stabF.connect(stabDl);
  var pluckDl=delay(pluckDuck,0,.35,.3);
  var leadDl=delay(hLead,0,.3,.2);
  var ducks=[hBass,chordDuck,pluckDuck,hLead];
  // ---- strings engine ----
  var Sx={lead:pan(.25,master), echo:pan(-.45,master)};

  function setDelays(bpm){   // delay times follow the tempo ('8n.' and '4n.')
    var q=60/bpm;
    stabDl.dt.delayTime.value=q*.75; pluckDl.dt.delayTime.value=q*.75; leadDl.dt.delayTime.value=q*1.5;
  }

  function play(s,e,t,q4,hl){
    var k=e[0];
    if(s.engine==='chip'){
      if(k==='lead') note(t,{f:hz(e[1]),dur:q4*e[2]*.92,type:'square',a:.005,d:.1,s:.6,r:.08,vol:db(-10),dest:C.lead,vib:{lfo:lfo6,depth:14,fixed:true}});
      else if(k==='arp') note(t,{f:hz(e[1]),dur:q4*D['32n'],type:'pulse.75',a:.001,d:.05,s:.2,r:.02,vol:db(-13),dest:C.arp});
      else if(k==='bass') note(t,{f:hz(e[1]),dur:q4*e[2]*.9,type:'triangle',a:.005,d:.1,s:.8,r:.05,vol:db(-4),dest:C.bass});
      else if(e[1]==='k') membrane(t,hz('C2'),5,.03,.2,db(2),C.drum);
      else if(e[1]==='s') noise(t,.12,db(-4),C.drum);
      else noise(t,.04,db(-9),C.drum);
      return;
    }
    if(s.engine==='house'){
      if(k==='kick'){
        membrane(t,hz('C2'),6,.05,.42,db(2),H.gate[0]);
        ducks.forEach(function(g){ g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(.35,t); g.gain.linearRampToValueAtTime(1,t+.2); });
      }
      else if(k==='clap') noise(t,.16,db(0),H.gate[1],'bandpass',1400,1.2);
      else if(k==='ohat') noise(t,.15,db(-8),H.gate[1],'highpass',7000);
      else if(k==='hat') noise(t,.025,db(-12)*e[1],H.gate[4],'highpass',9000);
      else if(k==='bass') note(t,{f:hz(e[1]),dur:q4*.4,type:'sawtooth',a:.003,d:.2,s:.5,r:.05,vol:db(-6),dest:hBass,
        filt:{Q:3,base:140,oct:3,a:.002,d:.18,s:.15,r:.1}});
      else if(k==='stab') e[1].forEach(function(n){ note(t,{f:hz(n),dur:q4*D['16n'],type:'sawtooth',spread:[-24,0,24],a:.003,d:.22,s:0,r:.1,vol:db(-16)*.6,dest:stabF}); });
      else if(k==='pluck') note(t,{f:hz(e[1]),dur:q4*D['32n'],type:'square',a:.001,d:.08,s:0,r:.05,vol:db(-20),dest:pluckDl});
      else if(k==='lead') note(t,{f:hz(e[1]),dur:q4*e[2]*.9,type:'square',spread:[-7.5,7.5],a:.01,d:.2,s:.7,r:.15,vol:db(-12)*.75,dest:leadDl,
        filt:{Q:1,base:900,oct:2.5,a:.01,d:.3,s:.6,r:.2}});
      return;
    }
    // strings
    var env={a:.12,d:.3,s:.7,r:.35};
    if(k==='lead'){
      var dur=q4*e[2]*.95;
      note(t,{f:hz(e[1]),dur:dur,type:'pulse.25',a:env.a,d:env.d,s:env.s,r:env.r,vol:db(-9),dest:Sx.lead,vib:{lfo:lfo55,depth:22}});
      note(t+q4*.5,{f:hz(e[1]),dur:dur,type:'pulse.25',a:env.a,d:env.d,s:env.s,r:env.r,vol:db(-19),dest:Sx.echo,vib:{lfo:lfo55,depth:22}});
    }
    else if(k==='harm') note(t,{f:hz(e[1]),dur:q4*e[2]*.95,type:'pulse.125',a:.25,d:.4,s:.6,r:.5,vol:db(-19),dest:master,vib:{lfo:lfo55,depth:12}});
    else if(k==='bass') note(t,{f:hz(e[1]),dur:q4*e[2]*.9,type:'triangle',a:.01,d:.2,s:.8,r:.2,vol:db(-4),dest:master});
    else if(k==='kick') membrane(t,hz('D2'),4,.03,.25,db(3),master);
    else noise(t,.08,db(0),master);
  }

  // ---- scheduler: 16th steps, the song (and the house layers) are decided on each bar line ----
  var LOOKAHEAD=.4, timer=0, nextT=0, cur=null, sstep=0, loopNo=0, layers=0;
  function setLayers(n,t){ layers=n; H.gate.forEach(function(g,i){ g.gain.setValueAtTime(i<n?1:0,t); }); }
  function step(t){
    var s=cur?BY[cur]:null, barLen=s?s.ts*4:16;
    if(!s||sstep%barLen===0){
      var want=songOf(); if(!BY[want]) want='field';
      if(want!==cur){ cur=want; s=BY[cur]; sstep=0; loopNo=0; setDelays(s.bpm); }
      if(s.engine==='house'){
        var n=opts.layers?opts.layers():Math.min(loopNo+1,6);
        setLayers(Math.max(1,Math.min(6,n|0)),t);
      }
    }
    var q4=60/s.bpm, ev=EV[cur][sstep];
    for(var i=0;i<ev.length;i++) play(s,ev[i],t,q4);
    sstep++; if(sstep>=EV[cur].length){ sstep=0; loopNo++; }
    return q4/4;
  }
  function tick(){
    if(ac.state!=='running'||!enabled()){ nextT=0; return; }
    var now=ac.currentTime;
    if(!nextT){   // (re)start on a bar line
      nextT=now+.06; if(cur){ var bl=BY[cur].ts*4; sstep=Math.ceil(sstep/bl)*bl%EV[cur].length; }
      if(M.startTime==null) M.startTime=nextT;
    }else if(nextT<now+.01){ while(nextT<now+.01){ nextT+=cur?60/BY[cur].bpm/4:.1; sstep=cur?(sstep+1)%EV[cur].length:0; } }
    try{ while(nextT<now+LOOKAHEAD) nextT+=step(nextT); }catch(e){}
  }
  M.start=function(){
    if(timer) return;
    cur=null; sstep=0; loopNo=0; nextT=0; M.startTime=null;
    mix.gain.cancelScheduledValues(ac.currentTime); mix.gain.setValueAtTime(1,ac.currentTime);
    timer=setInterval(tick,25); tick();
  };
  M.stop=function(){
    clearInterval(timer); timer=0;
    try{ mix.gain.setTargetAtTime(0,ac.currentTime,.05); }catch(e){}
  };
  M.playing=function(){ return !!timer; };
  M.setVocal=function(){};   // 18パズルの魔女曲用。チップチューン集では使わない
  M.state=function(){
    var s=cur&&BY[cur];
    return {song:cur,bar:s?Math.floor(sstep/(s.ts*4)):0,loop:loopNo,layers:s&&s.engine==='house'?layers:0};
  };
  return M;
}
window.ChipTunePack={create:create,SONGS:SONGS};
})();
