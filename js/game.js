// 遊びの中身。絵や音は h（呼びだし口）を通すので、ここだけ node で早回しできる
import {CFG} from './cfg.js?v=2026-12-25g';
import {FOODS,SPOT,BED,HIDE,SEAT,BOXH} from './room.js?v=2026-12-25g';
import {NekoMind} from './nekomind.js?v=2026-12-25g';
const cl=(x,a=0,b=1)=>x<a?a:x>b?b:x,R=(a,b)=>a+Math.random()*(b-a),PI=Math.PI,wrap=a=>{while(a>PI)a-=2*PI;while(a<-PI)a+=2*PI;return a},pick=a=>a[Math.random()*a.length|0];
export const TRICKS=[['tilt','とぼける'],['ote','おて'],['uru','へんがお'],['onaka','ぽんぽこ']];
// 気分：顔、ポーズ、せりふ、いちばん効く甘え方
export const MOODS=[
 {id:'puh',face:'puh',pose:'crouch',best:'tilt',say:['ぷっ… なあに？ その かお','くちの まわり… ふふっ','…だれが たべたのかなぁ？']},
 {id:'want',face:'want',pose:'hand',best:'ote',say:['…ほら。て、だして','ごめんなさいの おてては？','はい、ここに て。']},
 {id:'sigh',face:'sigh',pose:'crouch',best:'uru',say:['はぁ… ばんごはん だったのに','かなしいなあ…','しんじてたのに…']},
 {id:'jii',face:'jii',pose:'crouch',best:'onaka',say:['じーーーっ','こうさん しなさーい','かくしてるもの ない？']}];
