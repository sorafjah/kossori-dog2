// 飼い主の体と顔。ポーズは数字のならびで持ち、なめらかに まぜる
import * as T from 'three';
const D=Math.PI/180,V=(x,y,z)=>new T.Vector3(x,y,z),cl=(x,a=0,b=1)=>x<a?a:x>b?b:x;
export async function loadOwner(v){const[j,b]=await Promise.all([fetch('model/owner.json?v='+v).then(r=>r.json()),fetch('model/owner.bin?v='+v).then(r=>r.arrayBuffer())]);
  const TY={uint16:Uint16Array,int8:Int8Array,uint8:Uint8Array},a=k=>{const[o,n,t]=j.b[k];return new TY[t](b,o,n)},n=j.n,u=a('pos'),pos=new Float32Array(n*3);for(let i=0;i<n*3;i++)pos[i]=j.lo[i%3]+(j.hi[i%3]-j.lo[i%3])*u[i]/65535;
  const c=a('col'),col=new Float32Array(n*3);for(let i=0;i<n*3;i++)col[i]=(c[i]/255)**2;return{j,pos,col,nor:a('nor'),ski:a('ski'),skw:a('skw'),idx:a('idx')}}
// hy=腰の高さ hz=前後 hp=腰の前かがみ s*=背中 n*=首と頭 / L,R=手の場所と ひじの向き(o)と手首(t=ねじり b=まげ) / f=足
const base={hy:5.35,hz:0,hp:0,hr:0,sp:0,sy:0,sr:0,np:0,ny:0,nr:0,Lx:1.35,Ly:5.5,Lz:.35,Lo:-1,Lq:.35,Lw:-.25,Lt:0,Lb:0,Rx:-1.35,Ry:5.5,Rz:.35,Ro:-1,Rq:-.35,Rw:-.25,Rt:0,Rb:0,lx:.50,ly:.42,lz:-.05,lp:0,rx:-.50,ry:.42,rz:-.05,rp:0};
const mk=o=>({...base,...o});
export const OP={stand:mk({}),
 cook:mk({sp:6,np:22,Rx:-.55,Ry:7.0,Rz:1.75,Rt:-50,Rb:10,Lx:1.25,Ly:6.45,Lz:1.45,Lt:40}),
 wash:mk({sp:10,np:26,Rx:-.45,Ry:6.6,Rz:1.75,Rt:-50,Lx:.45,Ly:6.6,Lz:1.75,Lt:50}),
 phone:mk({sr:2,np:4,nr:-10,Rx:-.95,Ry:9.35,Rz:.62,Ro:.1,Rq:-.45,Rw:-1.4,Rt:-10,Rb:0,Lx:.35,Ly:6.7,Lz:1.05,Lt:40}),
 huh:mk({sp:-2,np:4,Rx:-1.0,Ry:7.2,Rz:1.2,Rt:-50,Lx:1.0,Ly:7.0,Lz:1.1,Lt:50}),
 hips:mk({sp:8,np:24,Lx:1.28,Ly:6.05,Lz:.25,Lo:-.25,Lq:1,Lt:60,Lb:60,Rx:-1.28,Ry:6.05,Rz:.25,Ro:-.25,Rq:-1,Rt:-60,Rb:-60}),
 crouch:mk({hy:1.75,hz:-.55,hp:14,sp:12,np:4,Lx:.95,Ly:3.1,Lz:1.75,Lt:55,Rx:-.95,Ry:3.1,Rz:1.75,Rt:-55,lx:.62,lz:.35,rx:-.62,rz:-.55,ry:.75,rp:38}),
 hand:mk({hy:1.75,hz:-.2,hp:20,sp:24,np:0,Lx:.95,Ly:3.0,Lz:1.2,Lt:55,Rx:-.35,Ry:2.0,Rz:3.0,Rt:-165,lx:.62,lz:.35,rx:-.62,rz:-.55,ry:.75,rp:38}),
 pet:mk({hy:1.75,hz:-.5,hp:16,sp:18,np:8,Lx:.95,Ly:3.1,Lz:1.75,Lt:55,Rx:-.15,Ry:3.6,Rz:2.6,Rt:-10,Rb:0,lx:.62,lz:.35,rx:-.62,rz:-.55,ry:.75,rp:38})};
