// ネコの見た目：毛の層、目、まぶた、鼻、ひげ、舌。形の動きは rig.js の数字だけで決まる
import * as T from 'three';
import {coat,COATS} from './nekocoat.js?v=2026-12-25g';
import {furTexture} from './fur3d.js?v=2026-12-25g';
import {Rig,skin,clamp,qrot,qconj,qmul,sub,add,mul,norm,len} from './rig.js?v=2026-12-25g';
import {CFG} from './cfg.js?v=2026-12-25g';

let F3=null;
const SKIN=n=>/*glsl*/`
uniform vec4 uDQ[${n*2}];
void dqBlend(uvec4 ix,vec4 w,out vec4 r,out vec4 d){vec4 r0=uDQ[ix.x*2u];r=r0*w.x;d=uDQ[ix.x*2u+1u]*w.x;
 float s=dot(uDQ[ix.y*2u],r0)<0.?-w.y:w.y;r+=uDQ[ix.y*2u]*s;d+=uDQ[ix.y*2u+1u]*s;
 s=dot(uDQ[ix.z*2u],r0)<0.?-w.z:w.z;r+=uDQ[ix.z*2u]*s;d+=uDQ[ix.z*2u+1u]*s;
 s=dot(uDQ[ix.w*2u],r0)<0.?-w.w:w.w;r+=uDQ[ix.w*2u]*s;d+=uDQ[ix.w*2u+1u]*s;
 float l=1./length(r);r*=l;d*=l;}
vec3 dqRot(vec4 r,vec3 v){return v+2.*cross(r.xyz,cross(r.xyz,v)+r.w*v);}
vec3 dqPos(vec4 r,vec4 d,vec3 v){return dqRot(r,v)+2.*(r.w*d.xyz-d.w*r.xyz+cross(r.xyz,d.xyz));}
`;
const VPARS=n=>SKIN(n)+/*glsl*/`
in vec4 skI;in vec4 skW;in vec4 aFur;in vec4 aFlow;in vec4 aComb;
uniform float uBreath,uN,uTime,uPurr,uFur;uniform sampler2D uMor;uniform float uMW[8];uniform int uMorN;uniform vec3 uFloor;
vec3 restPos(){vec3 p=position;
 #ifdef MORPH
 for(int m=0;m<uMorN;m++){if(uMW[m]>.004){int k=gl_VertexID+m*MORV;p+=texelFetch(uMor,ivec2(k%1024,k/1024),0).xyz*uMW[m];}}
 #endif
 return p+normal*aFlow.w*(uBreath+uPurr*sin(uTime*150.)*.004);}
`;
const FV=/*glsl*/`
in vec3 aCol;in vec4 aPat;
out vec3 vR,vN,vT,vW,vCol,vF;out vec4 vPat,vFur;out float vH,vLY;
#include <shadowmap_pars_vertex>
void main(){
 float h=uShell>0.?(float(gl_InstanceID)+1.)/uN:0.;vH=h;
 float L=aFur.x*.2*uFur;vec3 n=normal,f=aFlow.xyz;vec4 r,d;dqBlend(uvec4(skI+.5),skW,r,d);
 vec3 p=restPos();
 // なでた向きに毛が流れる
 vec3 cb=aComb.xyz*1.6;cb-=n*dot(cb,n);f=normalize(f+cb*2.2+1e-5);
 float lay=aFur.y,press=aComb.w;float up=sqrt(max(0.,1.-lay*lay))*(1.-press*.45);
 vec3 off=(n*(up*h*1.25)+f*(lay*h*(.35+.65*h)))*L;
 vec3 w=dqPos(r,d,p+off);
 vec3 wn=normalize(mat3(modelMatrix)*dqRot(r,n));
 // ゆかに ふれている毛は つぶれる
 float fl=uFloor.x+.006+h*.004;if(w.y<fl)w.y=fl;vLY=w.y;vec4 ww=modelMatrix*vec4(w,1.);w=ww.xyz;
 vR=position;vF=f;vN=wn;vT=normalize(mat3(modelMatrix)*dqRot(r,normalize(n*up*.8+f*lay)));vW=w;vCol=aCol;vPat=aPat;vFur=vec4(L,aFur.z,aFur.w,press);

 #if NUM_DIR_LIGHT_SHADOWS > 0
 vDirectionalShadowCoord[0]=directionalShadowMatrix[0]*vec4(w+wn*(.03+h*.02)*length(modelMatrix[0].xyz),1.);
 #endif
 gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
}`;
const FF=/*glsl*/`
precision highp sampler3D;
in vec3 vR,vN,vT,vW,vCol,vF;in vec4 vPat,vFur;in float vH,vLY;
uniform sampler3D uF3;uniform float uShell,uDens;uniform vec3 uSun,uSunC,uSky,uGnd,uBack,uBackC,uWhite,uDark,uRoot,uSkin,uHC;
#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
out vec4 oC;
void main(){
 float shortF=1.-smoothstep(.05,.09,vFur.x);vec3 fd=normalize(vF);
 // 毛の流れにそって のばす
 float dn=uDens*(1.+.55*step(.5,shortF)),sp0=mix(.036,.050,shortF);vec3 q=vR*dn;vec4 t0=texture(uF3,q),t1=texture(uF3,q+fd*sp0),t2=texture(uF3,q-fd*sp0);vec4 t=t0.r>t1.r?(t0.r>t2.r?t0:t2):(t1.r>t2.r?t1:t2);t.r=(t0.r+t1.r+t2.r)*.42;vec4 c=texture(uF3,vR*.55+.3),c2=texture(uF3,vR*1.7);
 float a=1.;
 if(uShell>0.){if(vFur.x<.0022)discard;float clump=c2.b*.55+c.b*.45;float len=.52+clump*.62;float H=vH/len;
  // 根もとは太く、先は細い
  float th=.06+.60*pow(H,1.3);float v=t.r;float fw=max(fwidth(v),.02);a=clamp((v-th)/fw+.5,0.,1.);if(H>1.05||a<.05)discard;}
 float rnd=t.g-.5;
 float s=smoothstep(.40,.78,vPat.x+rnd*.62+(c2.b-.5)*.42),w=smoothstep(.38,.60,vPat.y+rnd*.30+(c2.b-.5)*.25);
 vec3 base=vCol*(.86+.28*t.g);
 base=mix(base,uDark*1.6,step(.40,rnd)*.40*smoothstep(.3,.9,vH)*(1.-vPat.z)); // さし毛
 base=mix(base,uDark*(.8+.7*t.g),s*.86);
 vec3 wh=uWhite*(.90+.12*t.g);base=mix(base,wh,w);
 base=mix(mix(uRoot,wh*.86,max(w,vPat.z*.9))*mix(vec3(1.),base*1.4,.55),base,smoothstep(.0,.55,vH+(1.-uShell)*step(vFur.x,.012)));
 vec3 sk=uSkin;base=mix(base,sk,vFur.y*(uShell>0.?.35:1.));
 vec3 hq=vR-uHC;float hd=step(-.25,hq.z)*step(-.5,hq.y);
 // 鼻の下のすじ、口もと
 float ph=(1.-smoothstep(.004,.011,abs(hq.x)))*step(hq.y,-.07)*step(-.20,hq.y)*step(.42,hq.z)*hd;base*=1.-ph*.72;
 // ひげの つけ根の点
 vec2 wp=vec2((abs(hq.x)-.075)/.030,(hq.y+.125+(abs(hq.x)-.08)*.12)/.026);vec2 wf=fract(wp)-.5;float dt=(1.-smoothstep(.10,.24,length(wf)))*step(0.,wp.x)*step(wp.x,3.)*step(-2.,wp.y)*step(wp.y,1.)*step(.38,hq.z)*hd;base*=1.-dt*.30;
 vec3 n=normalize(vN),T=normalize(vT),V=normalize(cameraPosition-vW);
 float sh=1.;
 #if NUM_DIR_LIGHT_SHADOWS > 0
 sh=getShadow(directionalShadowMap[0],directionalLightShadows[0].shadowMapSize,directionalLightShadows[0].shadowIntensity,directionalLightShadows[0].shadowBias,directionalLightShadows[0].shadowRadius,vDirectionalShadowCoord[0]);
 #endif
 float tl=dot(T,uSun),nl=dot(n,uSun);
 float dif=clamp((nl+.35)/1.35,0.,1.);dif=mix(dif,dif*sqrt(max(0.,1.-tl*tl))*1.15,.45);
 float ao=vFur.z*mix(.52,1.,uShell>0.?smoothstep(-.1,.75,vH/(.55+.5*c2.b)):step(vFur.x,.012));
 float gao=mix(.45,1.,smoothstep(0.,.55,vLY-uGY+max(0.,n.y)*.4));
 vec3 amb=mix(uGnd,uSky,n.y*.5+.5)*gao;
 vec3 L=amb*ao+uSunC*dif*sh*mix(.75,1.,ao);
 vec3 R=reflect(-uSun,T);float tv=dot(T,V);float sp=pow(max(0.,sqrt(max(0.,1.-tl*tl))*sqrt(max(0.,1.-tv*tv))-tl*tv),22.);
 float fr=pow(1.-clamp(dot(n,V),0.,1.),2.6);
 vec3 col=base*L+uSunC*sp*.055*sh*vH*smoothstep(-.1,.4,nl)+base*uBackC*fr*(.35+.65*vH)*smoothstep(-.4,.6,dot(n,uBack));
 // 耳は光がすける
 col+=vPat.z*uSkin*uSunC*.10*max(0.,-nl)*sh*(1.-vFur.x*3.);
 gl_FragColor=vec4(col,a);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 oC=gl_FragColor;
}`.replace('out vec4 oC;\n','').replace(' oC=gl_FragColor;\n','').replace('uSkin,uHC;','uSkin,uHC;uniform float uGY;');

