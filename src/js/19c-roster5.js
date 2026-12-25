// ===== 極端角色（巨、燼、隼、鏡）的招式特效、飛行道具與超必殺背景（純視覺，不影響判定）=====
// 由 19b-roster4.js 的 fxMove4／hitFx4／projFx4／projEnd4／drawProj4／supPattern4 在 li 16～19 時呼叫
function fxMove5(f,a,g,li,k,t,d,x,y,act,ex,ey){
 if(li===16){ // 巨：霸體起手的震動、腳下塵土、俯衝落地
  if(a.arm&&t===1){P({ring:1,x,y:y-80,c:'#d7ccc8',l:12,rs:5,lw:5});G.shake=Math.max(G.shake,3)}
  if(act&&g&&t===a.su+1){smk(x+d*30,GY-8,16,'#bcaaa4',24);G.shake=Math.max(G.shake,a.d>14?6:3)}
  if(a.around&&t===a.su){P({ring:1,flat:1,x,y:GY-2,c:'#d7ccc8',l:20,rs:9,lw:6});for(let i=0;i<8;i++)rok(x+rr_(-60,60),GY-6,rr_(-4,4),-rr_(4,9),i%2?'#8d6e63':'#5d4037');pp({x,y:y-170,vx:0,vy:-.7,l:45,m:45,txt:'吼！',c:'#efebe9',text:1,big:1})}
  if(a.dive&&g&&t%3===0)smk(x,GY-6,12,'#bcaaa4',20);
 }else if(li===17){ // 燼：揮動時拖出火星
  if(act&&t%2===0)emb(ex,ey,'#ff6b35',2,2,16,3,.5);
  if(a.vx&&act)gho(f,'#ff6b35');
  if(k==='ex'&&t===a.su){flash('#ff6b35',.25,180);P({ring:1,x:x+d*40,y:y-70,c:'#ffd6a5',l:16,rs:8,lw:6})}
 }else if(li===18){ // 隼：殘影與速度線
  if((a.vx||a.tele||a.hop)&&t%2===0)gho(f,'#ffd60a');
  if(act&&t%2===0)slh(x-d*rr_(10,40),y-rr_(40,100),0,rr_(30,60),'#fff3b0',6);
  if(a.tele&&t===a.su){spark(x,y-60,'#ffd60a',10);ring(x,y-60,'#fff3b0')}
 }else{ // 鏡：反擊架勢的鏡面光圈
  if(a.counter&&t>a.su&&t<=a.su+a.ac&&t%3===0)P({ring:1,x:x+d*22,y:y-72,c:'#dff6f7',l:10,rs:2,lw:3,r0:34});
  if(a.counter&&t===a.su+1)P({t:'e',x:x+d*26,y:y-90,vx:0,vy:-.3,l:20,s:5,c:'#ffffff',g:0,dr:1});
  if(a.tele&&t===a.su){spark(x,y-60,'#a8dadc',12);ring(x,y-60,'#dff6f7')}
  if(act&&!a.counter&&t===a.su+1)slh(ex,ey,rr_(-.4,.4),rr_(30,50),'#dff6f7',8);
 }
}
function hitFx5(src,a,v,li,x,y,big){
 if(li===16){for(let i=0;i<(big?8:4);i++)rok(x+rr_(-10,10),y,rr_(-4,4),-2-Math.random()*5,i%2?'#8d6e63':'#5d4037');smk(x,v.y-20,big?18:12,'#bcaaa4',26);if(big){P({ring:1,x,y,c:'#efebe9',l:16,rs:7,lw:6});G.shake=Math.max(G.shake,8)}}
 else if(li===17){emb(x,y,'#ff6b35',big?16:8,big?6:4,24,5,1);emb(x,y,'#ffd6a5',big?6:3,3,16,3,0);if(big)flare(x,y,'#ff6b35',60,8)}
 else if(li===18){for(let i=0;i<(big?4:2);i++)slh(x+rr_(-6,6),y+rr_(-10,10),rr_(-.8,.8),rr_(26,44),i%2?'#ffd60a':'#ffffff',8)}
 else{P({ring:1,x,y,c:'#dff6f7',l:12,rs:big?7:4,lw:4});for(let i=0;i<(big?6:3);i++)P({t:'e',x,y,vx:rr_(-3,3),vy:rr_(-3,1),l:20,s:rr_(2,4),c:i%2?'#ffffff':'#a8dadc',g:.1,dr:.95})}
}
function projFx5(p,li,sg){
 if(li===16){if(G.frame%2===0){smk(p.x,GY-8,10,'#bcaaa4',18);if(G.frame%4===0)rok(p.x,GY-6,rr_(-1,1),-rr_(3,6),'#8d6e63')}}
 else if(li===17){if(G.frame%2===0)emb(p.x-sg*10,p.y,'#ff6b35',2,2,14,3,.5)}
}
function projEnd5(p,li,x,y){
 if(li===16){smk(x,GY-8,18,'#bcaaa4',24);for(let i=0;i<5;i++)rok(x,GY-6,rr_(-3,3),-rr_(3,7),'#5d4037')}
 else if(li===17)emb(x,y,'#ff6b35',12,4,20,4,1);
}
// 巨的震地波：貼地前進的土浪；其他角色的飛行道具用火球
function drawProj5(p,li,k,t){
 if(li===16){const d=p.vx>=0?1:-1;ctx.save();ctx.translate(p.x,GY);ctx.scale(d,1);ctx.fillStyle='#8d6e63';ctx.strokeStyle='#2b1d16';ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(-34,0);ctx.lineTo(-18,-16-Math.sin(t*.6)*4);ctx.lineTo(-4,-30);ctx.lineTo(8,-18);ctx.lineTo(20,-34-Math.sin(t*.5)*4);ctx.lineTo(30,0);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore()}
 else fireball(p,12);
}
function supPattern5(ci,t,e){
 if(ci===16){ctx.fillStyle='rgba(93,64,55,.85)';for(let i=0;i<10;i++){const x=-W/2+((i*157)%W),y=-90+((t*220+i*41)%190),s=8+(i%3)*5;ctx.beginPath();ctx.moveTo(x,y-s);ctx.lineTo(x+s,y);ctx.lineTo(x,y+s);ctx.lineTo(x-s*.8,y+s*.2);ctx.closePath();ctx.fill()}}
 else if(ci===17){ctx.globalCompositeOperation='lighter';for(let i=0;i<18;i++){const x=-W/2+((i*113)%W)+Math.sin(t*3+i)*12,y=80-((t*90+i*29)%170);ctx.drawImage(glowSpr(i%3?'#ff6b35':'#ffd6a5'),x-10,y-10,20,20)}}
 else if(ci===18){ctx.strokeStyle='rgba(255,243,176,.7)';ctx.lineWidth=3;for(let i=0;i<14;i++){const y=-76+((i*23)%152),x=W/2-((t*1400+i*170)%(W*1.6));ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+140,y);ctx.stroke()}}
 else{ctx.save();ctx.rotate(t*.6);for(let i=0;i<12;i++){ctx.rotate(Math.PI/6);ctx.fillStyle=i%2?'rgba(223,246,247,.35)':'rgba(168,218,220,.25)';ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(W,-60);ctx.lineTo(W,60);ctx.closePath();ctx.fill()}ctx.restore()}
}
// 捨身（燼）：扣自己的體力；心眼（鏡）：招架時間加倍
function selfFx(f,n){emb(f.x,f.y-70,'#ff6b35',14,5,22,4,1);pp({x:f.x,y:f.y-160,vx:0,vy:-.6,l:45,m:45,txt:'-'+n,c:'#ff6b6b',text:1,big:1});snd(160,.25,'sawtooth',.06,90)}
function pfxFx(f){P({ring:1,x:f.x,y:f.y-70,c:'#dff6f7',l:20,rs:8,lw:5});pp({x:f.x,y:f.y-160,vx:0,vy:-.6,l:50,m:50,txt:'心眼',c:'#a8dadc',text:1,big:1});snd(1200,.2,'triangle',.05,1800)}
