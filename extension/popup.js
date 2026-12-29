const categories=[
  "Recomendações","Pet Shop","Casa, Móveis e Decoração","Esportes e Fitness","Ferramentas","Informática",
  "Festas e Lembrancinhas","Livros, Revistas e Comics","Beleza e Cuidado Pessoal","Celulares e Telefones",
  "Câmeras e Acessórios","Acessórios para Veículos","Construção","Bebês","Arte, Papelaria e Armarinho",
  "Games","Instrumentos Musicais","Eletrodomésticos","Calçados, Roupas e Bolsas","Brinquedos e Hobbies",
  "Eletrônicos, Áudio e Vídeo","Saúde","Indústria e Comércio","Joias e Relógios"
];
const categorySelect=document.querySelector("#category");
const loadButton=document.querySelector("#load-button");
const statusNode=document.querySelector("#status");
const resultsNode=document.querySelector("#results");
const recipientInput=document.querySelector("#recipient-number");
const storageKey="affiliateLinks";
let affiliateLinks={};
let lastShareAt=0;
let shareBusy=false;
for(const name of categories){const option=document.createElement("option");option.value=name;option.textContent=name;categorySelect.append(option)}
categorySelect.value="Recomendações";
chrome.storage.local.get([storageKey,"whatsappRecipient","lastShareAt"],value=>{affiliateLinks=value[storageKey]||{};recipientInput.value=value.whatsappRecipient||"";lastShareAt=Number(value.lastShareAt)||0});
recipientInput.addEventListener("change",()=>chrome.storage.local.set({whatsappRecipient:recipientInput.value.trim()}));
function status(message,error=false){statusNode.textContent=message;statusNode.classList.toggle("error",error)}
function money(price){return typeof price==="number"?new Intl.NumberFormat("pt-BR",{style:"currency",currency:"BRL"}).format(price):String(price||"Preço na página")}
function make(tag,className,text){const el=document.createElement(tag);if(className)el.className=className;if(text!==undefined)el.textContent=text;return el}
function wrapText(ctx,text,x,y,maxWidth,lineHeight,maxLines=3){
  const words=String(text||"Oferta Mercado Livre").split(/\s+/);let line="",lines=[];
  for(const word of words){const test=line?line+" "+word:word;if(ctx.measureText(test).width>maxWidth&&line){lines.push(line);line=word}else line=test}
  if(line)lines.push(line);lines=lines.slice(0,maxLines);
  if(lines.length===maxLines&&words.join(" ").length>lines.join(" ").length)lines[maxLines-1]=lines[maxLines-1].replace(/[.,;:!?]?$/,"")+"…";
  lines.forEach((item,index)=>ctx.fillText(item,x,y+index*lineHeight));
}
async function createArtwork(item){
  const canvas=document.createElement("canvas");canvas.width=1080;canvas.height=1080;
  const ctx=canvas.getContext("2d");
  const bg=ctx.createLinearGradient(0,0,1080,1080);bg.addColorStop(0,"#10131b");bg.addColorStop(1,"#202a38");ctx.fillStyle=bg;ctx.fillRect(0,0,1080,1080);
  ctx.fillStyle="#a9f078";ctx.beginPath();ctx.roundRect(72,58,58,58,17);ctx.fill();
  ctx.fillStyle="#182211";ctx.font="900 34px Arial";ctx.textAlign="center";ctx.fillText("A",101,98);
  ctx.textAlign="left";ctx.fillStyle="#f5f7fa";ctx.font="700 29px Arial";ctx.fillText("AIFILIADOS",151,86);
  ctx.fillStyle="#a9f078";ctx.font="700 21px Arial";ctx.fillText(String(item.category||"OFERTA").toLocaleUpperCase("pt-BR"),72,167);
  ctx.fillStyle="#fff";ctx.beginPath();ctx.roundRect(72,205,936,500,28);ctx.fill();
  if(item.imageUrl){
    try{
      const response=await fetch(item.imageUrl,{mode:"cors"});
      if(response.ok){const image=await createImageBitmap(await response.blob());const scale=Math.min(860/image.width,440/image.height);const w=image.width*scale,h=image.height*scale;ctx.drawImage(image,(1080-w)/2,235+(440-h)/2,w,h);image.close()}
    }catch{}
  }
  ctx.fillStyle="#f5f7fa";ctx.font="700 43px Arial";wrapText(ctx,item.title,72,780,930,54,3);
  ctx.fillStyle="#a9f078";ctx.font="900 62px Arial";ctx.fillText(money(item.price),72,965);
  ctx.textAlign="right";ctx.fillStyle="#c2c9d3";ctx.font="700 23px Arial";ctx.fillText("LINK NA LEGENDA",1008,965);
  return new Promise(resolve=>canvas.toBlob(blob=>resolve(blob),"image/png"));
}
function shareCaption(item,url){
  const categoryLine=item.category?"\n📂 "+item.category:"";
  return `🛍️ ${item.title}\n💰 ${money(item.price)}${categoryLine}\n🔗 ${url}\n\nPreço e disponibilidade podem mudar.`;
}
async function preparePost(item,input,button){
  const affiliateUrl=input.value.trim();
  if(!affiliateUrl){status("Gere o link afiliado deste anúncio antes de preparar a postagem.",true);input.focus();return}
  let parsed;try{parsed=new URL(affiliateUrl)}catch{status("O link afiliado não parece uma URL válida.",true);input.focus();return}
  if(!["https:","http:"].includes(parsed.protocol)){status("Use um link que comece com https://.",true);input.focus();return}
  const digits=recipientInput.value.replace(/\\D/g,"");
  if(digits.length<10||digits.length>15){status("Informe o WhatsApp de destino com código do país, DDD e número.",true);recipientInput.focus();return}
  if(shareBusy){status("Aguarde a oferta atual ser preparada antes de abrir outra.");return}
  shareBusy=true;button.disabled=true;
  try{
    const waitMs=Math.max(0,lastShareAt+10000-Date.now());
    if(waitMs){
      const finish=Date.now()+waitMs;
      while(Date.now()<finish){const seconds=Math.ceil((finish-Date.now())/1000);button.textContent="Aguarde "+seconds+"s";status("Intervalo de 10 segundos entre ofertas para evitar abertura rápida de mensagens.");await new Promise(resolve=>setTimeout(resolve,Math.min(500,finish-Date.now())))}
    }
    affiliateLinks[item.id]=affiliateUrl;await chrome.storage.local.set({[storageKey]:affiliateLinks});
    button.textContent="Criando arte…";
    const blob=await createArtwork(item);
    if(!blob)throw new Error("Não consegui gerar a imagem.");
    const objectUrl=URL.createObjectURL(blob);
    const download=make("a");download.href=objectUrl;download.download="oferta-"+String(item.id).replace(/[^a-z0-9_-]/gi,"-")+".png";download.click();
    setTimeout(()=>URL.revokeObjectURL(objectUrl),60000);
    const whatsapp="https://wa.me/"+digits+"?text="+encodeURIComponent(shareCaption(item,affiliateUrl));
    await chrome.tabs.create({url:whatsapp});
    lastShareAt=Date.now();await chrome.storage.local.set({lastShareAt});
    status("Arte baixada e conversa aberta no WhatsApp. Anexe a imagem e confirme o envio.");
  }catch(error){status(error?.message||"Falha ao preparar a postagem.",true)}
  finally{shareBusy=false;button.disabled=false;button.textContent="Arte + WhatsApp"}
}
async function generateOfficialLink(item,input,button){
  if(!item.productUrl||item.productUrl===location.href){status("Não encontrei o endereço do anúncio neste cartão. Abra o anúncio ou tente ler o cartão novamente.",true);return}
  button.disabled=true;button.textContent="Gerando…";status("Abrindo o Gerador do Mercado Livre para este anúncio…");
  try{
    const result=await chrome.runtime.sendMessage({type:"AIFILIADOS_BACKGROUND_GENERATE_LINK",productUrl:item.productUrl});
    if(!result?.ok)throw new Error(result?.error||"O Gerador não retornou link.");
    input.value=result.affiliateUrl;affiliateLinks[item.id]=result.affiliateUrl;
    await chrome.storage.local.set({[storageKey]:affiliateLinks});
    status("Link afiliado salvo para “"+item.title+"”.");
  }catch(error){status(error?.message||"Não consegui gerar o link. Confira a aba do Gerador no Brave.",true)}
  finally{button.disabled=false;button.textContent="Gerar link ML"}
}
function renderOffer(item){
  const card=make("article","offer");
  if(item.imageUrl){const image=make("img","offer-image");image.src=item.imageUrl;image.alt="";image.loading="lazy";image.onerror=()=>image.replaceWith(make("div","offer-image no-image","Imagem indisponível"));card.append(image)}
  else card.append(make("div","offer-image no-image","Sem imagem"));
  const info=make("div","offer-info");
  info.append(make("strong","offer-title",item.title),make("span","offer-price",money(item.price)),make("span","offer-category",item.category||""));
  const label=make("label","link-label","Link afiliado do anúncio");
  const input=make("input","affiliate-input");input.type="url";input.placeholder="Será salvo aqui após gerar";input.value=affiliateLinks[item.id]||"";input.setAttribute("aria-label","Link afiliado de "+item.title);
  const actions=make("div","post-actions");
  const generateButton=make("button","generate-button","Gerar link ML");generateButton.type="button";generateButton.addEventListener("click",()=>generateOfficialLink(item,input,generateButton));
  const postButton=make("button","post-button","Arte + WhatsApp");postButton.type="button";postButton.addEventListener("click",()=>preparePost(item,input,postButton));
  actions.append(generateButton,postButton);info.append(label,input,actions);card.append(info);return card;
}
loadButton.addEventListener("click",async()=>{
  loadButton.disabled=true;resultsNode.replaceChildren();const category=categorySelect.value;status("Aplicando o filtro e lendo os anúncios da aba ativa…");
  try{
    const [tab]=await chrome.tabs.query({active:true,lastFocusedWindow:true});
    if(!tab?.id)throw new Error("Não encontrei uma aba ativa.");
    let result;
    try{
      result=await chrome.tabs.sendMessage(tab.id,{type:"AIFILIADOS_READ_CATEGORY",category});
    }catch{
      await chrome.scripting.executeScript({target:{tabId:tab.id},files:["content.js"]});
      result=await chrome.tabs.sendMessage(tab.id,{type:"AIFILIADOS_READ_CATEGORY",category});
    }
    if(!result?.ok)throw new Error(result?.error||"Não consegui ler esta página.");
    const offers=result.offers||[];
    if(!offers.length){status("A categoria foi aplicada, mas não encontrei cartões de oferta visíveis. Role a página e tente novamente.");return}
    offers.forEach(item=>resultsNode.append(renderOffer(item)));
    status(`${offers.length} oferta(s) lida(s) em “${category}”.`);
  }catch(error){
    status(error?.message||"Abra a página de Afiliados do Mercado Livre nesta aba e tente novamente.",true);
  }finally{loadButton.disabled=false}
});
