import * as T from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import data from 'ocean:vessel';
import {fitShip} from './fit.js';
import {weather,viewSky} from './horizon.js';
const vs=`
uniform float t,custom;attribute vec3 occ;
varying vec3 localP,P,N;
varying float ambient;
void main(){
 localP=position;
 ambient=occ.r;
 vec3 p=position,nn=normal;
 // Two rotating horizontal scanner bars above the pilothouse.
 if(custom<.5 && p.x>6.08&&p.x<6.49&&(abs(p.y-15.26)<.16||abs(p.y-17.09)<.16)){
    float angle=t*(p.y>16.?1.58:1.21);
    mat2 rot=mat2(cos(angle),sin(angle),-sin(angle),cos(angle));
    p.xz=rot*(p.xz-vec2(6.21,0.))+vec2(6.21,0.);
    nn.xz=rot*nn.xz;
 }
 P=(modelMatrix*vec4(p,1.)).xyz;
 N=mat3(modelMatrix)*nn;
 gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`;
const fs=weather+viewSky+`
uniform sampler2D shadeMap;
uniform mat4 shadowVP;
uniform vec3 coat;
uniform float custom,glass,metal,lamp,hull,mirrorPass;
varying vec3 localP,P,N;
varying float ambient;
float shadow(){
 vec3 uv=(shadowVP*vec4(localP,1.)).xyz*.5+.5;
 float test=0.;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
   float depth=texture(shadeMap,uv.xy+vec2(float(x),float(y))/2048.).r;
   test+=smoothstep(.00015,.00085,uv.z-depth);
 }
 return 1.-test/9.;
}
void main(){
 if(mirrorPass>.5 && P.y<-.18)discard;
 vec3 n=normalize(N),v=normalize(cameraPosition-P);
 if(!gl_FrontFacing)n=-n;
 vec2 uv=vec2(localP.x+localP.z*.68,localP.y+localP.z*.25);
 float salt=texture(grain,uv*.36).a-.5;
 float dirty=texture(grain,uv*vec2(.096,.016)).a;
 float fleck=texture(grain,uv*.032).g-.5;
 vec3 albedo=coat;
 albedo*=clamp(.98+salt*.26+fleck*.087+(dirty-.5)*.39,.57,1.18);
 if(hull>.5){
   float band=1.-smoothstep(.0,1.48,abs(localP.y-.68+salt*.37));
   float rain=texture(grain,uv*vec2(.285,.021)).a;
   float rust=smoothstep(.55,.8,dirty+salt*.42+fleck*.09+(rain-.5)*.55)*.64;
   albedo*=.99+(rain-.5)*.42;
   vec2 sheet=abs(fract(vec2(localP.x/4.5,localP.y/1.39)+.5)-.5);
   albedo=mix(albedo,vec3(.164,.047,.015),rust);
   albedo*=1.-.28*band-.123*(1.-smoothstep(.0,.016,min(sheet.x,sheet.y)));
 }
 float vis=shadow();
 float key=max(0.,dot(n,sun));
 float shine=pow(max(0.,dot(n,normalize(sun+v))),mix(56.,139.,metal));
 vec3 warm=mix(vec3(1.,.892,.742),vec3(1.,.448,.189),dusk);
 vec3 fill=mix(vec3(.564,.69,.854),vec3(.215,.245,.383),dusk)*(1.-.36*storm);
 vec3 indirect=fill*(.754+.42*n.y)*(.14+.94*ambient);
 float room=step(2.91,localP.y)*(1.-step(8.67,localP.y))*step(-.84,localP.x)*step(localP.x,12.86);
 float level=mod(localP.y-3.1,2.75);
 float shadeUnderDeck=room*smoothstep(1.26,2.6,level)*(1.-abs(n.y));
 indirect*=1.-(1.-custom)*.43*shadeUnderDeck;
 vec3 direct=warm*(1.-.92*storm)*(1.26-.13*dusk)*vis;
 vec3 c=albedo*(indirect+direct*key)+shine*(.095+.26*metal)*direct;
 vec3 reflected=reflect(-v,n);
 vec3 env=sky(normalize(vec3(reflected.x,abs(reflected.y),reflected.z)),2.3);
 if(reflected.y<0.)env*=mix(vec3(.143,.28,.359),vec3(.6),exp(6.*reflected.y));
 float f=pow(1.-max(dot(v,n),0.),4.);
 c+=env*env*(.012+.21*metal+f*.21)*ambient;
 float rim=pow(max(0.,dot(reflected,sun)),23.);
 c+=rim*warm*(.19+metal*.35)*vis*(1.-storm*.82);
 if(glass>.5){
   float blind=step(.54,fract(uv.y*19.));
   float panel=fract(sin(floor(localP.x*.795)*36.2+floor(localP.z*.78)*11.3)*4597.6);
   float light=smoothstep(.65,.77,panel)*(.66*dusk+.33*storm);
   float mask=smoothstep(.45,.66,fract((localP.y+.23)/2.72));
   c=vec3(.003,.015,.027)+env*env*(.163+.574*f)*ambient;
   c*=.79+.21*panel;
   c+=vec3(1.,.521,.163)*light*(.38+.38*mask+.21*blind);
   c+=vec3(.033,.068,.083)*smoothstep(9.9,11.32,localP.y);
   c+=vec3(1.,.657,.171)*smoothstep(.71,.79,dirty+.06*salt)*(.72*dusk+.33*storm);
 }
 if(lamp>.5)c+=coat*1.68+vec3(.12,.09,.032);
 float path=abs(fract((localP.x-.5)*.395)-.5);
 float lampY=abs(localP.y-8.97);
 c+=(1.-custom)*vec3(1.,.55,.167)*(.51*dusk+.21*storm+.033)*exp(-lampY*3.3-path*7.)*step(4.,localP.x)*step(localP.x,11.);
 c=pow(max(vec3(.0),c),vec3(.475));
 c=mix(c,mist(-v),clamp((length(P-cameraPosition)-13.)*.00055,.0,.23));
 gl_FragColor=vec4(c,1.);
}`;
export async function vessel(U,renderer){
 const {scene:source}=await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'');
 const scene=OCEAN.custom?fitShip(source,OCEAN).group:source;
 const rt=new T.WebGLRenderTarget(2048,2048);
 rt.depthTexture=new T.DepthTexture(2048,2048,T.UnsignedIntType);
 U.shadowVP={value:new T.Matrix4()};U.shadeMap={value:rt.depthTexture};U.mirrorPass={value:0};
 const shadowCam=new T.OrthographicCamera(-32,32,27,-27,1,125);
 scene.traverse(m=>{
   if(!m.isMesh)return;
   const prev=m.material,k=prev.name;
   const a=m.geometry.getAttribute('color');
   if(a&&!OCEAN.custom)m.geometry.setAttribute('occ',a);
   m.material=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{...U,coat:{value:prev.color},
      glass:{value:+(!OCEAN.custom&&k==='glass')},metal:{value:prev.metalness},
      lamp:{value:+(!OCEAN.custom&&['light','red','green'].includes(k))},
      hull:{value:+(m.parent.name.startsWith('01'))}},vertexShader:vs,fragmentShader:fs});
   m.material.defaultAttributeValues.occ=[1,1,1];
 });
 const boat=new T.Scene();boat.add(scene);
 const shadowMat=new T.MeshBasicMaterial({side:T.DoubleSide});
 function shade(){
   shadowCam.position.copy(U.sun.value).multiplyScalar(65);shadowCam.position.y+=6;
   shadowCam.lookAt(0,6,0);shadowCam.updateMatrixWorld();
   U.shadowVP.value.multiplyMatrices(shadowCam.projectionMatrix,shadowCam.matrixWorldInverse);
   let pose=scene.rotation.clone(),p=scene.position.clone();
   scene.rotation.set(0,0,0);scene.position.set(0,0,0);
   boat.overrideMaterial=shadowMat;renderer.setRenderTarget(rt);renderer.render(boat,shadowCam);
   renderer.setRenderTarget(null);boat.overrideMaterial=null;
   scene.rotation.copy(pose);scene.position.copy(p)
 }
 // A short signal pennant, constrained along its hoist.
 const cloth=new T.Mesh(new T.PlaneGeometry(1,1,24,5),new T.ShaderMaterial({
    side:T.DoubleSide,uniforms:U,vertexShader:`
      uniform float t,sea; varying vec2 st;varying float fold;
      void main(){
        st=uv;float u=uv.x;float phase=t*5.83-u*10.2+uv.y*.81;
        float offset=(sin(phase)+.33*sin(phase*1.89))*u;
        vec3 p=vec3(5.02-u*2.64,20.26+uv.y*(1.-u*.57)-u*.33+offset*.11,
          .19*u*sea+.28*offset);
        fold=.81+cos(phase)*.19;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,fragmentShader:`
      varying vec2 st;varying float fold;uniform float dusk,storm;
      void main(){
       vec3 c=mix(vec3(.89,.176,.076),vec3(1.,.91,.72),1.-step(.085,abs(st.x-.32)));
       gl_FragColor=vec4(c*fold*(1.-dusk*.29-storm*.23),1.);
      }`
 }));
 cloth.frustumCulled=false;if(!OCEAN.custom)scene.add(cloth);
 return {boat,body:scene,shade}
}
