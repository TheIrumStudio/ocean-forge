import * as T from 'three';
import {weather,viewSky} from './horizon.js';
import {randomStream} from './spectrum.js';
const waterCoords=`
uniform float t,sea,travel,wakeGain;
uniform vec2 hullScale;
uniform sampler2D displace1,displace2;
vec2 big(vec2 p){return p/184.+.00390625;}
vec2 small(vec2 p){return p/23.+.00390625;}
vec3 displacement(vec2 p){
 vec2 u=p+vec2(travel,0.);
 return (textureLod(displace1,big(u),0.).xyz+textureLod(displace2,small(u),0.).xyz)*sea;
}
float bow(float x){
 float f=max(0.,(x-7.)/19.4);
 return 5.89-5.89*f*f;
}
float encounter(vec2 p){
 float a=26.3-p.x;
 float offset=abs(p.y)-bow(p.x);
 float w=exp(-abs(offset-.52)*.85)*smoothstep(-.7,2.,a)*(1.-smoothstep(7.,23.,a));
 return w;
}
`;
const seaVS=waterCoords+`
varying vec3 v;
varying vec2 phase;
void main(){
 vec2 p=position.xz;
 phase=p+vec2(travel,0.);
 v=position+displacement(p);
 vec2 q=v.xz/hullScale;
 float crest=encounter(q)*wakeGain;
 v.y+=crest*(.87+.23*sin(1.7*t+v.x*1.77));
 float a=max(0.,26.-q.x);
 float u=abs(q.y)-a*.305;
 v.y+=wakeGain*.48*sin(u*1.6)*exp(-abs(u)*.35-a*.016)*smoothstep(0.,12.,a);
 gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);
}`;
const seaFS=weather+viewSky+waterCoords+`
uniform sampler2D normal1,normal2,mirror;
uniform mat4 mirrorMatrix;
varying vec3 v;
varying vec2 phase;
float sat(float v){return clamp(v,0.,1.);}
void main(){
 vec3 V=cameraPosition-v;
 float dist=length(V);V/=dist;
 vec4 a=texture(normal1,big(phase)),b=texture(normal2,small(phase));
 vec2 uv=phase+vec2(t*.61,-t*.21);
 vec2 micro=texture(normal2,uv.yx/5.34).zx*.48+texture(normal2,(phase-vec2(t*.29,t*.43))/1.55).xz*.28;
 vec2 q=v.xz/hullScale;
 float bowhit=encounter(q);
 float stern=max(0.,-q.x-23.);
 float run=26.5-q.x;
 float side=abs(q.y);
 float width=bow(min(26.45,q.x));
 float gap=side-width;
 vec2 wash=phase*.037+vec2(.068*t,0.);
 vec4 rough=texture(grain,wash);
 float foam=rough.a;
 float fine=texture(grain,uv*.166).a;
 float detail=texture(grain,phase*.66).a;
 float froth=foam*.4+fine*.36+detail*.24;
 float loose=(foam-.49)*3.2+(fine-.495)*1.25+(detail-.5)*.51;
 float drive=abs(side-.306*run+loose);
 float trail=exp(-drive/(.74+max(run,0.)*.048))*smoothstep(10.,23.,run)*exp(-max(run-27.,0.)*.019);
 float hull=exp(-.71*abs(gap-.42+loose))*smoothstep(-2.,1.,run)*(1.-smoothstep(50.,59.,run));
 float breakage=smoothstep(.17,.68,.51+.33*sin(phase.x*.51+t*1.7)+loose*.5+.17*v.y);
 float churn=exp(-side*side/(31.+stern*2.8))*smoothstep(0.,6.,stern)*exp(-stern*.019);
 float wake=wakeGain*(churn*.83+trail*.62+hull*(.43+.51*breakage)+bowhit*(.55+.41*breakage));
 vec3 n=normalize(vec3((a.xz/max(a.y,.33)+b.xz/max(.46,b.y)+micro)*sea,1.).xzy);
 vec3 wn=normalize(cross(dFdx(v),dFdy(v)));
 if(wn.y<0.)wn=-wn;
 n=normalize(n+(wn-vec3(0.,1.,0.))*wakeGain*(bowhit*.62+trail*.33));
 n=normalize(mix(n,vec3(0.,1.,0.),.62*smoothstep(120.,720.,dist)));
 float cosine=sat(dot(V,n));
 vec3 r=reflect(-V,n);
 r.y=abs(r.y)*.89+.028;
 vec3 env=sky(normalize(r),clamp(1.6+dist*.005,1.6,5.));
 float back=pow(max(dot(-V,sun),0.),4.);
 float sunr=max(0.,dot(normalize(r),sun));
 float glitter=pow(sunr,340.)*.82+pow(sunr,1450.)*1.36+pow(sunr,24.)*.113;
 vec3 warm=mix(vec3(1.,.969,.872),vec3(1.,.559,.224),dusk);
 float fres=.042+.87*pow(1.-cosine,4.66);
 float crest=smoothstep(-1.62,1.65,v.y);
 vec3 deep=mix(vec3(.012,.067,.106),vec3(.018,.207,.276),crest*.87);
 deep+=vec3(0.,.108,.117)*smoothstep(.0,1.,a.w+.37*b.w)*(.76+back);
 deep+=vec3(.061,.216,.209)*sat(wake);
 deep*=1.-.52*dusk-.34*storm;
 vec4 pt=mirrorMatrix*vec4(v.x,0.,v.z,1.);
 vec2 st=pt.xy/pt.w*.5+.5;
 float reach=1.-smoothstep(0.,23.,max(gap,max(-26.-q.x,q.x-26.)));
 vec4 boat=texture(mirror,st+vec2(n.x+.3*n.z,n.z-.5*n.x)*(.022+.051*(1.-reach))+.007*v.y);
 boat*=smoothstep(.0,.06,min(st.x,1.-st.x))*smoothstep(.0,.06,min(st.y,1.-st.y))*reach;
 float occl=(1.-smoothstep(-1.,9.,gap))*smoothstep(-29.,-24.,q.x)*(1.-smoothstep(24.,28.,q.x));
 vec3 reflection=mix(env,boat.rgb/max(.01,boat.a),boat.a*.91);
 vec3 col=sqrt(mix(deep*deep,reflection*reflection,fres));
 col+=warm*glitter*(1.-storm*.97)*(1.-boat.a);
 col*=1.-occl*.48;
 float jac=(a.w*.69+b.w*.86)*sea;
 float caps=smoothstep(.53,.81,jac+.64*(froth-.49)+.048*crest)*smoothstep(-.44,.46,v.y);
 float lace=texture(grain,phase*.33+loose*.046).a;
 float bubbles=smoothstep(.70,1.08,wake*.68+froth*1.65-.31+.88*(lace-.51))*smoothstep(.04,.68,wake);
 float white=sat(caps+bubbles*.86+wake*.26);
 vec3 salt=mix(vec3(.77,.875,.895),vec3(1.),sat(.2+dot(n,sun)*.65+fine*.5));
 salt*=mix(mix(vec3(1.),vec3(.95,.735,.638),dusk),vec3(.64,.723,.77),storm);
 col=mix(col,salt*(.78+detail*.34),white*(1.-occl*.25));
 vec3 haze=mist(-V)*(.82+.08*dusk);
 float fog=1.-exp(-max(0.,dist-48.)*(.00166+.0032*storm));
 col=mix(col,haze,min(.74,fog));
 col=mix(col,sky(normalize(vec3(-V.x,.004,-V.z)),2.5)*.946,smoothstep(720.,2600.,dist));
 gl_FragColor=vec4(col,1.);
}`;
export function ocean(U){
 const geom=new T.BufferGeometry(),v=[],idx=[];
 // Dense circles at the hull gradually fan out to the horizon.
 const m=432,n=262;
 for(let j=0;j<=n;j++){
    const r=.1+j*.32+Math.pow(j/n,9)*155.+Math.pow(j/n,27)*2500.;
    for(let i=0;i<m;i++){
      const a=i*Math.PI*2/m;
      v.push(r*Math.cos(a),0,r*Math.sin(a));
      let k=j*m+i,l=j*m+(i+1)%m;
      if(j<n)idx.push(k,l,k+m,l,l+m,k+m);
    }
 }
 geom.setAttribute('position',new T.Float32BufferAttribute(v,3));geom.setIndex(idx);
 const mesh=new T.Mesh(geom,new T.ShaderMaterial({vertexShader:seaVS,fragmentShader:seaFS,uniforms:U,side:T.DoubleSide}));
 mesh.frustumCulled=false;return mesh
}
export function spray(U){
 const random=randomStream(369);
 const count=7400,geo=new T.BufferGeometry(),attrs=[];
 for(let i=0;i<count;i++)attrs.push(random(),random(),random(),random());
 geo.setAttribute('position',new T.BufferAttribute(new Float32Array(count*3),3));
 geo.setAttribute('salt',new T.Float32BufferAttribute(attrs,4));
 const mat=new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,
 vertexShader:waterCoords+`
 attribute vec4 salt;uniform float px;uniform float impact;
 varying float alpha;
 void main(){
   float s=sign(salt.z-.5);
   float life=t*(.83+.61*salt.y)+salt.x;
   float age=fract(life);
   float rand=fract(17.313*salt.x+5.3371*floor(life));
   float seed=fract(abs(salt.z-.5)*2.+rand*.43);
   float aft=step(.85,salt.w);
   float mist=step(salt.w,.069);
   float x=mix(26.12-9.*seed*seed,-24.-seed*4.,aft);
   vec2 origin=vec2(x,mix(bow(x)+.62,seed*5.9,aft)*s)*hullScale;
   float wave=displacement(origin).y;
   float thrust=(.48+rand*.6+salt.y*.38)*(.47+impact*.64+sea*.26);
   vec3 p=vec3(origin.x-age*(4.+salt.x*5.2),max(-.51,wave)+.32,origin.y+s*age*(2.3+salt.y*5.1));
   p.y+=age*((8.4-2.9*seed)*thrust*(1.-aft*.45)-age*10.35);
   p.y+=.38*sin(seed*36.+t*2.);
   vec4 cp=viewMatrix*vec4(p,1.);
   alpha=wakeGain*smoothstep(.0,.09,age)*(1.-age)*(.26+salt.w*.81)*(1.-mist*.89)*smoothstep(-.42,.16,p.y-wave);
   gl_PointSize=clamp(px*(.03+.108*salt.y+mist*(.45+age*1.17))/-cp.z,1.,91.);
   gl_Position=projectionMatrix*cp;
 }`,fragmentShader:`
 varying float alpha;uniform float dusk,storm;
 void main(){
   float d=length(gl_PointCoord-.5)*2.;
   gl_FragColor=vec4(vec3(1.,1.,1.)-dusk*vec3(.06,.22,.34)-storm*.26,alpha*(1.-smoothstep(.0,1.,d)));
 }`});
 const p=new T.Points(geo,mat);p.frustumCulled=false;return p;
}
