/* Living backgrounds: scenes drawn in code, or any picture, screened as ASCII over a tint, halftone dots or
   pixels in two or three colours, with slow movement. Made for the Motion Library.
   See README.md in this folder.

   One shared WebGL canvas draws every frame in two passes, and each frame copies the result into its own 2D
   canvas:
     pass 1 draws the scene's light at two samples per screen cell (red = light, green = glow in the accent);
     pass 2 screens it (ASCII, halftone or pixels) in the background, accent and ink colours.
   A scene is a GLSL function  vec2 scene(vec2 p)  returning (light, glow), both 0 to 1. p.x runs across the
   frame centred on 0 (A()/2 each side, A() being width over height); p.y runs from 0 at the top to 1 at the
   bottom. Scenes read the time uT in seconds and nothing else that changes, so a given time always gives the
   same frame. */
(function(){
'use strict';

var VS='attribute vec2 aP;varying vec2 vUv;void main(){vUv=vec2(aP.x*.5+.5,.5-aP.y*.5);gl_Position=vec4(aP,0.,1.);}';

/* ---------- shared GLSL for every scene ---------- */
var PRELUDE=[
'precision highp float;',
'varying vec2 vUv;',
'uniform vec2 uFrame;',
'uniform float uT;',
'uniform vec3 uCam;',
'float A(){return uFrame.x/uFrame.y;}',
'float sat(float x){return clamp(x,0.,1.);}',
'float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}',
'vec2 hash2(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}',
'float noise(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),u.x),u.y);}',
'float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*noise(p);p=p*2.02+vec2(17.1,3.7);a*=.5;}return s/.97;}',
'float ridge(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){float n=1.-abs(2.*noise(p)-1.);s+=a*n*n;p=p*2.03+vec2(3.1,9.7);a*=.5;}return s;}',
/* sky light, brighter toward the horizon line hy */
'float skyg(float y,float hy,float top,float hor){return mix(hor,top,pow(sat((hy-y)/hy),.7));}',
/* a sun or moon: x = light added, y = the disc (for the glow channel) */
'vec2 sunv(vec2 p,vec2 c,float r){float d=length(p-c),disc=smoothstep(r,r*.9,d);return vec2(disc+.32*exp(-d*8.)+.14*exp(-d*2.5),disc);}',
/* drifting clouds between heights y0 and y1 */
'float cloud(vec2 p,float y0,float y1,float sc,float th){float b=smoothstep(y0,mix(y0,y1,.3),p.y)*(1.-smoothstep(mix(y0,y1,.7),y1,p.y));return smoothstep(th,th+.2,fbm(vec2(p.x*sc-uT*.012,p.y*sc*2.6)))*b;}',
/* light across a rough surface (rock, turf, sand): about -1 to 1 */
'float relief(vec2 p){return clamp((fbm(p+vec2(.11,-.08))-fbm(p))*7.,-1.,1.);}',
/* the top edge of a mountain range at x */
'float ridgeY(float x,float base,float amp,float f,float s){return base-amp*ridge(vec2(x*f+s,s));}',
/* a rank of pines standing on the line yb: 1 inside a tree */
'float pines(float x,float y,float yb,float sp,float h,float s){float c=floor(x/sp),inside=0.;for(int k=-1;k<=1;k++){float id=c+float(k),jx=(id+.5+(hash(vec2(id,s))-.5)*.7)*sp,th=h*(.6+.4*hash(vec2(s,id))),top=yb-th,rel=(y-top)/th;if(rel<0.||rel>1.1)continue;float r=min(rel,1.),hw=th*.19*r*(.62+.38*fract(r*6.))+.0015;if(abs(x-jx)<hw||(rel>1.&&abs(x-jx)<th*.02))inside=1.;}return inside;}',
/* twinkling stars, dens per unit of height */
'float stars(vec2 p,float dens){vec2 g=p*dens,id=floor(g),f=fract(g)-.5,o=hash2(id)-.5;float b=hash(id+7.);if(b<.82)return 0.;float tw=.55+.45*sin(uT*(.8+2.*hash(id+3.))+hash(id)*6.28);return smoothstep(.28,0.,length(f-o*.6))*(b-.82)/.18*tw*1.5;}',
/* a band of the Milky Way across the sky */
'float milky(vec2 p){vec2 d=normalize(vec2(1.,-.5));float dist=abs(dot(p-vec2(0.,.34),vec2(-d.y,d.x)));float band=exp(-pow(dist/.12,2.));float det=fbm(p*5.+3.)*.65+fbm(p*15.)*.35;float lanes=smoothstep(.48,.66,fbm(p*6.5+11.));return band*(.12+.6*det)*(1.-.65*lanes);}',
/* a falling star every nine seconds */
'float meteor(vec2 p){float cyc=floor(uT/9.),age=uT-cyc*9.;if(age>1.)return 0.;vec2 a0=vec2((hash(vec2(cyc,1.))-.6)*A()*.7,.06+.18*hash(vec2(cyc,2.))),dir=normalize(vec2(1.,.42)),rel=p-(a0+dir*age*.42);float al=dot(rel,dir),ac=abs(dot(rel,vec2(-dir.y,dir.x)));return smoothstep(.0025,0.,ac)*smoothstep(-.14,0.,al)*step(al,0.)*(1.-age);}',
/* falling snow in three depths */
'float snow(vec2 p){float s=0.;for(int i=0;i<3;i++){float fi=float(i),sc=46.-fi*12.;vec2 u=(p+vec2(.04*sin(uT*.35+fi*2.)+uT*.008,-uT*(.028+.022*fi)))*sc,id=floor(u),f=fract(u)-.5,o=(hash2(id+fi*9.)-.5)*.6;s=max(s,step(.5,hash(id+fi*3.))*smoothstep(.14+fi*.04,0.,length(f-o)));}return s;}',
/* slanted rain streaks */
'float rain(vec2 p){vec2 r=vec2(p.x+p.y*.16,p.y);float c=floor(r.x*150.),fx=abs(fract(r.x*150.)-.5),on=step(.7,hash(vec2(c,3.))),hd=fract(uT*(.55+.3*hash(vec2(c,4.)))+hash(vec2(c,5.)))*1.3-.15,dy=hd-p.y;return on*smoothstep(.07,0.,dy)*step(0.,dy)*smoothstep(.22,0.,fx);}',
/* fireflies between heights y0 and y1: x = light, y = glow */
'vec2 flies(vec2 p,float y0,float y1){float L=0.;for(int i=0;i<20;i++){float fi=float(i);vec2 c=vec2((hash(vec2(fi,1.))-.5)*A()*1.05+.04*sin(uT*(.18+.2*hash(vec2(fi,3.)))+fi),mix(y0,y1,hash(vec2(fi,2.)))+.025*sin(uT*(.25+.2*hash(vec2(fi,4.)))+fi*2.));float pu=pow(max(0.,sin(uT*(.6+.6*hash(vec2(fi,5.)))+fi*1.7)),3.),d=length(p-c);L=max(L,(smoothstep(.006,0.,d)+.4*exp(-d*70.))*pu);}return vec2(L,L);}',
/* embers rising */
'vec2 embers(vec2 p){float L=0.;for(int i=0;i<18;i++){float fi=float(i),y=1.05-fract(uT*(.05+.04*hash(vec2(fi,2.)))+hash(vec2(fi,1.)))*1.15;vec2 c=vec2((hash(vec2(fi,3.))-.5)*A()+.03*sin(uT*.9+fi*2.3),y);float d=length(p-c);L=max(L,smoothstep(.004,0.,d)+.3*exp(-d*90.));}return vec2(L,L);}',
/* a band of mist at height y, w thick, drifting */
'float mist(vec2 p,float y,float w){return smoothstep(.38,.75,fbm(vec2(p.x*2.2-uT*.018,p.y*6.)))*exp(-pow((p.y-y)/w,2.));}',
/* distance from p to the segment a-b */
'float seg(vec2 p,vec2 a,vec2 b){vec2 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h);}',
/* six birds crossing the upper sky, wings beating: 1 on a bird */
'float birds(vec2 p){float c=0.;for(int i=0;i<6;i++){float fi=float(i),sp=.014+.012*hash(vec2(fi,1.)),x=-A()*.5-.1+fract(uT*sp+hash(vec2(fi,2.)))*(A()+.2),y=.08+.3*hash(vec2(fi,3.))+.015*sin(uT*.4+fi*1.7),s=.011+.009*hash(vec2(fi,4.));vec2 q=(p-vec2(x,y))/s;float f=.6*sin(uT*(4.+2.*hash(vec2(fi,5.)))+fi*3.);float d=min(seg(q,vec2(-1.,-f),vec2(0.,.2)),seg(q,vec2(1.,-f),vec2(0.,.2)));c=max(c,smoothstep(.34,.08,d));}return c;}',
/* petals falling and turning as they drift: 1 on a petal */
'float petals(vec2 p){float s=0.;for(int i=0;i<12;i++){float fi=float(i),y=fract(uT*(.025+.02*hash(vec2(fi,1.)))+hash(vec2(fi,2.)))*1.2-.1,x=(hash(vec2(fi,3.))-.5)*A()*1.1+.06*sin(uT*.5+fi*2.)-.08*y;vec2 d=p-vec2(x,y);float a=uT*(.6+hash(vec2(fi,4.)))+fi;d=vec2(cos(a)*d.x-sin(a)*d.y,sin(a)*d.x+cos(a)*d.y);s=max(s,smoothstep(1.,.55,length(d/vec2(.011,.006))));}return s;}'
].join('\n');

var MAIN='\nvoid main(){vec2 p=vec2((vUv.x-.5)*A(),vUv.y);p=(p-vec2(0.,.5))/uCam.x+vec2(0.,.5)+uCam.yz;vec2 r=scene(p);gl_FragColor=vec4(sat(r.x),sat(r.y),0.,1.);}';

/* ---------- the scenes ---------- */
var SCENES=[
{id:'lake',name:'Mountain lake',group:'nature',desc:'Peaks and a still lake at sunrise',glsl:[
'vec2 scene(vec2 p){',
' float hy=.64,hw=A()*.5;vec2 q=p;float w=0.;',
' if(p.y>hy){w=1.;float d=p.y-hy;q.y=hy-d*1.15;q.x+=.006*sin(d*150.-uT*1.1)*sat(d*8.)+.004*(noise(vec2(p.x*30.,d*80.-uT*.5))-.5);}',
' vec2 sp=vec2(hw*.5,.44);',
' float L=skyg(q.y,hy,.4,.9);vec2 s=sunv(q,sp,.04);L+=s.x*.55;float g=s.y;',
' L=mix(L,.5+.3*(1.-q.y),cloud(q,.04,.42,1.7,.5)*.7);',
' float t1=ridgeY(q.x,.52,.32,1.2,2.);',
' if(q.y>t1){float sl=ridgeY(q.x+.005,.52,.32,1.2,2.)-ridgeY(q.x-.005,.52,.32,1.2,2.);L=.56+.16*sat(sl*40.)+.14*relief(q*vec2(9.,16.));if(q.y<t1+.035&&t1<.34)L=max(L,.82+.1*fbm(q*40.));g=0.;}',
' float t2=ridgeY(q.x,.61,.2,1.9,7.);',
' if(q.y>t2){float sl=ridgeY(q.x+.005,.61,.2,1.9,7.)-ridgeY(q.x-.005,.61,.2,1.9,7.);L=.3+.12*sat(sl*40.)+.12*relief(q*vec2(14.,24.));g=0.;}',
' float t3=hy-.02-.025*fbm(vec2(q.x*5.,1.))-.025*smoothstep(.5,.8,noise(vec2(q.x*60.,3.)));',
' if(q.y>t3){L=.12+.05*fbm(q*50.);g=0.;}',
' if(w>.5){float d=p.y-hy;L=L*.78+.05;L*=.9+.1*sin(d*420.-uT*1.4+noise(vec2(p.x*10.,d*30.))*5.);',
'  float gl=exp(-pow((p.x-sp.x)/(.03+.28*d),2.))*smoothstep(.55,.85,noise(vec2(p.x*110.,d*280.-uT*1.6)));L=max(L,gl*.95);g=max(g*.7,gl*.7);}',
' return vec2(L,g);',
'}'].join('\n')},

{id:'sea',name:'Open sea',group:'nature',desc:'Swells under a low, glittering sun',glsl:[
'vec2 scene(vec2 p){',
' float hy=.6,hw=A()*.5;vec2 sp=vec2(-hw*.25,hy-.06);float L,g=0.;',
' if(p.y<hy){L=skyg(p.y,hy,.3,.95);vec2 s=sunv(p,sp,.055);L+=s.x*.7;g=s.y;',
'  float n=fbm(vec2(p.x*1.3-uT*.006,p.y*11.));',
'  L=mix(L,.25+.5*exp(-length(p-sp)*3.),smoothstep(.5,.72,n)*smoothstep(.05,.2,p.y)*(1.-smoothstep(.45,.56,p.y)));}',
' else{float d=(p.y-hy)/(1.-hy),z=1./(d+.03);vec2 w=vec2(p.x*z,z);',
'  float wv=fbm(vec2(w.x*1.4+uT*.05,w.y*.9-uT*.35))*.6+.4*noise(vec2(w.x*5.,w.y*3.-uT*.8));',
'  L=.18+.26*(1.-d)+.24*(wv-.5)+.08*d;',
'  float pa=exp(-pow((p.x-sp.x)/(.02+.32*d),2.)),sk=smoothstep(.55,.85,noise(vec2(w.x*9.,w.y*7.-uT*1.8)));',
'  L=max(L,pa*(.45+.55*sk));g=pa*sk*.8;',
'  L=mix(L,.85,smoothstep(.012,0.,p.y-hy)*.6);}',
' return vec2(L,g);',
'}'].join('\n')},

{id:'forest',name:'Pine forest',group:'nature',desc:'Ranks of pines with fog drifting through',glsl:[
'vec2 scene(vec2 p){',
' float hw=A()*.5,L=skyg(p.y,.7,.5,.92);',
' vec2 v=p-vec2(hw*.6,-.15);float an=atan(v.x,v.y);',
' float rays=pow(.5+.5*sin(an*22.+uT*.04+sin(an*7.-uT*.03)),3.)*exp(-length(v)*1.3);',
' for(int i=0;i<4;i++){float fi=float(i),yb=.5+fi*.135+.02*sin(p.x*3.+fi),sp=.045+fi*.035,h=.2+fi*.13;',
'  if(p.y>yb||pines(p.x+fi*1.7,p.y,yb,sp,h,fi*13.)>.5)L=mix(.68,.07,fi/3.)+.04*fbm(p*60.);',
'  L=mix(L,.82-fi*.06,mist(p+vec2(fi*3.,0.),yb-.02,.05)*.6);}',
' L+=rays*.16;',
' return vec2(L,0.);',
'}'].join('\n')},

{id:'night',name:'Night sky',group:'nature',desc:'The Milky Way over dark hills',glsl:[
'vec2 scene(vec2 p){',
' float hy=.74,L=.05+.13*pow(sat(p.y/hy),3.);',
' L+=milky(p)+stars(p,150.)*.85+stars(p+.37,80.)*.5;',
' L=max(L,meteor(p));',
' float h1=hy-.07*fbm(vec2(p.x*1.8+4.,1.))-.03*sin(p.x*2.5+1.);',
' if(p.y>h1)L=.05+.025*fbm(p*30.);',
' float h2=hy+.07-.06*fbm(vec2(p.x*1.3+9.,2.));',
' if(p.y>h2)L=.02;',
' return vec2(L,0.);',
'}'].join('\n')},

{id:'meadow',name:'Dusk meadow',group:'nature',desc:'Wind in long grass, fireflies glowing',glsl:[
'vec2 scene(vec2 p){',
' float hy=.6,hw=A()*.5,L=skyg(p.y,hy,.25,.72),g=0.;',
' vec2 mp=vec2(-hw*.55,.24);float md=length(p-mp),moon=smoothstep(.032,.028,md);L+=moon*.65+.1*exp(-md*6.);g=moon*.5;',
' float cl=cloud(p,.04,.46,1.4,.5);L=mix(L,.36+.3*exp(-length(p-mp)*3.),cl*.7);',
' float far=hy-.035-.04*fbm(vec2(p.x*1.4,3.))-.07*smoothstep(.52,.78,fbm(vec2(p.x*6.,5.)));',
' if(p.y>far){L=.24+.08*relief(p*vec2(16.,30.));g=0.;}',
' float nr=hy+.07+.05*sin(p.x*2.1+1.)+.02*fbm(vec2(p.x*4.,2.));',
' if(p.y>nr){float d=p.y-nr,sw=.004*sin(uT*1.2+p.x*8.)+.003*sin(uT*.7+p.x*21.);',
'  float bl=noise(vec2((p.x+sw*(1.+d*12.))*240.,p.y*16.)),wind=.5+.5*sin(p.x*5.-uT+p.y*5.);',
'  L=.1+.2*bl*(.55+.45*wind)+.08*sat(d*3.);g=0.;}',
' vec2 f=flies(p,hy-.04,.95);L=max(L,f.x);g=max(g,f.y);',
' return vec2(L,g);',
'}'].join('\n')},

{id:'rain',name:'Rain on a lake',group:'nature',desc:'Soft rain and spreading rings',glsl:[
'vec2 scene(vec2 p){',
' float hy=.56,L=.3;',
' if(p.y<hy){L=skyg(p.y,hy,.3,.55);float c=fbm(vec2(p.x*1.1-uT*.015,p.y*3.2));L=mix(L,.62,smoothstep(.45,.72,c)*.5);L=mix(L,.22,smoothstep(.58,.8,c)*.35);}',
' float sh=hy-.015-.045*fbm(vec2(p.x*2.4,4.))-.03*smoothstep(.55,.8,noise(vec2(p.x*34.,2.)));',
' if(p.y>sh&&p.y<=hy)L=.16+.06*relief(p*vec2(30.,40.));',
' if(p.y>hy){float d=(p.y-hy)/(1.-hy);L=.26+.14*(1.-d)+.05*noise(vec2(p.x*6.,p.y*70.));',
'  vec2 u=vec2(p.x,(p.y-hy)*3.)*8.,id=floor(u),f=fract(u)-.5,o=(hash2(id)-.5)*.4;',
'  float P=1.3+hash(id+5.),ph=fract(uT/P+hash(id));L+=smoothstep(.06,0.,abs(length(f-o)-ph*.45))*(1.-ph)*.32;}',
' L=mix(L,.78,rain(p)*.55);',
' return vec2(L,0.);',
'}'].join('\n')},

{id:'snow',name:'Snowfall',group:'nature',desc:'Snow falling on pines and peaks',glsl:[
'vec2 scene(vec2 p){',
' float L=skyg(p.y,.6,.6,.84),m=ridgeY(p.x,.52,.22,1.3,5.);',
' if(p.y>m)L=.84-.16*smoothstep(0.,.12,p.y-m)+.13*relief(p*vec2(10.,18.));',
' for(int i=0;i<3;i++){float fi=float(i),yb=.66+fi*.11,hill=yb-.035*sin(p.x*2.+fi*2.)-.02*fbm(vec2(p.x*3.,fi));',
'  if(p.y>hill)L=.93-.03*fi+.04*fbm(p*25.);',
'  if(pines(p.x+fi*3.1,p.y,hill+.012,.04+fi*.03,.11+fi*.08,fi*7.+2.)>.5)L=.24-.07*fi+.22*smoothstep(.62,.9,noise(p*vec2(220.,110.)));}',
' L=mix(L,1.,snow(p)*.9);',
' return vec2(L,0.);',
'}'].join('\n')},

{id:'dunes',name:'Desert dunes',group:'nature',desc:'Sharp crests, heat shimmer, blowing sand',glsl:[
'float dh(vec2 w){float n=noise(vec2(w.x*.9+.7*noise(w*.35),w.y*1.7));return 1.-abs(2.*n-1.);}',
'vec2 scene(vec2 p){',
' float hy=.5,hw=A()*.5,L=skyg(p.y,hy,.5,.95),g=0.;',
' vec2 s=sunv(p,vec2(-hw*.5,.24),.045);L+=s.x*.45;g=s.y;',
' L=mix(L,.8,cloud(p,.05,.3,1.2,.62)*.4);',
' float sk=hy-.025*dh(vec2(p.x*6.,2.))-.012*noise(vec2(p.x*20.,1.));',
' if(p.y>sk){',
'  vec2 q=p;q.x+=.0035*sin(p.y*240.+uT*3.)*exp(-pow((p.y-hy)/.04,2.));',
'  float d=sat((q.y-hy)/(1.-hy)),z=1./(d+.04);vec2 w=vec2(q.x*z*1.1,z*1.4);',
'  float h0=dh(w),sh=(dh(w-vec2(.04,0.))-h0)*13.+(dh(w-vec2(0.,.04))-h0)*4.;',
'  L=.5+.38*clamp(sh,-1.,1.)+.08*h0+.035*sin(w.y*46.+w.x*9.)*(1.-d*.5);',
'  L+=smoothstep(.62,.88,noise(vec2(w.x*3.-uT*.6,w.y*14.)))*.12*h0;',
'  L=mix(L,.86,exp(-d*12.)*.45);g=0.;}',
' return vec2(L,g);',
'}'
].join('\n')},

{id:'clouds',name:'Above the clouds',group:'nature',desc:'A sea of cloud and a few peaks',glsl:[
'vec2 scene(vec2 p){',
' float hy=.5,hw=A()*.5,L=skyg(p.y,hy,.42,.97),g=0.;',
' vec2 sp=vec2(-hw*.45,hy-.06),s=sunv(p,sp,.042);L+=s.x*.6;g=s.y;',
' L=mix(L,.85,cloud(p,.04,.3,1.,.6)*.35);',
' float pk=ridgeY(p.x,hy+.06,.22,2.,3.);',
' if(p.y>pk){float sl=ridgeY(p.x+.004,hy+.06,.22,2.,3.)-ridgeY(p.x-.004,hy+.06,.22,2.,3.);L=.3+.25*sat(-sl*50.)+.12*relief(p*vec2(14.,22.));g=0.;}',
' if(p.y>hy-.02){float d=sat((p.y-hy)/(1.-hy)),z=1./(d+.07);vec2 w=vec2(p.x*z*.6+uT*.01,z*.45+uT*.005);',
'  float b=fbm(w*1.2),bl=clamp((fbm(w*1.2+vec2(.09,.05))-b)*-6.,-1.,1.);',
'  float Lc=.42+.32*smoothstep(.3,.75,b)+.22*bl+.18*exp(-length(p-sp)*2.2)-.08*d;',
'  float k=smoothstep(hy-.02,hy+.02,p.y+.035*(b-.5));L=mix(L,Lc,k);g*=1.-k;}',
' return vec2(L,g);',
'}'
].join('\n')},

{id:'aurora',name:'Aurora',group:'nature',desc:'Northern lights over a still lake',glsl:[
'vec2 scene(vec2 p){',
' float hy=.66;vec2 q=p;float w=0.;',
' if(p.y>hy){w=1.;q.y=hy-(p.y-hy)*1.25;q.x+=.004*sin(p.y*160.-uT*1.2);}',
' float L=.04+.1*pow(sat(q.y/hy),2.),g=0.;',
' L+=stars(q,140.)*.7;',
' for(int i=0;i<3;i++){float fi=float(i),ln=.14+fi*.08+.06*sin(q.x*1.7+fi*1.9+uT*.05)+.03*sin(q.x*4.1-uT*.08+fi*3.);',
'  float dy=q.y-ln,rays=smoothstep(.3,.8,fbm(vec2(q.x*30.+uT*.1*(fi+1.),fi*5.+q.y*2.)));',
'  float a=smoothstep(-.006,.008,dy)*exp(-max(dy,0.)*(12.-fi*3.))*(.25+.75*rays)*(.7-fi*.15);L+=a*.5;g=max(g,a*.8);}',
' float h=hy-.045*fbm(vec2(q.x*2.,7.))-.035*smoothstep(.5,.8,noise(vec2(q.x*26.,3.)));',
' if(q.y>h){L=.035;g=0.;}',
' if(w>.5){L=L*.55+.02;g*=.55;}',
' return vec2(L,g);',
'}'
].join('\n')},

{id:'sounion',name:'Temple on a sea cliff',group:'arch',desc:'Columns on a cliff above a sunset sea',glsl:[
'vec2 scene(vec2 p){',
' float hy=.62,hw=A()*.5;vec2 sp=vec2(-hw*.5,hy-.035);float L,g=0.;',
' if(p.y<hy){L=skyg(p.y,hy,.32,.95);vec2 s=sunv(p,sp,.05);L+=s.x*.65;g=s.y;',
'  float n=fbm(vec2(p.x*1.2-uT*.006,p.y*10.));L=mix(L,.3+.45*exp(-length(p-sp)*3.),smoothstep(.52,.72,n)*smoothstep(.04,.18,p.y)*(1.-smoothstep(.42,.55,p.y)));}',
' else{float d=(p.y-hy)/(1.-hy),z=1./(d+.03);vec2 w=vec2(p.x*z,z);float wv=fbm(vec2(w.x*1.3+uT*.04,w.y*.8-uT*.3));L=.2+.25*(1.-d)+.2*(wv-.5);',
'  float pa=exp(-pow((p.x-sp.x)/(.02+.3*d),2.)),sk=smoothstep(.55,.85,noise(vec2(w.x*8.,w.y*7.-uT*1.6)));L=max(L,pa*(.4+.55*sk));g=pa*sk*.7;}',
' float top=.575-.025*fbm(vec2(p.x*4.,2.)),xl=hw*.02-(p.y-top)*.45+.05*(fbm(vec2(p.y*9.,4.))-.5);',
' if(p.y>top&&p.x>xl){L=.13+.1*relief(p*vec2(10.,22.))+.2*smoothstep(.025,0.,p.x-xl)*sat(1.-(p.y-top)*2.);g=0.;}',
' if(p.y>hy&&p.x<xl&&p.x>xl-.03)L=max(L,.5*smoothstep(.03,0.,xl-p.x)*(.5+.5*noise(vec2(p.y*60.,uT*.8))));',
' float tx=hw*.1,tw=max(hw*.62,.16),tb=.553,n=min(13.,floor(tw/.034)),stp=tw/n;',
' if(p.x>tx-.008&&p.x<tx+tw+.008&&p.y>tb-.016&&p.y<.585){L=.13+.05*step(.5,fract((tb-p.y)/.0055));g=0.;}',
' for(int i=0;i<14;i++){float fi=float(i);if(fi>n)break;float cx=tx+fi*stp,hc=hash(vec2(fi,7.));if(hc<.14)continue;',
'  float ht=.13*(hc<.34?.45+.35*hash(vec2(fi,8.)):1.),ct=tb-.016-ht,cw=.0075*(1.+.15*(p.y-ct)/ht);',
'  if(abs(p.x-cx)<cw&&p.y>ct&&p.y<tb-.016){float u=(p.x-cx)/cw;L=.09+.18*sat(-u)+.025*cos(u*11.);g=0.;}',
'  if(hc>=.34&&abs(p.x-cx)<cw*1.7&&p.y>ct-.007&&p.y<=ct){L=.15;g=0.;}}',
' float et=tb-.016-.13;',
' if(p.x>tx-.006&&p.x<tx+stp*min(n,5.)+.006&&p.y>et-.03&&p.y<et-.007){L=.12+.05*step(.5,fract(p.x*110.));g=0.;}',
' return vec2(L,g);',
'}'].join('\n')},

{id:'ruins',name:'Ruins under the stars',group:'arch',desc:'Three columns and a ruined city at night',glsl:[
'vec2 scene(vec2 p){',
' float hy=.74,hw=A()*.5,L=.05+.13*pow(sat(p.y/hy),3.);',
' L+=milky(p)*.9+stars(p,150.)*.8;L=max(L,meteor(p));',
' float bx=floor(p.x*14.),fx=fract(p.x*14.),bh=.03+.05*hash(vec2(bx,2.));',
' float dome=hash(vec2(bx,4.))>.82?.035*sqrt(sat(1.-pow((fx-.5)*2.2,2.))):0.;',
' float arch=(hash(vec2(bx,6.))>.7&&p.y>hy-bh*.7&&abs(fx-.5)<.22)?1.:0.;',
' if(p.y>hy-bh-dome&&arch<.5)L=.09+.03*fbm(p*40.);',
' L=mix(L,.22,mist(p,hy+.02,.04)*.6);',
' if(p.y>hy+.03-.03*fbm(vec2(p.x*3.,1.)))L=.04+.03*fbm(p*25.);',
' float cx0=hw*.22,sp=.11,top=.2,base=hy+.05,cw=.03;',
' for(int i=0;i<3;i++){float cx=cx0+float(i)*sp,w=cw*(1.-.1*(base-p.y)/(base-top));',
'  if(abs(p.x-cx)<w&&p.y>top&&p.y<base){float u=(p.x-cx)/w;L=.07+.16*sat(u)+.035*cos(u*13.)+.05*relief(p*vec2(20.,60.));}',
'  if(abs(p.x-cx)<cw*1.45&&p.y>top-.014&&p.y<=top)L=.13+.05*step(.5,fract(p.y*300.));',
'  if(abs(p.x-cx)<cw*1.35&&p.y>base-.012&&p.y<base+.02)L=.1;}',
' if(p.x>cx0-.035&&p.x<cx0+2.*sp+.035-.025*noise(vec2(p.y*140.,3.))&&p.y>top-.08&&p.y<top-.014){float ey=(top-.014-p.y)/.066;',
'  L=.09+.08*step(.66,ey)+.05*step(.5,fract(p.x*140.))*step(ey,.33)+.03*fbm(p*50.);}',
' return vec2(L,0.);',
'}'].join('\n')},

{id:'arch',name:'Ruined arch',group:'arch',desc:'A broken bridge and cypresses on a misty lake',glsl:[
'vec2 scene(vec2 p){',
' float hy=.66,hw=A()*.5;vec2 q=p;float w=0.;',
' if(p.y>hy){w=1.;float d=p.y-hy;q.y=hy-d*1.1;q.x+=.005*sin(d*170.-uT)*sat(d*7.);}',
' vec2 sp=vec2(hw*.62,.53);float L=skyg(q.y,hy,.45,.95),g=0.;vec2 s=sunv(q,sp,.03);L+=s.x*.55;g=s.y;',
' L=mix(L,.75,cloud(q,.03,.36,1.4,.55)*.4);',
' float hl=ridgeY(q.x,.62,.13,1.,6.);if(q.y>hl){L=.62+.08*relief(q*vec2(10.,20.));g=0.;}',
' float hn=hy-.01-.04*fbm(vec2(q.x*2.,8.));if(q.y>hn&&q.x>hw*.1){L=.48+.08*relief(q*vec2(16.,30.));g=0.;}',
' // a ruined Roman bridge of three arches standing in the water, its right end fallen away',
' float ar=.055,pw=.03,bay=2.*ar+pw,a0=hw*.02,a1=a0+3.*bay+pw,top=hy-.13+max(0.,q.x-(a1-.09))*1.6+.014*noise(vec2(q.x*80.,1.));',
' if(q.x>a0&&q.x<a1&&q.y>top&&q.y<hy+.002){float bx=mod(q.x-a0-pw,bay)-ar;vec2 o=vec2(bx,q.y-(hy-.045));bool open=q.x>a0+pw&&abs(o.x)<ar&&(o.y>0.||dot(o,o)<ar*ar);',
'  if(!open){L=.2+.1*relief(q*vec2(30.,30.))+.06*step(.5,fract((hy-q.y)*90.));g=0.;}}',
' // the near shore and its cypresses, each a tall dark flame',
' float sh=hy-.012-.02*fbm(vec2(q.x*4.,3.));',
' if(q.x<-hw*.15&&q.y>sh){L=.2+.06*relief(q*vec2(30.,40.));g=0.;}',
' for(int i=0;i<5;i++){float fi=float(i),cx=-hw*.95+fi*hw*.16+.03*hash(vec2(fi,1.)),ht=.17+.12*hash(vec2(fi,2.)),cd=.02+.008*hash(vec2(fi,3.));',
'  float rel=(sh+.005-q.y)/ht;if(rel>0.&&rel<1.&&abs(q.x-cx)<cd*pow(1.-rel,.75)*min(1.,rel*7.)){L=.12+.08*relief(q*vec2(60.,25.));g=0.;}}',
' if(w>.5){L=L*.82+.06;L=mix(L,.85,mist(p,hy+.03,.05)*.5);}else{L=mix(L,.85,mist(p,hy-.02,.03)*.35);}',
' return vec2(L,g);',
'}'
].join('\n')}
];

/* any picture as a scene, with levels set from its own light and one moving layer on top.
   Kind: a full scene (uInk 0), or an ink drawing on white (uInk 1) whose white ground becomes the style's
   background in every style (uNeg flips it on a dark ground). Fit, when the frame is narrower than the picture
   (9:16 from a 16:9 picture): 0 cover, cut at uFocus; 1 full width at the bottom; 2 full width at the top;
   1 and 2 keep the middle 65% of its width; 3 and 4 the two outer quarters, kept at the frame's edges, at the bottom or the top. uWater is a height in the
   picture, 0 at its top. */
var IMAGE_GLSL=[
'uniform sampler2D uImg;uniform vec2 uIs,uLevels,uSp;uniform float uFocus,uLayer,uWater,uFit,uInk,uNeg;',
'vec2 scene(vec2 p){',
' float fa=A(),ia=uIs.x/uIs.y,k=min(1.,fa/ia),v=max(.25,k*.5),cw=max(.65,k),h=uFit>2.5?.5/v*k:k/cw,y0=0.,top=0.;',
' if(ia<=fa+.001||uFit<.5){h=1.;}',
' if(uFit>.5&&uFit<1.5||uFit>2.5&&uFit<3.5){y0=1.-h;}else if(uFit>.5){top=1.;}',
' vec2 uv=vec2(p.x/fa+.5,p.y);float wy=y0+uWater*h;',
' if(uLayer>.5&&uLayer<1.5&&p.y>wy){float d=p.y-wy;uv.x+=.0028*sin(d*260.-uT*1.5)*sat(d*12.);uv.y+=.0012*sin(p.x*80.+uT*1.1)*sat(d*12.);}',
' if(uLayer>7.5&&uLayer<8.5){float r=top>.5?sat(uv.y/h):sat((1.-uv.y)/h);uv.x+=r*r*(.009*sin(uT*.7+uv.x*5.)+.0035*sin(uT*1.9+uv.x*13.+uv.y*4.));}',
' if(uLayer>8.5&&uLayer<9.5){uv.x+=.006*sin(uT*.22+uv.y*7.);}',
' vec2 iv=uv,sc=vec2(1.);',
' if(ia>fa+.001){',
'  if(uFit<.5){iv.x=(uv.x-.5)*k+mix(k*.5,1.-k*.5,uFocus);sc.x=k;}',
'  else{iv.y=(uv.y-y0)/h;sc.y=1./h;if(uFit>2.5){iv.x=uv.x<.5?uv.x*2.*v:1.-(1.-uv.x)*2.*v;sc.x=2.*v;}else{iv.x=(uv.x-.5)*cw+.5;sc.x=cw;}}',
' }else{float q=ia/fa;iv.y=(uv.y-.5)*q+.5;sc.y=q;}',
' vec2 e=uSp*sc*.25;',
' vec3 c=(texture2D(uImg,clamp(iv-e,0.,1.)).rgb+texture2D(uImg,clamp(iv+vec2(e.x,-e.y),0.,1.)).rgb+texture2D(uImg,clamp(iv+vec2(-e.x,e.y),0.,1.)).rgb+texture2D(uImg,clamp(iv+e,0.,1.)).rgb)*.25;',
' float L=sat((dot(c,vec3(.299,.587,.114))-uLevels.x)/max(.05,uLevels.y-uLevels.x)),g=0.,P=uInk>.5?0.:1.;',
' if(uInk>.5&&(iv.x<0.||iv.x>1.||iv.y<0.||iv.y>1.))L=1.;',
' if(uLayer>1.5&&uLayer<2.5)L=mix(L,uInk>.5?1.:.85,mist(p,.72,.12)*.5);',
' else if(uLayer>2.5&&uLayer<3.5)L=mix(L,P,snow(p)*.9);',
' else if(uLayer>3.5&&uLayer<4.5)L=mix(L,uInk>.5?.2:.8,rain(p)*.55);',
' else if(uLayer>4.5&&uLayer<5.5)L=uInk>.5?min(L,1.-stars(p,150.)*.8*smoothstep(.6,.9,L)):max(L,stars(p,150.)*(1.-smoothstep(.25,.5,L))*.9);',
' else if(uLayer>5.5&&uLayer<6.5){vec2 f=flies(p,.35,.95);L=uInk>.5?min(L,1.-f.x):max(L,f.x);g=f.y;}',
' else if(uLayer>6.5&&uLayer<7.5){vec2 f=embers(p);L=uInk>.5?min(L,1.-f.x):max(L,f.x);g=f.y;}',
' else if(uLayer>9.5&&uLayer<10.5)L=mix(L,0.,birds(p));',
' else if(uLayer>10.5&&uLayer<11.5)L=mix(L,P,petals(p)*.9);',
' else if(uLayer>11.5&&uInk<.5)L=sat(L+(noise(vec2(p.x*90.,p.y*9.-uT*2.4))-.5)*.4*smoothstep(.45,.9,L));',
' if(uNeg>.5)L=1.-L;',
' return vec2(L,g);',
'}'].join('\n');
var LAYERS=[['none','None'],['water','Water'],['mist','Mist'],['snow','Snow'],['rain','Rain'],['stars','Stars'],['fireflies','Fireflies'],['embers','Embers'],
  ['sway','Wind sway'],['drift','Drift'],['birds','Birds'],['petals','Petals'],['flow','Falling water']];
var FITS={cover:0,bottom:1,top:2,'sides-bottom':3,'sides-top':4};

/* pictures you add (pictures/PROMPTS.md says how). Each loads from pictures/<id>.js the first time a frame shows it.
   kind 'scene': a full picture; 'ink': a drawing with open white space, whose ground stays the background.
   fit says how a 16:9 picture sits in a 9:16 frame; water is a height in the picture; focus is where cover cuts.
   Examples of the shape:
     {id:'my-waterfall',name:'Waterfall',kind:'scene',desc:'White water into a misty gorge',layer:'flow',focus:.49},
     {id:'my-meadow',name:'Wildflower edge',kind:'ink',desc:'Grasses along the bottom, open above',layer:'sway',fit:'bottom'} */
var PICTURES=[];
var PIC={};PICTURES.forEach(function(x){PIC[x.id]=x;});
var BASE=((document.currentScript&&document.currentScript.src)||'').replace(/[^\/]*$/,'');

/* ---------- the screen: pass 2 ---------- */
var GLYPHS=' .-=+xX8S0#@';
var SCREEN=[
'precision highp float;',
'varying vec2 vUv;',
'uniform sampler2D uSrc,uGly;',
'uniform vec2 uFrame,uOut,uCell;',
'uniform float uQ,uMode,uStr,uDark,uTint,uLv,uQuiet,uFe;',
'uniform vec3 uBg,uInk,uAcc;',
'uniform vec4 uBox;',
'float sat(float x){return clamp(x,0.,1.);}',
'float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}',
'vec2 src(vec2 fp){return texture2D(uSrc,vec2(fp.x/uFrame.x,1.-fp.y/uFrame.y)).rg;}',
/* how much ink a light value takes: light ink on a dark ground follows the light, dark ink on paper the shadow */
'float amt(float L){return pow(sat(uDark>.5?L:1.-L),1.35);}',
'vec3 tone(float a){a=sat(a);if(uTint>.5)return a<.5?mix(uBg,uAcc,a*2.):mix(uAcc,uInk,a*2.-1.);return mix(uBg,uInk,a);}',
'float bayer2(vec2 a){a=floor(a);return fract(dot(a,vec2(.5,a.y*.75)));}',
'float bayer4(vec2 a){return bayer2(.5*a)*.25+bayer2(a);}',
'vec2 rot(vec2 v,float a){float c=cos(a),s=sin(a);return vec2(c*v.x-s*v.y,s*v.x+c*v.y);}',
'void main(){',
' vec2 bp=vec2(gl_FragCoord.x,uOut.y-gl_FragCoord.y),fp=bp/uQ;vec3 col;',
' if(uMode<.5){',
/* ASCII over a tint: the picture underneath, compressed toward the ground, and one glyph per cell by light */
'  vec2 cq=uCell*uQ,id=floor(bp/cq),lp=bp-id*cq;',
'  vec2 s=src((id+.5)*uCell),sf=src(fp);float a=max(amt(s.x),s.y*.85),af=max(amt(sf.x),sf.y*.85);',
'  float lv=floor(sat(a)*(uLv-.001));',
'  float gm=texture2D(uGly,vec2((lv*cq.x+lp.x)/(uLv*cq.x),lp.y/cq.y)).a;',
'  col=mix(tone(af*.7),tone(min(1.,af*.7+.2+.15*a)),gm);',
'  col=mix(col,uAcc,sat(s.y)*.85*max(gm,.35));',
' }else if(uMode<1.5){',
/* halftone: a dot screen at 45 degrees, each dot sized by its own cell, on a grained ground */
'  float s=uCell.x,an=.7854,cov=0.,gl=0.,aa=0.;vec2 rp=rot(fp,an),b=floor(rp/s);',
'  for(int y=-1;y<=1;y++){for(int x=-1;x<=1;x++){vec2 cr=(b+vec2(float(x),float(y))+.5)*s,sv=src(rot(cr,-an));float a=max(amt(sv.x),sv.y*.85),r=s*.564*sqrt(sat(a))*(1.+.25*a*a),c=sat((r-length(rp-cr))*uQ+.5);if(c>cov){cov=c;gl=sv.y;aa=a;}}}',
'  vec3 ink=uTint>.5?mix(uAcc,uInk,smoothstep(.35,.95,aa)):uInk;',
'  col=mix(uBg,mix(ink,uAcc,sat(gl)),cov);',
'  col*=.96+.08*hash(floor(bp*.5));',
' }else{',
/* pixels: one block per cell, ordered dithering between six levels, a fine gap between blocks */
'  float s=uCell.x;vec2 id=floor(fp/s),l=fract(fp/s),sv=src((id+.5)*s);float a=max(amt(sv.x),sv.y*.85);',
'  col=mix(tone(floor(sat(a)*6.+bayer4(id))/6.),uAcc,sat(sv.y)*.8);',
'  if(l.x<.12||l.y<.12)col=mix(col,uBg,.55);',
' }',
' float att=1.;',
' if(uQuiet>0.&&uBox.z>uBox.x){vec2 d=max(max(uBox.xy-fp,fp-uBox.zw),0.);att=1.-uQuiet*(1.-smoothstep(0.,uFe,length(d)));}',
' float al=uStr*att;',
' gl_FragColor=vec4(col*al,al);',
'}'].join('\n');

/* ---------- WebGL plumbing ---------- */
var gl=null,glc=null,buf=null,screenP=null,progs={},fbos={},atlases={},imgs={},fontGen=0,cctx=null,ccache={};
function init(){
  if(gl!==null){return !!gl;}
  glc=document.createElement('canvas');glc.width=16;glc.height=16;
  try{gl=glc.getContext('webgl',{alpha:true,premultipliedAlpha:true,preserveDrawingBuffer:true,antialias:false,depth:false,stencil:false});}catch(e){gl=null;}
  if(!gl){gl=false;return false;}
  buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  screenP=program(SCREEN,'screen');
  if(!screenP){gl=false;return false;}
  if(document.fonts&&document.fonts.load){
    document.fonts.load('600 20px "JetBrains Mono"').then(function(){fontGen++;},function(){});
  }
  return true;
}
function shader(type,src,name){
  var s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){console.warn('Living backgrounds: '+name+' did not compile\n'+gl.getShaderInfoLog(s));return null;}
  return s;
}
function program(fs,name){
  var v=shader(gl.VERTEX_SHADER,VS,name),f=shader(gl.FRAGMENT_SHADER,fs,name);
  if(!v||!f){return null;}
  var p=gl.createProgram();gl.attachShader(p,v);gl.attachShader(p,f);gl.bindAttribLocation(p,0,'aP');gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS)){console.warn('Living backgrounds: '+name+' did not link\n'+gl.getProgramInfoLog(p));return null;}
  var u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);
  for(var i=0;i<n;i++){var a=gl.getActiveUniform(p,i);u[a.name]=gl.getUniformLocation(p,a.name);}
  return {p:p,u:u};
}
var BY={};SCENES.forEach(function(s){BY[s.id]=s;});
function sceneProgram(id){
  var key=imgs[id]?'image':id;
  if(key in progs){return progs[key];}
  var s=BY[key];
  progs[key]=key==='image'?program(PRELUDE+'\n'+IMAGE_GLSL+MAIN,'image'):(s?program(PRELUDE+'\n'+s.glsl+MAIN,s.id):null);
  return progs[key];
}
function texture(src,linear,w,h){
  var t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
  if(src){gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);}
  else{gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);}
  var m=linear?gl.LINEAR:gl.NEAREST;
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,m);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,m);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  return t;
}
function fbo(w,h){
  var k=w+'x'+h;
  if(fbos[k]){return fbos[k];}
  var t=texture(null,true,w,h),f=gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);
  return (fbos[k]={f:f,t:t});
}
/* the glyphs drawn at the exact cell size in screen pixels, so each one lands pixel for pixel */
function atlas(cw,ch){
  var k=cw+'x'+ch+'/'+fontGen;
  if(atlases[k]){return atlases[k];}
  var c=document.createElement('canvas');c.width=cw*GLYPHS.length;c.height=ch;
  var x=c.getContext('2d');
  x.fillStyle='#fff';x.textAlign='center';x.textBaseline='middle';
  x.font='600 '+Math.max(5,Math.round(ch*.8))+'px "JetBrains Mono","DM Mono",ui-monospace,monospace';
  for(var i=1;i<GLYPHS.length;i++){x.fillText(GLYPHS.charAt(i),i*cw+cw/2,ch*.54);}
  return (atlases[k]=texture(c,false));
}
function rgb(s){
  s=String(s||'#000').trim();
  if(ccache[s]){return ccache[s];}
  if(!cctx){cctx=document.createElement('canvas').getContext('2d');}
  cctx.fillStyle='#000';cctx.fillStyle=s;
  var v=cctx.fillStyle,r;
  if(v.charAt(0)==='#'){r=[parseInt(v.substr(1,2),16),parseInt(v.substr(3,2),16),parseInt(v.substr(5,2),16)];}
  else{var m=v.match(/[\d.]+/g)||[0,0,0];r=[+m[0],+m[1],+m[2]];}
  return (ccache[s]=r.map(function(n){return n/255;}));
}
function lum(c){return .2126*c[0]+.7152*c[1]+.0722*c[2];}
function draw(P){gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.drawArrays(gl.TRIANGLES,0,3);}
function u1(P,n,v){if(P.u[n]){gl.uniform1f(P.u[n],v);}}
function u2(P,n,a,b){if(P.u[n]){gl.uniform2f(P.u[n],a,b);}}
function u3(P,n,c){if(P.u[n]){gl.uniform3f(P.u[n],c[0],c[1],c[2]);}}
function u4(P,n,c){if(P.u[n]){gl.uniform4f(P.u[n],c[0],c[1],c[2],c[3]);}}