// 目：奥まった虹彩を光線で計算する
const EYEV=`varying vec3 vL,vP;varying vec3 vWN,vWP;void main(){vL=position;vec4 w=modelMatrix*vec4(position,1.);vWP=w.xyz;vWN=normalize(mat3(modelMatrix)*normal);vP=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
const EYEF=`varying vec3 vL,vP,vWN,vWP;uniform vec2 uGaze;uniform float uPupil,uOpen,uR,uNight;uniform vec3 uI1,uI2,uSun,uAmb,uSunC;
float hh(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float nn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
void main(){vec3 n=normalize(vL),v=normalize(vP-vL);
 vec3 gz=normalize(vec3(sin(uGaze.x)*cos(uGaze.y),sin(uGaze.y),cos(uGaze.x)*cos(uGaze.y))),gx=normalize(cross(vec3(0,1,0),gz)),gy=cross(gz,gx);
 vec3 rf=refract(-v,n,1./1.33);float dpl=uR*.66;float t=(dpl-dot(vL,gz))/min(dot(rf,gz),-.05);vec3 q=vL+rf*max(t,0.);vec2 e=vec2(dot(q,gx),dot(q,gy))/uR;
 float r=length(e),an=atan(e.y,e.x);
 // たて長の瞳
 float pw=mix(.045,.50,uPupil),phh=mix(.50,.53,uPupil);vec2 pe=vec2(e.x/pw,e.y/phh);float pd=mix(abs(pe.x)+pe.y*pe.y,length(pe),smoothstep(.0,.6,uPupil));float pf=fwidth(pd)*1.2+.05;float pupil=1.-smoothstep(1.-pf,1.+pf,pd);
 float fib=nn(vec2(an*22.,r*3.5))*.55+nn(vec2(an*48.,r*7.))*.45;
 vec3 c=mix(uI2,uI1,smoothstep(.22,.62,r+.10*(fib-.5)));c*=.66+.62*fib;c*=1.-.55*smoothstep(.62,.80,r);c=mix(c,vec3(.03,.022,.015),smoothstep(.76,.86,r));
 float edge=smoothstep(1.55,.95,pd);c=mix(c,c*.55,edge*.55);
 c=mix(c,vec3(.006,.007,.010)+vec3(.05,.16,.10)*uNight*.6,pupil);
 vec3 N=normalize(vWN),V=normalize(cameraPosition-vWP),R=reflect(-V,N);
 float lt=.55+.45*smoothstep(-.5,.6,dot(N,uSun));
 float ca=smoothstep(-.75,.4,-e.y+.2);c*=mix(.42,1.,smoothstep(.62,-.05,n.y))*(.75+.5*ca);
 vec3 col=c*(uAmb*1.25+uSunC*.55*lt);
 // 窓のうつりこみ
 float F=.03+.6*pow(1.-max(dot(N,V),0.),4.);
 vec3 wd=normalize(vec3(-.42,.62,.66)),wx=normalize(cross(vec3(0,1,0),wd)),wy=cross(wd,wx);vec2 wq=vec2(dot(R,wx),dot(R,wy));float win=smoothstep(.27,.23,abs(wq.x))*smoothstep(.33,.28,abs(wq.y))*step(0.,dot(R,wd))*smoothstep(.012,.028,abs(wq.x));
 col+=uSunC*win*.42+uAmb*F*smoothstep(-.2,.8,R.y)*.8;
 float sp=pow(max(dot(R,normalize(vec3(.35,.55,.75))),0.),260.);col+=vec3(1.)*sp*.55;
 gl_FragColor=vec4(col,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
const LIDV=EYEV.replace('void main(){vL=position;','uniform float uLS;varying float vLH;void main(){vLH=float(gl_InstanceID)/5.;vL=position*(1.+uLS*vLH);').replace(/vec4\(position,1\.\)/,'vec4(vL,1.)');
const LIDF=`precision highp sampler3D;varying float vLH;varying vec3 vL,vP,vWN,vWP;uniform float uOpen,uSquint,uSide,uNight,uCurve;uniform vec3 uFurC,uFurU,uRim,uSun,uSky,uGnd,uSunC;uniform sampler3D uF3;
void main(){vec3 n=normalize(vL);vec2 e=vec2(asin(clamp(n.x,-1.,1.))*uSide,asin(clamp(n.y,-1.,1.)));
 float tl=mix(-.10,.03,uOpen);e=mat2(cos(tl),-sin(tl),sin(tl),cos(tl))*e; // 目じりが上がる（e.x>0 が外がわ）
 float A=.68;e.x-=.13;
 float hu=mix(-.26,.60,pow(uOpen,.5)),hl=mix(.27,.54,sqrt(uOpen)*(1.-uSquint*.6));
 float Ru=(A*A+hu*hu)/(2.*max(abs(hu),.004)),Rl=(A*A+hl*hl)/(2.*hl);
 float du=hu>0.?Ru-length(e-vec2(0.,hu-Ru)):length(e-vec2(0.,hu+Ru))-Ru,dl=Rl-length(e-vec2(0.,Rl-hl));
 float in_=min(du,dl);
 // 目がしら
 vec2 td=(e-vec2(-A-.02,-.05))/vec2(.12,.045);float tear=1.-smoothstep(.75,1.1,length(td));
 float o=-in_;if(in_>.016*smoothstep(.25,.0,uOpen))discard;
 float rk=mix(.55,1.,uOpen),rim=1.-smoothstep(.07*rk,.12*rk,o);rim=max(rim,tear);
 vec3 lq=vL*vec3(6.5,3.2,3.2)+uSide;vec4 t=texture(uF3,lq);t.r=(t.r+texture(uF3,lq+vec3(0,.04,0)).r+texture(uF3,lq-vec3(0,.04,0)).r)*.42;if(vLH>0.&&(t.r<vLH*.62||o<.10+vLH*.05||tear>.2))discard;vec3 fur=mix(uFurC,uFurU,smoothstep(.0,.5,e.y))*(.42+.42*t.g+.40*vLH);
 vec3 N=normalize(vWN);vec3 L=mix(uGnd,uSky,N.y*.5+.5)+uSunC*clamp((dot(N,uSun)+.35)/1.35,0.,1.)*.8;
 vec3 c=mix(fur,uRim,rim)*L;c+=vec3(.10)*rim*smoothstep(.03,.0,o)*uOpen;
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;

export async function loadCat(v){const[j,b]=await Promise.all([fetch('model/neko.json?v='+v).then(r=>r.json()),fetch('model/neko.bin?v='+v).then(r=>r.arrayBuffer())]);
  const TY={uint16:Uint16Array,int8:Int8Array,uint8:Uint8Array,uint32:Uint32Array,int16:Int16Array},a=k=>{const[o,n,t]=j.b[k];return new TY[t](b,o,n)};
  const n=j.n,u=a('pos'),pos=new Float32Array(n*3);for(let i=0;i<n*3;i++)pos[i]=j.lo[i%3]+(j.hi[i%3]-j.lo[i%3])*u[i]/65535;
  return{j,geo:{n,pos,nor:a('nor'),ski:a('ski'),skw:a('skw'),tag:a('tag'),euv:a('euv'),idx:a('idx'),mor:j.b.mor?a('mor'):null}}}

export class Cat{
  constructor(D,name,q){const{j,geo}=D,C=COATS[name];this.D=D;this.rig=new Rig(j);this.geo=geo;this.q=q;const n=geo.n,ct=coat(j,geo,{...C,white:C.whiteOn});this.fur=ct.fur;this.nor=geo.nor;
    this.comb=new Int8Array(n*4);this.combF=new Float32Array(n*4);this.active=new Set();
    const mk=G=>{const g=new G(),A=(k,a,s,norm=true,int=false)=>{const t=new T.BufferAttribute(a,s,norm);g.setAttribute(k,t);return t};
      A('position',geo.pos,3,false);A('normal',geo.nor,3);A('skI',geo.ski,4,false);A('skW',geo.skw,4);A('aFur',ct.fur,4);A('aFlow',ct.flow,4);A('aCol',ct.col,4);A('aPat',ct.pat,4);
      g.setIndex(new T.BufferAttribute(geo.idx,1));return g};
    const g0=mk(T.BufferGeometry),g1=mk(T.InstancedBufferGeometry);g1.instanceCount=q.shells;this.cAttr=new T.BufferAttribute(this.comb,4,true);this.cAttr.setUsage(T.DynamicDrawUsage);g0.setAttribute('aComb',this.cAttr);g1.setAttribute('aComb',this.cAttr);
    const V=a=>({value:new T.Vector3(...a)}),dq=[];for(let i=0;i<this.rig.n*2;i++)dq.push(new T.Vector4());this.dqv=dq;
    const defs={};let mt=null;if(geo.mor){defs.MORPH=1;defs.MORV=n;const M=j.b.morN.length,h=Math.ceil(n*M/1024),f=new Uint16Array(1024*h*4),s=j.b.morScale/32767;for(let i=0;i<n*M;i++)for(let k=0;k<3;k++)f[i*4+k]=T.DataUtils.toHalfFloat(geo.mor[i*3+k]*s);mt=new T.DataTexture(f,1024,h,T.RGBAFormat,T.HalfFloatType);mt.needsUpdate=true}
    this.morN=j.b.morN||[];this.mw=new Float32Array(8);
    this.sh={uDQ:{value:dq},uBreath:{value:0},uPurr:{value:0},uTime:{value:0},uFur:{value:1},uMor:{value:mt},uMW:{value:this.mw},uMorN:{value:this.morN.length},uFloor:{value:new T.Vector3(0,0,0)},uN:{value:q.shells}};
    this.lightU={uSun:V([0,1,0]),uSunC:V([1,1,1]),uSky:V([1,1,1]),uGnd:V([1,1,1]),uBack:V([0,0,-1]),uBackC:V([1,1,1]),uAmb:V([1,1,1]),uNight:{value:0}};
    F3=F3||furTexture();const mkM=(shell)=>new T.ShaderMaterial({lights:true,defines:defs,uniforms:{...T.UniformsUtils.clone(T.UniformsLib.lights),...this.sh,...this.lightU,uShell:{value:shell},uF3:{value:F3},uDens:{value:CFG.furDensity},uWhite:V(C.white),uDark:V(C.dark),uRoot:V(C.root),uSkin:V(C.skin),uHC:V(j.HC),uGY:{value:0}},
      vertexShader:(VPARS(this.rig.n)+'uniform float uShell;'+FV).replace(/\bin (uvec4|vec4|vec3) (sk|a)/g,'attribute $1 $2').replace(/\bout (vec3|vec4|float) v/g,'varying $1 v'),fragmentShader:(FF).replace(/\bin (vec3|vec4|float) v/g,'varying $1 v'),transparent:shell>0,depthWrite:true,side:T.FrontSide});
    const base=new T.Mesh(g0,mkM(0)),sh=new T.Mesh(g1,mkM(1));this.base=base;this.shell=sh;for(const m of[base,sh]){m.frustumCulled=false;m.receiveShadow=true;m.onBeforeRender=()=>{}}
    base.castShadow=true;base.customDepthMaterial=new T.ShaderMaterial({defines:defs,uniforms:this.sh,vertexShader:(VPARS(this.rig.n)+`void main(){vec4 r,d;dqBlend(uvec4(skI+.5),skW,r,d);vec3 w=dqPos(r,d,restPos()+normal*aFur.x*.08);gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(w,1.);}`).replace(/\bin (uvec4|vec4|vec3) (sk|a)/g,'attribute $1 $2'),fragmentShader:'#include <common>\n#include <packing>\nvoid main(){gl_FragColor=packDepthToRGBA(gl_FragCoord.z);}',side:T.DoubleSide});
    this.root=new T.Group();this.root.add(base,sh);sh.renderOrder=2;
    this.head=new T.Group();this.jaw=new T.Group();for(const g of[this.head,this.jaw]){g.matrixAutoUpdate=false;this.root.add(g)}
    this.face(C,F3,j);this.pickV=[];for(let i=0;i<n;i+=1)if(!geo.tag[i*3+1])this.pickV.push(i);this.pp=new Float32Array(n*3);this.pose=null}
  face(C,F3,j){const HC=j.HC,rgb=a=>new T.Color(...a),V=a=>({value:new T.Vector3(...a)}),L=this.lightU;this.eyes=[];
    const sg=new T.SphereGeometry(1,40,28);
    j.eye.forEach((e,i)=>{const side=e[0]>0?1:-1,g=new T.Group();g.position.set(...e);g.rotation.set(-.05,side*.25,0,'YXZ');
      const eu={uGaze:{value:new T.Vector2()},uPupil:{value:.3},uOpen:{value:1},uR:{value:j.ER*.975},uI1:V(C.iris[0]),uI2:V(C.iris[1]),uSun:L.uSun,uSunC:L.uSunC,uAmb:L.uAmb,uNight:L.uNight};
      const eg=sg.clone().scale(j.ER*.975,j.ER*.975,j.ER*.975),lg=sg.clone().scale(j.ER*1.015,j.ER*1.015,j.ER*1.015);
      const eye=new T.Mesh(eg,new T.ShaderMaterial({uniforms:eu,vertexShader:EYEV,fragmentShader:(EYEF)}));
      const lu={uLS:{value:.14},uOpen:eu.uOpen,uSquint:{value:0},uCurve:{value:0},uSide:{value:side},uFurC:V(C.light),uFurU:V(C.light.map((c,k)=>c*.8+C.base[k]*.2)),uRim:V([.022,.015,.012]),uF3:{value:F3},uSun:L.uSun,uSunC:L.uSunC,uSky:L.uSky,uGnd:L.uGnd,uNight:L.uNight};
      const li=new T.InstancedBufferGeometry();li.index=lg.index;for(const k in lg.attributes)li.setAttribute(k,lg.attributes[k]);li.instanceCount=6;const lid=new T.Mesh(li,new T.ShaderMaterial({uniforms:lu,vertexShader:LIDV,fragmentShader:(LIDF)}));g.add(eye,lid);this.head.add(g);this.eyes.push({g,eu,lu,side})});
    // 鼻
    const ng=new T.SphereGeometry(1,28,20),p=ng.attributes.position,nc=[];for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);const w=y>0?1-.10*y:1+y*.62;let X=x*.082*w,Y=y*(y>0?.040:.050),Z=z*.045;Y-=Math.abs(x)*.010*(y>0?1:-.4);const nos=Math.exp(-(((Math.abs(x)-.60)/.20)**2+((y+.18-(Math.abs(x)-.6)*.5)/.24)**2));Z-=nos*.018;const ed=Math.min(1,Math.max(0,(z-.12)/.35)),mid=1-.45*Math.exp(-((x/.07)**2))*(y<.2?1:0);p.setXYZ(i,X,Y,Z);const k=(.35+.65*ed)*(1-nos*.88)*mid;nc.push(...C.noseSkin.map(c=>c*k))}
    ng.setAttribute('color',new T.Float32BufferAttribute(nc,3));ng.computeVertexNormals();
    this.nose=new T.Mesh(ng,new T.MeshStandardMaterial({vertexColors:true,roughness:.42}));this.nose.position.set(HC[0],HC[1]-.052,HC[2]+.512);this.nose.rotation.x=-.18;this.head.add(this.nose);
    // 歯と舌
    const tm=new T.MeshStandardMaterial({color:'#f3ead8',roughness:.35}),tooth=(x,y,z,l,up,par)=>{const m=new T.Mesh(new T.ConeGeometry(.013,l,8),tm);m.position.set(HC[0]+x,HC[1]+y,HC[2]+z);m.rotation.x=up?Math.PI:0;par.add(m)};
    for(const s of[-1,1])tooth(s*.052,-.235,.415,.075,true,this.head);
    const inv=v=>{const o=j.bones.find(b=>b.n==='jaw').h,d=[v[0]+HC[0]-o[0],v[1]+HC[1]-o[1],v[2]+HC[2]-o[2]],c=Math.cos(j.JO),s=Math.sin(j.JO);return[o[0]+d[0]-HC[0],o[1]+c*d[1]-s*d[2]-HC[1],o[2]+s*d[1]+c*d[2]-HC[2]]};
    for(const s of[-1,1])tooth(...inv([s*.040,-.185,.385]),.052,false,this.jaw);
    const tg=new T.SphereGeometry(1,18,12);{const p=tg.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);p.setXYZ(i,x*.055*(1-.25*z*z),y*.014-(1-x*x)*.006,z*.15)}tg.computeVertexNormals()}
    this.tongue=new T.Mesh(tg,new T.MeshStandardMaterial({color:'#d9737a',roughness:.55}));this.tongue0=inv([0,-.185,.24]);this.tongue.rotation.x=j.JO;this.jaw.add(this.tongue);this.tongue.position.set(HC[0]+this.tongue0[0],HC[1]+this.tongue0[1],HC[2]+this.tongue0[2]);
    // ひげ：細い三角のおび
    const wm=new T.MeshBasicMaterial({color:'#fffaf0',transparent:true,opacity:.75,side:T.DoubleSide,depthWrite:false}),pos=[],ix=[],att=[];const add1=(a,d,l,dr,w,u)=>{const N=9,b=pos.length/3;for(let i=0;i<=N;i++){const t=i/N;pos.push(a[0]+d[0]*l*t,a[1]+d[1]*l*t-dr*t*t,a[2]+d[2]*l*t-t*t*l*.18);pos.push(a[0]+d[0]*l*t,a[1]+d[1]*l*t-dr*t*t+w*(1-t),a[2]+d[2]*l*t-t*t*l*.18);if(i<N)ix.push(b+i*2,b+i*2+1,b+i*2+2,b+i*2+1,b+i*2+3,b+i*2+2)}};
    for(const s of[-1,1]){for(let r=0;r<3;r++)for(let k=0;k<4;k++){const a=[HC[0]+s*(.09+.028*k),HC[1]-.115-.026*r,HC[2]+.505-.022*k-r*.012];add1(a,norm([s,.16-.16*r+.03*k,.30-.12*k]),.42+.12*Math.sin(k*2+r)+.05*k,.05+.05*r,.0042)}
      for(let k=0;k<3;k++)add1([HC[0]+s*(.13+.03*k),HC[1]+.185,HC[2]+.36-.02*k],norm([s*(.35+.25*k),.9,.35]),.24+.03*k,.0,.003)}
    const wg=new T.BufferGeometry();wg.setAttribute('position',new T.Float32BufferAttribute(pos,3));wg.setIndex(ix);this.whisk=new T.Mesh(wg,wm);this.whisk.renderOrder=4;this.head.add(this.whisk);
    this.head.traverse(o=>{o.frustumCulled=false});this.jaw.traverse(o=>{o.frustumCulled=false})}
  setFace(o){for(const e of this.eyes){e.eu.uOpen.value=clamp((o.open-.13)/.87);e.lu.uSquint.value=o.squint||0;e.eu.uPupil.value=o.pupil;e.eu.uGaze.value.set(clamp(o.gx||0,-.5,.5)+e.side*.09,clamp(o.gy||0,-.4,.4)+.02)}
    const t=o.tongue||0;this.tongue.position.z=this.D.j.HC[2]+this.tongue0[2]+t*.13;this.tongue.rotation.x=this.D.j.JO+t*.25}
  apply(pose){this.pose=pose;const r=this.rig;r.solve(pose);const f=r.pack();for(let i=0;i<this.dqv.length;i++)this.dqv[i].fromArray(f,i*4);
    const M=(g,n)=>{const i=r.i[n],q=qmul(r.Gq,r.Q[i]),p=sub(r.world(r.P[i]),qrot(q,r.b[i].h));g.matrix.compose(new T.Vector3(...p),new T.Quaternion(...q),new T.Vector3(1,1,1));g.matrixWorldNeedsUpdate=true};M(this.head,'head');M(this.jaw,'jaw')}
  // 指の光線に いちばん近い体の点をさがす
  pick(o,d,rad=.10){const f=this.rig.dq,{pos,ski,skw}=this.geo,t=[0,0,0];let bt=1e9,bi=-1,near=1e9,ni=-1;
    for(const k of this.pickV){skin(f,ski,skw,k,pos[k*3],pos[k*3+1],pos[k*3+2],t);this.pp[k*3]=t[0];this.pp[k*3+1]=t[1];this.pp[k*3+2]=t[2];const x=t[0]-o[0],y=t[1]-o[1],z=t[2]-o[2],s=x*d[0]+y*d[1]+z*d[2],r2=x*x+y*y+z*z-s*s;if(r2<rad*rad){const c=s+Math.sqrt(r2)*3;if(c<bt){bt=c;bi=k}}if(r2<near){near=r2;ni=k}}
    if(bi<0)return null;{const q=bi*3;bt=(this.pp[q]-o[0])*d[0]+(this.pp[q+1]-o[1])*d[1]+(this.pp[q+2]-o[2])*d[2]}return{i:bi,p:[this.pp[bi*3],this.pp[bi*3+1],this.pp[bi*3+2]],t:bt}}
  // 毛を指の向きに流す（v=世界の動き、rad=手の大きさ）。pick の直後に呼ぶ
  stroke(p,v,rad,press){const l=len(v),{ski,skw}=this.geo,F=this.combF,k0=Math.min(1,l*9),dir=l>1e-5?mul(v,1/l):[0,0,0],cache={};
    for(const k of this.pickV){const x=this.pp[k*3]-p[0],y=this.pp[k*3+1]-p[1],z=this.pp[k*3+2]-p[2],r2=(x*x+y*y+z*z)/(rad*rad);if(r2>1)continue;const w=(1-r2)*(1-r2)*1.4,b=ski[k*4];const q=cache[b]||(cache[b]=qrot(qconj(qmul(this.rig.Gq,this.rig.Q[b])),dir));const a=Math.min(1,w*k0);
      for(let c=0;c<3;c++)F[k*4+c]+=(q[c]*.62-F[k*4+c])*a;F[k*4+3]=Math.max(F[k*4+3],Math.min(1,w*press));this.active.add(k)}}
  relax(dt){if(!this.active.size)return;const F=this.combF,a=Math.exp(-dt/CFG.combBack),b=Math.exp(-dt/.35);for(const k of this.active){let m=0;for(let c=0;c<3;c++){F[k*4+c]*=a;m+=Math.abs(F[k*4+c]);this.comb[k*4+c]=F[k*4+c]*127}F[k*4+3]*=b;this.comb[k*4+3]=F[k*4+3]*127;if(m+F[k*4+3]<.012){for(let c=0;c<4;c++)F[k*4+c]=this.comb[k*4+c]=0;this.active.delete(k)}}this.cAttr.needsUpdate=true}
}
