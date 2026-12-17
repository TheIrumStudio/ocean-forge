import * as T from 'three';

// The scene shaders emit display-referred values. Downsample just the highlights,
// so glints and deck illumination bloom without blurring the hull silhouette.
export function finishPass(renderer,U){
  const source=new T.WebGLRenderTarget(1,1,{samples:4});
  const lights=new T.WebGLRenderTarget(1,1,{depthBuffer:false,minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true});
  const lens=new T.Camera(),quad=new T.PlaneGeometry(2,2);
  const make=frag=>new T.Mesh(quad,new T.ShaderMaterial({
    uniforms:{sceneMap:{value:source.texture},bright:{value:lights.texture},storm:U.storm,dusk:U.dusk,flash:U.flash},
    depthTest:false,depthWrite:false,
    vertexShader:'varying vec2 at;void main(){at=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`varying vec2 at; uniform sampler2D sceneMap,bright;uniform float storm,dusk,flash;`+frag
  }));
  const high=make(`
   void main(){
     vec2 tx=.72/vec2(textureSize(sceneMap,0));
     vec3 s=vec3(0.);
     for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
       vec3 c=texture(sceneMap,at+vec2(float(i),float(j))*tx).rgb;
       s+=c*smoothstep(.68,.996,dot(c,vec3(.27,.62,.11)));
     }
     gl_FragColor=vec4(s/9.,1.);
   }`);
  const screen=make(`
   void main(){
     vec3 c=texture(sceneMap,at).rgb;
     vec3 glow=textureLod(bright,at,1.).rgb*.24+textureLod(bright,at,2.7).rgb*.31+textureLod(bright,at,4.8).rgb*.45;
     c+=(1.-c*.75)*glow*mix(.353,.25,dusk);
     float luma=dot(c,vec3(.25,.65,.1));
     c=mix(vec3(luma),c,1.-.12*storm-.049*dusk);
     c=(c-.385)*1.066+.385;
     c+=vec3(.012,.025,.038)*(1.-smoothstep(.0,.48,luma));
     c*=1.-.124*dot(at-.5,at-.5)*1.86;
     c+=flash*vec3(.62,.82,1.)*(.34+at.y*.74);
     c+=(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)*.011;
     gl_FragColor=vec4(c,1.);
   }`);
  return {
    resize(w,h){source.setSize(w,h);lights.setSize(Math.ceil(w/3),Math.ceil(h/3))},
    begin(){renderer.setRenderTarget(source);renderer.clear()},
    end(){
      renderer.setRenderTarget(lights);renderer.render(high,lens);
      renderer.setRenderTarget(null);renderer.render(screen,lens)
    }
  };
}
