import * as T from 'three';
import {CFG,VERSION} from './cfg.js?v=2026-12-25g';
import {loadDog,Dog} from './dog.js?v=2026-12-25g';
import {loadOwner,Owner,OP} from './owner.js?v=2026-12-25g';
import {DogAct} from './dogact.js?v=2026-12-25g';
import {Room,FOODS} from './room.js?v=2026-12-25g';
import {Game,TRICKS} from './game.js?v=2026-12-25g';
import {loadCat,Cat} from './neko.js?v=2026-12-25g';
import {NekoAct,SC} from './nekoact.js?v=2026-12-25g';
import {Fx} from './fx.js?v=2026-12-25g';
import * as au from './audio.js?v=2026-12-25g';
const $=s=>document.querySelector(s),Q=new URLSearchParams(location.search),cl=(x,a=0,b=1)=>x<a?a:x>b?b:x,V=(x,y,z)=>new T.Vector3(x,y,z);
let paused=true,started=false,frames=0,manual=false,quality=Q.has('q')?+Q.get('q'):2,W=1,H=1,dog,act,cat,nact,own,room,fx,game,humWant=1;
const canvas=$('#c'),scene=new T.Scene(),cam=new T.PerspectiveCamera(30,1,.3,90);scene.background=new T.Color('#cdbb9c');
const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.04;
const G=window.__game={get state(){return game&&{paused,started,st:game.st,owner:game.O.st,job:game.O.job,alert:game.O.alert,mess:game.mess,happy:game.happy,left:game.left,found:game.found,stat:game.stat,meter:game.meter,mood:game.mood?.id,on:game.D.on,btn:game.btnMode,hidden:game.hidden,x:game.D.x,z:game.D.z,quality,neko:game.N.busy||(game.N.asleep?'zzz':game.N.pose)}},get frames(){return frames},camera:cam,scene,renderer,VERSION};

// ---- 光
const sunD=V(-.46,.74,.50).normalize(),sun=new T.DirectionalLight(new T.Color(1.0,.86,.66),3.1);sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);sun.shadow.bias=-.0012;sun.shadow.normalBias=.03;sun.shadow.radius=4;scene.add(sun,sun.target,new T.HemisphereLight(new T.Color(.86,.88,.94),new T.Color(.52,.40,.28),1.28));
let shR=0;function light(x,y,z,r){if(r!==shR){shR=r;Object.assign(sun.shadow.camera,{left:-r,right:r,top:r,bottom:-r,near:2,far:70});sun.shadow.camera.updateProjectionMatrix()}const s=2*r/1536*8;x=Math.round(x/s)*s;z=Math.round(z/s)*s;sun.target.position.set(x,y,z);sun.position.set(x,y,z).addScaledVector(sunD,34)}
// 足もとの やわらかい影
const blob=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),q=g.createRadialGradient(32,32,2,32,32,32);q.addColorStop(0,'rgba(50,26,10,.62)');q.addColorStop(.5,'rgba(50,26,10,.34)');q.addColorStop(1,'rgba(50,26,10,0)');g.fillStyle=q;g.fillRect(0,0,64,64);const t=new T.CanvasTexture(c);return()=>{const m=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));m.rotation.order='YXZ';m.rotation.x=-Math.PI/2;m.renderOrder=1;scene.add(m);return m}})(),bD=blob(),bO=blob(),bN=blob();

