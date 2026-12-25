// 姿勢のもと。書いていない数字は「立つ」と同じ。左右対称の足は f / h でまとめて書ける。
import {KEYS,KI} from './rig.js?v=2026-12-25e';
const T={tp:78,tcp:36,tkp:40,ty:0,tcy:7,tky:9};   // まき尾
const stand={px:0,py:2.5,pz:-1.2,rp:0,ry:0,rr:0,hp:4,n1p:-4,n2p:-2,...T,jaw:-7,
  f:{x:.32,y:.18,z:.86,d:0,e:3,t:80,ox:0,oy:0,oz:-1},h:{x:.35,y:.18,z:-1.45,d:14,e:4,t:80,ox:.12,oy:.1,oz:1}};
const P={stand,
 sit:{py:.80,pz:-.86,rp:-46,s1p:-8,s2p:0,cp:4,sq:.12,n1p:24,n2p:16,hp:6,
  f:{x:.27,y:.18,z:1.26,d:0,e:5,t:82,ox:.1,oy:0,oz:-1},h:{x:.78,y:.15,z:.22,d:84,e:18,t:90,ox:.14,oy:.55,oz:1}},
 lie:{sq:.12,py:.82,pz:-1.2,rp:-6,s1p:0,s2p:0,cp:-6,n1p:-16,n2p:-6,hp:4,
  f:{x:.30,y:.14,z:1.42,d:86,e:-2,t:90,ox:.4,oy:.2,oz:-1},h:{x:.62,y:.15,z:-.34,d:86,e:8,t:90,ox:.24,oy:.45,oz:1}},
 hide:{sq:.12,py:.82,pz:-1.2,rp:0,s1p:2,s2p:4,cp:2,n1p:24,n2p:16,hp:24,
  f:{x:.21,y:1.24,z:2.44,d:104,e:-14,t:58,ox:.7,oy:-.5,oz:-.2},h:{x:.62,y:.15,z:-.34,d:86,e:8,t:90,ox:.24,oy:.45,oz:1}},
 belly:{sq:.12,px:0,py:.66,pz:-1.0,rp:0,ry:0,rr:-168,s1p:4,s2p:4,cp:6,cr:6,n1p:6,n2p:6,hp:-28,hy:-14,hr:-150,tp:30,tcp:18,tkp:22,
  fL:{x:-.40,y:1.95,z:.95,d:70,e:-10,t:10,ox:0,oy:.3,oz:-1},fR:{x:.38,y:2.0,z:.95,d:70,e:8,t:10,ox:0,oy:.3,oz:-1},
  hL:{x:-.66,y:1.62,z:-.95,d:115,e:-24,t:100,ox:-.35,oy:.8,oz:.8},hR:{x:.60,y:1.74,z:-.95,d:120,e:16,t:100,ox:.3,oy:.8,oz:.8}},
 bow:{py:2.52,pz:-1.45,rp:28,s1p:8,s2p:-6,cp:-12,n1p:-30,n2p:-14,hp:-6,
  f:{x:.32,y:.14,z:1.75,d:84,e:0,t:90,ox:.35,oy:.4,oz:-1},h:{x:.38,y:.18,z:-1.6,d:14,e:4,t:80,ox:.12,oy:.1,oz:1}},
 crouch:{py:1.62,pz:-1.2,rp:2,s1p:-2,s2p:4,cp:4,n1p:26,n2p:16,hp:6,tp:58,tcp:26,tkp:30,
  f:{x:.34,y:.17,z:.95,d:16,e:3,t:84,ox:.25,oy:.1,oz:-1},h:{x:.46,y:.16,z:-1.15,d:46,e:8,t:88,ox:.4,oy:.5,oz:1}},
 up:{py:2.30,pz:-.75,rp:-58,s1p:-4,s2p:0,cp:6,n1p:24,n2p:16,hp:10,
  f:{x:.32,y:4.28,z:1.66,d:84,e:0,t:88,ox:.1,oy:-1,oz:-.3},h:{x:.42,y:.18,z:-.98,d:10,e:5,t:80,ox:.12,oy:.1,oz:1}}};
P.paw={...P.sit,rr:3,hr:-5,f:null,fL:P.sit.f&&{...P.sit.f},fR:{x:-.46,y:3.45,z:2.95,d:96,e:-4,t:70,ox:-.25,oy:-1,oz:-.2}};delete P.paw.f;
P.tilt={...P.sit,hr:24,hy:-4,n2p:12};
P.eat={...P.stand,rp:6,s2p:8,cp:14,n1p:58,n2p:30,hp:46,f:{...stand.f,z:.98}};
// 体の大きさ（build/sculpt.py の KB と そろえる）
export const KB=[1.10,.73,.81];
const ks=k=>/^(px|[fh][LR]x)$/.test(k)?KB[0]:/^(py|[fh][LR]y)$/.test(k)?KB[1]:/^(pz|[fh][LR]z)$/.test(k)?KB[2]:1;
const flat=(o)=>{const a=new Float32Array(KEYS.length),put=(k,v)=>{if(!(k in KI))throw Error(k);a[KI[k]]=v*ks(k)};
  const go=o=>{for(const k in o){const v=o[k];if(typeof v==='object'){const legs=k.length===1?[k+'L',k+'R']:[k];for(const L of legs){const m=k.length===1&&L[1]==='R'?-1:1;for(const s in v)put(L+s,v[s]*(s==='x'||s==='e'||s==='ox'?m:1))}}else put(k,v)}};go(stand);if(o!==stand)go(o);return a};
export const POSES=Object.fromEntries(Object.entries(P).map(([k,v])=>[k,flat(v)]));
// 左右を入れかえた姿勢
export const mirror=p=>{const q=new Float32Array(p);const neg=/^(px|ry|rr|s.y|s.r|cy|cr|n.y|hy|hr|ty|tcy|tky)$/;for(const k of KEYS){if(neg.test(k))q[KI[k]]=-p[KI[k]];const m=k.match(/^([fh])([LR])(.+)$/);if(m){const o=p[KI[m[1]+(m[2]==='L'?'R':'L')+m[3]]];q[KI[k]]=/^(x|e|ox)$/.test(m[3])?-o:o}}
  [['eL','eR'],['scL','scR']].forEach(([a,b])=>{q[KI[a]]=p[KI[b]];q[KI[b]]=p[KI[a]]});return q};