var MODES=[['ascii','ASCII'],['halftone','Halftone'],['pixels','Pixels']];
function cellOf(o){var c=Math.max(3,Math.round(o.cell||7));return o.mode==='ascii'?[c,Math.round(c*1.7)]:[c,c];}

/* one frame for one renderer */
function render(R){
  var o=R.o,pic=PIC[o.scene];
  if(pic&&!imgs[o.scene]){need(o.scene,R);R.ctx.clearRect(0,0,R.cv.width,R.cv.height);return;}
  var P=sceneProgram(o.scene);
  if(!P){R.ctx.clearRect(0,0,R.cv.width,R.cv.height);return;}
  var W=o.W,H=o.H,q=R.q,ow=R.cv.width,oh=R.cv.height,cell=cellOf(o);
  if(glc.width<ow||glc.height<oh){glc.width=Math.max(glc.width,ow);glc.height=Math.max(glc.height,oh);}
  var gw=Math.min(1024,Math.ceil(W/cell[0]*2)),gh=Math.min(1024,Math.ceil(H/cell[1]*2)),F=fbo(gw,gh),t=R.st;
  /* pass 1: the scene, with a slow drift of the camera */
  gl.bindFramebuffer(gl.FRAMEBUFFER,F.f);gl.viewport(0,0,gw,gh);gl.useProgram(P.p);
  u2(P,'uFrame',W,H);u1(P,'uT',t);
  u3(P,'uCam',[1.035+.012*Math.sin(t*.045),.01*Math.sin(t*.031),.006*Math.sin(t*.023)]);
  var im=imgs[o.scene];
  if(im){
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,im.t);if(P.u.uImg){gl.uniform1i(P.u.uImg,0);}
    u2(P,'uIs',im.w,im.h);u2(P,'uLevels',im.lv[0],im.lv[1]);
    var d=pic||o,ink=!!pic&&pic.kind==='ink',dark=lum(rgb(o.ink))>lum(rgb(o.bg));
    u1(P,'uFocus',d.focus==null?.5:d.focus);u1(P,'uWater',d.water==null?.62:d.water);
    var li=0;LAYERS.forEach(function(l,n){if(l[0]===d.layer){li=n;}});u1(P,'uLayer',li);
    u1(P,'uFit',FITS[(pic&&pic.fit)||'cover']);u1(P,'uInk',ink?1:0);u1(P,'uNeg',ink&&dark?1:0);u2(P,'uSp',1/gw,1/gh);
  }
  draw(P);
  /* pass 2: the screen */
  var S=screenP,bg=rgb(o.bg),ink=rgb(o.ink),acc=rgb(o.acc),cq=[cell[0]*q,cell[1]*q];
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,ow,oh);gl.useProgram(S.p);
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,F.t);gl.uniform1i(S.u.uSrc,0);
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,atlas(cq[0],cq[1]));if(S.u.uGly){gl.uniform1i(S.u.uGly,1);}
  u2(S,'uFrame',W,H);u2(S,'uOut',ow,oh);u2(S,'uCell',cell[0],cell[1]);u1(S,'uQ',q);
  u1(S,'uMode',o.mode==='halftone'?1:o.mode==='pixels'?2:0);
  u1(S,'uStr',o.strength==null?.6:o.strength);u1(S,'uDark',lum(ink)>lum(bg)?1:0);u1(S,'uTint',o.tint===false?0:1);u1(S,'uLv',GLYPHS.length);
  u3(S,'uBg',bg);u3(S,'uInk',ink);u3(S,'uAcc',acc);
  var b=o.box;
  u4(S,'uBox',b&&o.quiet>0?[b[0]*W-W*.03,b[1]*H-H*.03,b[2]*W+W*.03,b[3]*H+H*.03]:[0,0,0,0]);
  u1(S,'uQuiet',o.quiet||0);u1(S,'uFe',Math.min(W,H)*.16);
  draw(S);
  R.ctx.clearRect(0,0,ow,oh);
  R.ctx.drawImage(glc,0,glc.height-oh,ow,oh,0,0,ow,oh);
}

