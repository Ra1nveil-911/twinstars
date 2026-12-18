(() => {
  const canvas=document.querySelector("canvas"), loading=document.querySelector("#loading"), retry=document.querySelector("#retry");
  const status=document.querySelector("#status"),portrait=document.querySelector("#portraitStatus"),bar=document.querySelector(".rail span");
  retry.onclick=()=>location.reload();
  function size(){
    const w=innerWidth,h=innerHeight;
    const d=Math.min(devicePixelRatio||1,Math.sqrt(1000000/(w*h)),1.8);
    canvas.width=Math.max(1,Math.round(w*d));
    canvas.height=Math.max(1,Math.round(h*d));
  }
  let task;
  size();window.addEventListener("resize",()=>{clearTimeout(task);task=setTimeout(size,95)});
  const config={args:[],canvasResizePolicy:0,executable:"index",canvas,focusCanvas:true,gdextensionLibs:[],persistentPaths:["/userfs"],fileSizes:{"index.wasm":39514754,"index.pck":2759000}};
  function message(txt){status.textContent=portrait.textContent=txt}
  function failed(e){
    console.error(e);loading.hidden=false;
    message("加载未完成，请检查网络后重试，或用新版 Chrome / Safari 打开。");
    retry.hidden=false;
  }
  const missing=Engine.getMissingFeatures({threads:false});
  if(missing.length){message("请用支持 WebGL 2 的新版 Chrome 或 Safari 打开。");return}
  // GitHub Pages cannot set arbitrary Content-Encoding headers.
  // Unpack the static engine while streaming the response to WebAssembly.
  const native=window.fetch.bind(window);
  window.fetch=async(input,opts)=>{
    const url=new URL(input instanceof Request?input.url:input,location.href);
    if(url.origin!==location.origin||!url.pathname.endsWith("/index.wasm"))return native(input,opts);
    let reply=await native("./engine.bin",opts);
    if(!reply.ok)return reply;
    let data;
    if(typeof DecompressionStream==="function" && reply.body && typeof reply.body.pipeThrough==="function"){
      data=reply.body.pipeThrough(new DecompressionStream("gzip"));
    } else {
      const lib=document.createElement("script");
      const loaded=new Promise((resolve,reject)=>{lib.onload=resolve;lib.onerror=reject;});
      lib.src="./unzip.js";document.head.append(lib);
      const [blob]=await Promise.all([reply.arrayBuffer(),loaded]);
      data=window.fflate.gunzipSync(new Uint8Array(blob));
    }
    return new Response(data,{headers:{"Content-Type":"application/wasm","Content-Length":"39514754"}});
  };
  const engine=new Engine(config);
  engine.startGame({onProgress:(loaded,total)=>{
    if(!total)return;
    let pct=Math.min(99,Math.floor(100*loaded/total));
    bar.style.width=pct+"%";
    message(pct>97?"正在点亮星灯…":"正在唤醒星辰  "+pct+"%");
  }}).then(()=>{window.fetch=native;bar.style.width="100%";message("正在进入星辰大陆…")},failed);
})();
