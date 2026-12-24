// 骨組みの計算。画面とは関係なく動くので node だけでも試せる。
// 1単位 = 10cm。ネコの座標は y=0 が床、+z が前、+x がネコの左。
// 各骨は「もとの形からの回転 Q」と「骨の根もとの位置 p」だけで持つ。
export const D=Math.PI/180;
const {sin,cos,sqrt,abs,min,max,atan2,hypot}=Math;
export const v3=(x=0,y=0,z=0)=>[x,y,z],add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=a=>hypot(a[0],a[1],a[2]),norm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l,a[2]/l]},mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
export const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
export const qmul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
export const qrot=(q,v)=>{const t=cross(q,v),u=[2*t[0],2*t[1],2*t[2]],c=cross(q,u);return[v[0]+q[3]*u[0]+c[0],v[1]+q[3]*u[1]+c[1],v[2]+q[3]*u[2]+c[2]]},qconj=q=>[-q[0],-q[1],-q[2],q[3]];
export const qax=(x,y,z,a)=>{const s=sin(a/2);return[x*s,y*s,z*s,cos(a/2)]};
// 向き：yaw（左が＋）→ pitch（下向きが＋）→ roll
export const qe=(p,y,r)=>qmul(qmul(qax(0,1,0,y*D),qax(1,0,0,p*D)),qax(0,0,1,r*D));
export const slerp=(a,b,t)=>{let d=a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3],s=1;if(d<0){d=-d;s=-1}let u=1-t,v=t;if(d<.9995){const o=Math.acos(d),k=1/sin(o);u=sin(u*o)*k;v=sin(v*o)*k}const q=[a[0]*u+b[0]*v*s,a[1]*u+b[1]*v*s,a[2]*u+b[2]*v*s,a[3]*u+b[3]*v*s],l=hypot(...q);return q.map(x=>x/l)};
const qbasis=(a,n)=>{ // a=骨の向き, n=曲がる面の法線 → 回転
  a=norm(a);n=norm(sub(n,mul(a,dot(a,n))));const c=cross(n,a),m=[n[0],a[0],c[0],n[1],a[1],c[1],n[2],a[2],c[2]];
  const t=m[0]+m[4]+m[8];let q;if(t>0){const s=sqrt(t+1)*2;q=[(m[7]-m[5])/s,(m[2]-m[6])/s,(m[3]-m[1])/s,s/4]}else if(m[0]>m[4]&&m[0]>m[8]){const s=sqrt(1+m[0]-m[4]-m[8])*2;q=[s/4,(m[1]+m[3])/s,(m[2]+m[6])/s,(m[7]-m[5])/s]}else if(m[4]>m[8]){const s=sqrt(1+m[4]-m[0]-m[8])*2;q=[(m[1]+m[3])/s,s/4,(m[5]+m[7])/s,(m[2]-m[6])/s]}else{const s=sqrt(1+m[8]-m[0]-m[4])*2;q=[(m[2]+m[6])/s,(m[5]+m[7])/s,s/4,(m[3]-m[1])/s]}return q};

// 姿勢の数字のならび（なめらかに まぜられるよう 1列にする）
export const KEYS=['px','py','pz','rp','ry','rr','s1p','s1y','s1r','s2p','s2y','s2r','cp','cy','cr','n1p','n1y','n2p','n2y','hp','hy','hr',
  'tp','ty','tcp','tcy','tkp','tky','scL','scR',
  ...['fL','fR','hL','hR'].flatMap(k=>['x','y','z','d','e','t','ox','oy','oz'].map(s=>k+s)),'sq','jaw','eL','eR','ef'];
export const KI=Object.fromEntries(KEYS.map((k,i)=>[k,i]));
// 足：x,y,z=足のうら(指のつけ根)の位置、d=足の骨の向き(0=下 90=前 180=上 -90=後ろ)、e=足の左右の向き、t=指の向き、o=ひざ・ひじの向き

