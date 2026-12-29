import * as THREE from 'three'
export const PI = Math.PI, TAU = 2*PI, {sin,cos,pow,max,min,abs,sqrt}=Math;
export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), lerp=(a,b,t)=>a+(b-a)*t;
export const smooth=(t)=>{t=clamp(t); return t*t*(3-2*t)};
export function random(seed=1823){return ()=>{seed=seed+0x6d2b79f5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}
export function canvas(w,h=w){let el=document.createElement("canvas"); el.width=w; el.height=h; return el.getContext('2d')}
export function texture(c){const t=new THREE.CanvasTexture(c.canvas); t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=2;return t}
export function glowMap(stops=[[0,1],[.14,.62],[.34,.23],[.59,.068],[1,0]],size=128){
 const c=canvas(size),s=size/2,g=c.createRadialGradient(s,s,0,s,s,s);
 for(const [k,v] of stops)g.addColorStop(k,`rgba(255,255,255,${v})`)
 c.fillStyle=g;c.fillRect(0,0,size,size);return texture(c)
}
export function glow(group,map,color,opacity,size,x=0,y=0,z=0){
 const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map,color,transparent:true,opacity,blending:THREE.AdditiveBlending,depthWrite:false}));
 sprite.position.set(x,y,z);sprite.scale.setScalar(size);group.add(sprite);return sprite
}
export function starPath(c,x,y,r,inner=.48,n=5,rot=-PI/2){
 c.beginPath(); for(let i=0;i<n*2;i++){let a=i*PI/n+rot,w=i%2?r*inner:r; c.lineTo(x+cos(a)*w,y+sin(a)*w)}c.closePath()
}
