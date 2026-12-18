(() => {
  const $ = id => document.getElementById(id);
  const seats = $("seats"), active = new Map();
  const state = [0,1].map(() => ({x:0,y:0,run:false,power:0,jump:0}));
  let pendingPause=false;
  function bind(node, move, clear){
    let owner=null;
    node.addEventListener("pointerdown",e=>{
      e.preventDefault();
      if(owner!==null || (e.pointerType==="mouse"&&e.button!==0))return;
      owner=e.pointerId;
      node.setPointerCapture(owner);
      node.classList.add("pressed");
      active.set(owner,()=>{owner=null;node.classList.remove("pressed");clear()});
      move(e);
    });
    node.addEventListener("pointermove",e=>{if(e.pointerId===owner)move(e)});
    for(const type of ["pointerup","pointercancel","lostpointercapture"])node.addEventListener(type,e=>{
      if(owner!==e.pointerId)return;
      active.get(owner)?.();active.delete(e.pointerId);
    });
  }
  const seatsUI=state.map((s,i)=>{
    const box=document.createElement("div");
    box.className="seat "+(i?"b":"a");
    const hero=i?"森林":"星光", skill=i?"萌芽":"星灯";
    box.innerHTML='<div class="stick" role="application" aria-label="'+hero+'摇杆"><strong>'+(i?"B":"A")+'</strong></div><div class="keys"><button class="power">'+skill+'</button><button class="jump">跳跃</button></div><div class="hint"></div>';
    seats.append(box);
    const stick=box.querySelector(".stick"),knob=stick.firstElementChild;
    bind(stick,e=>{
      const b=stick.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2;
      const r=b.width*.36,l=Math.hypot(x,y);
      let len=Math.min(1,Math.max(0,(l/r-.12)/.61));
      s.x=len*x/(l||1);s.y=len*y/(l||1);
      if(Math.abs(s.x)<.105)s.x=0;
      if(Math.abs(s.y)<.105)s.y=0;
      s.run=l>r*1.16;
      knob.style.transform="translate("+s.x*r*.89+"px,"+s.y*r*.89+"px)";
      stick.classList.toggle("run",s.run);
    },()=>{s.x=s.y=0;s.run=false;knob.style.transform="";stick.classList.remove("run")});
    for(const key of ["power","jump"])bind(box.querySelector("."+key),()=>{if(!s[key])s[key]=1},()=>s[key]=s[key]===1?3:0);
    return {button:box.querySelector(".power"),tip:box.querySelector(".hint"),skill};
  });
  function releaseAll(){
    for(const reset of active.values())reset();
    active.clear();
    for(const s of state){s.power=s.jump=0}
    pendingPause=false;
  }
  const set=(el,txt)=>{if(el.textContent!==txt)el.textContent=txt};
  function show(i,verb,desc){
    const slot=seatsUI[i];
    set(slot.button,verb==="use"?"互动":slot.skill);
    set(slot.tip,desc);
  }
  window.TwinPad={
    releaseAll,
    mode(m){
      document.body.dataset.mode=m;
      if(m!=="loading"){
        $("loading").hidden=true;
        $("portraitStatus").textContent="已准备好";
      }
    },
    pause(){let v=pendingPause;pendingPause=false;return v},
    read(i){
      const s=state[i],result=[s.x,s.y,!!s.power,!!s.jump,s.run];
      for(const k of ["power","jump"])s[k]=s[k]===3?0:s[k]===1?2:s[k];
      return result;
    },
    update(a,b,c,d,chapter,puzzle){
      show(0,a,b);show(1,c,d);
      if(document.body.dataset.chapter!=chapter)document.body.dataset.chapter=chapter;
      if(document.body.dataset.puzzle!=puzzle)document.body.dataset.puzzle=puzzle;
    }
  };
  $("pause").onclick=()=>{pendingPause=true};
  const full=$("full");
  if(document.fullscreenEnabled){
    full.hidden=false;
    full.onclick=async()=>{
      try{
        if(document.fullscreenElement)await document.exitFullscreen();
        else {await document.documentElement.requestFullscreen({navigationUI:"hide"});await screen.orientation?.lock?.("landscape")}
      }catch{}
    };
  }
  function suspend(){releaseAll();if(document.body.dataset.mode==="play")pendingPause=true}
  window.addEventListener("blur",suspend);
  document.addEventListener("visibilitychange",()=>{if(document.hidden)suspend()});
  matchMedia("(orientation:portrait)").addEventListener("change",e=>{if(e.matches)suspend()});
  window.addEventListener("contextmenu",e=>e.preventDefault());
  window.addEventListener("gesturestart",e=>e.preventDefault(),{passive:false});
})();
