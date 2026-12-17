// Two complex inverse transforms per band: height, then packed horizontal displacements.
// A travelling wave is paired with the real part of its conjugate implicitly.
import * as T from 'three';
export function randomStream(seed) {
  return ()=> ((seed = Math.imul(seed,1664525)+1013904223>>>0) +.5) /4294967296;
}
const N=128, nn=N*N, tau=2*Math.PI;
const rev=new Int32Array(N), cs=new Float32Array(N), sn=new Float32Array(N);
for(let i=0;i<N;i++){
  rev[i]=(rev[i>>1]>>1)|((i&1)*(N/2));
  cs[i]=Math.cos(i*tau/N);sn[i]=Math.sin(i*tau/N)
}
function inverse(a,stride,start){
  for(let i=0;i<N;i++)if(i<rev[i]){
    const u=start+i*stride,v=start+rev[i]*stride;
    let x=a[u],y=a[u+1];a[u]=a[v];a[u+1]=a[v+1];a[v]=x;a[v+1]=y;
  }
  for(let w=1;w<N;w*=2){
    let step=N/(2*w);
    for(let j=0;j<N;j+=2*w) for(let i=0;i<w;i++){
      const p=start+(j+i)*stride,q=p+w*stride,c=cs[i*step],s=sn[i*step];
      const x=a[q]*c-a[q+1]*s,y=a[q]*s+a[q+1]*c;
      a[q]=a[p]-x;a[q+1]=a[p+1]-y;a[p]+=x;a[p+1]+=y
    }
  }
}
function ifft2(a){
  for(let i=0;i<N;i++) inverse(a,2,2*i*N);
  for(let i=0;i<N;i++) inverse(a,2*N,2*i)
}
function field(){
  const t=new T.DataTexture(new Uint16Array(nn*4),N,N,T.RGBAFormat,T.HalfFloatType);
  t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;
  t.generateMipmaps=true;return t;
}
export class Band{
  constructor(size,rms,low,high,seed){
    this.size=size;
    this.disp=field();this.norm=field();
    this.h=new Float32Array(nn*2);this.d=new Float32Array(nn*2);
    const rand=randomStream(seed);
    let data=[],energy=0;
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){
      const x=tau*(i<N/2?i:i-N)/size,z=tau*(j<N/2?j:j-N)/size,k=Math.hypot(x,z);
      if(k<=0||k>high*1.4||k<low*.38) continue;
      const dot=(-.81*x+.586*z)/k;
      const phillips=Math.exp(-((low/k)**2)-(k/high)**2)*(.07+dot**2*(dot<0?.13:1))/(k**3.94);
      const a=Math.sqrt(-Math.log(rand())*phillips);
      energy+=a*a/2;
      data.push(2*(j*N+i),a,tau*rand(),Math.sqrt(9.81*k),x/k,z/k)
    }
    const factor=rms/Math.sqrt(energy);
    for(let i=1;i<data.length;i+=6)data[i]*=factor;
    this.spectrum=new Float32Array(data);
  }
  update(t,chop){
    const spec=this.spectrum,h=this.h,d=this.d;
    h.fill(0);d.fill(0);
    for(let j=0;j<spec.length;j+=6){
      const p=spec[j],a=spec[j+1],phi=spec[j+2]-spec[j+3]*t;
      const x=a*Math.cos(phi),y=a*Math.sin(phi),dx=spec[j+4],dz=spec[j+5];
      h[p]=x;h[p+1]=y;
      d[p]=-(dx*y+dz*x);d[p+1]=dx*x-dz*y
    }
    ifft2(h);ifft2(d);
    const f=T.DataUtils.toHalfFloat,u=this.disp.image.data,n=this.norm.image.data;
    const q=N/(2*this.size),s=chop*q;
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){
      const p=(j*N+i)*2,m=p*2;
      const l=p+(i===0?N-1:-1)*2,r=p+(i===N-1?1-N:1)*2;
      const b=p+(j===0?N-1:-1)*N*2,k=p+(j===N-1?1-N:1)*N*2;
      const ax=1+s*(d[r]-d[l]),az=s*(d[r+1]-d[l+1]),ay=q*(h[r]-h[l]);
      const bz=1+s*(d[k+1]-d[b+1]),by=q*(h[k]-h[b]),J=ax*bz-az*az;
      u[m]=f(d[p]*chop);u[m+1]=f(h[p]);u[m+2]=f(d[p+1]*chop);u[m+3]=f(J);
      n[m]=f(by*az-bz*ay);n[m+1]=f(J);n[m+2]=f(az*ay-by*ax);
      n[m+3]=f(Math.max(0,1-J));
    }
    this.disp.needsUpdate=this.norm.needsUpdate=true;
  }
  height(x,z){
    const u=x/this.size*N,v=z/this.size*N,i=Math.floor(u),j=Math.floor(v);
    const tx=u-i,tz=v-j,h=this.h;
    const a=(j&127)*N,b=((j+1)&127)*N,c=i&127,d=(i+1)&127;
    return (h[2*(a+c)]*(1-tx)+h[2*(a+d)]*tx)*(1-tz)+(h[2*(b+c)]*(1-tx)+h[2*(b+d)]*tx)*tz;
  }
}
