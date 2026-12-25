// ネコちんの体：犬と同じ しくみ（dogact.js）に、ネコらしい しっぽ・前足・毛づくろいを足す
import {KI,lerp} from './rig.js?v=2026-12-25g';
import {POSES} from './nekoposes.js?v=2026-12-25g';
import {DogAct} from './dogact.js?v=2026-12-25g';
const k=KI,S=Math.sin,put=(P,L,q,o)=>{for(const n in o)P[k[L+n]]=lerp(P[k[L+n]],o[n],q)};
export const SC=10/14; // ネコは 1=10cm、部屋は 1=14cm
export class NekoAct extends DogAct{
  constructor(cat){cat.eyeT={value:0};super(cat,POSES);this.jig=.25;this.happy=0;this.pk=0;this.gk=0;this.uk=0;this.pt={x:.2,y:.6,z:1.3}}
  extra(P,t,dt){const M=this.M;if(!M)return;const e=1-Math.exp(-dt*18),e2=1-Math.exp(-dt*7),dn=M.asleep;
    // しっぽ：ゆっくり くねらせる。ねらう時は 先だけ ぴくぴく
    const w=dn?0:1,f=M.wig?9:1.6;P[k.tcy]+=w*S(t*f)*(M.wig?3:7);P[k.tky]+=w*S(t*f-1.1)*(M.wig?16:13);this.uk+=((this.v>.25&&!M.wig?1:0)-this.uk)*e2;P[k.tp]+=this.uk*62;P[k.tkp]-=this.uk*7;
    if(M.wig){P[k.ry]+=S(t*21)*6*M.wig;P[k.px]+=S(t*21)*.07*M.wig;P[k.hp]+=6}
    // 前足を のばす
    this.pk+=((M.paw?1:0)-this.pk)*e;if(M.paw)for(const n in M.paw)this.pt[n]+=(M.paw[n]-this.pt[n])*e;if(this.pk>.01){put(P,'fL',this.pk,{x:this.pt.x,y:this.pt.y,z:this.pt.z,d:78,t:92,ox:.4,oy:-.3,oz:-1});P[k.rr]-=3*this.pk}
    // 毛づくろい：前足を なめて 顔を こする
    this.gk+=((M.groom?1:0)-this.gk)*e2;if(this.gk>.01){const u=(t*.55)%1,rub=u>.55,q=S(t*(rub?9:15)),r=.5+.5*q,m=n=>P[k['fL'+n]],a=rub?{x:.20+.12*r,y:2.38+.30*r,z:1.56-.16*r,d:140+12*r}:{x:.07,y:2.12+.05*q,z:1.54,d:120};if(!this.ga)this.ga={x:m('x'),y:m('y'),z:m('z'),d:m('d')};for(const n in a)this.ga[n]+=(a[n]-this.ga[n])*(1-Math.exp(-dt*14));put(P,'fL',Math.min(1,this.gk*1.02),{...this.ga,t:this.ga.d+14,ox:.12,oy:-1,oz:-.15});P[k.cr]-=4*this.gk;P[k.px]-=.06*this.gk;P[k.hp]+=this.gk*(rub?14:18+5*q);P[k.hr]+=this.gk*(rub?-14:-6);P[k.hy]+=this.gk*7}else this.ga=null
    if(M.nib){P[k.n1p]+=44;P[k.n2p]+=18;P[k.hp]+=26+6*S(t*17)}
    P[k.hr]+=M.roll;if(this.pose==='curl'||this.pose==='side')P[k.cp]+=1.2*S(t*1.6);this.dog.sh.uPurr.value+=((M.purr?1:0)-this.dog.sh.uPurr.value)*e2}
  // 世界の点 → 見る向き
  see(M,G,mug){const L=M.look;let p=null;if(L==='dog'){const h=G.h.act.head(0,.1,.3);p=h}else if(L==='tail')p=[G.D.x-Math.sin(G.D.yaw)*1.4,1.9,G.D.z-Math.cos(G.D.yaw)*1.4];else if(L==='mug')p=[mug.x,mug.y+.2,mug.z];else if(L==='owner')p=[G.O.x,10,G.O.z];else if(L==='floor')p=[mug.x,0,mug.z];this.look=p&&[p[0]/SC,p[1]/SC,p[2]/SC]}
  drive(M,G,mug,dt){this.M=M;this.pose=M.pose;this.rate=M.rate;this.v=M.v/SC;this.run=M.run;this.air=M.air;const g=M.f;this.f={open:M.groom?.06:g.open,pupil:g.pupil,squint:g.squint,ef:g.ef,jaw:g.jaw-3,tongue:M.groom&&(this.t*.55)%1<.55?.9:g.tongue,noBlink:M.asleep};this.see(M,G,mug);this.lookMax=80;this.headShare=.86;this.lookRate=6;
    const q=this.dog.rig.group;q.x=M.x/SC;q.y=M.y/SC;q.z=M.z/SC;q.a=M.yaw;this.dog.sh.uFloor.value.x=M.y/SC*(M.air?0:1);this.dog.root.visible=M.shown;this.tick(dt);const u=this.dog;u.base.material.uniforms.uGY.value=u.shell.material.uniforms.uGY.value=q.y}
  pt3(x,y,z){const p=super.head(x,y,z);return[p[0]*SC,p[1]*SC,p[2]*SC]}
}
