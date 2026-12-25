// 柴犬の動き：姿勢をなめらかにまぜ、歩き・しっぽ・顔を足す。何をするかは game.js が決める
import {KI,clamp,lerp,smooth,sub,qrot,qconj,qmul} from './rig.js?v=2026-12-25g';
import {POSES} from './poses.js?v=2026-12-25g';
const k=KI,S=Math.sin,C=Math.cos,PI2=Math.PI*2,LEG=['hL','fL','hR','fR'];
const face0={open:.9,sad:0,happy:0,shine:0,brow:0,pupil:.5,squint:0,tongue:0,chL:0,chR:0,mess:0,lick:0,lickS:0,wink:0,cross:0,browD:0,jaw:-3,ef:0,eL:0,eR:0,angry:0};
export class DogAct{
  constructor(dog,PS=POSES){this.dog=dog;this.PS=PS;this.jig=1;this.B=new Float32Array(PS.sit);this.P=new Float32Array(this.B);this.T=new Float32Array(this.B);this.pose='sit';this.eatT=0;this.F={...face0};this.f={};this.gw=0;this.run=0;this.cyc=0;this.v=0;this.happy=.3;this.wag=0;this.t=0;this.blinkT=2;this.bl=0;this.hy=0;this.hpAdd=0;this.gx=0;this.gy=0;this.look=null;this.biteT=9;this.chew=0;this.lickN=0;this.air=0;this.rate=9;this.mw={};this.sniff=0;this.shake=0;this.wob=0;this.steps=[];this.tilt=0;this.nod=0;this.stiff=0;this.jx=0;this.jv=0;this.a0=0;this.p0='sit'}
  bite(){this.biteT=0;this.jv+=.8;this.chew=.75}
  // しっぽが どれだけ右左に ふれたか（物に当たる判定に使う）
  tick(dt){const{B,P}=this,t=this.t+=dt;let T=this.PS[this.pose];if(this.pose==='eat'&&this.eatT<1){for(let i=0;i<B.length;i++)this.T[i]=lerp(this.PS.stand[i],T[i],this.eatT);T=this.T}
    const a=1-Math.exp(-dt*this.rate);for(let i=0;i<B.length;i++){B[i]+=(T[i]-B[i])*a;P[i]=B[i]}
    // ---- 歩く・走る
    const mv=this.v>.25,gw=this.gw+=((mv?1:0)-this.gw)*(1-Math.exp(-dt*12)),r=this.run,duty=lerp(.66,.36,r),SL=lerp(1.12,1.75,r),fr=Math.max(this.v,.3)*duty/SL;const c0=this.cyc;if(mv)this.cyc+=dt*fr;this.steps.length=0;
    if(gw>.01){const of=r>.5?[0,.5,.12,.62]:[0,.25,.5,.75],h=lerp(.34,.5,r);LEG.forEach((L,i)=>{const p=(this.cyc+of[i])%1,p0=(c0+of[i])%1;if(mv&&p<p0)this.steps.push(L);let z,y=0,d=0,tt=0;const s=(p-duty)/(1-duty);if(p<duty)z=SL*(.5-p/duty);else{const e=smooth(s);z=SL*(e-.5);y=h*S(Math.PI*Math.pow(s,.8));d=-46*S(Math.PI*s)*(1-s*.5)+(L[0]==='f'?-18*S(Math.PI*s):0);tt=-40*S(Math.PI*s)}
        if(p<duty&&p/duty>.75)d+=(p/duty-.75)*70;const q=(n,v)=>P[k[L+n]]+=v*gw;q('z',z*.92-(L[0]==='f'?-.02:.05));q('y',y);q('d',d);q('t',tt)});
      const w=this.cyc*PI2;P[k.py]+=gw*(r*(.10+.16*S(w+1.2))+(1-r)*.035*S(w*2));P[k.rp]+=gw*r*7*S(w+2.4);P[k.s1p]+=gw*r*9*S(w);P[k.s2p]+=gw*r*7*S(w);P[k.cp]-=gw*r*12*S(w);P[k.hp]+=gw*(r*3*S(w+.6)-r*4);P[k.pz]+=gw*r*.05*C(w);
      P[k.rr]+=gw*(7.5-3*r)*S(w);P[k.ry]+=gw*(1-r)*8*S(w+.6);P[k.s1y]-=gw*(1-r)*8*S(w+.6);P[k.px]+=gw*(1-r)*.09*S(w);P[k.scL]+=gw*(1-r)*15*S(w+1.57);P[k.scR]-=gw*(1-r)*15*S(w+1.57)}
    // 空中：足を ちぢめる
    if(this.air){for(const L of LEG){P[k[L+'y']]+=.42*this.air;P[k[L+'z']]+=(L[0]==='f'?.25:-.2)*this.air;P[k[L+'d']]+=(L[0]==='f'?-30:-20)*this.air}}
    // ---- しっぽと おしり
    const H=this.happy,w1=lerp(7,21,clamp(H));this.wag+=dt*w1;const A=clamp(H)*44*(1-this.stiff),s=S(this.wag),low=clamp(this.F.ef/50);this.tail=s*A/44;P[k.ty]+=A*s;P[k.tcy]+=A*.10*S(this.wag-.7);P[k.tky]+=A*.14*S(this.wag-1.3);P[k.tcp]-=low*9;P[k.tkp]-=low*9;P[k.tp]-=low*20;
    const hip=clamp((H-.45)*2);P[k.ry]+=hip*7*s;P[k.rr]+=hip*4*s;P[k.s1y]-=hip*8*s;P[k.s2y]-=hip*3*s;P[k.px]+=hip*.06*s;
    // ---- 息
    const br=S(t*(2.2+this.run*7));// おにくの ぽよん：ばねで ゆれる
    if(this.a0>.15&&!this.air)this.jv-=2.6;this.a0=this.air;if(this.p0!==this.pose){this.p0=this.pose;this.jv+=this.pose==='belly'?2.4:1}this.jv-=this.steps.length*(this.run>.5?.75:.32);
    this.jv+=(-190*this.jx-6.5*this.jv)*dt;this.jx=clamp(this.jx+this.jv*dt,-.12,.17);this.dog.sh.uBreath.value=.022*br+this.jx*this.jig;P[k.cp]-=.8*br;
    // ---- かみつく・もぐもぐ
    this.biteT+=dt;const f={...face0,...this.f};if(this.biteT<.34){const u=this.biteT/.34,o=S(Math.PI*Math.min(1,u*1.25));P[k.n1p]+=(-7+20*u)*o;P[k.hp]+=(-10+22*u)*o*.8;P[k.pz]+=.10*o;f.jaw=26*o;f.tongue=0}
    if(this.chew>0){this.chew-=dt;const q=t*19;f.jaw=Math.max(f.jaw,3+5*S(q));f.chL=1+.5*S(q*.5);f.chR=1-.5*S(q*.5);P[k.hr]+=2.2*S(q*.5);P[k.eL]+=5*S(q);P[k.eR]+=5*S(q)}
    if(this.lickN>0){this.lickN-=dt;const q=t*9.5,u=.5+.5*S(q);f.lick=smooth(u*1.4);f.tongue=.55+.6*u;f.lickS=S(q*.5+.6);f.jaw=9;P[k.hp]-=3*u}
    // ---- 顔を なめらかに
    const F=this.F,ka=1-Math.exp(-dt*14),kf=1-Math.exp(-dt*30);for(const n in f)F[n]+=(f[n]-F[n])*(n==='jaw'||n[0]==='l'||n==='tongue'||n[0]==='c'?kf:ka);
    this.blinkT-=dt;if(this.blinkT<0){this.blinkT=1.6+Math.random()*3.4;this.bl=.16}this.bl-=dt;const bl=this.bl>0&&!this.f.noBlink?1-S(Math.PI*clamp(this.bl/.16)):1;
    // ---- 見る
    let ty=0,tp=0;if(this.look){const rg=this.dog.rig,G=rg.Gq||[0,0,0,1],h=rg.P[rg.i.head],hw=rg.Go?rg.world(h):h,q=qrot(qconj(G),sub(this.look,hw));ty=Math.atan2(q[0],q[2])*57.3;tp=Math.atan2(-q[1],Math.hypot(q[0],q[2]))*57.3}
    const mx=this.lookMax??70,yaw=clamp(ty,-mx,mx),pit=clamp(tp-P[k.hp],-38,34);const kl=1-Math.exp(-dt*(this.lookRate||7)),hs=this.headShare??.8;this.hy+=((this.look?yaw*hs:0)-this.hy)*kl;this.hpAdd+=((this.look?pit*hs:0)-this.hpAdd)*kl;
    const rx=this.look?clamp((ty-this.hy)/57.3,-.62,.62):0,ry=this.look?clamp(-(tp-P[k.hp]-this.hpAdd)/57.3,-.4,.4):0;const kg=1-Math.exp(-dt*22);this.gx+=((this.gazeX??rx)-this.gx)*kg;this.gy+=((this.gazeY??ry)-this.gy)*kg;
    const m=P[k.rr]<-90?-1:1;P[k.hy]+=this.hy*m;P[k.hp]+=this.hpAdd+this.nod;P[k.hr]+=this.tilt;P[k.n1y]+=this.hy*.22;P[k.n2y]+=this.hy*.18;
    if(this.sniff>0){P[k.hp]+=2.2*S(t*24)*this.sniff;P[k.n1p]+=1.5*S(t*24)*this.sniff}if(this.shake>0){P[k.px]+=.02*S(t*62)*this.shake;P[k.hr]+=1.2*S(t*57)*this.shake}
    P[k.jaw]+=F.jaw+3;P[k.ef]+=F.ef;P[k.eL]+=F.eL;P[k.eR]+=F.eR;
    if(this.extra)this.extra(P,t,dt);
    // ---- 姿勢ごとの ふくらみ
    const N=this.dog.morN;for(let i=0;i<N.length;i++){const on=(N[i]===this.pose||(N[i]==='sit'&&(this.pose==='paw'||this.pose==='tilt'))||(N[i]==='lie'&&this.pose==='hide'))?(this.pose==='eat'?this.eatT:1):0;this.dog.mw[i]+=(on-this.dog.mw[i])*a}
    this.dog.setFace({...F,open:F.open*bl,gx:this.gx,gy:this.gy});this.dog.eyeT.value=t;this.dog.sh.uTime.value=t;this.dog.apply(P);this.dog.relax(dt)}
  // 口・頭の場所（世界）
  head(x=0,y=0,z=0){const r=this.dog.rig,H=r.HC;return r.world(r.at('head',[H[0]+x,H[1]+y,H[2]+z]))}
}