/* a renderer for one canvas. o: scene, W, H (the frame in px), q (backing scale), mode, cell, strength, tint,
   bg, ink, acc (CSS colours), speed, box ([x0,y0,x1,y1] as fractions: the text to keep clear), quiet (0 to 1),
   layer, water, focus (for pictures), offset (seconds) */
function create(cv,o){
  if(!init()){return null;}
  var R={cv:cv,ctx:cv.getContext('2d'),o:{},st:+((o&&o.offset)||0),lt:null};
  R.set=function(n){
    for(var k in n){R.o[k]=n[k];}
    R.q=R.o.q>=1.5?2:1;
    var w=Math.round((R.o.W||1280)*R.q),h=Math.round((R.o.H||720)*R.q);
    if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;}
  };
  R.draw=function(t){
    var dt=R.lt==null?0:Math.min(.25,Math.max(0,t-R.lt));
    R.lt=t;R.st+=dt*(R.o.speed==null?1:R.o.speed);
    render(R);
  };
  R.destroy=function(){if(cv.parentNode){cv.parentNode.removeChild(cv);}};
  R.set(o||{});
  return R;
}

/* a picture as a scene: any image the page can read (a data URL works from a file address too). Done gets true
   once it is ready. Levels come from the picture's own light, 2% to 98%. */
