// 姿勢のもと。書いていない数字は「立つ」と同じ。左右対称の足は f / h でまとめて書ける。
import {KEYS,KI} from './rig.js?v=2026-12-25g';
const stand={px:0,py:2.2,pz:-1.25,rp:0,ry:0,rr:0,hp:4,n1p:-6,n2p:-4,tp:6,tcp:-2,tkp:9,jaw:-3,
  f:{x:.33,y:.17,z:.93,d:0,e:3,t:80,ox:0,oy:0,oz:-1},h:{x:.36,y:.17,z:-1.42,d:14,e:4,t:80,ox:.12,oy:.1,oz:1}};
const P={stand,
 sit:{py:.72,pz:-.74,rp:-38,s1p:-14,s2p:-4,cp:4,sq:.38,n1p:22,n2p:14,hp:6,tp:42,ty:26,tcp:0,tcy:16,tky:30,tkp:2,
  f:{x:.21,y:.17,z:.56,d:4,e:4,t:82,ox:.1,oy:0,oz:-1},h:{x:.62,y:.13,z:.12,d:84,e:14,t:90,ox:.12,oy:.55,oz:1}},
 loaf:{sq:.34,py:.80,pz:-1.1,rp:-4,s1p:4,s2p:2,cp:-6,n1p:-14,n2p:0,hp:8,tp:30,ty:30,tcy:24,tky:30,tcp:0,tkp:0,scL:10,scR:10,
  f:{x:.17,y:.13,z:.30,d:-84,e:10,t:-88,ox:.35,oy:-.1,oz:-1},h:{x:.56,y:.13,z:-.42,d:86,e:6,t:90,ox:.22,oy:.45,oz:1}},
 lie:{sq:.26,py:.80,pz:-1.1,rp:-6,s1p:0,s2p:0,cp:-4,n1p:-24,n2p:-8,hp:4,tp:30,ty:26,tcy:12,tky:18,tcp:0,tkp:0,
  f:{x:.26,y:.12,z:1.25,d:86,e:-2,t:90,ox:.4,oy:.2,oz:-1},h:{x:.56,y:.13,z:-.42,d:86,e:6,t:90,ox:.22,oy:.45,oz:1}},
 side:{sq:.12,px:0,py:.60,pz:-1.0,rp:0,ry:0,rr:-76,s1r:-2,s2r:6,cr:14,cp:2,n1p:10,n1y:0,n2p:6,hp:4,hy:-52,hr:-24,tp:10,ty:0,tcp:0,tcy:8,tky:14,tkp:2,
  fR:{x:-1.55,y:.52,z:.95,d:90,e:-72,t:96,ox:.4,oy:.2,oz:-1},fL:{x:-1.55,y:.16,z:1.25,d:90,e:-62,t:92,ox:.5,oy:0,oz:-1},
  hR:{x:-1.60,y:.42,z:-.62,d:90,e:-62,t:92,ox:.2,oy:.2,oz:1},hL:{x:-1.70,y:.16,z:-1.05,d:90,e:-74,t:92,ox:.1,oy:0,oz:1}},
 belly:{sq:.12,px:0,py:.62,pz:-1.0,rp:0,ry:0,rr:-160,s1p:4,s2p:4,cp:6,cr:14,n1p:10,n2p:10,hp:-20,hy:-40,hr:-108,tp:-10,ty:0,tcp:0,tcy:-10,tky:-12,tkp:4,
  fL:{x:-.46,y:1.50,z:.92,d:75,e:-14,t:30,ox:0,oy:.3,oz:-1},fR:{x:.36,y:1.62,z:.92,d:80,e:6,t:20,ox:0,oy:.3,oz:-1},
  hL:{x:-.72,y:1.50,z:-.80,d:115,e:-24,t:100,ox:-.35,oy:.8,oz:.8},hR:{x:.52,y:1.70,z:-.85,d:120,e:14,t:100,ox:.3,oy:.8,oz:.8}},
 curl:{sq:.22,px:.25,py:.62,pz:-.75,rp:0,ry:-38,rr:52,s1p:16,s1y:14,s1r:-4,s2p:18,s2y:18,s2r:-6,cp:14,cy:14,cr:-8,n1p:24,n1y:10,n2p:18,n2y:10,hp:22,hy:108,hr:20,tp:20,ty:-6,tcp:-4,tcy:-22,tky:-26,tkp:0,
  fL:{x:.95,y:.30,z:.05,d:80,e:110,t:90,ox:-.4,oy:.2,oz:.6},fR:{x:.8,y:.14,z:.25,d:80,e:110,t:90,ox:-.5,oy:0,oz:.6},
  hL:{x:.95,y:.34,z:-.45,d:88,e:60,t:90,ox:.6,oy:.4,oz:.6},hR:{x:1.0,y:.13,z:-.6,d:88,e:60,t:90,ox:.6,oy:.1,oz:.6}},
 bow:{py:2.25,pz:-1.5,rp:26,s1p:8,s2p:-6,cp:-12,n1p:-34,n2p:-16,hp:-6,tp:62,tcp:4,tkp:6,scL:-20,scR:-20,
  f:{x:.30,y:.13,z:1.55,d:84,e:0,t:90,ox:.35,oy:.4,oz:-1},h:{x:.38,y:.17,z:-1.6,d:14,e:4,t:80,ox:.12,oy:.1,oz:1}},
 crouch:{py:1.35,pz:-1.25,rp:2,s1p:-4,s2p:4,cp:6,n1p:-12,n2p:-6,hp:4,tp:20,tcp:-2,tkp:-8,
  f:{x:.33,y:.16,z:.95,d:18,e:3,t:84,ox:.25,oy:.1,oz:-1},h:{x:.46,y:.15,z:-1.0,d:52,e:8,t:88,ox:.4,oy:.5,oz:1}}};
const flat=(o)=>{const a=new Float32Array(KEYS.length),put=(k,v)=>{if(!(k in KI))throw Error(k);a[KI[k]]=v};
  const go=o=>{for(const k in o){const v=o[k];if(typeof v==='object'){const legs=k.length===1?[k+'L',k+'R']:[k];for(const L of legs){const m=k.length===1&&L[1]==='R'?-1:1;for(const s in v)put(L+s,v[s]*(s==='x'||s==='e'||s==='ox'?m:1))}}else put(k,v)}};go(stand);if(o!==stand)go(o);return a};
export const POSES=Object.fromEntries(Object.entries(P).map(([k,v])=>[k,flat(v)]));
// 左右を入れかえた姿勢
export const mirror=p=>{const q=new Float32Array(p);const neg=/^(px|ry|rr|s.y|s.r|cy|cr|n.y|hy|hr|ty|tcy|tky)$/;for(const k of KEYS){if(neg.test(k))q[KI[k]]=-p[KI[k]];const m=k.match(/^([fh])([LR])(.+)$/);if(m){const o=p[KI[m[1]+(m[2]==='L'?'R':'L')+m[3]]];q[KI[k]]=/^(x|e|ox)$/.test(m[3])?-o:o}}
  [['eL','eR'],['scL','scR']].forEach(([a,b])=>{q[KI[a]]=p[KI[b]];q[KI[b]]=p[KI[a]]});return q};
