import * as T from 'three';
import {randomStream} from './spectrum.js';
const rnd=randomStream(7329), g=new Float32Array(256*256);
for(let i=0;i<g.length;i++)g[i]=rnd();
function noise(x,y){
  let a=Math.floor(x),b=Math.floor(y),s=x-a,t=y-b;
  s*=s*(3-2*s);t*=t*(3-2*t);
  const u=(b&255)*256,v=((b+1)&255)*256,i=a&255,j=(a+1)&255;
  return ((1-s)*g[u+i]+s*g[u+j])*(1-t)+((1-s)*g[v+i]+s*g[v+j])*t
}
export function noiseMap(){
  let n=512,data=new Uint8Array(n*n*4);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const p=4*(y*n+x);let a=0;
    for(let f=8;f<=256;f*=2){
      let u=x/n*f,v=y/n*f;
      // Seamless turbulence for the surface and weathering.
      let i=Math.floor(u),j=Math.floor(v);u-=i;v-=j;
      let k=(i+1)%f,l=(j+1)%f;
      a+=(((1-u)*g[j*256+i]+u*g[j*256+k])*(1-v)+((1-u)*g[l*256+i]+u*g[l*256+k])*v)/Math.sqrt(f/8)
    }
    data[p]=rnd()*256;data[p+1]=rnd()*256;data[p+2]=rnd()*256;data[p+3]=Math.min(255,a*85);
  }
  const tex=new T.DataTexture(data,n,n);tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;
  tex.magFilter=T.LinearFilter;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.needsUpdate=true;return tex;
}
export const weather=`
uniform sampler2D grain;
uniform vec3 sun;
uniform float dusk,storm;
float rnd(vec2 p){
 vec2 f=fract(p);return textureLod(grain,(floor(p)+.5+f*f*(3.-2.*f))/512.,0.).r;
}
float fb(vec2 p){
 float v=0.,a=.5;
 for(int i=0;i<8;i++){v+=a*rnd(p);p=mat2(1.567,-1.326,1.326,1.567)*p+3.1;a*=.527;}
 return v;
}
vec3 mist(vec3 d){
 float glow=pow(max(dot(d,sun),0.),9.);
 vec3 col=mix(vec3(.77,.85,.9)+vec3(.21,.15,.1)*glow,vec3(.82,.57,.48)+vec3(.33,.33,.165)*glow,dusk);
 return mix(col,vec3(.43,.52,.59)+glow*.21,storm);
}
`;
export const viewSky=`
uniform sampler2D horizon;
vec3 sky(vec3 d,float blur){
 vec2 uv=vec2(atan(d.x,d.z)/6.2831853+.5,(d.y+.15)/1.15);
 return textureLod(horizon,uv,blur).rgb;
}`;
const clouds=`
varying vec2 coord;
void main(){
 float a=6.2831853*(coord.x-.5),e=coord.y*1.15-.15;
 vec3 dir=vec3(sin(a)*sqrt(max(0.,1.-e*e)),e,cos(a)*sqrt(max(0.,1.-e*e)));
 float mu=max(dot(dir,sun),.0);
 vec3 horizonCol=mist(dir);
 vec3 upper=mix(mix(vec3(.145,.348,.57),vec3(.136,.203,.37),dusk),vec3(.095,.149,.227),storm);
 vec3 col=mix(horizonCol,upper,1.-exp(-4.2*max(0.,e)));
 vec2 uv=dir.xz/(max(0.,e)+.063)*1.53;
 float r=fb(uv*.5+36.);
 float density=fb(uv+vec2(r,r*.55)*2.1)+.36*(r-.5);
 float shade=fb(uv+sun.xz*.21+vec2(r,r*.55)*2.1);
 float cov=smoothstep(.398-.134*storm,.58-.112*storm,density);
 float side=clamp((density-shade)*1.85+.31+(density-.45)*.9,.0,1.);
 vec3 cloud=mix(vec3(1.,.991,.956),vec3(.37,.49,.6),side);
 cloud=mix(cloud,mix(vec3(1.,.731,.526),vec3(.238,.244,.348),side),dusk);
 cloud=mix(cloud,mix(vec3(.641,.728,.762),vec3(.115,.17,.22),side),storm);
 col=mix(col,cloud+pow(mu,7.)*.15,cov*smoothstep(-.004,.157,e));
 float halo=pow(mu,11.)*.225+pow(mu,145.)*.39+pow(mu,1600.)*.71;
 col+=mix(vec3(1.,.94,.86),vec3(1.,.615,.315),dusk)*halo*(1.-.63*cov)*(1.-.81*storm);
 col+=vec3(1.,.89,.55)*smoothstep(.99981,.99989,mu)*(1.-storm);
 gl_FragColor=vec4(col,1.);
}`;
// Model successive ridges once in cylindrical space. Bake both sky and coast
// into the same environment so that water, hull and background share the light.
function shore(){
 const w=1536,h=128,geo=new T.PlaneGeometry(1,1,w,h),pos=geo.attributes.position;
 const coords=new Float32Array(pos.count*3);
 for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
   let id=i+j*(w+1),t=(i/w-.5)*Math.PI*2,r=.52+j/h*2.58;
   let x=Math.sin(t)*r,z=Math.cos(t)*r,q=x+.3*noise(x*3,z*3);
   const valley=Math.abs(x*.635-z*.773);
   let ridge=0,amp=.48,freq=1.54;
   for(let k=0;k<8;k++){
     let v=1-Math.abs(noise(q*freq+7.2,z*freq+11.6)*2-1);
     ridge+=amp*(v*v-.51);freq*=2.09;amp*=.5
   }
   let edge=Math.min(1,Math.max(0,(valley-.42)/.96));
   let y=(ridge+.36+noise(x*1.5,z*1.5)*.41)*edge*.73-.056+.04*noise(x*8,z*8);
   y*=.61*Math.min(1,j/12);
   if(j===0)y=-.21;
   pos.setXYZ(id,i/w,(y/Math.hypot(y,r)+.15)/1.15,j/h);
   coords.set([x,y,z],3*id);
 }
 geo.setAttribute('ground',new T.BufferAttribute(coords,3));
 return geo
}
const mountains=`
varying vec3 v;
void main(){
 vec3 dir=normalize(v);
 vec3 N=normalize(cross(dFdx(v),dFdy(v)));
 if(N.y<0.)N=-N;
 if(v.y<-.018)discard;
 vec2 uv=vec2(v.x+v.z*.61,v.z-v.x*.27)+v.y*vec2(-.42,.81);
 float rock=fb(uv*71.);
 float cracks=rnd(uv*vec2(692.,172.));
 float stone=rock*.68+.32*cracks;
 float L=clamp(dot(N,sun)*.68+.27+stone*.26,.04,1.);
 float dust=rock-.5;
 float ice=smoothstep(.48,.65,v.y*1.55+N.y*.32+dust*.64+stone*.19);
 vec3 granite=mix(vec3(.049,.094,.121),vec3(.286,.318,.326),stone*L);
 granite=mix(granite,vec3(.237,.35,.46)+vec3(.76,.673,.58)*L,ice);
 granite+=vec3(1.,.88,.73)*pow(L,3.)*.085;
 granite*=mix(vec3(1),vec3(1.03,.66,.62),dusk)*(1.-storm*.45);
 float bank=fb(vec2(uv.x*4.+uv.y*2.,v.y*33.));
 float fog=1.-exp(-max(.07,(length(v)-.41)*.685+exp(-max(v.y,0.)*11.)*(.17+bank*.39))*(1.+storm*.87));
 fog+=.137*smoothstep(.51,.72,bank)+.14+.12*exp(-max(v.y,0.)*28.);
 vec3 col=mix(granite,mist(dir),min(.93,fog));
 col=mix(mist(dir)*.935,col,smoothstep(-.01,.016,v.y));
 gl_FragColor=vec4(col,1.);
}`;
export function environment(renderer,U){
 const rt=new T.WebGLRenderTarget(4096,1152,{wrapS:T.RepeatWrapping,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
 const scene=new T.Scene(),camera=new T.Camera();
 for(const geo of [new T.PlaneGeometry(2,2),shore()]){
   const sea=!!geo.attributes.ground;
   const mesh=new T.Mesh(geo,new T.ShaderMaterial({uniforms:U,side:T.DoubleSide,
   vertexShader:sea?'attribute vec3 ground; varying vec3 v;void main(){v=ground;gl_Position=vec4(position.xy*2.-1.,position.z*1.85-.96,1.);}':'varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,.99,1.);}',
   fragmentShader:weather+(sea?mountains:clouds)}));
   mesh.frustumCulled=false;scene.add(mesh);
 }
 U.horizon={value:rt.texture};
 return ()=>{renderer.setRenderTarget(rt);renderer.render(scene,camera);renderer.setRenderTarget(null)}
}