const KEYS=Object.keys(base);
const basis=(a,p)=>{const y=a.clone().normalize(),z=p.clone().addScaledVector(y,-p.dot(y)).normalize(),x=y.clone().cross(z);return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))};
export class Owner{
  constructor(D0){const{j}=D0;this.j=j;const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(D0.pos,3));g.setAttribute('normal',new T.BufferAttribute(D0.nor,3,true));g.setAttribute('color',new T.BufferAttribute(D0.col,3));g.setAttribute('skinIndex',new T.BufferAttribute(D0.ski,4));g.setAttribute('skinWeight',new T.BufferAttribute(D0.skw,4,true));g.setIndex(new T.BufferAttribute(D0.idx,1));
    this.mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.85,side:T.DoubleSide});this.bones=[];this.B={};for(const b of j.bones){const o=new T.Bone();o.name=b.n;const h=V(...b.h);if(b.p>=0){h.sub(V(...j.bones[b.p].h));this.bones[b.p].add(o)}o.position.copy(h);this.bones.push(o);this.B[b.n]=o}
    this.H=Object.fromEntries(j.bones.map(b=>[b.n,V(...b.h)]));this.root=new T.Group();const m=this.mesh=new T.SkinnedMesh(g,this.mat);m.add(this.bones[0]);m.bind(new T.Skeleton(this.bones));m.castShadow=m.receiveShadow=true;m.frustumCulled=false;this.root.add(m);
    this.face(D0);this.p={...base};this.from={...base};this.to='stand';this.mixT=1;this.mixD=.4;this.ex='';this.setFace('hum')}
  // 顔は 小さい絵に描いて、頭の前の面に はる
  face(D0){const p=this.j.parts[0],[o,n]=p.f,HD=this.j.HD,hb=this.H.head,P=[],U=[],N=[];for(let i=o;i<o+n;i+=3){const t=[0,1,2].map(k=>D0.idx[i+k]);if(t.some(v=>D0.nor[v*3+2]<18||D0.pos[v*3+1]<9.35))continue;for(const v of t){const q=[0,1,2].map(k=>D0.pos[v*3+k]+D0.nor[v*3+k]/127*.014);P.push(q[0]-hb.x,q[1]-hb.y,q[2]-hb.z);N.push(D0.nor[v*3]/127,D0.nor[v*3+1]/127,D0.nor[v*3+2]/127);U.push((q[0]-HD[0])/1.9+.5,(q[1]-HD[1]+.15)/1.9+.5)}}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));this.cv=document.createElement('canvas');this.cv.width=this.cv.height=512;this.tx=new T.CanvasTexture(this.cv);this.tx.colorSpace=T.SRGBColorSpace;this.tx.anisotropy=4;
    const m=new T.Mesh(g,new T.MeshStandardMaterial({map:this.tx,transparent:true,roughness:.7,depthWrite:false}));m.receiveShadow=true;m.renderOrder=1;this.B.head.add(m)}
  // e: hum=鼻歌 huh=ん？ look=見まわす jii=じーっ sigh=ためいき puh=わらいをこらえる want=さみしい melt=とろける oko=こら
  setFace(e,blink=0,m=0){const k=e+blink+m;if(k===this.ex)return;this.ex=k;const c=this.cv.getContext('2d');c.clearRect(0,0,512,512);c.lineCap='round';c.lineJoin='round';const X=[172,340],Y=268,ink='#38231b';
    const E={hum:{eye:'arc',brow:-6,bt:0,mo:'o'},huh:{eye:'open',s:1.16,ir:.8,brow:-20,bt:0,mo:'dot'},look:{eye:'open',s:1,ir:1,brow:-6,bt:0,mo:'flat'},jii:{eye:'half',brow:8,bt:.10,mo:'wave'},oko:{eye:'half',brow:12,bt:.28,mo:'he'},sigh:{eye:'down',brow:2,bt:-.22,mo:'he'},puh:{eye:'half',brow:-8,bt:-.12,mo:'puh',bl:1},want:{eye:'open',s:1,ir:1.05,brow:-8,bt:-.30,mo:'small',bl:.5},melt:{eye:'arc',brow:-14,bt:-.12,mo:'big',bl:1.2},kind:{eye:'open',s:1,ir:1.05,brow:-10,bt:-.06,mo:'smile',bl:.6}}[e]||{};
    X.forEach((x,i)=>{const s=i?1:-1;c.save();c.translate(x,Y);c.scale(1.14,1.14);
      if(E.bl){const q=c.createRadialGradient(s*26,62,4,s*26,62,52);q.addColorStop(0,`rgba(238,110,96,${.5*E.bl})`);q.addColorStop(1,'rgba(238,110,96,0)');c.fillStyle=q;c.fillRect(-80,0,160,140)}
      c.strokeStyle=ink;c.fillStyle=ink;const ey=blink&&E.eye!=='arc'?'shut':E.eye;
      if(ey==='arc'){c.lineWidth=9;c.beginPath();c.arc(0,14,29,Math.PI*1.13,Math.PI*1.87);c.stroke()}
      else if(ey==='shut'||ey==='down'){c.lineWidth=9;c.beginPath();c.arc(0,-14,30,Math.PI*.16,Math.PI*.84);c.stroke()}
      else{const h=36*(E.s||1),w=26*(E.s||1);c.save();if(ey==='half'){c.beginPath();c.rect(-60,-10,120,80);c.clip()}
        c.fillStyle='#fffaf4';c.beginPath();c.ellipse(0,0,w+5,h+3,0,0,7);c.fill();const gx=m*8;c.fillStyle='#4a2c1f';c.beginPath();c.ellipse(gx,2,w*.86*(E.ir||1),h*.90*(E.ir||1),0,0,7);c.fill();const q=c.createLinearGradient(0,-20,0,36);q.addColorStop(0,'rgba(20,10,8,.9)');q.addColorStop(1,'rgba(150,92,56,.75)');c.fillStyle=q;c.fill();c.fillStyle='#160c09';c.beginPath();c.ellipse(gx,2,w*.42,h*.46,0,0,7);c.fill();c.fillStyle='#fff';c.beginPath();c.arc(gx-9,-10,8,0,7);c.arc(gx+9,14,4,0,7);c.fill();c.restore();
        c.lineWidth=9;c.beginPath();if(ey==='half'){c.moveTo(-34,-9);c.quadraticCurveTo(0,-15,34,-9)}else c.ellipse(0,0,w+6,h+4,0,Math.PI*1.12,Math.PI*1.88);c.stroke();c.lineWidth=6;c.beginPath();c.moveTo(s*30,ey==='half'?-9:-20);c.lineTo(s*41,ey==='half'?-15:-29);c.stroke()}
      c.strokeStyle='#5b3d2e';c.lineWidth=10;c.save();c.translate(0,-62+(E.brow||0));c.rotate(s*-(E.bt||0));c.beginPath();c.moveTo(-26,4);c.quadraticCurveTo(0,-7,26,4);c.stroke();c.restore();c.restore()});
    c.save();c.translate(256,372);c.strokeStyle='#8e3f35';c.fillStyle='#8e3f35';c.lineWidth=8;c.beginPath();const o=E.mo;
    if(o==='o'){c.ellipse(0,0,9+m*3,10+m*7,0,0,7);c.fill()}else if(o==='dot'){c.ellipse(0,2,8,10,0,0,7);c.fill()}else if(o==='flat'){c.moveTo(-16,0);c.lineTo(16,0);c.stroke()}else if(o==='wave'){c.moveTo(-34,2);c.quadraticCurveTo(-17,-10,0,2);c.quadraticCurveTo(17,12,34,0);c.stroke()}else if(o==='he'){c.arc(0,20,27,Math.PI*1.2,Math.PI*1.8);c.stroke()}
    else if(o==='puh'){c.moveTo(-26,-2);c.quadraticCurveTo(-14,10,-3,0);c.quadraticCurveTo(8,-9,18,4);c.quadraticCurveTo(24,8,30,-4);c.stroke()}else if(o==='small'){c.arc(0,-6,11,.25,2.9);c.stroke()}else if(o==='smile'){c.arc(0,-22,32,.45,2.7);c.stroke()}
    else if(o==='big'){c.moveTo(-38,-14);c.quadraticCurveTo(0,-4,38,-14);c.quadraticCurveTo(32,34,0,34);c.quadraticCurveTo(-32,34,-38,-14);c.fill();c.save();c.clip();c.fillStyle='#e9867a';c.beginPath();c.ellipse(0,32,22,15,0,0,7);c.fill();c.restore()}
    c.restore();this.tx.needsUpdate=true}
  go(name,d=.45){if(this.to===name)return;this.from={...this.p};this.to=name;this.mixT=0;this.mixD=d}
  // add：ポーズに足す動き（かきまぜる、歩く など）
  pose(dt,add){this.mixT=Math.min(1,this.mixT+dt/this.mixD);const t=this.mixT,k=t*t*(3-2*t),A=this.from,Z=OP[this.to],p=this.p;for(const n of KEYS)p[n]=A[n]+(Z[n]-A[n])*k;const q=this.q=add?{...p}:p;if(add)for(const n in add)q[n]+=add[n];this.solve(q)}
  solve(p){const{B,H}=this,E=(n,x,y,z)=>B[n].rotation.set(x*D,y*D,z*D,'YXZ');B.hips.position.set(0,p.hy,p.hz);E('hips',p.hp,0,p.hr);E('spine',p.sp*.5,p.sy*.5,p.sr*.5);E('chest',p.sp*.5,p.sy*.5,p.sr*.5);E('neck',p.np*.35-p.sp*.3-p.hp*.4,p.ny*.35,p.nr*.4);E('head',p.np*.65-p.sp*.3-p.hp*.4,p.ny*.65,p.nr*.6);
    this.root.updateMatrixWorld(true);const inv=this.root.matrixWorld.clone().invert();
    for(const[k,s,c]of[['L',1,'l'],['R',-1,'r']]){const e=V(s*Math.sin(.5),-Math.cos(.5),0);this.limb('uarm'+k,'farm'+k,'hand'+k,V(p[k+'x'],p[k+'y'],p[k+'z']),V(p[k+'q'],p[k+'w'],p[k+'o']),e,V(0,0,-1),inv);
      B['hand'+k].quaternion.setFromAxisAngle(e,p[k+'t']*D*s*s).multiply(new T.Quaternion().setFromAxisAngle(V(0,0,1),p[k+'b']*D));
      this.limb('thigh'+k,'shin'+k,'foot'+k,V(p[c+'x'],p[c+'y'],p[c+'z']),V(s*.18,.1,1),V(0,-1,0),V(0,0,1),inv);
      const f=B['foot'+k],q=new T.Quaternion();f.parent.getWorldQuaternion(q);const r=new T.Quaternion();this.root.getWorldQuaternion(r);f.quaternion.copy(q.invert().multiply(r).multiply(new T.Quaternion().setFromAxisAngle(V(1,0,0),p[c+'p']*D)))}}
  limb(a,b,c,tg,pole,rd,rp,inv){const{B,H}=this,L1=H[a].distanceTo(H[b]),L2=H[b].distanceTo(H[c]),M=new T.Matrix4().multiplyMatrices(inv,B[a].parent.matrixWorld),o=H[a].clone().sub(H[B[a].parent.name]).applyMatrix4(M),v=tg.clone().sub(o);let l=v.length();const mx=(L1+L2)*.998;if(l>mx){v.multiplyScalar(mx/l);l=mx}const u=v.clone().normalize(),x=(L1*L1-L2*L2+l*l)/(2*l),h=Math.sqrt(Math.max(0,L1*L1-x*x)),n=pole.clone().addScaledVector(u,-pole.dot(u)).normalize(),el=u.clone().multiplyScalar(x).addScaledVector(n,h),pq=new T.Quaternion().setFromRotationMatrix(M);
    const r1=H[b].clone().sub(H[a]),r2=H[c].clone().sub(H[b]),q1=basis(el,n).multiply(basis(r1,rp).invert()),q2=basis(v.clone().sub(el),n).multiply(basis(r2,rp).invert());B[a].quaternion.copy(pq.invert().multiply(q1));B[b].quaternion.copy(q1.clone().invert().multiply(q2))}
  handW(k,off=[0,0,0]){return this.B['hand'+k].localToWorld(V(...off))}
}
