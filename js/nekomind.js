// ネコちんの気まぐれ：ねる、うろうろ、いたずら3つ（しっぽ・ちょうだい・コップ）。絵や音は G.h を通す
import {CFG} from './cfg.js?v=2026-12-25g';
import {BOXH,TABLE,MUG} from './room.js?v=2026-12-25g';
const PI=Math.PI,cl=(x,a=0,b=1)=>x<a?a:x>b?b:x,R=(a,b)=>a+Math.random()*(b-a),wrap=a=>{while(a>PI)a-=2*PI;while(a<-PI)a+=2*PI;return a},pick=a=>a[Math.random()*a.length|0];
const GX=-12.6,GZ=-5.4,GS=.9,NX=29,NZ=16,C=CFG.neko,SEEN={}; // SEEN：はじめての時だけ 教える
export class NekoMind{
  constructor(G){this.G=G;this.reset()}
  reset(){Object.assign(this,{x:C.bed[0],z:C.bed[1],y:0,yaw:.9,v:0,run:0,air:0,on:null,asleep:true,busy:'',cool:0,awake:0,mugT:C.mugWait,lick:0,licked:0,pose:'curl',rate:6,shown:true,look:null,ropeT:0});this.face();this.go=this.sleep(C.first);this.scene=null}
  // 顔と体の つけたし（nekoact.js が読む）
  face(o={}){this.f={open:.95,pupil:.5,squint:0,ef:0,jaw:0,tongue:0,...o};this.paw=null;this.wig=0;this.up=0;this.groom=0;this.roll=0;this.purr=0}
  tell(k,s){if(!SEEN[k]){SEEN[k]=1;this.G.h.tip(s)}}
  tick(dt){this.dt=dt;const G=this.G,st=G.st;this.cool-=dt;this.v=0;this.air=0;if(!this.asleep)this.awake+=dt;if(G.R.mug.st==='table')this.mugT-=dt;
    const sc=st==='play'?null:st==='caught'?'caught':st==='end'?'end':'beg';
    if(sc!==this.scene){this.scene=sc;if(sc==='caught'&&!this.asleep&&this.y<.1&&!this.hopping){this.busy='';this.go=this.stare()}else if(sc==='beg'&&!this.asleep)this.go=this.beside(-1);else if(sc==='end')this.go=this.beside(1,1);else if(!sc&&!this.asleep){this.cool=Math.max(this.cool,7);this.go=this.live()}}
    if(this.on==='box'){const c=G.R.crateP;this.x=c[0];this.z=c[1];this.y=BOXH}
    if(this.go.next().done)this.go=this.live();
    // 犬が 来たら よける（とおせんぼは しない）。ねているときは 犬が よける
    const D=G.D,dx=this.x-D.x,dz=this.z-D.z,d=Math.hypot(dx,dz)||1,m=1.75;if(st==='play'&&this.y<.1&&!this.hopping&&!D.on&&!D.hop&&d<m&&this.busy!=='lick'&&this.busy!=='pounce'){const k=Math.min(m-d,dt*6);if(this.asleep){const p=G.collide([D.x-dx/d*k,D.z-dz/d*k],.95);D.x=p[0];D.z=p[1]}else{const p=G.collide([this.x+dx/d*k,this.z+dz/d*k],.7);this.x=p[0];this.z=p[1]}}}
  heard(n,x,z){if(this.asleep&&n>.12&&Math.hypot(x-this.x,z-this.z)<11)this.zz-=n*C.wake}
  // ================= 動きの部品
  *wait(t,f){for(let u=0;u<t;u+=this.dt){if(f&&f(u)===false)return false;yield}return true}
  *turn(a,w=8){for(let n=0;n<60&&Math.abs(wrap(a-this.yaw))>.06;n++){this.yaw+=wrap(a-this.yaw)*Math.min(1,this.dt*w);yield}}
  to(p){return Math.atan2(p[0]-this.x,p[1]-this.z)}
  free(x,z){return !this.G.solid(x,z,.72)&&z>-5.9}
  clear(a,b){const l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(l/.4);for(let i=1;i<n;i++)if(!this.free(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n))return false;return true}
  route(x,z){const s=[this.x,this.z],e=[x,z];if(this.clear(s,e))return[e];const id=(p)=>[cl(Math.round((p[0]-GX)/GS),0,NX-1),cl(Math.round((p[1]-GZ)/GS),0,NZ-1)],pos=k=>[GX+(k%NX)*GS,GZ+(k/NX|0)*GS],near=p=>{const[a,b]=id(p);let best=b*NX+a,bd=1e9;for(let j=-2;j<3;j++)for(let i=-2;i<3;i++){const u=a+i,v=b+j;if(u<0||v<0||u>=NX||v>=NZ)continue;const q=pos(v*NX+u),d=Math.hypot(q[0]-p[0],q[1]-p[1]);if(d<bd&&this.free(...q)){bd=d;best=v*NX+u}}return best};
    const a=near(e),b=near(s),D=new Float32Array(NX*NZ).fill(1e9),from=new Int16Array(NX*NZ).fill(-1),Q=[a];D[a]=0;while(Q.length){let m=0;for(let i=1;i<Q.length;i++)if(D[Q[i]]<D[Q[m]])m=i;const k=Q.splice(m,1)[0];if(k===b)break;const i=k%NX,j=k/NX|0;for(let v=-1;v<2;v++)for(let u=-1;u<2;u++){const I=i+u,J=j+v;if((!u&&!v)||I<0||J<0||I>=NX||J>=NZ)continue;const n=J*NX+I,c=D[k]+Math.hypot(u,v);if(c<D[n]&&this.free(...pos(n))){if(D[n]>1e8)Q.push(n);D[n]=c;from[n]=k}}}
    if(from[b]<0&&a!==b)return[];const P=[];for(let k=b;k>=0;k=from[k])P.push(pos(k));P.push(e);const O=[];let c=s;for(let i=0;i<P.length-1;i++)if(!this.clear(c,P[i+1])){O.push(P[i]);c=P[i]}O.push(e);return O}
  // 歩いて行く。stop が true を返したら とちゅうで やめる
  *walk(x,z,run=0,stop){const G=this.G;let P=this.route(x,z),t=0;if(!P.length)return false;this.pose='stand';this.rate=10;while(P.length){if(stop&&stop())return false;const p=P[0],dx=p[0]-this.x,dz=p[1]-this.z,l=Math.hypot(dx,dz);if(l<.25){P.shift();continue}const v=run?C.run:C.walk,a=Math.atan2(dx,dz),k=Math.max(.15,Math.cos(wrap(a-this.yaw)));this.yaw+=wrap(a-this.yaw)*Math.min(1,this.dt*(run?12:7));this.v=v*k;this.run+=((run?1:0)-this.run)*Math.min(1,this.dt*8);const s=Math.min(l,this.v*this.dt);const q=G.collide([this.x+dx/l*s,this.z+dz/l*s],.6);this.x=q[0];this.z=q[1];t+=this.dt;if(t>9)return false;yield}return true}
  *hop(x,z,y,yaw,d=.45,h=1.2){this.hopping=1;this.on=null;const a=[this.x,this.z,this.y];this.pose='crouch';this.rate=16;yield*this.turn(Math.atan2(x-a[0],z-a[1]),14);yield*this.wait(.16);this.pose='stand';this.G.h.sfx('nhop');for(let t=0;t<d;t+=this.dt){const u=cl(t/d);this.x=a[0]+(x-a[0])*u;this.z=a[1]+(z-a[1])*u;this.y=a[2]+(y-a[2])*u+Math.sin(PI*u)*h+Math.max(0,y-a[2])*.35*Math.sin(PI*u);this.air=Math.sin(PI*u);if(yaw!==undefined&&u>.4)this.yaw+=wrap(yaw-this.yaw)*Math.min(1,this.dt*12);yield}this.x=x;this.z=z;this.y=y;this.hopping=0;this.G.h.sfx('nland')}
  *down(){if(this.y<.1)return;const G=this.G;for(const[r,k]of[[2.6,0],[2.6,1],[2.6,-1],[2.8,2],[2.8,-2],[3.4,0],[3.4,1],[3.4,3]]){const a=k*.8,x=this.x+Math.sin(a)*r,z=this.z+Math.cos(a)*r;if(!G.solid(x,z,.8)&&Math.hypot(x-G.D.x,z-G.D.z)>1.6){yield*this.hop(x,z,0,undefined,.4,.5);return}}yield*this.hop(4.8,6.8,0,undefined,.5,.5)}
  // ================= ねる・くらす
  *sleep(T){this.busy='';this.asleep=true;this.awake=0;this.zz=T;this.pose='curl';this.rate=4;this.face({open:0});this.look=null;let zt=1;while(this.zz>0){this.zz-=this.dt;zt-=this.dt;if(zt<0){zt=1.7;this.G.h.nfx('zzz')}yield}
    this.asleep=false;this.face({open:.4});yield*this.wait(.5);this.pose='bow';this.rate=5;this.f.jaw=26;this.f.open=.1;this.f.ef=16;yield*this.wait(1.1);this.pose='sit';this.face();yield*this.wait(.5);this.tell('ne','ネコちんが おきた！「ぺろぺろ」すると ねるよ');this.G.h.sfx('mrr');this.cool=2.5}
  can(){const G=this.G,D=G.D;if(this.cool>0||G.st!=='play'||D.hop)return'';if(G.eat!==null&&!D.on&&G.happy>.45)return'pounce';if(D.on&&G.left[D.on==='chair'?1:2]>0)return'meow';if(this.mugT<0&&G.R.mug.st==='table'&&G.O.st==='work'&&G.O.t>2.4)return'mug';return''}
  *live(){this.face();while(true){const w=this.can();if(w){yield*this.down();yield*this[w]();this.busy='';this.face();this.look=null;continue}
    if(this.awake>C.awake&&this.y<.1&&!this.G.solid(this.x,this.z,1)){yield*this.sleep(R(...C.nap));continue}yield*this.idle()}}
  *idle(){const G=this.G,D=G.D,stop=()=>!!this.can(),go=pick(['sit','near','walk','groom',G.R.placed?'sit':'box']);
    if(this.on==='box'){this.pose='loaf';this.rate=5;yield*this.wait(R(2,4),()=>!stop()&&!(G.R.placed&&Math.hypot(D.x-this.x,D.z-this.z)<3.4));if(G.R.placed||Math.random()<.2)yield*this.down();return}
    if(go==='box'){const c=G.R.crateP;if(Math.hypot(D.x-c[0],D.z-c[1])>3.4){for(const a of[[2.5,0],[-2.5,0],[0,2.5],[0,-2.5]]){const p=[c[0]+a[0],c[1]+a[1]];if(this.free(...p)&&p[1]>-3){if(yield*this.walk(...p,0,stop)){if(Math.hypot(this.x-c[0],this.z-c[1])<3&&!G.R.placed){yield*this.hop(c[0],c[1],BOXH,.3);this.on='box'}}return}}}return}
    if(go==='near'){const a=R(0,6.28),p=[D.x+Math.sin(a)*3.2,D.z+Math.cos(a)*3.2];if(!D.on&&this.free(...p))yield*this.walk(...p,0,stop)}
    if(go==='walk'){const p=[R(-11,11),R(-3,7.4)];if(this.free(...p))yield*this.walk(...p,0,stop)}
    if(stop())return;this.pose='sit';this.rate=6;this.look=Math.random()<.6?'dog':null;if(go==='groom'){this.look=null;this.groom=1;yield*this.wait(R(2,3.4),()=>!stop());this.groom=0}else yield*this.wait(R(1.2,2.6),()=>!stop());this.look=null}
  // ================= いたずら1：しっぽに とびつく
  *pounce(){const G=this.G,D=G.D,off=()=>{this.offT=G.eat===null?(this.offT||0)+this.dt:0;return this.offT>.35};this.offT=0;this.busy='pounce';let p=null;for(const k of[0,.5,-.5,.9,-.9,1.3,-1.3]){const a=D.yaw+PI+k,q=[D.x+Math.sin(a)*C.stalk,D.z+Math.cos(a)*C.stalk];if(this.free(...q)){p=q;break}}if(!p){this.cool=5;return}
    if(Math.hypot(p[0]-this.x,p[1]-this.z)>1&&!(yield*this.walk(...p,1,off))){yield*this.bored();return}
    const tail=()=>[D.x-Math.sin(D.yaw)*1.5,D.z-Math.cos(D.yaw)*1.5];yield*this.turn(this.to(tail()),12);this.pose='crouch';this.rate=12;this.f.pupil=1;this.f.ef=10;this.look='tail';this.G.h.nfx('bikkuri');G.h.sfx('nsee');this.tell('po','しっぽを ねらってる！ ゆびを はなすと あきらめる');
    let ft=0;const ok=yield*this.wait(C.wiggle,u=>{this.wig=cl(u*2);ft-=this.dt;if(ft<0){ft=.16;G.h.sfx('furi')}return !off()});this.wig=0;if(!ok){yield*this.bored();return}
    const q=tail(),l=Math.hypot(q[0]-this.x,q[1]-this.z);yield*this.hop(this.x+(q[0]-this.x)*(1-.9/l),this.z+(q[1]-this.z)*(1-.9/l),0,undefined,.3,1.1);this.f.pupil=1;this.look='tail';if(G.eat!==null){this.paw={x:.25,y:1.2,z:1.5};G.startle()}yield*this.wait(.35);this.paw=null;this.cool=C.cool+4;
    const a=this.to([D.x,D.z])+PI;for(const k of[0,.7,-.7,1.4,-1.4]){const e=[this.x+Math.sin(a+k)*3.4,this.z+Math.cos(a+k)*3.4];if(this.free(...e)){yield*this.walk(...e,1);break}}yield*this.turn(this.to([D.x,D.z]));this.face();this.pose='sit';this.look='dog';yield*this.wait(.7);this.groom=1;yield*this.wait(2);this.groom=0}
  *bored(){this.face();this.pose='sit';this.rate=6;this.look=null;this.cool=C.cool*.6;this.G.h.sfx('mrr');yield*this.wait(1.3)}
  // ================= いたずら2：ちょうだい、ちょうだい
  *meow(){const G=this.G,D=G.D,gone=()=>!D.on||G.left[D.on==='chair'?1:2]<=0;this.busy='meow';const p=(D.on==='chair'?[[-.9,3.9],[-.6,5],[1,5.6]]:[[4.4,-3.7],[-1.2,-3.6],[4.2,-2.6]]).find(q=>this.free(...q));if(!p){this.cool=4;return}if(!(yield*this.walk(...p,1,gone))){this.cool=4;return}yield*this.turn(this.to([D.x,D.z]));this.pose='sit';this.rate=7;this.look='dog';this.f.pupil=.9;yield*this.wait(.5);
    let n=0,idle=0;while(n<3){const ok=yield*this.wait(n?1.9:1.1,()=>{if(gone())return false;idle=G.eat===null?idle+this.dt:0;return idle<2.6});if(!ok)break;if(!n)this.tell('me','「ちょうだい」って なく。ひとやすみで しずかになる');this.f.jaw=20+n*5;this.f.open=.5;this.paw={x:.3,y:1.3+.2*n,z:1.0};G.h.nsay(['ちょうだい','にゃあ〜ん','にゃああああ！'][n],1.2);G.h.sfx(['nya3','nya','nya2'][n]);G.noise(C.meow[n],this.x,this.z,'neko');yield*this.wait(.55+.12*n);this.f.jaw=0;this.f.open=.95;this.paw=null;n++}
    if(n===3&&!gone()){G.h.nfx('crumb');this.look=null;this.nib=1;this.f.open=.3;yield*this.wait(1.6);this.nib=0;this.cool=C.cool+8}else{this.cool=C.cool*.7}this.face();this.look=null;this.pose='loaf';this.rate=5;yield*this.wait(1.6)}
  // ================= いたずら3：コップを ちょい、ちょい……
  *mug(){const G=this.G,M=G.R.mug,no=()=>G.st!=='play';this.busy='mug';if(!(yield*this.walk(5.4,6.6,0,no))){this.cool=3;return}yield*this.hop(6.7,4.0,TABLE,-.8,.55,.9);this.pose='sit';this.rate=9;yield*this.turn(this.to([M.x,M.z]));this.look='mug';this.f.pupil=.8;this.tell('mu','コップが おちる！ しらんぷりの じゅんびを');yield*this.wait(.5);
    for(let i=0;i<4;i++){this.paw={x:.12,y:.75,z:1.35};yield*this.wait(.2);this.paw={x:.1,y:.5,z:1.75};G.h.sfx('choi');if(i<3)G.h.nsay(['ちょい','ちょいちょい','……ちょい'][i],.8);const k=i<3?.13:.55;for(let u=0;u<.14;u+=this.dt){M.x-=k*this.dt/.14*.6;M.z+=k*this.dt/.14;yield}this.paw=null;if(i===3)break;this.look=i===1?'owner':'mug';yield*this.wait(i===1?.85:.62);this.look='mug'}
    M.st='fall';M.v=[-1.2,1.4,2.2];this.mugT=C.mugWait*1.6;this.look='floor';yield*this.wait(.62);this.f.pupil=.3;yield*this.wait(.5);this.look='owner';this.f.open=.6;yield*this.wait(1.5);yield*this.down();this.cool=C.cool}
  // ================= なめてもらう
  able(){return!this.asleep&&this.y<.1&&!this.hopping&&this.busy!=='pounce'&&this.shown}
  startLick(){if(this.busy==='lick')return;this.busy='lick';this.look=null;this.go=this.licking()}
  *licking(){const G=this.G,D=G.D;this.face({open:.1});this.pose='sit';this.rate=8;let out=0,t=0;while(this.lick<1){t+=this.dt;this.yaw+=wrap(this.to([D.x,D.z])+.45-this.yaw)*Math.min(1,this.dt*7);this.f.open=out>0?.7:0;this.purr=1;this.roll=Math.sin(t*7)*9;out=G.licking?0:out+this.dt;if(out>.5){this.busy='';this.face();this.cool=Math.max(this.cool,3);return}yield}
    this.lick=0;this.licked++;G.lickDone();this.pose='side';this.rate=5;this.roll=0;this.busy='';this.asleep=true;yield*this.wait(1.3);yield*this.sleep(R(...C.nap)+6)}
  // ================= 見物
  *stare(){this.face({pupil:.9});this.pose='sit';this.look='dog';while(true)yield}
  // バレた犬の となりで すまし顔（end は いっしょに ごろん）
  *beside(s,end){const G=this.G,D=G.D,a=G.st==='end'?D.yaw:G.dir;this.on=null;this.y=0;this.hopping=0;this.busy='';let ok=0;for(const[u,f]of end?[[3.0,.6],[-3.0,.6],[2.6,-1.4]]:[[2.7*s,-.5],[2.3*s,-1.8],[-2.0*s,-2.0]]){const x=D.x+Math.cos(a)*u+Math.sin(a)*f,z=D.z-Math.sin(a)*u+Math.cos(a)*f;if(!G.solid(x,z,.95)){this.x=x;this.z=z;ok=1;break}}this.shown=!!ok;this.face();
    if(end){this.yaw=.5;this.pose='loaf';this.rate=20;this.purr=1;this.f.open=0;let t=0;while(true){t-=this.dt;if(t<0){t=1.9;G.h.nfx('note')}yield}}
    this.yaw=a+.35;this.pose='sit';this.rate=20;while(true){this.look='owner';this.f.pupil=.75;yield*this.wait(2.2);this.look=null;this.groom=1;yield*this.wait(2.6);this.groom=0;this.f.open=.35;yield*this.wait(1);this.f.open=.95}}
}
