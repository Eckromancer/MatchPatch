// Local review fixture; never included by index.html or deployed automatically.
// All camera pixels and camera capabilities here are synthetic test data.
(() => {
  const scenario=location.pathname.split('/').pop();
  const errorNames={denied:'NotAllowedError',busy:'NotReadableError',missing:'NotFoundError'};
  Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{
    async getUserMedia(){
      if(errorNames[scenario])throw new DOMException('Synthetic test failure',errorNames[scenario]);
      const canvas=document.createElement('canvas');canvas.width=640;canvas.height=480;
      const ctx=canvas.getContext('2d');let tick=0;
      function paint(){
        ctx.fillStyle=scenario==='poor'?'rgb(255,0,0)':scenario==='unstable'?(tick++%2?'rgb(100,100,100)':'rgb(240,240,240)'):'rgb(245,243,236)';
        ctx.fillRect(0,0,640,480);
      }
      paint();const timer=setInterval(paint,150);
      const stream=canvas.captureStream(15),track=stream.getVideoTracks()[0];
      const stop=track.stop.bind(track);
      track.stop=()=>{clearInterval(timer);stop();};
      let settings={whiteBalanceMode:'continuous',exposureMode:'continuous',colorTemperature:5000,exposureTime:100};
      track.getCapabilities=()=>scenario==='unsupported'?{}:{whiteBalanceMode:['manual','continuous'],exposureMode:['manual','continuous'],colorTemperature:{min:1000,max:10000},exposureTime:{min:1,max:1000}};
      track.getSettings=()=>({...settings});
      track.applyConstraints=async c=>{if(scenario==='rejected')throw new Error('Synthetic unsupported constraint');settings={...settings,...c.advanced[0]};};
      return stream;
    }
  }});
  document.addEventListener('DOMContentLoaded',()=>{
    document.title='MatchPatch — SYNTHETIC '+scenario+' test';
    document.getElementById('logo-sub').textContent='SYNTHETIC TEST · '+scenario.toUpperCase();
  });
})();
