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
function imageOf(card){return [...card.querySelectorAll("img")].find(img=>img.currentSrc||img.src)}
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
  return {id,title,price,imageUrl:image?.currentSrc||image?.src||"",productUrl:productLink?.href||location.href,category};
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
chrome.runtime.onMessage.addListener((message,_sender,sendResponse)=>{
  if(message?.type==="AIFILIADOS_READ_CATEGORY"){
    applyCategory(String(message.category||"")).then(sendResponse).catch(error=>sendResponse({ok:false,error:error?.message||"Falha ao ler a página."}));
    return true;
  }
  if(message?.type==="AIFILIADOS_READ_VISIBLE"){
    sendResponse({ok:true,offers:collectVisibleOffers(message.category||"Página atual")});
  }
});

}
