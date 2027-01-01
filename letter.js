'use strict';
// The New Year card. It comes as a letter: a box in the night, an envelope with the friend's name, a seal that breaks, and in it a card as tall as a story whose picture moves. cards.js makes it, sends it and says what follows.
// Links store the position of a picture here, so new ones go at the end. The last one is the sender's own; it travels with the card.
const cardPictures=['2027','Dubai','Sydney','London','Toronto','Lanterns','Your photo'],OWN=6,pictureNo=n=>cardPictures[+n]?+n:0;
const PW=984,PH=1250,LETTER='assets/newyear/letter/',chance=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)};
const makeCanvas=(w,h,draw)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));draw?.(c.getContext('2d'));return c};
const fetchPicture=async src=>{const i=new Image();for(let left=3;left--;)try{i.src=src+(left<2&&!/^data:/.test(src)?'?'+left:'');await i.decode();return i}catch{await rest(500)}return null};

// ---- The pictures. Each is a place without its fireworks, 984 by 1250, with water from `shore` down; what happens in it is painted for every moment `t`, always the same for the same moment.
// Shells: where they open, how wide, in which colour, and when in each round of `every` seconds. `still` is the moment that stands for the whole.
const TONES=[['255,186,66','255,240,200'],['255,74,84','255,206,140'],['84,150,255','222,238,255'],['214,86,255','255,214,250'],['64,226,176','226,255,242'],['255,136,40','255,226,150']];
const cardPlaces=[
 {shore:1012,every:5.6,still:4.72,shells:[[210,240,300,0,2.0],[780,215,320,2,2.6],[492,300,230,3,3.2],[130,440,190,4,3.7],[860,430,200,1,4.1],[420,150,260,5,4.5],[690,320,210,0,5.0]]},
 {shore:1030,every:5.4,still:1.3,shells:[[215,290,290,0,.1],[780,260,310,1,.6],[330,540,140,0,1.0],[656,540,140,0,1.0],[190,640,210,2,1.5],[815,620,220,3,1.9],[330,330,150,5,2.5],[656,330,150,5,2.5],[180,200,270,4,3.1],[800,210,290,2,3.6],[492,170,230,0,4.2],[160,520,210,1,4.7]]},
 {shore:1000,every:5.4,still:1.35,shells:[[492,280,370,0,.1],[190,360,250,3,.6],[800,350,270,2,1.0],[330,620,170,1,1.5],[660,620,170,4,1.5],[492,520,230,5,1.9],[180,190,250,2,2.8],[820,200,260,1,3.2],[492,220,320,3,3.8],[260,560,190,0,4.4],[740,560,190,0,4.4]]},
 {shore:1216,every:5.4,still:1.8,shells:[[250,330,340,0,.1],[560,190,240,1,.7],[150,620,230,2,1.2],[440,560,250,5,1.6],[220,190,250,3,2.5],[520,400,240,4,3.0],[190,460,290,0,3.6],[470,230,270,2,4.2],[330,640,210,1,4.7]]},
 {shore:848,every:5.4,still:1.2,shells:[[180,230,270,3,.1],[610,220,320,0,.6],[860,340,220,1,1.1],[500,440,170,5,1.5],[140,480,180,4,1.8],[770,170,250,0,2.5],[420,180,270,1,3.1],[880,220,230,3,3.7],[620,360,240,5,4.3],[230,340,220,0,4.7]]},
 {shore:1088,still:6},
 {every:5.2,still:1.35,shells:[[150,190,240,0,.1],[850,180,260,1,.7],[90,420,170,2,1.2],[905,430,180,4,1.6],[240,110,200,5,2.4],[770,110,220,3,3.0],[120,300,230,0,3.7],[880,290,220,2,4.3]]}
];
// The year is written with a sparkler: one stroke for each figure, as a hand would draw it.
const yearStrokes=(()=>{
 const curve=(...c)=>[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14].map(i=>{const t=i/14,u=1-t;return [0,1].map(k=>u*u*u*c[k]+3*u*u*t*c[k+2]+3*u*t*t*c[k+4]+t*t*t*c[k+6])}),
  two=[...curve(.06,.27,.1,-.09,.96,-.1,.92,.27),...curve(.92,.27,.9,.56,.32,.72,.05,.98),...curve(.05,.98,.4,.9,.7,1.0,1.0,.95)],nought=[...curve(.56,.02,.02,-.08,-.12,1.0,.46,1.0),...curve(.46,1.0,1.06,1.0,1.04,-.02,.5,.02)],seven=[...curve(.02,.06,.3,.03,.7,.05,.98,.02),...curve(.98,.02,.74,.34,.5,.66,.4,1.0)];
 return [two,nought,two,seven].map((s,i)=>s.map(([x,y])=>[98+i*212+x*152,560+y*262-(i%2?10:0)]))
})();
// One firework at `age` seconds after it opens; before that it climbs. The sparks are drawn in six strokes, so that a phone keeps up.
function firework(g,x,y,r,[a,b],age,seed,ground,wide=3){
 if(age<-.75||age>2.5)return;g.lineCap='round';
 if(age<0){const u=1+age/.75,at=ground-(ground-y)*(1-(1-u)**2.2),l=g.createLinearGradient(0,at,0,at+r*.4);l.addColorStop(0,'rgba('+b+',.95)');l.addColorStop(1,'rgba('+a+',0)');g.strokeStyle=l;g.lineWidth=wide;g.beginPath();g.moveTo(x,at);g.lineTo(x+Math.sin(seed)*3,at+r*.4*(1-u*.6));g.stroke();return}
 if(age<.55){const l=g.createRadialGradient(x,y,0,x,y,r*1.5),p=(1-age/.55)**1.4;l.addColorStop(0,'rgba('+b+','+.75*p+')');l.addColorStop(.25,'rgba('+a+','+.3*p+')');l.addColorStop(1,'rgba('+a+',0)');g.fillStyle=l;g.fillRect(x-r*1.5,y-r*1.5,r*3,r*3)}
 const out=t=>1-Math.exp(-Math.max(0,t)*3.1),fall=t=>r*.15*t*t;
 for(let n=0;n<6;n++){
  const life=[1.55,1.95,2.4][n%3],q=age/life;if(q>=1)continue;const fade=Math.min(1,1.5*(1-q)**1.15)*(q>.55?.7+.3*Math.sin(age*46+n*2):1),tail=age-(.3+age*.3);
  g.strokeStyle='rgba('+(n<4?a:b)+','+fade.toFixed(3)+')';g.lineWidth=wide*(1-q*.55);g.beginPath();const tips=[];
  for(let i=n;i<126;i+=6){const w=i/126*6.283+chance(seed+i)*.11,s=r*Math.sqrt(.16+.84*chance(seed*3.1+i*1.7)),dx=Math.cos(w)*s,dy=Math.sin(w)*s,X=x+dx*out(age),Y=y+dy*out(age)+fall(age);g.moveTo(x+dx*out(tail),y+dy*out(tail)+fall(Math.max(0,tail)));g.lineTo(X,Y);tips.push(X,Y)}
  g.stroke();g.fillStyle='rgba('+b+','+fade.toFixed(3)+')';const d=wide*(1.25-q*.6);for(let i=0;i<tips.length;i+=2)g.fillRect(tips[i]-d/2,tips[i+1]-d/2,d,d)
 }
}
function sparkler(g,t){
 const each=.56,done=Math.min(4,Math.max(0,t-.15)/each),lit=[];let tip=null;
 g.lineJoin=g.lineCap='round';
 const traced=yearStrokes.map((s,i)=>{const p=Math.min(1,Math.max(0,done-i)),n=p*(s.length-1),k=Math.floor(n),line=s.slice(0,k+1);if(p<=0)return null;if(k<s.length-1){const f=n-k,[x,y]=s[k],[X,Y]=s[k+1];line.push([x+(X-x)*f,y+(Y-y)*f]);tip=line.at(-1)}lit.push(...line);return line}).filter(Boolean);
 const flicker=.9+.1*Math.sin(t*31);for(const [w,c] of [[104,'rgba(255,110,30,.10)'],[74,'rgba(255,140,46,.2)'],[50,'rgba(255,184,92,.7)'],[36,'rgba(255,250,236,1)']]){g.strokeStyle=c;g.lineWidth=w*flicker;for(const line of traced){g.beginPath();line.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke()}}
 if(!lit.length)return;const beat=Math.floor(t*24);
 // Sparks fly off all along the line, and most of them where the hand is.
 for(let part=0;part<3;part++){g.strokeStyle=['rgba(255,240,205,.95)','rgba(255,205,120,.8)','rgba(255,160,70,.6)'][part];g.lineWidth=[1.6,1.8,2.2][part];g.beginPath();for(let i=0;i<64;i++){const s=beat*7.3+part*91+i,[x,y]=lit[Math.floor(chance(s)*lit.length)],w=chance(s+.3)*6.283,far=28+chance(s+.6)**2*64,near=18+chance(s+.8)*8;g.moveTo(x+Math.cos(w)*near,y+Math.sin(w)*near);g.lineTo(x+Math.cos(w)*far,y+Math.sin(w)*far)}g.stroke()}
 g.fillStyle='rgba(255,196,110,.9)';for(let i=0;i<34;i++){const born=chance(i*3.7)*1.3,age=(t-born)%1.3;if(t<born+.3)continue;const [x,y]=lit[Math.floor(chance(i+Math.floor((t-born)/1.3)*17)*lit.length)],d=3.4*(1-age/1.3);g.fillRect(x+(chance(i+9)-.5)*70*age,y+20+190*age*age,d,d)}
 if(tip){const [x,y]=tip,l=g.createRadialGradient(x,y,0,x,y,120);l.addColorStop(0,'rgba(255,255,245,1)');l.addColorStop(.16,'rgba(255,226,160,.75)');l.addColorStop(1,'rgba(255,150,50,0)');g.fillStyle=l;g.fillRect(x-120,y-120,240,240);g.strokeStyle='rgba(255,244,214,.95)';g.lineWidth=2;g.beginPath();for(let i=0;i<44;i++){const w=chance(beat*3.1+i)*6.283,f=30+chance(beat*5.7+i)*110;g.moveTo(x+Math.cos(w)*12,y+Math.sin(w)*12);g.lineTo(x+Math.cos(w)*f,y+Math.sin(w)*f)}g.stroke()}
}
function risingLanterns(g,v,t){
 for(let i=0;i<30;i++){
  const z=(i+.5)/30,size=22+118*z*z,far=PH+260,x=60+(i*.618034+.07)%1*(PW-120)+Math.sin(t*.55+i*1.9)*16*z,y=1130-((chance(i+4)*far+t*(22+74*z))%far),s=size,h=s*1.13,on=Math.min(1,Math.max(0,(1110-y)/90))*(.55+.45*z);if(y<-h-60||on<=0)continue;
  g.globalAlpha=on*(.5+.08*Math.sin(t*7+i*2.3));g.drawImage(v.glow,x-s*1.9,y-s*1.6,s*3.8,s*3.8);g.globalAlpha=on;g.save();g.translate(x,y);g.rotate(Math.sin(t*.7+i)*.045);g.drawImage(v.lantern,-s/2,-h/2,s,h);g.restore()
 }
 g.globalAlpha=1
}
// The two night skies that are not photographs.
const nightSky=(stops,shore,stars)=>makeCanvas(PW,PH,g=>{
 const l=g.createLinearGradient(0,0,0,shore);stops.forEach(([p,c])=>l.addColorStop(p,c));g.fillStyle=l;g.fillRect(0,0,PW,shore);
 for(let i=0;i<stars;i++){const s=.8+chance(i+.4)*1.5;g.fillStyle='rgba(232,238,255,'+(.2+.6*chance(i+.7))+')';g.fillRect(chance(i)*PW,chance(i+.2)**1.4*shore*.8,s,s)}
 // Hills along the shore, a few lights in them, and all of it once more in the water.
 g.fillStyle='#070a26';g.beginPath();g.moveTo(0,shore);for(let x=0;x<=PW;x+=12)g.lineTo(x,shore-16-26*(.5+.5*Math.sin(x*.0075+1))-9*Math.sin(x*.021)-5*chance(x));g.lineTo(PW,shore);g.fill();
 for(let i=0;i<90;i++){g.fillStyle='rgba(255,'+Math.round(190+50*chance(i))+',120,'+(.35+.6*chance(i+.5))+')';g.fillRect(chance(i+31)*PW,shore-3-chance(i+77)**2*20,2.4,2.4)}
 g.save();g.translate(0,shore*2);g.scale(1,-1);g.globalAlpha=.8;g.drawImage(g.canvas,0,2*shore-PH,PW,PH-shore,0,2*shore-PH,PW,PH-shore);g.restore();
 const w=g.createLinearGradient(0,shore,0,PH);w.addColorStop(0,'rgba(8,11,44,.35)');w.addColorStop(1,'rgba(6,8,34,.85)');g.fillStyle=w;g.fillRect(0,shore,PW,PH-shore)
});
// What a picture needs, fetched once. One that does not come leaves the night of the first in its place.
const views={},ofScene=data=>pictureNo(data.photo)===OWN&&!data.pic?0:pictureNo(data.photo);
function view(data){
 const n=ofScene(data),key=n===OWN?'own'+data.pic.length+data.pic.slice(-60):n;if(n===OWN&&!views[key])for(const k in views)if(/^own/.test(k))delete views[k];
 return views[key]??=(()=>{const v={n,place:cardPlaces[n],back:null};v.comes=(async()=>{
  if(n===0)v.back=nightSky([[0,'#050930'],[.55,'#141c66'],[1,'#3a3f9c']],1012,170);
  else if(n===5){v.back=nightSky([[0,'#070a35'],[.45,'#2a2566'],[.8,'#6d4a86'],[1,'#b9718a']],1088,120);v.lantern=await fetchPicture('assets/newyear/lantern-sky.webp');v.glow=makeCanvas(128,128,g=>{const l=g.createRadialGradient(64,64,0,64,64,64);l.addColorStop(0,'rgba(255,176,84,.8)');l.addColorStop(.35,'rgba(255,140,60,.3)');l.addColorStop(1,'rgba(255,120,50,0)');g.fillStyle=l;g.fillRect(0,0,128,128)});if(!v.lantern)v.n=0,v.place=cardPlaces[0]}
  else{const i=await fetchPicture(n===OWN?'data:image/jpeg;base64,'+data.pic:LETTER+'live-'+(n+1)+'.webp');
   if(i)v.back=makeCanvas(PW,PH,g=>{const w=i.naturalWidth,h=i.naturalHeight,s=Math.max(PW/w,PH/h);g.imageSmoothingQuality='high';g.drawImage(i,(PW-w*s)/2,(PH-h*s)*.4,w*s,h*s);if(n===OWN){const l=g.createLinearGradient(0,0,0,PH*.42);l.addColorStop(0,'rgba(5,9,46,.55)');l.addColorStop(1,'rgba(5,9,46,0)');g.fillStyle=l;g.fillRect(0,0,PW,PH*.42)}});
   else{delete views[key];v.n=0;v.place=cardPlaces[0];v.back=nightSky([[0,'#050930'],[.55,'#141c66'],[1,'#3a3f9c']],1012,170)}}
  v.still=makeCanvas(PW,PH);easel(v.still,v)(v.place.still);return v
 })();v.comes.then(()=>v.done=true);return v})()
}
const letterReady=data=>Promise.all([view(data).comes,document.fonts.load('60px "Caveat Brush"').catch(()=>{})]);
// Paints a view onto a canvas of any size: gives back the brush for one moment.
function easel(canvas,v){
 const g=canvas.getContext('2d'),W=canvas.width,H=canvas.height,k=W/PW,{shore,shells,every}=v.place,back=makeCanvas(W,H,b=>{b.imageSmoothingQuality='high';b.drawImage(v.back,0,0,W,H)}),air=makeCanvas(W,H),a=air.getContext('2d'),wide=Math.max(3.3,2/k);
 return t=>{
  // A slow camera, as if somebody held it.
  const z=v.n===OWN?1.05-.05*Math.cos(t*.42):1.022-.022*Math.cos(t*.36),X=v.n===OWN?Math.sin(t*.27)*7:Math.sin(t*.31)*4;
  g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.setTransform(z,0,0,z,W/2*(1-z)+X*k,H*.62*(1-z));g.drawImage(back,0,0);
  a.setTransform(1,0,0,1,0,0);a.globalCompositeOperation='source-over';a.globalAlpha=1;a.clearRect(0,0,W,H);a.setTransform(k,0,0,k,0,0);
  if(shells){a.globalCompositeOperation='lighter';const round=Math.floor(t/every);for(let c=Math.max(0,round-1);c<=round+1;c++)shells.forEach(([x,y,r,tone,at],i)=>{const s=c*37+i,later=c?1:0;firework(a,x+later*(chance(s)-.5)*70,y+later*(chance(s+.5)-.5)*50,r*(1+later*(chance(s+.2)-.5)*.25),TONES[(tone+c)%6],t-c*every-at+(c&&v.n===0?1.8:0),s,shore||PH*.9,wide)})}
  if(v.n===0)sparkler(a,t);if(v.n===5)risingLanterns(a,v,t);
  if(v.n===4){const p=.5+.5*Math.sin(t*2.6),l=a.createRadialGradient(322,386,0,322,386,26);l.addColorStop(0,'rgba(255,90,90,'+p+')');l.addColorStop(1,'rgba(255,40,60,0)');a.fillStyle=l;a.fillRect(296,360,52,52)}
  if(v.n===3){const beam=(x,y,l,c)=>{const q=a.createLinearGradient(x,0,x+l,0);q.addColorStop(0,'rgba('+c+',0)');q.addColorStop(.9,'rgba('+c+',.95)');q.addColorStop(1,'rgba('+c+',0)');a.fillStyle=q;a.fillRect(Math.min(x,x+l),y,Math.abs(l),3.4)};for(const [y,speed,l,c,o] of [[1143,150,230,'255,92,60',0],[1146,-190,-190,'255,240,210',500],[1186,230,280,'255,120,70',900],[1190,-260,-240,'236,244,255',200]])beam(((t*speed+o)%1500+1500)%1500-260,y,l,c)}
  g.globalCompositeOperation='lighter';
  // Light runs up the tower.
  if(v.n===1){g.save();g.beginPath();g.moveTo(492*k,215*k);g.lineTo(540*k,1000*k);g.lineTo(444*k,1000*k);g.closePath();g.clip();for(let y=230;y<1000;y+=22){const p=Math.max(0,Math.sin(t*3.4+y*.0135))**3;if(p>.03){g.globalAlpha=p*.85;g.drawImage(back,430*k,y*k,124*k,22*k,430*k,y*k,124*k,22*k)}}g.restore();g.globalAlpha=1}
  if(v.n===5)g.globalCompositeOperation='source-over';g.drawImage(air,0,0);
  if(shore){
   // The water never stands still, and it shows what is in the sky.
   const deep=PH-shore,step=Math.max(5,4/k),reach=Math.min(shore,1000)/deep;
   for(let y=shore;y<PH;y+=step){const p=(y-shore)/deep,dx=(Math.sin(y*.085+t*2.3)+.7*Math.sin(y*.037-t*1.5))*(1+p*6.5),Y=y*k,s=step*k+.6;g.globalCompositeOperation='source-over';g.drawImage(back,0,Math.min(H-1,Y),W,Math.min(s,H-Math.min(H-1,Y)),dx*k,Y,W,s);
    const from=(shore-(y-shore)*reach-step*reach)*k;if(from>0){g.globalCompositeOperation='lighter';g.globalAlpha=.42*(1-p*.45);g.drawImage(air,0,from,W,step*reach*k,dx*2.2*k,Y,W,s);g.globalAlpha=1}}
  }
  if(v.n===OWN){g.globalCompositeOperation='lighter';g.setTransform(k,0,0,k,0,0);for(let i=0;i<42;i++){const s=2+4*chance(i+3),y=(chance(i)*PH+t*(34+50*chance(i+7)))%(PH+20)-10,x=chance(i+13)*PW+Math.sin(t*1.1+i)*14;g.fillStyle='rgba(255,214,130,'+(.25+.65*Math.max(0,Math.sin(t*5+i*2.1))).toFixed(2)+')';g.fillRect(x,y,s,s)}}
  g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over'
 }
}
// Calls `draw` for every picture of the screen while the canvas is on the page. Under another dialog it is taken off for a while and comes back.
function filmStrip(canvas,draw,on=()=>true){let away=0;(function frame(now){if(!on())return;if(!canvas.isConnected){if(++away<600)setTimeout(()=>frame(performance.now()),500);return}away=0;requestAnimationFrame(frame);if(!document.hidden)draw(now)})(performance.now())}
// Lets the picture of a card move, on top of the card itself. It rests while nobody can see it, and with less motion it stays as it is.
function enliven(box,data,from=0,waits=false){
 box.moving?.stop();$('.live',box)?.remove();if(reduced)return {go(){},stop(){}};
 const canvas=document.createElement('canvas'),k=Math.min(2,devicePixelRatio||1);canvas.className='live';canvas.setAttribute('aria-hidden','true');box.append(canvas);
 let on=true,going=!waits,t=from,last=0,brush=null;
 view(data).comes.then(v=>{if(!on)return;const w=Math.max(160,(box.clientWidth||300)*PW/1080);canvas.width=Math.min(PW,Math.round(w*k));canvas.height=Math.round(canvas.width*PH/PW);brush=easel(canvas,v);brush(t)});
 const seen=()=>{const r=canvas.getBoundingClientRect();return r.width&&r.bottom>0&&r.top<innerHeight};
 filmStrip(canvas,now=>{if(now-last<30)return;const gone=now-last;last=now;if(!going||!brush||!seen())return;t+=Math.min(.1,gone/1000);brush(t)},()=>on);
 return box.moving={go(){going=true},stop(){on=false}}
}
// The card itself, as tall as a story: a picture in a white frame, written on by hand.
function designYear(canvas,data){
 if(canvas.height!==1920||canvas.width!==1080){canvas.width=1080;canvas.height=1920}
 const g=canvas.getContext('2d'),W=1080,H=1920,ink='#17235f',paper=g.createLinearGradient(0,0,W,H),still=view(data).still;
 paper.addColorStop(0,'#fffefa');paper.addColorStop(1,'#f3ecdd');g.fillStyle=paper;g.fillRect(0,0,W,H);
 g.fillStyle='#101a58';g.fillRect(48,48,PW,PH);if(still)g.drawImage(still,48,48);g.strokeStyle='#0000002e';g.lineWidth=3;g.strokeRect(49.5,49.5,PW-3,PH-3);
 g.textAlign='center';g.textBaseline='middle';
 const font=s=>g.font=s+'px "Caveat Brush",Yomogi',line=(text,at,size,colour,max=960,least=40)=>{do font(size);while(g.measureText(text).width>max&&(size-=2)>least);g.fillStyle=colour;g.fillText(text,W/2,at,max)};
 line('Happy New Year'+(data.to?', '+data.to:''),1398,116,ink);
 let size=76,lines;do{font(size);lines=wrap(g,data.message,950);if(lines.length*size*1.14<=280)break;size-=2}while(size>34);
 g.fillStyle=ink;lines.forEach((s,i)=>g.fillText(s,W/2,1608+size*1.14*(i-(lines.length-1)/2),950));
 line('From '+(data.from||'a friend'),1796,72,'#8a5410',880);g.font='600 32px Urbanist';g.fillStyle='#5b6490';g.fillText('@buildwithsoulx',W/2,1872,440)
}
// The card as a film for a story: the paper stays, the picture moves, and the song its sender chose plays. recap.js writes it.
const cardFilm=async data=>{await letterReady(data);const paper=makeCanvas(1080,1920),pic=makeCanvas(PW,PH);designYear(paper,data);const brush=easel(pic,await view(data).comes);return {s:{id:songOf(data.song,YEAR),beat:1},seconds:10,title:'New-Year-card',paint(g,f,t){brush(t);g.drawImage(paper,0,0);g.drawImage(pic,48,48)}}};