function setImage(id,src,done){
  if(!init()){if(done){done(false);}return;}
  var im=new Image();
  im.onload=function(){
    var s=Math.min(1,2048/Math.max(im.width,im.height)),c=document.createElement('canvas');
    c.width=Math.max(1,Math.round(im.width*s));c.height=Math.max(1,Math.round(im.height*s));
    var x=c.getContext('2d');x.drawImage(im,0,0,c.width,c.height);
    var m=document.createElement('canvas');m.width=64;m.height=64;
    var mx=m.getContext('2d');mx.drawImage(c,0,0,64,64);
    var d=mx.getImageData(0,0,64,64).data,v=[];
    for(var i=0;i<d.length;i+=4){v.push((.299*d[i]+.587*d[i+1]+.114*d[i+2])/255);}
    v.sort(function(a,b){return a-b;});
    var lo=v[Math.floor(v.length*.02)],hi=v[Math.floor(v.length*.98)];
    if(hi-lo<.1){lo=Math.max(0,lo-.05);hi=Math.min(1,hi+.05);}
    if(PIC[id]&&PIC[id].kind==='ink'){lo=0;hi=.9;}     /* a drawing on white: its white is the ground, whatever the mix */
    if(imgs[id]){gl.deleteTexture(imgs[id].t);}
    imgs[id]={t:texture(c,true),w:c.width,h:c.height,lv:[lo,hi]};
    if(done){done(true);}
  };
  im.onerror=function(){if(done){done(false);}};
  im.src=src;
}
function hasImage(id){return !!imgs[id];}
/* the library's pictures: need() adds pictures/<id>.js to the page once; that file calls picture(), and every
   renderer that was waiting draws again */
