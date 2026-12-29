const LINK_GENERATOR_URL="https://www.mercadolivre.com.br/afiliados/linkbuilder";
function waitForTab(tabId,timeoutMs=30000){
  return new Promise((resolve,reject)=>{
    let finished=false;
    const finish=(error,tab)=>{
      if(finished)return;finished=true;clearTimeout(timer);chrome.tabs.onUpdated.removeListener(onUpdated);
      if(error)reject(error);else resolve(tab);
    };
    const onUpdated=(updatedId,changeInfo,tab)=>{
      if(updatedId===tabId&&changeInfo.status==="complete")finish(null,tab);
    };
    const timer=setTimeout(()=>finish(new Error("O Gerador de links demorou para abrir.")),timeoutMs);
    chrome.tabs.onUpdated.addListener(onUpdated);
    chrome.tabs.get(tabId,tab=>{if(chrome.runtime.lastError)return finish(new Error(chrome.runtime.lastError.message));if(tab.status==="complete")finish(null,tab)});
  });
}
async function requestFromGenerator(tabId,productUrl){
  try{return await chrome.tabs.sendMessage(tabId,{type:"AIFILIADOS_GENERATE_LINK",productUrl})}
  catch{
    await chrome.scripting.executeScript({target:{tabId},files:["content.js"]});
    return await chrome.tabs.sendMessage(tabId,{type:"AIFILIADOS_GENERATE_LINK",productUrl});
  }
}
async function generate(productUrl){
  const tab=await chrome.tabs.create({url:LINK_GENERATOR_URL,active:false});
  try{
    await waitForTab(tab.id);
    const result=await requestFromGenerator(tab.id,productUrl);
    if(!result?.ok)throw new Error(result?.error||"O Gerador não retornou um link.");
    await chrome.tabs.remove(tab.id);
    return {ok:true,affiliateUrl:result.affiliateUrl};
  }catch(error){
    return {ok:false,error:error?.message||"Falha ao acessar o Gerador de links.",generatorTabId:tab.id};
  }
}
chrome.runtime.onMessage.addListener((message,_sender,sendResponse)=>{
  if(message?.type==="AIFILIADOS_BACKGROUND_GENERATE_LINK"){
    generate(String(message.productUrl||"")).then(sendResponse).catch(error=>sendResponse({ok:false,error:error?.message||"Falha ao gerar link."}));
    return true;
  }
});
