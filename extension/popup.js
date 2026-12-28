const form=document.querySelector("#search-form");
const queryInput=document.querySelector("#query");
const categoryInput=document.querySelector("#category");
const freeShippingInput=document.querySelector("#free-shipping");
const searchButton=document.querySelector("#search-button");
const statusNode=document.querySelector("#status");
const resultsNode=document.querySelector("#results");

const savedLinksKey="affiliateLinks";
let savedLinks={};

function money(value,currency="BRL"){
  try{return new Intl.NumberFormat("pt-BR",{style:"currency",currency}).format(value)}
  catch{return "R$ "+Number(value||0).toFixed(2).replace(".",",")}
}
function setStatus(message,isError=false){
  statusNode.textContent=message;
  statusNode.classList.toggle("error",isError);
}
function appendText(parent,tag,className,text){
  const node=document.createElement(tag);
  if(className)node.className=className;
  node.textContent=text;
  parent.append(node);
  return node;
}
function shareText(item,affiliateUrl){
  const price=money(item.price,item.currency_id||"BRL");
  return `🛍️ ${item.title}\n💰 ${price}${item.shipping?.free_shipping?"\n🚚 Frete grátis":""}\n🔗 ${affiliateUrl}\n\nPreço e disponibilidade podem mudar.`;
}
function renderItem(item){
  const article=document.createElement("article");
  article.className="product";
  if(item.thumbnail){
    const image=document.createElement("img");
    image.src=item.thumbnail.replace(/^http:/,"https:");
    image.alt="";
    image.loading="lazy";
    image.onerror=()=>{const fallback=document.createElement("div");fallback.className="no-image";fallback.textContent="Imagem indisponível";image.replaceWith(fallback)};
    article.append(image);
  }else{
    const fallback=document.createElement("div");fallback.className="no-image";fallback.textContent="Sem imagem";article.append(fallback);
  }
  const details=document.createElement("div");
  details.className="details";
  appendText(details,"h2","title",item.title||"Anúncio Mercado Livre");
  const priceRow=document.createElement("div");
  appendText(priceRow,"span","price",money(item.price,item.currency_id||"BRL"));
  if(item.original_price&&Number(item.original_price)>Number(item.price)){
    appendText(priceRow,"span","old",money(item.original_price,item.currency_id||"BRL"));
  }
  details.append(priceRow);
  if(item.shipping?.free_shipping)appendText(details,"div","shipping","Frete grátis");
  const label=document.createElement("label");
  label.className="affiliate-label";
  label.textContent="Seu link afiliado";
  const row=document.createElement("div");row.className="affiliate";
  const input=document.createElement("input");
  input.type="url";input.placeholder="Cole o link gerado no Mercado Livre";input.value=savedLinks[item.id]||"";
  input.setAttribute("aria-label","Link afiliado para "+(item.title||"produto"));
  input.addEventListener("input",()=>{
    savedLinks[item.id]=input.value.trim();
    chrome.storage.local.set({[savedLinksKey]:savedLinks});
  });
  const button=document.createElement("button");
  button.type="button";button.className="share";button.textContent="WhatsApp";
  button.addEventListener("click",()=>{
    const affiliateUrl=input.value.trim();
    if(!affiliateUrl){input.focus();setStatus("Cole o link afiliado desta oferta antes de preparar a mensagem.",true);return}
    let parsed;
    try{parsed=new URL(affiliateUrl)}catch{setStatus("Esse link não parece uma URL válida.",true);input.focus();return}
    if(!["https:","http:"].includes(parsed.protocol)){setStatus("Use um link afiliado começando com https://.",true);input.focus();return}
    savedLinks[item.id]=affiliateUrl;chrome.storage.local.set({[savedLinksKey]:savedLinks});
    const whatsappUrl="https://wa.me/?text="+encodeURIComponent(shareText(item,affiliateUrl));
    chrome.tabs.create({url:whatsappUrl});
  });
  row.append(input,button);details.append(label,row);article.append(details);return article;
}
async function search(){
  const query=queryInput.value.trim();
  if(query.length<2){queryInput.focus();return}
  searchButton.disabled=true;resultsNode.replaceChildren();setStatus("Buscando anúncios públicos no Mercado Livre…");
  const params=new URLSearchParams({q:query,limit:"50"});
  if(categoryInput.value.trim())params.set("category",categoryInput.value.trim());
  try{
    const response=await fetch("https://api.mercadolibre.com/sites/MLB/search?"+params.toString(),{headers:{accept:"application/json"}});
    const data=await response.json().catch(()=>({}));
    if(!response.ok)throw new Error(data.message||data.error||"O Mercado Livre não concluiu a busca.");
    let items=Array.isArray(data.results)?data.results:[];
    if(freeShippingInput.checked)items=items.filter(item=>item.shipping?.free_shipping);
    if(!items.length){
      const empty=document.createElement("div");empty.className="empty";empty.textContent="Nenhuma oferta encontrada. Tente outro termo ou ajuste os filtros.";resultsNode.append(empty);
      setStatus("Busca concluída: 0 ofertas.");return;
    }
    const fragment=document.createDocumentFragment();
    items.slice(0,20).forEach(item=>fragment.append(renderItem(item)));
    resultsNode.append(fragment);
    setStatus(`${items.length} oferta(s) encontrada(s). Cole seu link afiliado e abra no WhatsApp para revisar e enviar.`);
  }catch(error){
    const empty=document.createElement("div");empty.className="empty";empty.textContent=error instanceof Error?error.message:"Falha ao buscar ofertas.";resultsNode.append(empty);setStatus("Não foi possível buscar agora.",true);
  }finally{searchButton.disabled=false}
}
form.addEventListener("submit",event=>{event.preventDefault();search()});
chrome.storage.local.get([savedLinksKey],result=>{savedLinks=result[savedLinksKey]||{}});