// ---- The letter. The envelope and all its parts have to be there before the box is opened; a slow connection is given eight seconds.
let parts27;const envelopeReady=()=>parts27??=Promise.race([rest(8000),Promise.all(['box','front','inside','open','pocket','flap','seal'].map(n=>{const i=new Image();i.src=LETTER+n+'.webp';return i.decode().catch(()=>{})}))]);
const letterPage=()=>{const part=n=>'<img class="'+n+'" src="'+LETTER+n+'.webp" alt="">';return '<canvas class="lights" aria-hidden="true"></canvas><div class="spot27"></div><div class="post27" data-step="box">'+part('box')+'<i class="glow"></i>'+
 '<div class="env front"><div class="face"><img src="'+LETTER+'front.webp" alt=""><p class="address"><span>To</span><b></b><small></small></p></div></div>'+
 '<div class="env back">'+part('inside')+part('open')+'<div class="slot"><div class="card27"><canvas id="revealArt" role="img" width="1080" height="1920"></canvas></div></div>'+part('pocket')+part('flap')+'<i class="seal"><img src="'+LETTER+'seal.webp" alt=""></i></div>'+
 '</div><button id="letter" aria-label="Tap to open the letter"></button><div class="foot27"><p class="revealNote" role="status"></p><b class="tapLine" aria-hidden="true">Tap to open</b><div class="actions"><button id="instant" class="textBtn">Skip</button></div></div><button id="quiet27" aria-pressed="false" aria-label="Turn the sound off"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.4L12 18.5v-13L7.4 9.5Z"/><path class="waves" d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.4a8 8 0 0 1 0 11.2"/><path class="none" d="m16 9.5 5 5m0-5-5 5"/></svg></button>'};