// ---- 飼い主の顔を のぞく 小窓
const RT=new T.WebGLRenderTarget(288,288,{samples:4}),icam=new T.PerspectiveCamera(25,1,.2,60),oS=new T.Scene(),oC=new T.OrthographicCamera(0,1,1,0,-1,1);const pip=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({transparent:true,depthTest:false,uniforms:{m:{value:RT.texture}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;uniform sampler2D m;void main(){vec2 p=u*2.-1.;float r=length(p),w=fwidth(r);if(r>1.)discard;vec3 c=texture2D(m,.5+p*.54).rgb*1.75;gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\ngl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(1.,.975,.93),smoothstep(.90-w,.90+w,r));gl_FragColor.a=1.-smoothstep(1.-w*1.5,1.,r);}'}));oS.add(pip);
icam.layers.set(1);const inset=()=>Math.min(innerHeight,innerWidth)<500?118:170;

// ---- ふきだし
const bub=$('#bub');let bT=0;const say=(s,d)=>{bub.textContent=s;bub.classList.add('on');bT=d;bub.classList.toggle('q',/^…?ん？|…？|^あれ？/.test(s))};
const nb=$('#nb');let nT=0;const nsay=(s,d)=>{nb.textContent=s;nb.classList.add('on');nT=d};
let tpT=0;const tip=s=>{const e=$('#tip');e.textContent=s;e.classList.add('on');tpT=4.2};
const big=(s,c='')=>{const e=$('#big');e.className='';void e.offsetWidth;e.textContent=s;e.className='on '+c};
const FI={pan:'<path d="M12 40V24c-6-3-5-13 4-13h16c9 0 10 10 4 13v16z" fill="#f7e0b4" stroke="#b5743a" stroke-width="3.500" stroke-linejoin="round"/>',kara:'<path d="M8 28c0-9 7-16 15-15 5-5 17-2 17 7 5 6 1 16-7 16-5 5-13 4-16 0-5 0-9-3-9-8z" fill="#c2752f" stroke="#8a4a1c" stroke-width="3"/><path d="M17 22c3-3 6-3 8-2M28 28c3 0 5-1 6-3" stroke="#e9ad62" stroke-width="3" fill="none" stroke-linecap="round"/>',cake:'<path d="M6 24l32-10c4 2 5 6 5 10z" fill="#fff6ea" stroke="#d9a08c" stroke-width="2.500" stroke-linejoin="round"/><path d="M6 24h37v15H6z" fill="#f3d08a" stroke="#d9a08c" stroke-width="2.500" stroke-linejoin="round"/><path d="M6 31h37" stroke="#fff6ea" stroke-width="4"/><circle cx="33" cy="11" r="5.500" fill="#d8323a"/>'};
const svg=(k,c='')=>`<svg viewBox="0 0 48 48" class="${c}">${FI[k]}</svg>`;
function pips(){$('#foods').innerHTML=FOODS.map((f,i)=>`<i class="${game.left[i]?'':'ok'}" style="--p:${(8-game.left[i])/8*360}deg">${svg(f.id)}</i>`).join('')}
const h={room:null,act:null,sfx:k=>au.sfx(k),say,tip,ring:(x,z,n)=>fx.ring(x,z,n),puff:(x,y,z)=>{for(let i=0;i<5;i++)fx.add('puff',[x+Math.sin(i*1.26)*.8,y+.2,z+Math.cos(i*1.26)*.8],{s:.9,d:.5,v:[Math.sin(i*1.26)*1.5,.6,Math.cos(i*1.26)*1.5]})},crumbs:(p,c)=>{fx.crumbs(p,c);setTimeout(pips)},hum:v=>{humWant=v?1:0},eye:()=>{const p=cam.position;return[p.x,p.y,p.z]},mess:c=>dog.look.uMess.value.set(...c),
  heart:g=>{const p=act.head(0,.5,.1),s=game.st==='pet'?1:.7;fx.add(g?'heart':'puff',[p[0]+(Math.random()-.5)*1.8,p[1]+Math.random()*.4,p[2]],{s:g?.34*s+.1:.3,d:1.1,v:[0,1.1,0],w:.7,top:1});if(g&&Math.random()<.5)au.sfx('heart')},
  // ネコちん
  nsay,nhead:()=>nact.pt3(0,.05,.3),yelp:()=>{big('キャン！','sm');const p=act.head(0,.5,0);for(let k=0;k<6;k++)fx.add('star',[p[0]+Math.sin(k)*1.1,p[1]+Math.cos(k)*.6,p[2]],{s:.35,d:.7,v:[Math.sin(k)*2,Math.cos(k)*2,0],top:1})},blame:()=>{big('ネコちんの せい！','sm');au.sfx('close')},lickDone:()=>{big('ぺろぺろ まんぞく！','sm');au.sfx('goro');for(let k=0;k<7;k++)h.nfx('heart')},
  nfx:k=>{const p=nact.pt3(0,.5,.1),r=()=>Math.random()-.5;if(k==='crumb'){fx.crumbs([p[0],.3,p[2]],[.55,.28,.08],8);au.sfx('bite');return}if(k==='bikkuri'){fx.add(k,[p[0],p[1]+.9,p[2]],{s:1.8,d:1.6,v:[0,.15,0],top:1});return}fx.add(k,[p[0]+r()*(k==='zzz'?.2:1.5),p[1]+.2,p[2]],{s:k==='heart'?.32:k==='zzz'?.62:.6,d:k==='zzz'?2.2:1.1,v:[k==='zzz'?.35:0,.8,0],w:.6,gr:k==='zzz'?.7:0,top:1})},
  close:()=>{big('ギリギリ セーフ！','sm');au.sfx('close')},finish:i=>{pips();au.sfx('finish');const p=act.head(0,.4,0);for(let k=0;k<8;k++)fx.add('star',[p[0]+Math.sin(k*.8)*1.2,p[1]+Math.cos(k*.8)*.8,p[2]],{s:.4,d:.9,v:[Math.sin(k*.8)*1.6,Math.cos(k*.8)*1.6,0],top:1});big(FOODS[i].name+' かんしょく！','sm')},
  fade:()=>{$('#fade').classList.add('on');setTimeout(()=>$('#fade').classList.remove('on'),700)},food:id=>{mouthF.forEach((m,i)=>m.visible=i===id)},stage};
let mouthF=[],stageT=0;
function stage(s){stageT=0;if(s==='pet'||s==='wipe')view.side=undefined;view.cut=1;document.body.dataset.st=s;nShell();if(s==='caught'){big('バレた！');bT=0;bub.classList.remove('on')}if(s==='beg'||s==='play')mouthF.forEach(m=>m.visible=false);if(s!=='beg')game.inp.choice=null;if(s==='play')humWant=1;if(s==='end')setTimeout(()=>{if(game.st==='end')result()},2600)}
function result(){const s=game.stat;$('#rs').innerHTML=`<li><b>${s.close}</b>ギリギリ セーフ</li><li><b>${s.caught}</b>バレた</li><li><b>${s.ok}</b>あまえて ごまかした</li><li><b>${s.neko}</b>ネコちんの せい</li>`;$('#rc').textContent=s.caught===0?'まったく バレずに かんしょく！ しのびの しば':s.ok>=2?'かわいさで のりきる おとぼけじょうず':'おなか いっぱい。しあわせ〜';$('#end').hidden=false;au.sfx('finish')}

// ---- 画面の大きさ
function resize(){W=innerWidth;H=innerHeight;cam.aspect=W/H;cam.updateProjectionMatrix();oC.right=W;oC.top=H;oC.updateProjectionMatrix();setQ()}
function setQ(){const q=CFG.quality[quality];renderer.setPixelRatio(Math.min(devicePixelRatio||1,q.dpr,G.maxDpr||9));renderer.setSize(W,H,false);if(dog){dog.shell.geometry.instanceCount=q.shells;dog.sh.uN.value=q.shells}nShell()}
function nShell(){if(!cat)return;const n=CFG.quality[quality].neko+(game&&(game.st==='beg'||game.st==='end')?3:0);cat.shell.geometry.instanceCount=n;cat.sh.uN.value=n}
addEventListener('resize',resize);addEventListener('orientationchange',()=>setTimeout(resize,200));

// ---- カメラ
const view={p:V(0,9,24),t:V(0,3,0),f:30,cut:1};
function camera(dt){const D=game.D,O=game.O,st=game.st,P=V(0,0,0),L=V(0,0,0);let f=30,k=2.6;const wide=cl((cam.aspect-1)/1.1),t=game.sT,hd=act.head(0,-.02,.25),fw=a=>[Math.sin(a),Math.cos(a)];
  if(st==='play'){const eat=game.eat!==null,close=eat||D.on;const ox=cl(O.x-D.x,-13,13),oz=O.z-D.z;const far=Math.hypot(ox,oz);let d=close?cl(21+far*.42,24,28):cl(26+Math.abs(ox)*.2,27,29);d*=1+(1-wide)*.5;L.set(cl(D.x+ox*.36,-7.6,7.6),5.5+D.y*.08-(D.on==='chair'?1:0)-Math.max(0,D.z-2)*.16,cl(D.z*.5+oz*.12-1.2,-3.6,2)+Math.max(0,D.z-2)*.75);const bh=!D.on&&D.z<.8&&D.x>2.6?1:0;view.nk=(view.nk||0)+((game.N.busy==='mug'&&!close?cl(game.N.x-D.x,-9,9)*.42:0)-(view.nk||0))*(1-Math.exp(-dt*2));L.x=cl(L.x+view.nk,-7.6,7.6);view.up=(view.up||0)+(bh-(view.up||0))*(1-Math.exp(-dt*2.5));P.set(L.x*.88,L.y+d*(.26+.40*view.up),L.z+d*(.96-.10*view.up));k=close?3.2:2.6}
  else if(st==='caught'){const[x,z]=fw(game.dir),d=(t<.14?7-22*t:4.5+Math.max(0,t-1.15)*.18)*(1+(1-wide)*.25),y=hd[1]-.2;f=34;L.set(D.x+x*.9,y,D.z+z*.9);P.set(L.x+x*d+z*.75,y+.5,L.z+z*d-x*.75);k=30;const s=t>1.15&&t<2.3?Math.max(0,.09-((t-1.15)%.27)*.5):0;L.y+=s;P.y+=s}
  else if(st==='beg'){const[x,z]=fw(game.dir);f=wide>.5?37:58;const by=game.trick==='onaka';const o=-wide*.12;L.set(D.x+x*(by?.75:.8)+z*o,by?1.0:2.42,D.z+z*(by?.75:.8)-x*o);P.set(D.x+x*(by?3.9:4.7)-z*.25,by?7.4:5.0,D.z+z*(by?3.9:4.7)+x*.25);k=4.2}
  else if(st==='pet'||st==='wipe'){if(view.side===undefined){let b=-9;for(const s of[1,-1]){const[x,z]=fw(game.dir+1.3*s);let c=z*2;for(let q=2;q<11;q++){const X=D.x+Math.sin(game.dir)*2+x*q,Z=D.z+Math.cos(game.dir)*2+z*q;if(Z<8&&Math.abs(X)<13&&game.solid(X,Z,1.2))c-=1}if(c>b){b=c;view.side=s}}}const a=game.dir+1.3*view.side,[x,z]=fw(a),[u,v]=fw(game.dir);const c=[D.x+u*2.0,D.z+v*2.0];const d=15*(1+(1-wide)*.5);f=30;L.set(c[0],4.3,c[1]);P.set(c[0]+x*d,5.6,c[1]+z*d);k=2}
  else if(st==='end'){f=30;const a=.15+Math.sin(t*.12)*.3,d=8.6*(1+(1-wide)*.4);L.set(D.x+(wide>.5?1.6:0),1.2,D.z);P.set(L.x+Math.sin(a)*d,7.4,L.z+Math.cos(a)*d);k=1.5}
  if(!started){f=30;L.set(D.x+4.6*wide+.4,2.6,D.z-1.2);P.set(L.x+2.6,6.6,L.z+13.5+(1-wide)*5)}
  if(view.cut){view.p.copy(P);view.t.copy(L);view.f=f;view.cut=0}else{const a=1-Math.exp(-dt*k);view.p.lerp(P,a);view.t.lerp(L,a);view.f+=(f-view.f)*a}
  cam.position.copy(view.p);cam.lookAt(view.t);if(Math.abs(cam.fov-view.f)>.01){cam.fov=view.f;cam.updateProjectionMatrix()}const nr=st==='beg'?(game.mood.pose==='hand'?2.0:3.0):.3;if(cam.near!==nr){cam.near=nr;cam.updateProjectionMatrix()}cam.updateMatrixWorld();
  if(st==='play')light(cl(view.t.x,-7,7),0,-.5,14.5);else light(D.x,1,D.z,st==='end'?6:8)}

// ---- 飼い主の見た目
let ownX={},noteT=0;
function ownerView(dt,t){const O=game.O,st=game.st,D=game.D;own.root.position.set(O.x,0,O.z);own.root.rotation.y=O.yaw;let p='stand',f='look',add={},m=0;const w=O.v/4.6;
  if(st==='beg'||st==='pet'||st==='wipe'||st==='caught'){const[u,v]=[Math.sin(game.dir),Math.cos(game.dir)];if(st==='caught'){p='hips';f='oko'}
    if(st==='beg'){const M=game.mood,q=game.trick;p=M.pose;const k=game.meter;f=game.good?(k>.72?'puh':k>.4?'want':'puh'):q&&k>.6?'puh':M.face;if(game.good&&k>.55)f='melt';add.nr=(ownX.nr=(ownX.nr||0)+((q==='tilt'?-act.tilt*.5:0)-(ownX.nr||0))*Math.min(1,dt*5));if(game.good)add.sr=Math.sin(t*6)*1.2;
      if(p==='hand'&&q==='ote'){const a=act.dog.rig,pw=V(...a.world(a.end('pawR')));own.root.updateMatrixWorld(true);own.root.worldToLocal(pw);add.Rx=pw.x-OP.hand.Rx+.05;add.Ry=pw.y-OP.hand.Ry-.42;add.Rz=pw.z-OP.hand.Rz-.45}}
    if(st==='pet'||st==='wipe'){const s=game.sT,d=st==='pet'?4.05:3.9;O.x=D.x+u*d;O.z=D.z+v*d;own.root.position.set(O.x,0,O.z);p='pet';f=st==='pet'?'melt':'kind';const c=st==='pet'?[.12+Math.sin(s*8.4)*.20,.66,-.12+Math.cos(s*8.4)*.10]:[Math.sin(s*9)*.20,-.12,.92];const hp=V(...act.head(...c));own.root.updateMatrixWorld(true);const l=own.root.worldToLocal(hp.clone());add.Rx=l.x-OP.pet.Rx;add.Ry=l.y-OP.pet.Ry-.04;add.Rz=l.z-OP.pet.Rz-.42;add.Rb=st==='wipe'?0:0;add.Rt=st==='pet'?-70:-10;
      if(st==='pet'){const q=[hp.x,hp.y,hp.z],b=ownX.ph||q;act.dog.pick([q[0],q[1]+2,q[2]],[0,-1,0],.2);act.dog.stroke(q,[q[0]-b[0],q[1]-b[1],q[2]-b[2]],.55,1);ownX.ph=q}}
  }else if(O.st==='walk'||O.v>.4){const c=O.cyc*6.283,s=Math.sin(c)*1.15*w,s2=-s;const lift=q=>Math.max(0,Math.sin(q))*.55*w;add={lz:s,rz:s2,ly:lift(c+1.57),ry:lift(c-1.57),lp:Math.max(0,-Math.cos(c+.6))*-14*w,rp:Math.max(0,Math.cos(c+.6))*-14*w,Lz:s2*.75,Rz:s*.75,Lb:0,hy:-.10*w+Math.abs(Math.cos(c))*.09*w,sy:s*3};p='stand';f='kind'}
  else if(O.st==='work'||O.st==='back'){p=O.job;const c=t*2.9;f=O.job==='phone'?'kind':'hum';m=.5+.5*Math.sin(t*5.1);if(O.job==='phone')m=0;const al=cl(O.alert);if(O.st==='work'){add.nr=Math.sin(t*2.45)*5*(1-al);add.hr=Math.sin(t*2.45)*1.6*(1-al)}if(O.job==='cook'){add.Rx=Math.cos(c)*.32;add.Rz=Math.sin(c)*.24}if(O.job==='wash'){add.Rx=Math.sin(t*7)*.22;add.Lx=Math.sin(t*7+1)*.12;add.Ry=Math.cos(t*7)*.08}if(O.job==='phone'){add.np=Math.sin(t*3)*3;add.Ly=Math.sin(t*2.2)*.25;add.Lx=Math.sin(t*1.7)*.2}
    if(O.st==='work'&&O.alert<.75&&O.job!=='phone'&&(noteT-=dt)<0){noteT=.75;fx.add('note',[O.x+Math.sin(O.yaw)*.5+(Math.random()-.5),11.9,O.z+.8],{s:.75,d:1.7,v:[.3,.9,0],w:1.2,top:1,a:.95})}}
  else{p='huh';f=O.st==='sign'?'huh':O.kind?'kind':'look';if(O.st==='sign'){add.nr=-9;add.ny=0}else{p='stand';add.sp=5;add.np=10}add.ny=O.hy*57.3;m=O.st==='look'?cl(O.hy*2.4,-1,1):0}
  own.go(p,st==='pet'?.35:O.st==='sign'?.18:.4);own.pose(dt,add);const bl=(t%3.3)<.13?1:0;own.setFace(f,bl,Math.round(m*2)/2);
  bO.position.set(O.x,.012,O.z);bO.scale.set(3.6,3.2,1)}

// ---- 1こま
let time=0,purr=0;
function tick(dt){dt=Math.min(dt,1/30);time+=dt;stageT+=dt;const I=game.inp;input(dt);
  game.tick(dt);const D=game.D,g=dog.rig.group;g.x=D.x;g.y=D.y;g.z=D.z;g.a=D.yaw;dog.sh.uFloor.value.x=D.y<.5?0:D.y;act.tick(dt);dog.base.material.uniforms.uGY.value=dog.shell.material.uniforms.uGY.value=D.y;
  bD.position.set(D.x+Math.sin(D.yaw)*-.1,D.on?D.y+.02:.014,D.z-Math.cos(D.yaw)*.1);bD.rotation.y=D.yaw;bD.scale.set(2.3,3.9,1);bD.material.opacity=cl(1-(D.on?0:D.y)*.5);
  {const N=game.N;nact.drive(N,game,room.mug,dt);bN.visible=N.shown;bN.position.set(N.x,N.y+.02,N.z);bN.rotation.y=N.yaw;const c=N.pose==='curl'||N.pose==='side';bN.scale.set(c?2.4:1.6,2.7,1);bN.material.opacity=(1-N.air)*.9;purr=N.purr&&N.shown?1:N.asleep&&Math.hypot(N.x-D.x,N.z-D.z)<4&&N.licked?.35:0}
  room.tick(dt,time);ownerView(dt,time);camera(dt);fx.tick(dt,game.O);hud(dt)
  if((game.O.job==='cook')&&Math.random()<dt*3)fx.add('puff',[-7.2+(Math.random()-.5),7.6,-7.4],{s:.9,d:1.8,v:[.1,1.1,0],gr:1.2,a:.5});
  if(game.st==='play')game.left.forEach((n,i)=>{if(n>0&&game.eat!==i&&Math.random()<dt*.9){const a=FOODS[i].at;fx.add('smell',[a[0]+(Math.random()-.5),a[1]+1.3,a[2]+.2],{s:.75,d:1.6,v:[0,.7,0],w:.5,a:.8,top:1})}});
  if(game.st==='caught'&&stageT>.35&&Math.random()<dt*5){const p=act.head((Math.random()<.5?-1:1)*.55,.45,.1);fx.add('sweat',p,{s:.2,d:.7,v:[0,.6,0],g:3,top:1})}}
function hud(dt){bT-=dt;if(bT<0)bub.classList.remove('on');tpT-=dt;if(tpT<0)$('#tip').classList.remove('on');
  nT-=dt;if(nT<0)nb.classList.remove('on');else{const p=V(...nact.pt3(0,1.0,0)).project(cam),w=nb.offsetWidth;nb.style.transform=`translate(${cl((p.x*.5+.5)*W-w/2,12+safe.l,W-w-12)}px,${cl((-.5*p.y+.5)*H-nb.offsetHeight-8,60,H-60)}px)`}
  const beg=game.st==='beg';if(bT>0){if(beg){const s=inset();bub.style.transform=`translate(${s+34+safe.l}px,${22+safe.t}px)`;bub.classList.add('side')}else{bub.classList.remove('side');const p=own.B.head.getWorldPosition(V()).add(V(0,2.8,0)).project(cam);const w=bub.offsetWidth,x=cl((p.x*.5+.5)*W-w/2,64+safe.l,W-w-64),y=cl((-.5*p.y+.5)*H-bub.offsetHeight-6,8+safe.t,H-120);bub.style.transform=`translate(${x}px,${y}px)`}}
  if(beg){$('#mf').style.transform=`scaleX(${game.meter})`;$('#mt').style.transform=`scaleX(${cl(game.begT/CFG.begTime)})`;for(const b of $('#ch').children){const f=game.fresh[b.dataset.k];b.style.setProperty('--f',f);b.classList.toggle('on',game.inp.choice===b.dataset.k)}}
  const B=$('#act');if(B.dataset.m!==game.btnMode){B.dataset.m=game.btnMode;$('#al').textContent={taberu:'たべる',perori:'ぺろぺろ',kakure:'かくれる'}[game.btnMode]}B.style.setProperty('--k',game.btnMode==='perori'?game.N.lick:0);B.classList.toggle('dn',game.inp.btn);$('#hid').classList.toggle('on',game.st==='play'&&game.hidden)}
const safe={l:0,t:0};
const ghost=g=>own.root.traverse(o=>{if(o.isMesh)for(const m of[].concat(o.material)){m.dw0??=m.depthWrite;m.colorWrite=!g;m.depthWrite=!g&&m.dw0}});
function render(){const st=game.st;own.mesh.visible=true;
  if(st==='beg'){const h=own.B.head.getWorldPosition(V()),f=V(Math.sin(game.O.yaw),0,Math.cos(game.O.yaw));icam.position.copy(h).addScaledVector(f,7.2).add(V(0,-1.1,0));icam.lookAt(h.x,h.y+1.0,h.z);renderer.setRenderTarget(RT);renderer.render(scene,icam);renderer.setRenderTarget(null);own.B.head.scale.setScalar(.001);own.root.updateMatrixWorld(true)}
  if(st==='beg'&&game.trick==='onaka')own.mesh.visible=false; // のぞきこむ時、自分の体で かくれないように
  // 手を出さない気分のときは、ひざの指先だけが うつりこむので 影だけ残す
  const gh=st==='beg'&&game.mood.pose!=='hand';ghost(gh);
  renderer.render(scene,cam);ghost(false);if(st==='beg'){own.B.head.scale.setScalar(1);const s=inset();pip.scale.set(s,s,1);pip.position.set(14+safe.l+s/2,H-(14+safe.t+s/2),0);renderer.autoClear=false;renderer.render(oS,oC);renderer.autoClear=true}frames++}

// ---- 操作
const keys={},stick={id:null,x0:0,y0:0,x:0,y:0},SR=52,sE=$('#stick');
function input(){const I=game.inp;let x=stick.x,y=stick.y;const kx=(keys.ArrowRight||keys.KeyD?1:0)-(keys.ArrowLeft||keys.KeyA?1:0),ky=(keys.ArrowDown||keys.KeyS?1:0)-(keys.ArrowUp||keys.KeyW?1:0);if(kx||ky){const m=(keys.ShiftLeft||keys.ShiftRight?1:.5)/Math.hypot(kx,ky);x=kx*m;y=ky*m}if(G.fake){x=G.fake.x;y=G.fake.y}I.x=x;I.y=y;I.btn=!!(btnOn||keys.Space||G.fake?.btn)&&game.st==='play'}
let btnOn=false;
const zone=$('#zone');zone.addEventListener('pointerdown',e=>{if(stick.id!==null||paused)return;stick.id=e.pointerId;try{zone.setPointerCapture(e.pointerId)}catch{}stick.x0=cl(e.clientX,SR+10,W);stick.y0=cl(e.clientY,SR+10,H-SR-10);sE.style.left=stick.x0+'px';sE.style.top=stick.y0+'px';sE.classList.add('on');mv(e)});
function mv(e){if(e.pointerId!==stick.id)return;let x=(e.clientX-stick.x0)/SR,y=(e.clientY-stick.y0)/SR;const m=Math.hypot(x,y);if(m>1){x/=m;y/=m}stick.x=x;stick.y=y;sE.firstElementChild.style.transform=`translate(${x*SR}px,${y*SR}px)`;sE.classList.toggle('run',Math.min(m,1)>CFG.runAt)}
zone.addEventListener('pointermove',mv);const up=e=>{if(e.pointerId!==stick.id)return;stick.id=null;stick.x=stick.y=0;sE.classList.remove('on','run');sE.firstElementChild.style.transform='';sE.style.left=sE.style.top=''};for(const n of['pointerup','pointercancel','lostpointercapture'])zone.addEventListener(n,up);
const hold=(el,on,off)=>{let id=null;el.addEventListener('pointerdown',e=>{e.preventDefault();if(paused)return;id=e.pointerId;try{el.setPointerCapture(id)}catch{}on()});for(const n of['pointerup','pointercancel','lostpointercapture'])el.addEventListener(n,e=>{if(e.pointerId===id){id=null;off()}});el.addEventListener('contextmenu',e=>e.preventDefault())};
hold($('#act'),()=>btnOn=true,()=>btnOn=false);
const TI={tilt:'<path d="M37 8v9M37 8l6 2v8" stroke="#c05f44" stroke-width="2.500" fill="none" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="35" cy="18" rx="3" ry="2.200" fill="#c05f44"/><ellipse cx="41" cy="19" rx="3" ry="2.200" fill="#c05f44"/><g transform="translate(-3 5) rotate(-12 24 24)"><path d="M10 8l8 6h12l8-6 1 16c0 10-7 16-15 16S9 34 9 24z" fill="#cf8a4a"/><ellipse cx="24" cy="31" rx="9" ry="7" fill="#fff8ec"/><path d="M12 17l8-3M36 17l-8-3" stroke="#4a2814" stroke-width="4" stroke-linecap="round"/><circle cx="18" cy="22" r="2.300" fill="#33231b"/><circle cx="32" cy="22" r="2.300" fill="#33231b"/><ellipse cx="24" cy="28" rx="3.200" ry="2.200" fill="#33231b"/></g>',ote:'<path d="M12 42c-3-10 0-17 6-19V13a4 4 0 0 1 8 0 4 4 0 0 1 8 1 4 4 0 0 1 6 4c0 10-3 16-10 24z" fill="#fff8ec" stroke="#cf8a4a" stroke-width="3" stroke-linejoin="round"/><path d="M26 13v7M34 15v6" stroke="#cf8a4a" stroke-width="2.500" stroke-linecap="round"/>',uru:'<circle cx="24" cy="25" r="17" fill="#cf8a4a"/><ellipse cx="24" cy="33" rx="13" ry="8" fill="#fff8ec"/><path d="M9 13l10 1M29 9l10 4" stroke="#4a2814" stroke-width="5" stroke-linecap="round"/><circle cx="17" cy="22" r="5" fill="#fff"/><circle cx="31" cy="22" r="5" fill="#fff"/><circle cx="19.500" cy="23" r="2.500" fill="#33231b"/><circle cx="28.500" cy="23" r="2.500" fill="#33231b"/><ellipse cx="24" cy="29" rx="3.200" ry="2.200" fill="#33231b"/><path d="M21 34h7v7a3.500 3.500 0 0 1-7 0z" fill="#e8747c"/>',onaka:'<ellipse cx="24" cy="29" rx="18" ry="11" fill="#cf8a4a"/><ellipse cx="24" cy="26" rx="13" ry="8" fill="#fff8ec"/><path d="M13 21l-3-9M20 18l-1-9M29 18l1-9M36 21l3-9" stroke="#fff8ec" stroke-width="5" stroke-linecap="round"/><path d="M13 21l-3-9M20 18l-1-9M29 18l1-9M36 21l3-9" stroke="#cf8a4a" stroke-width="1.200" stroke-linecap="round"/>'};
$('#ch').innerHTML=TRICKS.map(([k,n],i)=>`<button data-k="${k}"><svg viewBox="0 0 48 48">${TI[k]}</svg><span>${n}</span></button>`).join('');
// ちょんと押しただけでも しぐさが見えるように、少しのあいだ続ける
let chT=0;for(const b of $('#ch').children)hold(b,()=>{clearTimeout(chT);if(game.st==='beg'){game.inp.choice=b.dataset.k;b.t0=Date.now()}},()=>{clearTimeout(chT);chT=setTimeout(()=>{if(game.inp.choice===b.dataset.k)game.inp.choice=null},Math.max(0,900-(Date.now()-b.t0)))});
addEventListener('keydown',e=>{keys[e.code]=1;if(/Arrow|Space/.test(e.code))e.preventDefault();if(e.repeat)return;const n=+e.key;if(n>=1&&n<=4&&game.st==='beg'&&!paused)game.inp.choice=TRICKS[n-1][0];if(e.code==='Enter'&&!$('#how').hidden)begin();else if(e.code==='Escape'&&started&&$('#end').hidden)$('#how').hidden?help():begin()});
addEventListener('keyup',e=>{keys[e.code]=0;const n=+e.key;if(n>=1&&n<=4&&game?.inp.choice===TRICKS[n-1][0])game.inp.choice=null});addEventListener('blur',()=>{for(const k in keys)keys[k]=0});
// ---- はじめる・説明
function begin(){au.unlock();$('#how').hidden=true;$('#book').hidden=true;paused=false;if(!started){started=true;view.cut=0;document.body.classList.add('play');setTimeout(()=>tip('はなうたの あいだが チャンス。まずは かごの パンから'),500);tpT=0}au.sleep(false);au.sfx('ui')}
function help(){paused=true;btnOn=false;$('#how').hidden=false;au.sleep(true)}
$('#start').onclick=begin;$('#help').onclick=help;
$('#bk').onclick=()=>{paused=true;$('#blist').innerHTML=FOODS.map((f,i)=>game.found.includes(i)||seen.has(i)?`<li>${svg(f.id)}<b>${f.name}</b><span>${f.say}</span></li>`:`<li class="no">${svg(f.id)}<b>？</b><span>${f.say}</span></li>`).join('');$('#book').hidden=false};$('#bclose').onclick=()=>{$('#book').hidden=true;paused=false};
const seen=new Set();$('#again').onclick=()=>{game.found.forEach(i=>seen.add(i));$('#end').hidden=true;game.reset();pips();stage('play');au.sfx('ui')};
let mut=false;$('#sn').onclick=()=>{mut=!mut;au.mute(mut);$('#sn').classList.toggle('off',mut)};
document.addEventListener('visibilitychange',()=>{if(document.hidden){btnOn=false;au.sleep(true)}else if(!paused)au.sleep(false)});
document.addEventListener('gesturestart',e=>e.preventDefault());document.addEventListener('touchmove',e=>{if(!e.target.closest('.scroll'))e.preventDefault()},{passive:false});let lt=0;document.addEventListener('touchend',e=>{const n=Date.now();if(n-lt<300&&!e.target.closest('button'))e.preventDefault();lt=n},{passive:false});document.addEventListener('dblclick',e=>e.preventDefault());
$('#rotB').onclick=()=>document.body.classList.add('okrot');$('#ver').textContent='v'+VERSION;

// ---- はじまり
(async()=>{const q=CFG.quality[quality];const[dd,od,nd]=await Promise.all([loadDog(VERSION),loadOwner(VERSION),loadCat(VERSION)]);dog=new Dog(dd,'akashiba',q);scene.add(dog.root);own=new Owner(od);scene.add(own.root);scene.traverse(o=>{if(o.isLight)o.layers.enable(1)});own.root.traverse(o=>o.layers.enable(1));room=new Room(scene);fx=new Fx(scene);act=new DogAct(dog);h.room=room;h.act=act;cat=new Cat(nd,'kijishiro',{shells:q.neko});cat.root.scale.setScalar(SC);scene.add(cat.root);nact=new NekoAct(cat);
  const U=dog.lightU;U.uSun.value.copy(sunD);U.uSunC.value.set(1.06,.92,.72);U.uSky.value.set(.50,.51,.53);U.uGnd.value.set(.34,.26,.18);U.uAmb.value.set(.55,.52,.48);U.uBack.value.set(.35,.4,-.85).normalize();U.uBackC.value.set(.62,.52,.38);for(const k in U)if(cat.lightU[k]&&U[k].value.copy)cat.lightU[k].value.copy(U[k].value);
  // くわえている食べ物
  {const HC=dd.j.HC;mouthF=FOODS.map((f,i)=>{const m=room.foods[i].ps[0].clone();m.position.set(HC[0]+.10,HC[1]-.33,HC[2]+.72);m.scale.setScalar([.31,.72,.40][i]);if(i===0)m.rotation.set(.3,.25,.5);if(i===2)m.rotation.set(0,2.6,0);m.visible=false;dog.head.add(m);return m})}
  game=new Game(h);Object.assign(G,{game,act,dog,own,cat,nact,room,fx,view,au});h.food(null);pips();resize();document.body.dataset.st='play';
  const cs=getComputedStyle($('#hud'));const rs=()=>{safe.l=Math.max(0,parseFloat(cs.left)-10);safe.t=Math.max(0,parseFloat(cs.top)-10)};rs();addEventListener('resize',rs);
  tick(1/60);render();$('#load').remove();
  let last=performance.now(),slow=0,cnt=0,acc=0;
  const loop=n=>{requestAnimationFrame(loop);if(manual)return;const raw=(n-last)/1000;last=n;if(raw>.5)return;const dt=Math.min(raw,1/30);if(paused){act.tick(dt);nact.tick(dt);camera(dt);render()}else{tick(dt);render();au.purr(purr);const O=game.O;au.music(dt,{music:game.st==='play'?(O.st==='work'||O.st==='back'||O.st==='walk'?.5:.0):game.st==='pet'||game.st==='end'?.55:game.st==='beg'?.22:0,hum:humWant&&game.st==='play'&&(O.st==='work')&&O.job!=='phone'?.9*(1-cl(O.alert-.3)*.6):0})}
    // 重いときは 毛の枚数と 細かさを下げる
    acc+=raw;cnt++;if(acc>2){const a=acc/cnt;if(a>1/40&&quality>0&&!Q.has('q')&&!G.fixQ){slow++;if(slow>=2){quality--;slow=0;setQ()}}else slow=0;acc=cnt=0}};requestAnimationFrame(loop);
  G.api={manual:(v=true)=>{manual=v},start:()=>{begin()},tick:(n=1,dt=1/60)=>{for(let i=0;i<n;i++)tick(dt)},render,state:()=>G.state,input:o=>{G.fake=o},choice:k=>{game.inp.choice=k},caught:()=>game.caught(),place:(x,z,yaw)=>{Object.assign(game.D,{x,z,y:0,on:null,hop:null});if(yaw!==undefined)game.D.yaw=yaw;game.sleepy=0;view.cut=1},snap:()=>{view.cut=1}}
})().catch(e=>{console.error(e);$('#load').textContent='よみこみに しっぱいしました。ページを ひらきなおしてください'});
