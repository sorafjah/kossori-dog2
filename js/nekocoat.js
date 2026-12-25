// 毛なみ：もとの形の座標から、毛の長さ・流れ・柄を決める（柄をかえれば別のネコになる）
import {clamp,smooth,lerp,norm,sub,dot,mul,mix,add} from './rig.js?v=2026-12-25g';
const H=(x,y,z)=>{let h=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(z,1274126177);h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
export const noise=(x,y,z)=>{const a=Math.floor(x),b=Math.floor(y),c=Math.floor(z),f=smooth(x-a),g=smooth(y-b),h=smooth(z-c),L=lerp;return L(L(L(H(a,b,c),H(a+1,b,c),f),L(H(a,b+1,c),H(a+1,b+1,c),f),g),L(L(H(a,b,c+1),H(a+1,b,c+1),f),L(H(a,b+1,c+1),H(a+1,b+1,c+1),f),g),h)};
const st=(a,b,x)=>smooth((x-a)/(b-a)),bump=(x,w)=>Math.exp(-x*x/(w*w));
export function coat(data,geo,c){const{n,pos,nor,tag,euv}=geo,HC=data.HC,bn=Object.fromEntries(data.bones.map(b=>[b.n,b])),fur=new Uint8Array(n*4),flow=new Int8Array(n*4),col=new Uint8Array(n*4),pat=new Uint8Array(n*4);
  const tail=[];for(let i=0;i<8;i++)tail.push(bn['tail'+i].h);tail.push(bn.tail7.t);
  const B=(v)=>Math.round(clamp(v)*255);
  for(let i=0;i<n;i++){const p=[pos[i*3],pos[i*3+1],pos[i*3+2]],N=[nor[i*3]/127,nor[i*3+1]/127,nor[i*3+2]/127],g=tag[i*3],inm=tag[i*3+1],ear=tag[i*3+2],[x,y,z]=p,ax=Math.abs(x),q=sub(p,HC),[hx,hy,hz]=q,hax=Math.abs(hx);
    let L=.11,lay=.80,f=[0,-.25,-1],s=0,w=0,pink=0,base=[...c.base],breath=0,ao=1;const nz=noise(x*2.2+9,y*2.2,z*2.2),n2=noise(x*6,y*6+4,z*6);
    const head=st(-.62,-.34,hz)*st(-.62,-.42,hy)*(g===1||g===2||g===0?1:0);
    // 胴
    const under=st(-.15,-.75,N[1])*(1-head);
    L=lerp(.105,.15,st(-.1,-.8,N[1]));f=[x*.25,-.38*st(.9,-.2,N[1]),-1];
    const side=st(.98,.75,N[1]);
    s=(.5+.5*Math.sin((z*1.0+y*.18+(nz-.5)*.34)*18.5))*side*st(1.35,1.75,y+n2*.15);s=lerp(s,1,bump(ax,.10)*st(.6,.9,N[1]));
    base=mix(base,c.belly,st(.2,-.7,N[1])*.7);
    breath=st(.95,.35,z)*st(-1.7,-1.1,z)*(g===0?1:.0);
    if(c.white){const chest=st(.72,1.02,z)*st(.05,.5,N[2]+.25*(2.1-y))*st(.42,.26,ax);w=Math.max(w,chest,st(-.45,-.8,N[1]))}
    // むね・首
    const nk=st(.75,1.25,z);L=lerp(L,.17,nk*st(-.2,.4,N[2]));f=mix(f,[x*.3,-1,-.35],nk*st(.1,.6,N[2]+.3*-N[1]));
    // しっぽ
    if(g===7||z<-1.72&&g!==5&&g!==6){let bt=0,bd=9,bi=0;for(let k=0;k<8;k++){const d=sub(tail[k+1],tail[k]),e=sub(p,tail[k]),t=clamp(dot(e,d)/dot(d,d)),r=Math.hypot(...sub(e,mul(d,t)));if(r<bd){bd=r;bt=k+t;bi=k}}
      const k=st(.1,.8,bt);f=mix(f,sub(tail[bi+1],tail[bi]),k);L=lerp(L,.15,k);lay=lerp(lay,.62,k);s=lerp(s,.5+.5*Math.sin(bt*5.6+(nz-.5)),k);s=Math.max(s,st(6.6,7.3,bt));base=mix(base,c.base,k);if(k>.5){w*=0}}
    // 足
    if(g>=3&&g<=6){const k=st(1.75,1.35,y),fr=g<5;f=mix(f,norm([0,-1,fr?0:.15]),k);L=lerp(L,fr?.06:.065,k);lay=lerp(lay,.86,k);s=lerp(s,(.5+.5*Math.sin(y*19+(nz-.5)*2.5))*.95*st(.4,-.5,x>0?-N[0]:N[0]),st(1.75,1.45,y));
      const sock=fr?.62:.42;w=Math.max(w*(1-k)*(fr?st(-.2,.5,x>0?-N[0]:N[0])*.6+.4:1),c.white?st(sock+.08,sock-.03,y+(nz-.5)*.25):0);
      if(y<.34){const k=st(.36,.16,y);f=mix(f,[0,-.35,1],k);L=lerp(L,.032,k);if(N[1]<-.55&&y<.12){const cx=x>0?1:-1,ox=x-cx*(fr?.37:.38),oz=z-(fr?.97:-1.34);const main=Math.hypot(ox/.105,oz/.085)<1,tz=oz-.215+Math.abs(ox)*.5,toe=Math.abs(tz)<.055;if(main||toe){pink=1;L=0}else L=.02}}}
    // 頭
    if(head>.01){const nose=[0,-.03,.62];let hf=norm(sub(q,nose)),l=.05;
      l=lerp(l,.13,st(.15,-.2,hz)*st(-.05,.45,hax));l=lerp(l,.10,st(.05,-.35,hz));
      const mz=Math.hypot(hx*1.05,hy+.13,(hz-.42)*.9);l=lerp(.014,l,st(.16,.42,mz));
      const eye=Math.hypot(hax-.178,hy-.03,hz-.40);l=lerp(.004,l,st(.115,.34,eye));
      if(hy<-.2)hf=norm(add(hf,[0,-.4,-.3]));
      let hs=0,hb=[...c.base];
      // ひたいの M と たてじま
      const fh=st(.13,.24,hy)*st(.42,.30,hax);hs=Math.max(hs,fh*(.5+.5*Math.cos(hax*2*Math.PI/(.135+.05*st(.2,.45,hy))))*(.6+.4*n2)*1.05);
      hs=Math.max(hs,bump(hy-.155-.25*(hax-.17),.028)*st(.07,.12,hax)*st(.32,.26,hax)*.95);
      // ほおの線
      const ch=st(.27,.33,hax)*st(.38,.2,hz);hs=Math.max(hs,ch*bump(hy-.02+(.32-hz)*.18+(nz-.5)*.05,.034),ch*bump(hy+.15+(.32-hz)*.10+(nz-.5)*.08,.036)*.9);
      hs=Math.max(hs,st(.02,-.25,hz)*(.5+.5*Math.sin(hz*20+nz*2))*st(-.1,.1,hy));
      // 目のまわりは明るく
      const ring=bump(eye-.155,.045);hb=mix(hb,c.light,clamp(ring*.95));hs*=1-ring*.8;
      hb=mix(hb,c.nose,bump(hax,.10)*st(-.06,.02,hy)*st(.24,.14,hy)*.35);hb=mix(hb,c.light,st(.05,-.2,hy)*st(-.1,.3,hz)*.6);
      let hw=0;if(c.white){hw=Math.max(st(.30,.235,Math.hypot(hx*1.0,(hy+.18)*1.05,(hz-.42)*.75)),st(.062,.03,hax+hy*.12+(n2-.5)*.03)*st(.30,.22,hy)*st(.15,.3,hz),st(-.22,-.30,hy)*st(-.35,.05,hz))}
      if(hy<-.26&&(g===0||hz<.2))l=Math.max(l,.12*st(-.26,-.36,hy));L=lerp(L,l,head);f=mix(f,hf,head);s=lerp(s,hs,head);base=mix(base,hb,head);w=lerp(w,hw,head);lay=lerp(lay,.80,head);breath*=1-head}
    if(ear){const u=euv[i*2]/127,v=euv[i*2+1]/127,inn=ear===2;w=0;s=0;breath=0;f=[0,1,0];const bo=data.bones.find(b=>b.n===(x>0?'earL':'earR'));f=norm(sub(bo.t,bo.h));
      if(inn){L=lerp(.0,.07,st(.35,.9,Math.abs(u))*st(.8,.1,v));L=Math.max(L,.13*st(.30,-.05,v));base=[...c.earIn];pink=.55*st(-.1,.25,v)*(1-st(.6,1,Math.abs(u))*.5);lay=.55;f=norm(add(f,[Math.sign(u||1)*(x>0?-1:1)*.0-Math.sign(x)*.1,0,.9]));ao=lerp(.62,1,st(-.05,.6,v))}
      else{L=lerp(.06,.022,st(0,.6,v));lay=.85;base=mix(c.base,c.dark,.25+.6*st(.6,1,v)+.3*st(.7,1,Math.abs(u)))}}
    if(inm&&!ear){pink=1;L=0;w=0;s=0;ao=.75}
    // 体の表面にそわせる
    f=sub(f,mul(N,dot(f,N)));f=norm(f);
    if(g===1||g===2)ao=Math.min(ao,1);
    fur.set([B(L/.2),B(lay),B(pink),B(ao)],i*4);flow.set([f[0]*127,f[1]*127,f[2]*127,breath*127].map(Math.round),i*4);
    col.set([B(base[0]),B(base[1]),B(base[2]),255],i*4);pat.set([B(s),B(w),ear?255:0,0],i*4)}
  return{fur,flow,col,pat}}
const h=(s)=>{const v=parseInt(s.slice(1),16);return[v>>16&255,v>>8&255,v&255].map(c=>Math.pow(c/255,2.2))};
export const COATS={
  kijishiro:{name:'キジシロ',base:h('#a38a6c'),dark:h('#41342a'),light:h('#d9c4a4'),belly:h('#cdb491'),nose:h('#a8744e'),earIn:h('#e6cdb8'),root:h('#5d5148'),white:h('#dcd6cb'),whiteOn:1,iris:[h('#a9b34e'),h('#c98f2c')],noseSkin:h('#c9776c'),skin:h('#d79a8c')}};
for(const k in COATS)COATS[k].white_=COATS[k].white;