// Fireworks over the whole screen, together with the song: one now and then behind the letter, many in front of everything when the card comes out, and then on beside it for as long as it is open.
function letterSky(canvas){
 const w=canvas.clientWidth,h=canvas.clientHeight,k=Math.min(w*h>6e5?1:2,devicePixelRatio||1),g=canvas.getContext('2d'),m=Math.min(w,h*.75),strong=[['255,184,44','255,240,190'],['255,72,88','255,206,140'],['78,146,255','214,232,255'],['226,82,226','255,214,250'],['56,214,170','220,255,240'],['255,138,40','255,226,150']];
 canvas.width=w*k;canvas.height=h*k;g.scale(k,k);g.globalCompositeOperation='lighter';let shells=[],next=0,until=0,turn=0,shown=false,sings=false;
 const shell=(at,x,y,r)=>({at,x,y,r,seed:turn*13.7,tone:strong[turn++%6]});
 // With less motion three of them stand still.
 if(reduced){for(const [x,y,r] of [[.16,.16,.2],[.86,.12,.18],[.9,.5,.12]]){const s=shell(0,w*x,h*y,m*r);firework(g,s.x,s.y,s.r,s.tone,.9,s.seed,h,1.6)}return {show(){},with(){}}}
 filmStrip(canvas,now=>{
  const many=now<until,ring=volume=>{if(!$('#quiet27.off'))newYear.kit?.ring('boom',volume,.8+Math.random()*.4)};
  if(now>next){
   if(many){const side=turn%3;shells.push(shell(now,w*(side===2?.3+Math.random()*.4:side?.72+Math.random()*.26:.02+Math.random()*.26),h*(.05+Math.random()*(side===2?.2:.66)),m*(.24+Math.random()*.2)));next=now+130+Math.random()*190}
   else if(!shown||now>until+2700){canvas.classList.remove('front');shells.push(shell(now,w*(turn%2?.04+Math.random()*.24:.72+Math.random()*.24),h*(.06+Math.random()*.4),m*(.2+Math.random()*.12)));next=now+1000+Math.random()*900}
  }
  shells=shells.filter(s=>now-s.at<3300);g.clearRect(0,0,w,h);for(const s of shells){const age=(now-s.at)/1000-.75;if(age>0&&!s.heard){s.heard=true;if(sings)ring(many?.24:.1)}firework(g,s.x,s.y,s.r,s.tone,age,s.seed,h,1.7)}
 });
 return {show(seconds){shown=true;canvas.classList.add('front');until=performance.now()+seconds*1000;next=0},with(){sings=true}}
}
// One tap on the box, and the rest follows by itself, in one flow: every movement is handed over at once, each with its own start, and begins before the one before it has come to rest. The phone runs them without waiting for this script, so nothing stutters while fireworks are drawn.
// Another tap makes it all quicker. `begins` is told inside the tap, `opened` when the card is out.
function openLetter({begins,opened,moving}){
 const stage=$('.post27'),spot=$('.spot27'),button=$('#letter'),front=$('.front',stage),face=$('.face',front),back=$('.back',stage),slot=$('.slot',back),card=$('.card27',back),part=n=>$('.'+n,back),sky=letterSky($('.lights',modal)),all=[];
 let over=false,pace=1;const there=()=>stage.isConnected&&!over,step=name=>stage.dataset.step=name;
 const move=(el,frames,start,ms,easing='linear')=>{const a=el.animate(frames,{delay:start,duration:ms,easing,fill:'forwards'});all.push(a);return a};
 const show=(el,at,on=1)=>move(el,[{opacity:1-on},{opacity:on}],at,1),then=(ms,go)=>move(stage,[{opacity:1},{opacity:1}],0,ms).finished.then(()=>{if(there())go()},()=>{});
 function open(){
  begins();sky.with();step('out');
  const s=spot.getBoundingClientRect(),b=back.getBoundingClientRect(),o=slot.getBoundingClientRect(),small=b.width*.9/s.width,down=innerHeight-b.top+b.height*.5,turned=(a,k=1)=>'perspective(1200px) rotateY('+a+'deg) scale('+k+')',low='translate3d(0,'+b.height*.05+'px,0) scale('+small+')';
  Object.assign(card.style,{left:s.left-o.left+'px',top:b.top-o.top+'px',width:s.width+'px',height:s.height+'px',transform:low,opacity:0});back.style.transform=turned(-180);
  const seal=part('seal'),halves=[0,1].map(i=>{const h=seal.cloneNode(true);h.className='seal half'+i;h.style.opacity=0;back.append(h);return h});
  front.style.opacity=0;for(const el of [front,back,card,part('open')])el.style.visibility='visible';
  // Out of the box, towards the reader: it slows down for a second, long enough to read the name on it, and turns before it stands still.
  for(const s of ['.box','.glow'])move($(s,stage),[{opacity:1},{opacity:.28}],260,900,'ease-out');show(front,190);
  move(front,[{transform:'translateY(-34%) rotate(-5deg) scale(.268,.03)'},{transform:'translateY(-31%) rotate(-4.6deg) scale(.3,.3)',offset:.07},{transform:'none'}],190,1650,'cubic-bezier(.2,.72,.22,1)');
  const TURN=1480,turn='cubic-bezier(.42,.04,.3,1)';move(face,[{transform:turned(0)},{transform:turned(90,1.05)},{transform:turned(180)}],TURN,760,turn);move(back,[{transform:turned(-180)},{transform:turned(-90,1.05)},{transform:turned(0)}],TURN,760,turn);
  // The seal gives way by itself.
  const CRACK=2340;move(seal,[{scale:1},{scale:1.17,offset:.6},{scale:.97}],CRACK-330,330,'ease-in-out');show(seal,CRACK,0);
  halves.forEach((h,i)=>{show(h,CRACK);move(h,[{transform:'none'},{transform:'translate('+(i?34:-34)+'%,-14%) rotate('+(i?18:-18)+'deg)',offset:.3},{transform:'translate('+(i?92:-92)+'%,130%) rotate('+(i?70:-70)+'deg)'}],CRACK,760,'ease-out');move(h,[{opacity:1},{opacity:0}],CRACK+380,380)});
  // The flap swings up in one go: first its outside, then its lining.
  const flap=part('flap'),lid=part('open'),FLAP=CRACK+60;move(flap,[{transform:'perspective(1100px) rotateX(0deg)'},{transform:'perspective(1100px) rotateX(90deg)'}],FLAP,270,'cubic-bezier(.5,0,.9,.7)');show(flap,FLAP+270,0);
  lid.style.opacity=0;show(lid,FLAP+270);show(card,FLAP+270);move(lid,[{transform:'perspective(1100px) rotateX(-90deg)'},{transform:'none'}],FLAP+270,330,'cubic-bezier(.1,.4,.3,1)');
  // The card grows out of the envelope to its full size while the envelope sinks away. Both keep the same time, so it is one movement.
  const RISE=FLAP+330,LONG=1550,flow='cubic-bezier(.42,.03,.14,1)';
  for(const n of ['.box','.glow'])move($(n,stage),[{opacity:.28},{opacity:0}],RISE,900);move(back,[{transform:'none'},{transform:'translate3d(0,'+down+'px,0)'}],RISE,LONG,flow);
  const last=move(card,[{transform:low},{transform:'translate3d(0,'+(s.top-b.top-down)+'px,0) scale(1)'}],RISE,LONG,flow);
  then(400,()=>step('front'));then(TURN,()=>step('turn'));then(CRACK,()=>{step('open');sound();sky.show(7)});last.finished.then(finish,()=>{})
 }
 function finish(){
  if(!there())return;over=true;for(const a of all)a.cancel();step('card');button.remove();
  // From here on the card stands in its place on the page, and keeps it when the phone is turned.
  card.removeAttribute('style');spot.append(card);stage.style.display='none';moving?.go();opened()
 }
 const atOnce=()=>{if(over)return;if(stage.dataset.step==='box'){begins();sky.with()}sky.show(7);if(!reduced)card.animate([{opacity:0},{opacity:1}],400);finish()};
 button.onclick=()=>{if(reduced)return atOnce();if(stage.dataset.step==='box')return open();pace=Math.min(12,pace*2.2);for(const a of all)a.updatePlaybackRate(pace)};
 return {atOnce}
}
