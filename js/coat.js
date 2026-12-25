// 毛なみ：もとの形の座標から、毛の長さ・流れ・柄を決める（柄をかえれば別のネコになる）
import {clamp,smooth,lerp,norm,sub,dot,mul,mix,add} from './rig.js?v=2026-12-25f';
const H=(x,y,z)=>{let h=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(z,1274126177);h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
export const noise=(x,y,z)=>{const a=Math.floor(x),b=Math.floor(y),c=Math.floor(z),f=smooth(x-a),g=smooth(y-b),h=smooth(z-c),L=lerp;return L(L(L(H(a,b,c),H(a+1,b,c),f),L(H(a,b+1,c),H(a+1,b+1,c),f),g),L(L(H(a,b,c+1),H(a+1,b,c+1),f),L(H(a,b+1,c+1),H(a+1,b+1,c+1),f),g),h)};
const st=(a,b,x)=>smooth((x-a)/(b-a)),bump=(x,w)=>Math.exp(-x*x/(w*w));
export function coat(data,geo,c){const{n,pos,nor,tag,euv}=geo,HC=data.HC,bn=Object.fromEntries(data.bones.map(b=>[b.n,b])),fur=new Uint8Array(n*4),flow=new Int8Array(n*4),col=new Uint8Array(n*4),pat=new Uint8Array(n*4);
  const tail=[];for(let i=0;i<8;i++)tail.push(bn['tail'+i].h);tail.push(bn.tail7.t);
  const B=(v)=>Math.round(clamp(v)*255);
  for(let i=0;i<n;i++){const p=[pos[i*3],pos[i*3+1],pos[i*3+2]],N=[nor[i*3]/127,nor[i*3+1]/127,nor[i*3+2]/127],g=tag[i*3],inm=tag[i*3+1],ear=tag[i*3+2],[kx,ky,kz]=data.KB,x=p[0]/kx,y=p[1]/ky,z=p[2]/kz,ax=Math.abs(x),q=sub(p,HC),[hx,hy,hz]=q,hax=Math.abs(hx);
    let L=.12,lay=.76,f=[0,-.25,-1],s=0,w=0,pink=0,base=[...c.base],breath=0,ao=1;const nz=noise(x*2.2+9,y*2.2,z*2.2),n2=noise(x*6,y*6+4,z*6);
    const head=st(-.66,-.38,hz)*st(-.60,-.40,hy)*(g===1||g===2||g===0?1:0),inn=x>0?-N[0]:N[0];
    // 胴：背は赤茶、うらは白（うらじろ）
    L=lerp(.11,.15,st(-.1,-.8,N[1]));f=[x*.25,-.38*st(.9,-.2,N[1]),-1];
    s=st(.55,.95,N[1])*.34*st(.35,.7,nz);base=mix(base,c.light,st(.25,-.35,N[1]+(nz-.5)*.3)*.55);
    breath=st(.95,.35,z)*st(-1.6,-1.0,z)*(g===0?1:.0);
    w=Math.max(st(-.30,-.62,N[1]+(nz-.5)*.2),st(.70,.98,z+(nz-.5)*.2)*st(.10,.50,N[2]+.22*(2.5-y))*st(.50,.30,ax));
    // むね・首（ふさふさ）
    const nk=st(.6,1.2,z);L=lerp(L,.185,nk*st(-.4,.3,N[2]));L=lerp(L,.165,st(.5,.9,z)*st(2.2,2.6,y));f=mix(f,[x*.3,-1,-.35],nk*st(.1,.6,N[2]+.3*-N[1]));
    // おしりの ふさ毛は 白っぽく
    {const k=st(-1.35,-1.62,z)*st(.3,.7,-N[2])*st(1.7,2.1,y)*(g===7?0:1);L=lerp(L,.17,k);w=Math.max(w,k*.85*st(.34,.16,ax));f=mix(f,[x*.4,-1,-.2],k)}
    // しっぽ：ふっくら。まいたとき 外がわになる下の面は 白
    if(g===7){let bt=0,bd=9,bi=0;for(let k=0;k<8;k++){const d=sub(tail[k+1],tail[k]),e=sub(p,tail[k]),t=clamp(dot(e,d)/dot(d,d)),r=Math.hypot(...sub(e,mul(d,t)));if(r<bd){bd=r;bt=k+t;bi=k}}
      const k=st(.0,.7,bt);f=mix(f,sub(tail[bi+1],tail[bi]),k);L=lerp(L,.20,k);lay=lerp(lay,.58,k);s=st(5.5,7.8,bt)*st(-.2,.5,N[1])*.45;base=mix(c.base,c.light,.18);w=st(.10,-.35,N[1]+(n2-.5)*.4)*st(.3,1.2,bt)}
    // 足：内がわと 先は白
    if(g>=3&&g<=6){const k=st(1.95,1.5,y),fr=g<5;f=mix(f,norm([0,-1,fr?0:.15]),k);L=lerp(L,fr?.065:.07,k);lay=lerp(lay,.86,k);s*=1-k;
      const sock=fr?.75:.55;w=Math.max(w*(1-k),st(.05,.5,inn+(nz-.5)*.3)*st(2.3,1.9,y),fr?st(.1,.6,N[2]+(n2-.5)*.3)*st(2.1,1.6,y):0,st(sock+.25,sock-.15,y+(nz-.5)*.3)*.92);
      if(!fr){const b=st(.3,.8,-N[2])*st(1.3,1.7,y);L=lerp(L,.14,b)}
      if(y<.36){const k=st(.38,.18,y);f=mix(f,[0,-.35,1],k);L=lerp(L,.034,k);if(N[1]<-.55&&y<.12){const cx=x>0?1:-1,ox=x-cx*(fr?.36:.37),oz=z-(fr?.92:-1.37);const main=Math.hypot(ox/.11,oz/.09)<1,tz=oz-.215+Math.abs(ox)*.5,toe=Math.abs(tz)<.058;if(main||toe){pink=1;L=0}else L=.02}}}
    // 頭
    if(head>.01){const nose=[0,-.05,.80];let hf=norm(sub(q,nose)),l=.055;
      l=lerp(l,.175,st(.22,-.18,hz)*st(-.0,.42,hax)*st(.22,-.05,hy));l=lerp(l,.11,st(.0,-.35,hz));
      const mz=Math.hypot(hx*1.05,hy+.15,(hz-.60)*.9);l=lerp(.016,l,st(.18,.48,mz));
      const eye=Math.hypot(hax-.215,hy-.045,hz-.40);l=lerp(.004,l,st(.110,.32,eye));
      if(hy<-.22)hf=norm(add(hf,[0,-.4,-.3]));
      let hb=[...c.base],hs=0;
      // はなすじは少し こい色。目のまわりは うすく
      hb=mix(hb,c.nose,bump(hax,.11)*st(-.10,.0,hy)*st(.26,.12,hy)*st(.2,.45,hz)*.5);hb=mix(hb,c.light,bump(eye-.15,.05)*.30);
      // うらじろ：ほお、口の横、のど
      const ck=st(.20,.40,hax+(.10-hy)*.45+(n2-.5)*.08)*st(.10,-.12,hy-.10*st(.3,.5,hax)*st(-.1,.2,hz)+(nz-.5)*.10)*st(-.20,.02,hz+hax*.25),mu=st(.030,.12,hax+(-.05-hy)*.55)*st(-.01,-.12,hy)*st(.20,.42,hz),th=st(-.215,-.275,hy);
      const hw=Math.max(ck,mu,th);
      if(hy<-.26&&(g===0||hz<.2))l=Math.max(l,.16*st(-.26,-.36,hy));L=lerp(L,l,head);f=mix(f,hf,head);s=lerp(s,hs,head);base=mix(base,hb,head);w=lerp(w,hw,head);lay=lerp(lay,.78,head);breath*=1-head}
    // あご・のど・首まわり：ほおの白から むねの白まで、なめらかな1本のさかい目で つなぐ
    if(!ear&&(g<3)){const k=st(.02,-.14,hy)*st(-1.35,-.95,hy)*st(.52,.36,hz),az=-.12+.85*Math.min(0,hy),an=Math.atan2(hax,hz-az)*57.3+(nz-.5)*16+(n2-.5)*10,A=lerp(98,50,st(-.05,-.95,hy));
      w=lerp(w,st(A+9,A-9,an),k);const fk=k*Math.max(st(.30,.05,hz)*st(-.12,-.34,hy),st(.22,.40,hax)*st(.36,.14,hz)*st(.0,-.20,hy)*.85);L=lerp(L,.175,fk);lay=lerp(lay,.80,fk);f=mix(f,norm([hx*.35,-1,-.45]),fk*.75);s*=1-k*st(A+40,A,an)}
    if(ear){const u=euv[i*2]/127,v=euv[i*2+1]/127,inn=ear===2;w=0;s=0;breath=0;const bo=data.bones.find(b=>b.n===(x>0?'earL':'earR'));f=norm(sub(bo.t,bo.h));
      if(inn){L=lerp(.0,.06,st(.35,.9,Math.abs(u))*st(.8,.1,v));L=Math.max(L,.13*st(.42,-.05,v));base=[...c.earIn];pink=.42*st(-.1,.25,v)*(1-st(.6,1,Math.abs(u))*.5);lay=.55;f=norm(add(f,[-Math.sign(x)*.1,0,.9]));ao=lerp(.68,1,st(-.05,.6,v))}
      else{L=lerp(.075,.035,st(0,.7,v));lay=.8;base=mix(c.base,c.dark,.30*st(.55,1,v)+.12*st(.7,1,Math.abs(u)))}}
    if(inm&&!ear){pink=1;L=0;w=0;s=0;ao=.75}
    // 体の表面にそわせる
    f=sub(f,mul(N,dot(f,N)));f=norm(f);
    if(g===1||g===2)ao=Math.min(ao,1);
    fur.set([B(L/.2),B(lay),B(pink),B(ao)],i*4);flow.set([f[0]*127,f[1]*127,f[2]*127,breath*127].map(Math.round),i*4);
    col.set([B(base[0]),B(base[1]),B(base[2]),255],i*4);pat.set([B(s),B(w),ear?255:0,0],i*4)}
  return{fur,flow,col,pat}}
const h=(s)=>{const v=parseInt(s.slice(1),16);return[v>>16&255,v>>8&255,v&255].map(c=>Math.pow(c/255,2.2))};
export const COATS={
  akashiba:{name:'あか柴',base:h('#cf8a4a'),dark:h('#6a3c1c'),light:h('#ecc793'),belly:h('#f0dcbf'),nose:h('#a5642f'),earIn:h('#ecd2b8'),root:h('#d9b58a'),white:h('#f3e9da'),whiteOn:1,iris:[h('#55301a'),h('#331b0d')],noseSkin:h('#3a3230'),skin:h('#c98a80')}};
for(const k in COATS)COATS[k].white_=COATS[k].white;