const WORK={cook:{p:[-7.2,-4.55],yaw:PI,pose:'cook'},wash:{p:[-2.6,-4.55],yaw:PI,pose:'wash'},phone:{p:[10.3,-2.5],yaw:PI/2,pose:'phone'}};
export class Game{
  constructor(h){this.h=h;this.inp={x:0,y:0,btn:false,choice:null};this.reset()}
  reset(){this.t=0;this.st='play';this.sT=0;this.D={x:BED[0],y:.35,z:BED[1],yaw:.9,on:null,vx:0,vz:0,hop:null,push:0};this.mess=0;this.crumb=[.6,.4,.2];this.happy=.25;this.eat=null;this.eatT=0;this.left=[8,8,8];this.found=[];this.stat={caught:0,ok:0,close:0,neko:0};this.hide=0;this.btnMode='kakure';this.grace=3;this.fresh={tilt:1,ote:1,uru:1,onaka:1};this.sleepy=1.6;this.safeT=0;this.hidden=false;
    this.O={x:WORK.cook.p[0],z:WORK.cook.p[1],yaw:PI,hy:0,st:'work',t:R(8,10),job:'cook',alert:0,np:null,look:0,seen:0,path:null,v:0,cyc:0,fan:0,looks:0,nice:0};this.h.room.reset();this.licking=0;this.R.onDrop=m=>{this.O.byCat=6;this.h.sfx('mug');this.noise(1.6,m.x,m.z,'neko')};if(this.N)this.N.reset();else this.N=new NekoMind(this)}
  get R(){return this.h.room}
  say(s,d=1.8,who='o'){this.h.say(s,d,who)}
  noise(n,x,z,k){const O=this.O,d=Math.hypot(O.x-x,O.z-z);if(this.st!=='play')return;O.alert+=n*cl(1.45-d/22,.55,1.35);O.np=[x,z];if(k==='neko')O.byCat=6;else this.N.heard(n,x,z);this.h.ring(x,z,n)}
  // しっぽに とびつかれた！
  startle(){const D=this.D;this.eat=null;this.hideLock=true;this.happy=Math.max(.2,this.happy-.4);this.h.sfx('kyan');this.h.act.jv+=3;this.scared=1;this.h.yelp();this.hopTo(D.x,D.z,0,D.yaw,null,.5);this.noise(CFG.neko.scare,D.x,D.z)}
  lickDone(){this.licking=0;this.lickLock=true;this.hideLock=true;this.happy=Math.max(this.happy,.7);this.h.lickDone()}
  solid(x,z,r,ig){const c=this.R.crateP,L=[...this.R.solids];if(ig!=='box')L.push([c[0]-1.45,c[0]+1.45,c[1]-1.45,c[1]+1.45,'box']);for(const s of L){if(s[4]&&s[4]===ig)continue;const qx=cl(x,s[0],s[1]),qz=cl(z,s[2],s[3]);if((x-qx)**2+(z-qz)**2<r*r)return s}return x<-13+r*.2||x>13-r*.2||z>8.6?[]:null}
  collide(p,r,ig){for(let n=0;n<3;n++){const c=this.R.crateP,L=[...this.R.solids,[c[0]-1.45,c[0]+1.45,c[1]-1.45,c[1]+1.45,'box']];for(const s of L){if(s[4]&&s[4]===ig)continue;let qx=cl(p[0],s[0],s[1]),qz=cl(p[1],s[2],s[3]),dx=p[0]-qx,dz=p[1]-qz,d=Math.hypot(dx,dz);if(d>=r)continue;if(d<1e-4){const a=[p[0]-s[0],s[1]-p[0],p[1]-s[2],s[3]-p[1]],m=a.indexOf(Math.min(...a));if(m===0)p[0]=s[0]-r;if(m===1)p[0]=s[1]+r;if(m===2)p[1]=s[2]-r;if(m===3)p[1]=s[3]+r}else{p[0]=qx+dx/d*r;p[1]=qz+dz/d*r}this.hit=s[4]||'wall';if(this.hits)this.hits[this.hit]=1}p[0]=cl(p[0],-12.9,12.9);p[1]=cl(p[1],-9,8.4)}return p}
  // 甘える場所：前が ひらけている向きを さがす
  open(x,z,L=5.4){const O=this.O,b=Math.atan2(O.x-x,O.z-z+7);let best=0,bs=-9;for(let i=0;i<24;i++){const a=i/24*2*PI;let ok=0;for(let d=1;d<=L;d+=.6){if(this.solid(x+Math.sin(a)*d,z+Math.cos(a)*d,.8))break;ok=d}const s=ok*1.2+Math.cos(a-b)*1.6+Math.cos(a)*1.2;if(s>bs){bs=s;best=a}}return best}
  hopTo(x,z,y,yaw,on,d=.42){const D=this.D;D.hop={t:0,d,x0:D.x,z0:D.z,y0:D.y,x,z,y,yaw,on};D.on=null;this.h.sfx('hop')}
  tick(dt){dt=Math.min(dt,1/30);this.t+=dt;this.sT+=dt;this.grace-=dt;this[this.st](dt);this.messTick(dt);this.ownerMove(dt);this.N.tick(dt)}
  go(s){this.st=s;this.sT=0;this.h.stage(s)}
  // ================= しのぶ・たべる
  play(dt){const D=this.D,I=this.inp,A=this.h.act;let mx=I.x,mz=I.y,m=Math.hypot(mx,mz);if(m>1){mx/=m;mz/=m;m=1}
    if(this.sleepy>0){this.sleepy-=dt;A.pose='lie';if(m>.2)this.sleepy=0;else if(this.sleepy>0){A.f={open:.2,happy:0};A.v=0;this.owner(dt);return}}
    const hold=I.btn;A.f={};A.air=0;A.look=null;A.gazeX=A.gazeY=undefined;A.shake=0;A.tilt=0;A.nod=0;A.sniff=0;A.stiff=0;A.lookMax=62;
    if(D.hop){const h=D.hop;h.t+=dt/h.d;const u=cl(h.t),e=u;D.x=h.x0+(h.x-h.x0)*e;D.z=h.z0+(h.z-h.z0)*e;D.y=h.y0+(h.y-h.y0)*u+Math.sin(PI*u)*(1.1+Math.max(0,h.y-h.y0)*.25);D.yaw+=wrap(h.yaw-D.yaw)*Math.min(1,dt*14);A.pose='stand';A.air=Math.sin(PI*u);A.v=0;A.nod=(u-.5)*24;if(this.scared)A.f={open:1,pupil:.05,ef:34,brow:1.2,jaw:18,noBlink:1};if(u>=1){D.y=h.y;D.on=h.on;D.hop=null;this.scared=0;this.offLock=!!h.on;this.off=0;this.noise(CFG.landNoise,D.x,D.z);this.h.sfx('land');this.h.puff(D.x,D.y,D.z)}this.eat=null;this.owner(dt);return}
    // 近くの食べ物
    let near=-1,nd=2.5;FOODS.forEach((f,i)=>{if(this.left[i]<=0||(f.on||null)!==(D.on||null))return;const d=Math.hypot(f.a[0]-D.x,f.a[1]-D.z);if(d<nd){nd=d;near=i}});this.near=near;
    const N=this.N,nx=N.x-D.x,nz=N.z-D.z,nl=Math.hypot(nx,nz),lk=near<0&&!D.on&&N.able()&&nl<(this.licking?4:3.6);this.btnMode=near>=0?'taberu':lk?'perori':'kakure';
    if(lk&&hold&&!this.hideLock){const a=Math.atan2(nx,nz),k=Math.min(1,dt*10);if(!this.licking)this.h.sfx('wafu');this.licking=1;this.eat=null;N.startLick();D.vx=D.vz=0;D.yaw+=wrap(a-D.yaw)*k;const q=this.collide([D.x+Math.sin(a)*(nl-2.35)*k*.6,D.z+Math.cos(a)*(nl-2.35)*k*.6],.95);D.x=q[0];D.z=q[1];A.v=0;A.run=0;A.rate=10;A.pose='stand';A.look=this.h.nhead();A.headShare=.9;A.nod=8+7*Math.sin(this.t*9.5);A.tilt=9*Math.sin(this.t*4.7);A.lickN=.12;A.f={open:.75,happy:.0,pupil:.7};this.hidden=false;this.hide=0;this.idle=0;this.happy=Math.min(.7,this.happy+dt*.2);this.lkT2=(this.lkT2||0)+dt;if(this.lkT2>.33){this.lkT2=0;this.h.sfx('lick');this.h.nfx('heart')}N.lick=Math.min(1,N.lick+dt/CFG.neko.lick);this.owner(dt);return}
    this.licking=0;if(N.busy!=='lick')N.lick=Math.max(0,N.lick-dt*.35);
    if(m<.3||(D.on&&!this.left[D.on==='chair'?1:2]))this.offLock=false;const eating=hold&&near>=0&&!(this.hideLock);if(!hold)this.hideLock=this.lickLock=false;
    if(eating){if(this.eat!==near){this.eat=near;this.eatT=-.26;this.crumb=FOODS[near].crumb}const f=FOODS[near],k=Math.min(1,dt*13);D.x+=(f.a[0]-D.x)*k;D.z+=(f.a[1]-D.z)*k;D.yaw+=wrap(f.yaw-D.yaw)*k;A.v=0;A.pose=f.t<0?'up':'eat';A.eatT=f.t<0?0:f.t;A.rate=12;this.eatT+=dt;
      const warn=this.O.st==='sign'||this.O.st==='turn';A.f={open:warn?1:.55,happy:warn?0:.75,pupil:.7,brow:warn?1:.2,jaw:0};if(warn){A.gazeX=this.ox();A.eR=8}
      if(this.eatT>=CFG.bite){this.eatT-=CFG.bite;this.left[near]--;this.R.setLeft(near,this.left[near]);A.bite();this.mess=Math.min(1,this.mess+CFG.mess);this.happy=Math.min(1.1,this.happy+CFG.happyBite);this.h.sfx('bite');const hd=A.head(0,-.2,.75);this.h.crumbs(hd,f.crumb);this.noise(.02,D.x,D.z);
        if(this.left[near]===0){this.found.push(near);this.h.finish(near);this.hideLock=true;this.happy=1.1;this.eat=null}}
      this.knockT=(this.knockT||0)+dt;if(this.happy>.78&&this.knockT>1.15&&Math.abs(A.tail||0)>.9){this.knockT=0;this.R.knock(f.knock);this.h.sfx('knock_'+f.knock);this.noise(CFG.knockNoise,D.x,D.z);if(!this.told){this.told=1;this.h.tip('うれしいと しっぽが ぶつかる。ひとやすみ すると おさまるよ')}}
    }else{if(this.eat!==null){this.eat=null;this.relT=0}
      this.happy=Math.max(.12,this.happy-dt*CFG.happyDown);
      if(D.on){A.pose='stand';A.v=0;A.rate=11;const f0=FOODS[D.on==='chair'?1:2],toF=m?(mx*Math.sin(f0.yaw)+mz*Math.cos(f0.yaw))/m:0;if(m>.35&&!this.offLock&&toF<.6){this.off=(this.off||0)+dt;const c=D.on==='chair'?[1.85,3.2]:SPOT,dx=mx/m,dz=mz/m;if(this.off>.14){let x=c[0]+dx*2.9,z=c[1]+dz*2.9;if(D.on==='chair'&&dx>.6){x=c[0];z=c[1]+(dz<0?-2.7:2.7)}if(D.on==='box'&&dz<0){z=c[1];x=c[0]+(dx<0?-2.9:2.9)}const p=this.collide([x,z],.95);this.hopTo(p[0],p[1],0,Math.atan2(p[0]-D.x,p[1]-D.z),null,.36);this.off=0}}else this.off=0}
      else{const run=m>CFG.runAt,sp=m<.12?0:run?CFG.run*cl((m-.5)/.42,.6,1):CFG.sneak*cl(m/.5,.45,1.1);const hid=hold&&near<0&&!this.lickLock;const tv=hid?0:sp,k=1-Math.exp(-dt*(run?7:11));D.vx+=((m?mx/m:0)*tv-D.vx)*k;D.vz+=((m?mz/m:0)*tv-D.vz)*k;const v=Math.hypot(D.vx,D.vz);
        // はこを おす
        const c=this.R.crateP;let p=[D.x+D.vx*dt,D.z+D.vz*dt];const hits=this.hits={};this.collide(p,.98);this.hits=null;const hit=hits.box||hits.chair;
        if(hits.box&&m>.2&&!hid){const dx=c[0]-D.x,dz=c[1]-D.z,l=Math.hypot(dx,dz),al=(dx*mx+dz*mz)/(l*m);if(this.R.placed){if(al>.55&&this.N.on!=='box'){D.push+=dt;if(D.push>.16)this.hopTo(SPOT[0],SPOT[1]-.2,BOXH,PI,'box')}}
          else if(al>.45){const ax=Math.abs(dx)>Math.abs(dz)?[Math.sign(dx),0]:[0,Math.sign(dz)],s=Math.min(3.4,sp)*dt,n=[c[0]+ax[0]*s+(ax[0]?0:mx*s*.5),c[1]+ax[1]*s+(ax[1]?0:mz*s*.5)];const bad=this.R.solids.some(q=>n[0]+1.45>q[0]&&n[0]-1.45<q[1]&&n[1]+1.45>q[2]&&n[1]-1.45<q[3])||n[0]<-8.2||n[0]>6||n[1]>5.9||(n[0]>2.2&&n[0]<13&&n[1]>-.5&&n[1]<6.9);if(!bad){c[0]=n[0];c[1]=n[1];this.pushT=(this.pushT||0)+dt;if(this.pushT>.42){this.pushT=0;this.noise(CFG.pushNoise,c[0],c[1]);this.h.sfx('push')}}
            if(Math.hypot(c[0]-SPOT[0],c[1]-SPOT[1])<1.7){this.R.placed=true;c[0]=SPOT[0];c[1]=SPOT[1];this.h.sfx('click');this.h.tip('ふみだいに なった！ はこに むかって あるくと のれるよ');D.vx=D.vz=0;D.push=-.4}}}
        if(hits.chair&&!D.hop&&m>.2&&!hid){const dx=1.85-D.x,dz=3.2-D.z,l=Math.hypot(dx,dz);if((dx*mx+dz*mz)/(l*m)>.55){D.push+=dt;if(D.push>.16)this.hopTo(FOODS[1].a[0],FOODS[1].a[1],SEAT+.08,PI/2,'chair')}}if(!hit)D.push=Math.min(D.push,0)+(D.push<0?dt:0);
        if(D.push>0&&!hit)D.push=0;const ov=Math.hypot(p[0]-D.x,p[1]-D.z)/dt;D.x=p[0];D.z=p[1];const bed=Math.hypot(D.x-BED[0],D.z-BED[1])<1.7;D.y+=((bed?.35:0)-D.y)*Math.min(1,dt*12);if(m>.12&&!hid)D.yaw+=wrap(Math.atan2(mx,mz)-D.yaw)*(1-Math.exp(-dt*(run?11:9)));
        A.v=Math.min(v,Math.max(ov,v*.6));A.run+=((run&&v>4.5?1:0)-A.run)*(1-Math.exp(-dt*10));A.rate=10;const under=this.under();
        if(v>.4){A.pose=run?'stand':'crouch'}else A.pose=hid?(under?'lie':'hide'):under?'lie':(this.O.st==='look'||this.O.st==='turn')&&!under?'sit':m<.05&&this.idle>1.2?'sit':'stand';this.idle=v>.4||hold?0:(this.idle||0)+dt;
        if(run&&v>4)for(const s of A.steps){this.noise(CFG.stepNoise,D.x,D.z);this.h.sfx('run')}else for(const s of A.steps)this.h.sfx('sneak')
        this.hide=hid?1:0;this.hidden=under&&v<6;
        // 顔と目線
        const O=this.O,al=O.st==='sign'||O.st==='turn'||O.st==='look';A.happy=0;const oh=[O.x,9.4,O.z];if(run&&v>4){A.f={open:.95,happy:.0,tongue:.9,jaw:15,ef:26,pupil:.5};A.look=null}
        else if(v>.4){A.f={open:al?1:.92,pupil:al?.15:.45,ef:al?26:12,brow:al?1:.1,sad:al?.4:0};A.look=oh;A.headShare=.35}
        else if(hid&&!under){A.f={open:.0,ef:40,sad:.6};A.look=null}
        else if(al&&!under){const calm=!this.sus();A.look=oh;A.headShare=calm?.75:.25;A.f=calm?{open:1,pupil:.75,brow:.5,happy:0,tongue:.35,jaw:6}:{open:1,pupil:.12,sad:.6,ef:34,brow:1};if(!calm)A.shake=.7}
        else if(near>=0){const f=FOODS[near];A.look=[f.at[0],f.at[1]+.4,f.at[2]];A.sniff=1;A.f={open:.95,pupil:.95,brow:.6,shine:.5};this.snT=(this.snT||0)+dt;if(this.snT>1.1){this.snT=0;this.h.sfx('sniff')}}
        else A.f={open:.92,pupil:.5}}
      if(D.on){const O=this.O,al=O.st!=='work'&&O.st!=='walk',f=near>=0?FOODS[near]:null;A.f=al?{open:1,pupil:.12,ef:36,sad:.5,brow:1}:{open:.95,pupil:.95,brow:.6,shine:.5};A.look=al?[O.x,9.4,O.z]:f?[f.at[0],f.at[1]+.3,f.at[2]]:null;A.headShare=.7;this.hidden=false}
    }
    if(this.left.every(n=>n===0)&&this.O.st==='work'&&!this.eat&&!D.on&&!D.hop){this.allT=(this.allT||0)+dt;if(this.allT>1.4&&this.mess<.05){this.go('end');return}}else this.allT=0;
    this.owner(dt)}
  ox(){const D=this.D,a=wrap(Math.atan2(this.O.x-D.x,this.O.z-D.z)-D.yaw);return cl(a,-.6,.6)}
  under(){const D=this.D;return !D.on&&D.x>HIDE[0]&&D.x<HIDE[1]&&D.z>HIDE[2]&&D.z<HIDE[3]}
  sus(){return this.eat!==null||this.h.act.chew>.05||!!this.D.on||!!this.D.hop||this.mess>.10}
  messTick(dt){const A=this.h.act;if(this.st==='play'&&this.eat===null&&this.mess>0&&!this.D.hop){this.relT=(this.relT||0)+dt;if(this.relT>.22){this.mess=Math.max(0,this.mess-dt*CFG.lick);A.lickN=.12;this.lkT=(this.lkT||0)+dt;if(this.lkT>.33){this.lkT=0;this.h.sfx('lick')}}}
    if(this.st!=='caught')A.happy+=((this.st==='play'?this.happy:A.happy)-A.happy)*Math.min(1,dt*6);A.f.mess=this.mess;this.h.mess(this.crumb)}
  // ================= 飼い主の考え
  owner(dt){const O=this.O,D=this.D;O.t-=dt;O.alert=Math.max(0,O.alert-dt*CFG.alertDown);O.nice-=dt;O.byCat=(O.byCat||0)-dt;
    const see=()=>{const a=wrap(Math.atan2(D.x-O.x,D.z-O.z)-O.yaw-O.hy),d=Math.hypot(D.x-O.x,D.z-O.z);return Math.abs(a)<CFG.fov*PI/180&&d<CFG.range&&!this.hidden};
    if(O.st==='work'){O.fan+=(0-O.fan)*Math.min(1,dt*5);const w=WORK[O.job];O.hy*=1-Math.min(1,dt*4);O.yaw+=wrap(w.yaw-O.yaw)*Math.min(1,dt*6);if(O.alert>1&&this.grace<0)this.sign(1);else if(O.t<0&&this.grace<0){if(O.looks>=2){O.looks=0;O.next=pick(Object.keys(WORK).filter(k=>k!==O.job));this.sign(0,1)}else this.sign(0)}}
    else if(O.st==='sign'){O.fan+=(.28-O.fan)*Math.min(1,dt*5);if(O.t<0){O.st='turn';O.t=CFG.turn;O.y0=O.yaw;this.h.sfx('turn')}}
    else if(O.st==='turn'){const u=1-cl(O.t/CFG.turn),e=u*u*(3-2*u);O.yaw=O.y0+wrap(O.look-O.y0)*e;O.fan=.28+.72*e;if(O.t<0){O.st='look';O.t=O.t1=R(...CFG.look);O.seen=0;O.saw=0;O.lt=0}}
    else if(O.st==='look'){O.fan=1;O.lt+=dt;if(O.byCat>0&&O.lt>.55&&!O.blame&&!O.seen){O.blame=1;O.kind=1;O.nice=6;this.say(pick(['もう〜、ネコちん！','こら、ネコちん！ めっ','また ネコちんね？']),1.8);this.h.sfx('ara')}const u=1-O.t/O.t1;O.hy=Math.sin(u*PI*2)*.30;const s=see();if(s){O.hy*=.4;if(this.sus()&&!(this.hide&&this.mess<.1)){O.seen+=dt;if(O.seen>.14)return this.caught()}else{O.saw+=dt;if(O.saw>.55&&O.nice<0){O.nice=6;O.kind=1;this.say(this.licking?pick(['なかよしだねぇ〜','あらあら、かわいい']):this.hide?pick(['…みえてるよ？','それ、かくれてるの？']):pick(['いいこにしてるね〜','あら、おりこうさん','どうしたの？ ふふ']),1.6);O.t=Math.min(O.t,.9);this.h.sfx('ok')}}}
      if(O.t<0){if(!O.saw&&!O.kind)this.say(pick(['…きのせいか','ネズミかな？','へんなの']),1.3);else if(this.wasMess>.2&&!O.kind)0;if(this.closeT>0){this.stat.close++;this.h.close();this.closeT=0}if(O.blame){this.stat.neko++;this.h.blame();O.bonus=4;this.closeT=0}O.blame=0;O.byCat=0;O.kind=0;O.st='back';O.t=.6;O.y0=O.yaw+O.hy;O.hy=0;O.yaw=O.y0;O.looks++;O.alert=0;if(O.next){O.job=O.next;O.next=null;this.walkTo()}}}
    else if(O.st==='back'){O.fan+=(0-O.fan)*Math.min(1,dt*7);const w=WORK[O.job];O.yaw+=wrap(w.yaw-O.yaw)*Math.min(1,dt*7);if(O.t<0){O.st='work';O.t=R(...CFG.work)+(O.bonus||0);O.bonus=0;this.h.hum(true)}}
    else if(O.st==='walk'){O.fan+=(.8-O.fan)*Math.min(1,dt*4);if(see()&&this.sus()){O.seen+=dt;if(O.seen>.25)return this.caught()}else O.seen=0}
    // ギリギリだったか
    if(O.st==='sign'||O.st==='turn'){if(this.sus())this.risk=1}if(O.st==='look'&&this.risk){this.risk=0;this.closeT=1}if(O.st==='work')this.risk=0}
  sign(n,move){const O=this.O,D=this.D;O.st='sign';O.t=CFG.sign*(n?.92:1);this.h.hum(false);this.h.sfx('huh');let a;if(n&&O.np)a=Math.atan2(O.np[0]-O.x,O.np[1]-O.z);else if(Math.random()<.68)a=Math.atan2(D.x-O.x,D.z-O.z)+R(-.4,.4);else a=R(-1.0,1.0);O.look=a;this.say(move?'さてと…':n?pick(['ん？ なんの おと？','…ん？','だれか いる？']):pick(['…ん？','あれ？','…？']),CFG.sign+.2)}
  walkTo(){const O=this.O,w=WORK[O.job],z=-2.3;O.st='walk';O.t=99;O.path=Math.abs(w.p[0]-O.x)<6?[w.p]:[[O.x+Math.sign(w.p[0]-O.x)*1.2,z],[w.p[0]-Math.sign(w.p[0]-O.x)*1.2,z],w.p];O.seen=0}
  ownerMove(dt){const O=this.O;let v=0;if(O.st==='walk'&&O.path?.length){const p=O.path[0],dx=p[0]-O.x,dz=p[1]-O.z,l=Math.hypot(dx,dz);if(l<.12){O.path.shift();if(!O.path.length){O.st='back';O.t=.6}}else{v=4.6;const s=Math.min(l,v*dt);O.x+=dx/l*s;O.z+=dz/l*s;O.yaw+=wrap(Math.atan2(dx,dz)-O.yaw)*Math.min(1,dt*7);const c=this.R.crateP;if(!this.R.placed&&Math.abs(c[0]-O.x)<2.3&&Math.abs(c[1]-O.z)<2.3)c[1]=Math.min(5.9,c[1]+dt*5)}}O.v+=(v-O.v)*Math.min(1,dt*8);O.cyc+=dt*O.v*.21}
  // ================= バレた！
  caught(){const D=this.D,O=this.O,A=this.h.act;this.stat.caught++;this.closeT=0;this.risk=0;O.byCat=0;O.blame=0;this.licking=0;this.had=this.eat!==null||A.chew>0;this.eat=null;D.vx=D.vz=0;D.hop=null;this.near=-1;this.dir=this.open(D.x,D.z);A.chew=0;A.lickN=0;this.funny=this.hide;this.h.sfx('bareta');this.h.hum(false);this.steps=0;this.go('caught');O.fan=0;
    this.h.food(this.had?this.foodId():null)}
  foodId(){let b=0,d=9e9;FOODS.forEach((f,i)=>{const q=Math.hypot(f.a[0]-this.D.x,f.a[1]-this.D.z);if(q<d){d=q;b=i}});return b}
  caughtFace(t){const A=this.h.act;A.look=null;A.v=0;A.run=0;A.air=0;A.tilt=0;A.sniff=0;A.stiff=1;A.happy=.1;A.lookMax=40;A.nod=0;
    // ギクッ → 目だけ そーっと よそ見
    A.f={open:1,pupil:.05,sad:.1,chL:t>.5?1.3:0,chR:t>.5?1.3:0,browD:t>.8?(Math.sin(t*14)>0?.8:-.8):0,ef:t>.25?Math.min(52,(t-.25)*160):0,brow:1.2,jaw:this.had?9:0,noBlink:1};A.gazeX=t<.8?0:t<1.35?.62:t<1.75?-.62:.62;A.gazeY=t<.8?.1:.0;A.shake=t>.3?1:0;A.tilt=t>.8?-6:0}
  caught_(){}
  beginBeg(){const D=this.D,O=this.O;if(D.on){const c=D.on==='chair'?[-1.6,3.4]:[SPOT[0],-1.6];const p=this.collide([...c],1);D.x=p[0];D.z=p[1];D.y=0;D.on=null}D.y=0;this.dir=this.open(D.x,D.z);const a=this.dir;D.yaw=a;O.x=D.x+Math.sin(a)*5.0;O.z=D.z+Math.cos(a)*5.0;O.yaw=a+PI;O.hy=0;O.st='beg';O.v=0;this.meter=this.funny?.34:.16;this.begT=CFG.begTime;this.mi=-1;this.mood=null;this.moodT=0;this.moods=[...MOODS].sort(()=>Math.random()-.5);this.trick=null;this.trT=0;this.nextMood();this.go('beg')}
  nextMood(){this.mi++;this.mood=this.moods[this.mi%4];this.moodT=0;this.say(pick(this.mood.say),3.4)}
  beg(dt){const A=this.h.act,D=this.D,I=this.inp,q=I.choice;this.begT-=dt;this.moodT+=dt;this.trT+=dt;for(const k in this.fresh)if(k!==q)this.fresh[k]=Math.min(1,this.fresh[k]+dt*CFG.begBack);
    A.v=0;A.run=0;A.air=0;A.shake=0;A.sniff=0;A.stiff=0;A.gazeX=A.gazeY=undefined;A.nod=0;A.rate=9;A.look=this.h.eye();A.lookMax=40;A.headShare=.9;A.tilt=0;
    if(q!==this.trick){this.trick=q;this.trT=0;if(q)this.h.sfx({tilt:'fue',ote:'wafu',uru:'buu',onaka:'koron'}[q])}
    const t=this.trT;let gain=-2.2;
    if(q){const good=q===this.mood.best,fr=this.fresh[q];this.fresh[q]=Math.max(.12,fr-dt/CFG.begTire*(good?.55:1));gain=(good?CFG.begGood:CFG.begBad)*(.25+.75*fr)*cl(t/.35);this.good=good&&fr>.3;this.fxT=(this.fxT||0)+dt;if(this.fxT>(good?.22:.8)&&t>.4){this.fxT=0;this.h.heart(good)}}else this.good=false;
    if(!q){A.pose='sit';const w=Math.sin(this.sT*.9);A.f={open:1,pupil:.7,ef:18,sad:.3,brow:.4+.3*Math.sin(this.sT*5),chL:1.1,chR:1.1};A.gazeX=w>0?.38:-.38;A.gazeY=.05;A.happy=.15}
    // とぼける：上を見て ふけない口ぶえ、まゆが ぴょこぴょこ
    if(q==='tilt'){A.pose='sit';A.look=null;const s=Math.sin(t*1.7)>=0?1:-1,b=Math.sin(t*9);this.ts=(this.ts??0)+(s-(this.ts??0))*Math.min(1,dt*7);A.tilt=13*this.ts;A.nod=-24;A.gazeX=.55*s;A.gazeY=.42;A.f={open:1,pupil:.6,brow:.7+.4*b,chL:.7+.5*b,chR:.7+.5*b,jaw:5+3*b,eL:b*7,eR:-b*7};A.happy=.35}
    // おて：にぱっと わらって 舌をぺろ
    if(q==='ote'){A.pose='paw';A.nod=Math.sin(t*9)*3;const w=Math.sin(t*2.2)>-.2;A.tilt=w?-10:4;A.f={open:.95,pupil:.7,tongue:.9,jaw:15,brow:.5,happy:w?1:0};if(w)A.f.open=0;A.happy=.8}
    // へんがお：より目、ぷくぷくの ほっぺ、べろ、まゆ段ちがい
    if(q==='uru'){A.pose='sit';const s=Math.sin(t*5);A.tilt=s*9;A.nod=2;A.look=this.h.eye();A.gazeX=0;A.gazeY=-.12;A.f={open:1,pupil:.45,cross:1,tongue:1,jaw:15,chL:1.5+.3*s,chR:1.5-.3*s,brow:.8,browD:Math.sin(t*2.5)>0?1:-1,eL:s*22,eR:s*22,noBlink:1};A.happy=.5}
    // ぽんぽこ：ひっくりかえって おなかを ゆらす
    if(q==='onaka'){A.pose='belly';A.rate=6;A.look=null;const s=Math.sin(t*5.5);A.tilt=s*8;A.f={open:.8,pupil:.6,tongue:.9,jaw:14,happy:t>.8?1:0};if(t>.8){A.f.open=0;if((t*1.75|0)!==((t-dt)*1.75|0)){A.jv+=2.3;this.h.sfx('pon')}}A.happy=.8}
    this.meter=cl(this.meter+gain/100*dt);if(this.moodT>4.6||(this.moodT>2.6&&this.fresh[this.mood.best]<.25))this.nextMood();
    if(this.meter>=1){this.stat.ok++;this.go('pet');this.inp.choice=null;this.say(pick(['もう〜 しょうがないなぁ','ぷっ… あはは！ まけた〜','その かお！ ゆるす！']),3);this.h.sfx('yurusu')}else if(this.begT<0){this.go('wipe');this.inp.choice=null;this.say('はい、おくち ふきふき',2.4);this.h.sfx('wipe')}}
  pet(dt){const A=this.h.act,t=this.sT;A.pose='sit';A.rate=8;A.look=null;A.gazeX=A.gazeY=undefined;A.tilt=Math.sin(t*4.2)*6;A.nod=-8+Math.sin(t*8.4)*3;A.shake=0;A.f={open:0,happy:1,jaw:13,tongue:.6,ef:30+14*Math.sin(t*8.4)};A.happy=1.15;this.mess=Math.max(0,this.mess-dt*.6);if(t>.3&&(t*5|0)!==((t-dt)*5|0))this.h.heart(true);if(t>3.5)this.release()}
  wipe(dt){const A=this.h.act,t=this.sT;A.pose='sit';A.rate=9;A.look=null;A.gazeX=0;A.tilt=Math.sin(t*9)*13;A.nod=Math.sin(t*18)*3-4;A.f={open:.35,ef:46,brow:-.6,angry:.5,chL:.5+.5*Math.sin(t*9),chR:.5-.5*Math.sin(t*9)};A.happy=.05;this.mess=Math.max(0,this.mess-dt*.55);if(t>2.3&&!this.fd){this.fd=1;this.h.fade()}if(t>2.75){this.fd=0;const D=this.D;D.x=BED[0];D.z=BED[1];D.y=.35;D.yaw=.7;this.sleepy=1.2;this.release();this.h.tip('ねどこに もどされちゃった。もういちど いこう')}}
  release(){const O=this.O;this.mess=0;this.happy=.2;this.grace=3.2;this.idle=0;this.hideLock=true;O.alert=0;O.looks=0;O.st='walk';O.seen=0;O.path=[[O.x,O.z]];const w=WORK[O.job];const z=-2.3;O.path=[[cl(O.x,-9,10),z],[w.p[0],z],w.p];this.go('play')}
  end(dt){const A=this.h.act,t=this.sT;A.pose='belly';A.rate=4;A.v=0;A.run=0;A.look=null;A.gazeX=0;A.gazeY=0;A.shake=0;A.tilt=Math.sin(t*1.4)*4;A.f={open:0,happy:1,jaw:8,tongue:.5};A.happy=.55;this.O.fan=0;if(this.O.st==='sign'||this.O.st==='turn'||this.O.st==='look')this.O.st='back';this.owner(0)}
}
// バレた瞬間から 飼い主が来るまで
Game.prototype.caughtRun=function(dt){const t=this.sT,D=this.D;D.yaw+=wrap(this.dir-D.yaw)*Math.min(1,dt*16);const A=this.h.act;A.pose=D.on||this.funny?(this.funny?'lie':'stand'):'stand';if(!this.funny&&!D.on)A.pose='stand';A.rate=14;this.caughtFace(t);D.y+=((D.on?(D.on==='chair'?SEAT+.08:BOXH):0)-D.y)*Math.min(1,dt*10);const n=Math.floor((t-1.15)/.27);if(t>1.15&&n>=this.steps&&this.steps<4){this.steps++;this.h.sfx('thud')}if(t>2.35)this.beginBeg()};
{const c=Game.prototype.caught;Game.prototype.caught=function(dt){return this.st==='caught'?this.caughtRun(dt):c.call(this)}}