var asked={},waiting={};
function need(id,R){
  (waiting[id]=waiting[id]||[]).indexOf(R)<0&&waiting[id].push(R);
  if(asked[id]){return;}
  asked[id]=true;
  var sc=document.createElement('script');sc.src=BASE+'pictures/'+id+'.js';
  sc.onerror=function(){asked[id]=false;};
  document.head.appendChild(sc);
}
function picture(id,src){
  setImage(id,src,function(ok){
    if(!ok){return;}
    (waiting[id]||[]).forEach(function(R){if(R.o.scene===id&&R.cv.parentNode){render(R);}});
    waiting[id]=[];
  });
}

window.LivingBG={
  /* groups: nature and arch are drawn in code; picture is a full picture; open is a drawing with open space */
  SCENES:SCENES.map(function(s){return {id:s.id,name:s.name,group:s.group,desc:s.desc};}).concat(
    PICTURES.map(function(x){return {id:x.id,name:x.name,group:x.kind==='ink'?'open':'picture',desc:x.desc,layer:x.layer,fit:x.fit||'cover'};})),
  /* the order Mix deals scenes out in: a scene drawn in code, a drawing with open space, a full picture */
  MIX:['lake','ink-meadow','waterfall','sounion','ink-willow','canyon','sea','ink-columns','lighthouse','forest','ink-waves','redwoods',
    'ruins','ink-ferns','pyramids','night','ink-clouds','terraces','meadow','ink-blossom','aqueduct','arch','ink-pines','pagoda',
    'dunes','ink-mountains','aurora','rain','snow','clouds'].filter(function(id){return SCENES.some(function(x){return x.id===id;})||PIC[id];}),
  MODES:MODES,LAYERS:LAYERS,
  supported:function(){return init();},
  create:create,setImage:setImage,hasImage:hasImage,picture:picture
};
})();
