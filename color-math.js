/* sRGB/D65 -> CIELAB/D65 -> CIEDE2000, kL=kC=kH=1.
 * Camera RGB is assumed sRGB; this transform does not calibrate a camera,
 * compensate for lighting, or measure a physical surface's reflectance.
 * Algorithm reference/test vectors: Sharma, Wu & Dalal (2005),
 * https://www.hajim.rochester.edu/ece/sites/gsharma/ciede2000/
 */
(function(root){
  function rgbToLab({r,g,b}){
    const linear=[r,g,b].map(v=>{const s=v/255;return s<=.04045?s/12.92:((s+.055)/1.055)**2.4;});
    const [R,G,B]=linear;
    const xyz=[(.4124564*R+.3575761*G+.1804375*B)/.95047,
      .2126729*R+.7151522*G+.0721750*B,
      (.0193339*R+.1191920*G+.9503041*B)/1.08883];
    const [x,y,z]=xyz.map(t=>t>216/24389?Math.cbrt(t):(24389/27*t+16)/116);
    return [116*y-16,500*(x-y),200*(y-z)];
  }
  function deltaE00(a,b){
    const [L1,A1,B1]=a,[L2,A2,B2]=b;
    const rad=Math.PI/180,sin=x=>Math.sin(x*rad),cos=x=>Math.cos(x*rad);
    const C1=Math.hypot(A1,B1),C2=Math.hypot(A2,B2),meanC=(C1+C2)/2;
    const G=.5*(1-Math.sqrt(meanC**7/(meanC**7+25**7)));
    const ap1=(1+G)*A1,ap2=(1+G)*A2;
    const cp1=Math.hypot(ap1,B1),cp2=Math.hypot(ap2,B2);
    const hue=(x,y)=>x===0&&y===0?0:(Math.atan2(y,x)/rad+360)%360;
    const h1=hue(ap1,B1),h2=hue(ap2,B2);
    const dL=L2-L1,dC=cp2-cp1;
    let dh=cp1*cp2===0?0:h2-h1;
    if(dh>180)dh-=360;if(dh< -180)dh+=360;
    const dH=2*Math.sqrt(cp1*cp2)*sin(dh/2);
    const meanL=(L1+L2)/2,meanCp=(cp1+cp2)/2;
    let meanH=h1+h2;
    if(cp1*cp2!==0){
      if(Math.abs(h1-h2)<=180)meanH=(h1+h2)/2;
      else meanH=(h1+h2+(h1+h2<360?360:-360))/2;
    }
    const T=1-.17*cos(meanH-30)+.24*cos(2*meanH)+.32*cos(3*meanH+6)-.20*cos(4*meanH-63);
    const SL=1+.015*(meanL-50)**2/Math.sqrt(20+(meanL-50)**2);
    const SC=1+.045*meanCp,SH=1+.015*meanCp*T;
    const rotation=30*Math.exp(-(((meanH-275)/25)**2));
    const RT=-2*Math.sqrt(meanCp**7/(meanCp**7+25**7))*sin(2*rotation);
    const l=dL/SL,c=dC/SC,h=dH/SH;
    return Math.sqrt(Math.max(0,l*l+c*c+h*h+RT*c*h));
  }
  const api={rgbToLab,deltaE00};
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.MatchPatchColor=api;
})(typeof globalThis!=='undefined'?globalThis:this);