export class Rig{
  constructor(data){this.b=data.bones;this.n=this.b.length;this.i=Object.fromEntries(this.b.map((b,i)=>[b.n,i]));this.Q=this.b.map(()=>[0,0,0,1]);this.P=this.b.map(b=>[...b.h]);this.HC=data.HC;this.JO=data.JO;
    this.L=this.b.map(b=>len(sub(b.t,b.h)));this.rq={};
    for(const s of['L','R']){this.restLimb('uarm'+s,'farm'+s);this.restLimb('thigh'+s,'shank'+s);
      for(const f of['paw','toe','meta','htoe'])this.rq[f+s]=qbasis(sub(this.B(f+s).t,this.B(f+s).h),[1,0,0])}
    this.dq=new Float32Array(this.n*8);this.tailK=0;this.tailQ=[];this.group={x:0,y:0,z:0,a:0,p:0,r:0}}
  B(n){return this.b[this.i[n]]}
  restLimb(a,b){const A=this.B(a),C=this.B(b),n=cross(sub(C.h,A.h),sub(C.t,C.h)),m=mul(norm(n),n[0]<0?-1:1);this.rq[a]=qbasis(sub(A.t,A.h),m);this.rq[b]=qbasis(sub(C.t,C.h),m)}
  fk(name,q,k=1){const i=this.i[name],b=this.b[i],j=b.p;this.P[i]=add(this.P[j],qrot(this.Q[j],mul(sub(b.h,this.b[j].h),k)));this.Q[i]=q||this.Q[j]}
  end(name){const i=this.i[name],b=this.b[i];return add(this.P[i],qrot(this.Q[i],sub(b.t,b.h)))}
  at(name,rest){const i=this.i[name];return add(this.P[i],qrot(this.Q[i],sub(rest,this.b[i].h)))}
  solve(p){const k=KI,g=n=>p[k[n]],{Q,P,i}=this,loc=(n,par,a,b,c,s)=>this.fk(n,qmul(Q[i[par]],qe(a,b,c)),s),sq=1-g('sq');
    Q[0]=qe(g('rp'),g('ry'),g('rr'));P[0]=[g('px'),g('py'),g('pz')];
    loc('sp1','pelvis',g('s1p'),g('s1y'),g('s1r'));loc('sp2','sp1',g('s2p'),g('s2y'),g('s2r'),sq);loc('chest','sp2',g('cp'),g('cy'),g('cr'),sq);
    const qh=qe(g('hp'),g('hy'),g('hr'));let q1=qmul(Q[i.chest],qe(g('n1p'),g('n1y'),0));q1=slerp(q1,qh,.12);this.fk('neck1',q1,1-g('sq')*.6);const nq=1-g('sq')*1.1;let q2=qmul(q1,qe(g('n2p'),g('n2y'),0));q2=slerp(q2,qh,.4);this.fk('neck2',q2,nq);this.fk('head',qh,nq);
    this.fk('jaw',qmul(qh,qax(1,0,0,-this.JO+g('jaw')*D)));
    for(const s of['L','R']){const m=s==='L'?1:-1,e=g('e'+s),f=g('ef');this.fk('ear'+s,qmul(qh,qmul(qax(0,1,0,m*e*D),qmul(qax(0,0,1,-m*f*.8*D),qax(1,0,0,-f*.55*D)))))}
    // しっぽ：床にめりこまないように ひとつずつ向きを決める
    let tq=qmul(Q[0],qe(g('tp'),g('ty'),0));for(let n=0;n<8;n++){const u=n/7,nm='tail'+n;if(n){const w=u<.5?1:0,t=smooth(u);tq=qmul(tq,qe(lerp(g('tcp'),g('tkp'),t),lerp(g('tcy'),g('tky'),t),0))}
      this.fk(nm,tq);const b=this.b[i[nm]],r=.15-.045*u,d=qrot(tq,sub(b.t,b.h)),y=P[i[nm]][1]+d[1];if(y<r){const L=this.L[i[nm]],ny=clamp(r-P[i[nm]][1],-L*.95,L*.95),h=hypot(d[0],d[2])||1,kk=sqrt(max(0,L*L-ny*ny))/h,nd=[d[0]*kk,ny,d[2]*kk],ax=cross(d,nd),sn=len(ax)/(L*L);if(sn>1e-5){const an=atan2(sn,dot(d,nd)/(L*L)),u=norm(ax);tq=qmul(qax(u[0],u[1],u[2],an),tq);Q[i[nm]]=tq}}
      if(this.tailK){const o=this.tailQ[n];if(o){Q[i[nm]]=slerp(o,tq,this.tailK)}this.tailQ[n]=Q[i[nm]]}}
    for(const s of['L','R']){const c=i.chest,sc=i['scap'+s];
      // 肩は 足のほうへ 少しすべる
      this.fk('scap'+s,qmul(Q[c],qax(1,0,0,g('sc'+s)*D)));this.limb('uarm'+s,'farm'+s,'paw'+s,'toe'+s,'f'+s,p);this.limb('thigh'+s,'shank'+s,'meta'+s,'htoe'+s,'h'+s,p)}
    return this}
  limb(a,b,c,d,key,p){const k=KI,g=n=>p[k[key+n]],{Q,P,i}=this,A=i[a],BB=i[b],C=i[c],T=i[d];
    this.fk(a);const L1=this.L[A],L2=this.L[BB],fL=this.L[C],e=g('e')*D,dd=g('d')*D;
    const ball=[g('x'),g('y'),g('z')],yd=[sin(e),0,cos(e)],pd=[yd[0]*sin(dd),-cos(dd),yd[2]*sin(dd)];
    let w=sub(ball,mul(pd,fL)),v=sub(w,P[A]),l=len(v);const mx=(L1+L2)*.995,mn=abs(L1-L2)*1.02+.02;
    if(l>mx||l<mn){const nl=clamp(l,mn,mx);v=mul(v,nl/(l||1));w=add(P[A],v);l=nl}
    const u=norm(v),x=(L1*L1-L2*L2+l*l)/(2*l),h=sqrt(max(0,L1*L1-x*x));let o=[g('ox'),g('oy'),g('oz')];o=norm(sub(o,mul(u,dot(o,u))));
    const el=add(P[A],add(mul(u,x),mul(o,h)));let n=norm(cross(sub(el,P[A]),sub(w,el)));if(h<.02)n=norm(cross(o,u));if(key[0]==='f')n=norm(cross(o,u)); 
    // もとの形と同じ向きの法線にそろえる
    const sg=key[0]==='f'?1:-1;n=norm(cross(u,o));n=mul(n,sg);
    Q[A]=qmul(qbasis(sub(el,P[A]),n),qconj(this.rq[a]));P[BB]=el;Q[BB]=qmul(qbasis(sub(w,el),n),qconj(this.rq[b]));
    const side=[cos(e),0,-sin(e)],sr=norm(mix(side,n,.25));P[C]=w;Q[C]=qmul(qbasis(pd,sr),qconj(this.rq[c]));
    const t=g('t')*D,td=[yd[0]*sin(t),-cos(t),yd[2]*sin(t)];P[T]=add(w,mul(pd,fL));Q[T]=qmul(qbasis(td,sr),qconj(this.rq[d]))}
  // ネコ全体の置き場所をかけて、二重四元数にする
  pack(){const{x,y,z,a,p,r}=this.group,G=qe(p*180/Math.PI,a*180/Math.PI,r*180/Math.PI),o=[x,y,z];this.Gq=G;this.Go=o;const f=this.dq;
    for(let i=0;i<this.n;i++){const q=qmul(G,this.Q[i]),pw=add(o,qrot(G,this.P[i])),t=sub(pw,qrot(q,this.b[i].h));f.set(q,i*8);f[i*8+4]=.5*(t[0]*q[3]+t[1]*q[2]-t[2]*q[1]);f[i*8+5]=.5*(-t[0]*q[2]+t[1]*q[3]+t[2]*q[0]);f[i*8+6]=.5*(t[0]*q[1]-t[1]*q[0]+t[2]*q[3]);f[i*8+7]=-.5*(t[0]*q[0]+t[1]*q[1]+t[2]*q[2])}return f}
  world(v){return add(this.Go,qrot(this.Gq,v))}
  local(v){return qrot(qconj(this.Gq),sub(v,this.Go))}
}
// 二重四元数で 1点を動かす（指で さわった所をさがすのに使う）
export function skin(f,ix,w,k,x,y,z,out){let a=0,b=0,c=0,d=0,e=0,g=0,h=0,m=0;const o=ix[k*4]*8,q0=f[o],q1=f[o+1],q2=f[o+2],q3=f[o+3];
  for(let j=0;j<4;j++){let s=w[k*4+j];if(!s)continue;const i=ix[k*4+j]*8;if(f[i]*q0+f[i+1]*q1+f[i+2]*q2+f[i+3]*q3<0)s=-s;a+=f[i]*s;b+=f[i+1]*s;c+=f[i+2]*s;d+=f[i+3]*s;e+=f[i+4]*s;g+=f[i+5]*s;h+=f[i+6]*s;m+=f[i+7]*s}
  const l=1/hypot(a,b,c,d);a*=l;b*=l;c*=l;d*=l;e*=l;g*=l;h*=l;m*=l;
  let u=b*z-c*y+d*x,v=c*x-a*z+d*y,t=a*y-b*x+d*z;out[0]=x+2*(b*t-c*v)+2*(e*d-m*a+b*h-c*g);out[1]=y+2*(c*u-a*t)+2*(g*d-m*b+c*e-a*h);out[2]=z+2*(a*v-b*u)+2*(h*d-m*c+a*g-b*e);return out}
