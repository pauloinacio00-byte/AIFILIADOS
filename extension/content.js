if(!globalThis.__AIFILIADOS_CONTENT_READY__){
globalThis.__AIFILIADOS_CONTENT_READY__=true;
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
function visible(element){const r=element.getBoundingClientRect(),s=getComputedStyle(element);return r.width>0&&r.height>0&&s.visibility!=="hidden"&&s.display!=="none"}
function exactVisibleText(label){
  const wanted=label.trim().toLocaleLowerCase("pt-BR");
  return [...document.querySelectorAll("button,[role=button],[role=option],a,li,span,div")]
    .filter(el=>visible(el)&&el.children.length<4&&(el.innerText||el.textContent||"").trim().toLocaleLowerCase("pt-BR")===wanted)
    .sort((a,b)=>a.getBoundingClientRect().width-b.getBoundingClientRect().width)[0]||null;
}
function imageOf(card){
  return [...card.querySelectorAll("img")].filter(img=>img.currentSrc||img.src).sort((a,b)=>{
    const ar=a.getBoundingClientRect(),br=b.getBoundingClientRect();
    return (b.naturalWidth*b.naturalHeight||br.width*br.height)-(a.naturalWidth*a.naturalHeight||ar.width*ar.height);
  })[0]||null;
}
function bestImageUrl(img){
  if(!img)return "";
  const sources=[img.getAttribute("srcset"),...((img.closest("picture")&&[...img.closest("picture").querySelectorAll("source")].map(source=>source.getAttribute("srcset")))||[])].filter(Boolean);
  const candidates=sources.flatMap(srcset=>srcset.split(",").map(part=>{
    const match=part.trim().match(/^(\\S+)\\s+(\\d+(?:\\.\\d+)?)(w|x)$/);
    return match?{url:match[1],score:Number(match[2])*(match[3]==="x"?10000:1)}:{url:part.trim().split(/\\s+/)[0],score:0};
  })).sort((a,b)=>b.score-a.score);
  return candidates[0]?.url||img.currentSrc||img.getAttribute("data-original")||img.getAttribute("data-src")||img.src||"";
}
function productCardFrom(control){
  let node=control;
  for(let depth=0;depth<8&&node;depth++,node=node.parentElement){
    const r=node.getBoundingClientRect(),text=node.innerText||"";
    if(r.width>=190&&r.height>=180&&imageOf(node)&&/R\s*\$\s*[\d.,]+/.test(text))return node;
  }
  return null;
}
function parseCard(card,category){
  const links=[...card.querySelectorAll("a[href]")];
  const productLink=links.find(a=>/MLB[-_]?\d{6,}|\/p\/MLB/i.test(a.href))||links.find(a=>/mercadolivre\.com\.br|mercadolibre\.com/i.test(a.href));
  const titleNode=card.querySelector("h1,h2,h3,[class*=title i],[class*=name i]");
  let title=(titleNode?.innerText||productLink?.innerText||"").trim();
  title=title.replace(/\s+/g," ");
  if(!title){title=(card.innerText||"").split("\n").map(s=>s.trim()).find(s=>s.length>12&&!/compartilhar|ganhos|vendidos|frete/i.test(s))||"Oferta Mercado Livre"}
  const image=imageOf(card);
  const text=(card.innerText||"").replace(/\s+/g," ");
  const price=text.match(/R\s*\$\s*[\d.,]+/i)?.[0]||"Preço na página";
  const id=productLink?.href.match(/MLB[-_]?\d{6,}/i)?.[0]||productLink?.href||title;
  return {id,title,price,imageUrl:bestImageUrl(image),productUrl:productLink?.href||"",category};
}
function collectVisibleOffers(category){
  const shareControls=[...document.querySelectorAll("button,[role=button],a")].filter(el=>visible(el)&&/compartilhar/i.test(el.innerText||el.getAttribute("aria-label")||""));
  const cards=shareControls.map(productCardFrom).filter(Boolean);
  const unique=[...new Set(cards)];
  return unique.map(card=>parseCard(card,category));
}
async function applyCategory(category){
  const menuTrigger=exactVisibleText("Categorias");
  if(menuTrigger){menuTrigger.click();await sleep(250)}
  const option=exactVisibleText(category);
  if(!option)return {ok:false,error:"Não encontrei essa categoria no filtro da página. Abra o menu Categorias e confirme que ela está disponível."};
  option.click();
  await sleep(1200);
  const offers=collectVisibleOffers(category);
  return {ok:true,offers};
}
function generatedAffiliateLinks(){
  const links=[];
  for(const element of document.querySelectorAll("a[href],input,textarea")){
    const value=element.matches("a[href]")?element.href:element.value;
    if(value&&/(?:meli\\.la|mercadolivre\\.com\\.br\\/sec\\/)/i.test(value))links.push(value.trim());
  }
  const text=document.body?.innerText||"";
  const matches=text.match(/(?:https?:\\/\\/)?(?:meli\\.la|mercadolivre\\.com\\.br\\/sec\\/)[^\\s"'<>]+/gi)||[];
  return [...new Set([...links,...matches].map(value=>{
    const clean=value.replace(/[),.;]+$/,"");
    return /^https?:\\/\\//i.test(clean)?clean:"https://"+clean;
  }))];
}
function setNativeValue(element,value){
  const descriptor=Object.getOwnPropertyDescriptor(Object.getPrototypeOf(element),"value");
  if(descriptor?.set)descriptor.set.call(element,value);else element.value=value;
  element.dispatchEvent(new Event("input",{bubbles:true}));
  element.dispatchEvent(new Event("change",{bubbles:true}));
}
async function generateAffiliateLink(productUrl){
  if(!/mercadolivre\\.com(?:\\.br)?\\//i.test(productUrl))return {ok:false,error:"O anúncio não parece ser uma URL do Mercado Livre."};
  const urlField=[...document.querySelectorAll("textarea,input")].find(el=>visible(el)&&(/url/i.test(el.getAttribute("placeholder")||"")||/url/i.test(el.closest("label")?.innerText||"")))||[...document.querySelectorAll("textarea")].find(visible);
  if(!urlField)return {ok:false,error:"Não encontrei o campo de URLs do Gerador. Confirme que a página do Gerador de links terminou de carregar."};
  const baseline=new Set(generatedAffiliateLinks());
  setNativeValue(urlField,productUrl);
  const generateButton=[...document.querySelectorAll("button,[role=button],input[type=submit]")].find(el=>visible(el)&&/^gerar(?: link)?$/i.test((el.innerText||el.value||"").trim()));
  if(!generateButton)return {ok:false,error:"Não encontrei o botão Gerar no Gerador de links."};
  generateButton.click();
  const deadline=Date.now()+18000;
  while(Date.now()<deadline){
    await sleep(350);
    const links=generatedAffiliateLinks().filter(link=>!baseline.has(link));
    if(links.length)return {ok:true,affiliateUrl:links[0]};
  }
  const all=generatedAffiliateLinks();
  if(all.length===1)return {ok:true,affiliateUrl:all[0]};
  return {ok:false,error:"O Gerador foi acionado, mas não consegui ler o link de saída. O Mercado Livre pode ter exibido o link somente no botão Copiar."};
}
chrome.runtime.onMessage.addListener((message,_sender,sendResponse)=>{
  if(message?.type==="AIFILIADOS_READ_CATEGORY"){
    applyCategory(String(message.category||"")).then(sendResponse).catch(error=>sendResponse({ok:false,error:error?.message||"Falha ao ler a página."}));
    return true;
  }
  if(message?.type==="AIFILIADOS_GENERATE_LINK"){
    generateAffiliateLink(String(message.productUrl||"")).then(sendResponse).catch(error=>sendResponse({ok:false,error:error?.message||"Falha ao gerar link."}));
    return true;
  }
  if(message?.type==="AIFILIADOS_READ_VISIBLE"){
    sendResponse({ok:true,offers:collectVisibleOffers(message.category||"Página atual")});
  }
});

}
