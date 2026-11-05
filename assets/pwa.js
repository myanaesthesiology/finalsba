
(() => {
  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    const registerOffline = async () => {
      try {
        const registration = await navigator.serviceWorker.register("./service-worker.js", {scope:"./", updateViaCache:"none"});
        registration.addEventListener("updatefound", () => {
          const worker = registration.installing;
          worker?.addEventListener("statechange", () => {
            if (worker.state === "installed" && navigator.serviceWorker.controller) showUpdateToast(registration);
          });
        });
      } catch (error) { console.warn("PWA service worker registration failed", error); }
    };
    if (document.readyState === "complete") registerOffline();
    else window.addEventListener("load", registerOffline, {once:true});
  }
  let installEvent = null;
  const prompt = document.createElement("div"); prompt.className="pwa-install-prompt"; prompt.hidden=true; prompt.innerHTML='<span>Install Final SBAs for app-like launch and offline question-bank access.</span><button type="button">Install</button>'; document.body.appendChild(prompt);
  window.addEventListener("beforeinstallprompt", (event) => { event.preventDefault(); installEvent=event; prompt.hidden=document.body.classList.contains("access-locked"); });
  window.addEventListener("finalsba:unlocked",()=>{if(installEvent) prompt.hidden=false;});
  window.addEventListener("appinstalled",()=>{installEvent=null;prompt.hidden=true;});
  prompt.querySelector("button").addEventListener("click",async()=>{if(!installEvent)return;prompt.hidden=true;await installEvent.prompt();installEvent=null;});
  function showUpdateToast(registration){if(document.querySelector(".pwa-update-toast"))return;const toast=document.createElement("div");toast.className="pwa-update-toast";toast.innerHTML='<span>New Final SBAs version available.</span><button type="button">Update</button>';document.body.appendChild(toast);toast.querySelector("button").addEventListener("click",()=>{registration.waiting?.postMessage({type:"SKIP_WAITING"});});navigator.serviceWorker.addEventListener("controllerchange",()=>location.reload(),{once:true});}
})();
