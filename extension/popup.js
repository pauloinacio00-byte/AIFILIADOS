const categories=[
  "Recomendações","Pet Shop","Casa, Móveis e Decoração","Esportes e Fitness","Ferramentas","Informática",
  "Festas e Lembrancinhas","Livros, Revistas e Comics","Beleza e Cuidado Pessoal","Celulares e Telefones",
  "Câmeras e Acessórios","Acessórios para Veículos","Construção","Bebês","Arte, Papelaria e Armarinho",
  "Games","Instrumentos Musicais","Eletrodomésticos","Calçados, Roupas e Bolsas","Brinquedos e Hobbies",
  "Eletrônicos, Áudio e Vídeo","Saúde","Indústria e Comércio","Joias e Relógios"
];
const LINKS_KEY="affiliateLinks";
const QUEUE_KEY="offerQueue";
const OFFERS_KEY="lastOffers";
const CATEGORY_KEY="lastCategory";
const RECIPIENT_KEY="whatsappRecipient";
const LAST_SHARE_KEY="lastShareAt";
const SELECTED_KEY="selectedOffers";
const categorySelect=document.querySelector("#category");
const loadButton=document.querySelector("#load-button");
const statusNode=document.querySelector("#status");
const resultsNode=document.querySelector("#results");
const recipientInput=document.querySelector("#recipient-number");
const queueSummary=document.querySelector("#queue-summary");
const queueList=document.querySelector("#queue-list");
const generateQueueLinksButton=document.querySelector("#generate-queue-links");
const processQueueButton=document.querySelector("#process-queue");
const confirmQueueButton=document.querySelector("#confirm-queue-item");
const clearSentButton=document.querySelector("#clear-sent");
const selectAllInput=document.querySelector("#select-all");
const selectedCount=document.querySelector("#selected-count");
const addSelectedButton=document.querySelector("#add-selected");
let affiliateLinks={};
let offerQueue=[];
let currentOffers=[];
let selectedOffers=new Map();
let lastShareAt=0;
let shareBusy=false;
let queueBusy=false;
for(const name of categories){const option=document.createElement("option");option.value=name;option.textContent=name;categorySelect.append(option)}
categorySelect.value="Recomendações";
function setStatus(message,error=false){statusNode.textContent=message;statusNode.classList.toggle("error",error)}
function money(price){return typeof price==="number"?new Intl.NumberFormat("pt-BR",{style:"currency",currency:"BRL"}).format(price):String(price||"Preço na página")}
function make(tag,className,text){const el=document.createElement(tag);if(className)el.className=className;if(text!==undefined)el.textContent=text;return el}
function persistSettings(){chrome.storage.local.set({[RECIPIENT_KEY]:recipientInput.value.trim(),[CATEGORY_KEY]:categorySelect.value})}
function persistQueue(){return chrome.storage.local.set({[QUEUE_KEY]:offerQueue})}
function saveAffiliate(item,url){
  affiliateLinks[item.id]=url;
  const queued=offerQueue.find(entry=>entry.id===item.id);
  if(queued)queued.affiliateUrl=url;
  return chrome.storage.local.set({[LINKS_KEY]:affiliateLinks,[QUEUE_KEY]:offerQueue});
}
chrome.storage.local.get([LINKS_KEY,QUEUE_KEY,OFFERS_KEY,CATEGORY_KEY,RECIPIENT_KEY,LAST_SHARE_KEY,SELECTED_KEY],value=>{
  affiliateLinks=value[LINKS_KEY]||{};
  offerQueue=Array.isArray(value[QUEUE_KEY])?value[QUEUE_KEY]:[];
  recipientInput.value=value[RECIPIENT_KEY]||"";
  if(categories.includes(value[CATEGORY_KEY]))categorySelect.value=value[CATEGORY_KEY];
  lastShareAt=Number(value[LAST_SHARE_KEY])||0;
  const offers=Array.isArray(value[OFFERS_KEY])?value[OFFERS_KEY]:[];
  currentOffers=offers;
  selectedOffers=new Map((Array.isArray(value[SELECTED_KEY])?value[SELECTED_KEY]:[]).map(item=>[item.id,item]));
  offers.forEach(item=>resultsNode.append(renderOffer(item)));
  renderQueue();updateSelectionUI();
});
recipientInput.addEventListener("change",persistSettings);
recipientInput.addEventListener("blur",persistSettings);
categorySelect.addEventListener("change",persistSettings);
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
    try{const response=await fetch(item.imageUrl,{mode:"cors"});if(response.ok){const image=await createImageBitmap(await response.blob());const scale=Math.min(860/image.width,440/image.height);const w=image.width*scale,h=image.height*scale;ctx.drawImage(image,(1080-w)/2,235+(440-h)/2,w,h);image.close()}}catch{}
  }
  ctx.fillStyle="#f5f7fa";ctx.font="700 43px Arial";wrapText(ctx,item.title,72,780,930,54,3);
  ctx.fillStyle="#a9f078";ctx.font="900 62px Arial";ctx.fillText(money(item.price),72,965);
  ctx.textAlign="right";ctx.fillStyle="#c2c9d3";ctx.font="700 23px Arial";ctx.fillText("LINK NA LEGENDA",1008,965);
  return new Promise(resolve=>canvas.toBlob(blob=>resolve(blob),"image/png"));
}
function shareCaption(item,url){
  const categoryLine=item.category?"\n📂 "+item.category:"";
  return "🛍️ "+item.title+"\n💰 "+money(item.price)+categoryLine+"\n🔗 "+url+"\n\nPreço e disponibilidade podem mudar.";
}
async function waitForShareWindow(button){
  const waitMs=Math.max(0,lastShareAt+10000-Date.now());
  if(!waitMs)return;
  const finish=Date.now()+waitMs;
  while(Date.now()<finish){
    const seconds=Math.ceil((finish-Date.now())/1000);
    button.textContent="Aguarde "+seconds+"s";
    setStatus("Intervalo mínimo de 10 segundos entre ofertas.");
    await new Promise(resolve=>setTimeout(resolve,Math.min(500,finish-Date.now())));
  }
}
function destinationUrl(item,affiliateUrl,digits){
  return "https://wa.me/"+digits+"?text="+encodeURIComponent(shareCaption(item,affiliateUrl));
}
async function prepareAndOpen(item,affiliateUrl,button,beforeOpen){
  if(shareBusy)throw new Error("Aguarde a oferta atual ser preparada.");
  const digits=recipientInput.value.replace(/\D/g,"");
  if(digits.length<10||digits.length>15)throw new Error("Informe o WhatsApp de destino com código do país, DDD e número.");
  shareBusy=true;
  try{
    await waitForShareWindow(button);
    button.textContent="Criando arte…";
    const blob=await createArtwork(item);
    if(!blob)throw new Error("Não consegui gerar a imagem.");
    const objectUrl=URL.createObjectURL(blob);
    const download=make("a");download.href=objectUrl;download.download="oferta-"+String(item.id).replace(/[^a-z0-9_-]/gi,"-")+".png";download.click();
    setTimeout(()=>URL.revokeObjectURL(objectUrl),60000);
    lastShareAt=Date.now();
    await chrome.storage.local.set({[LAST_SHARE_KEY]:lastShareAt});
    if(beforeOpen)await beforeOpen();
    await chrome.tabs.create({url:destinationUrl(item,affiliateUrl,digits)});
    setStatus("Arte baixada e conversa aberta. Anexe a imagem e confirme o envio no WhatsApp.");
  }finally{shareBusy=false}
}
async function preparePost(item,input,button){
  const affiliateUrl=input.value.trim();
  if(!affiliateUrl){setStatus("Gere o link afiliado deste anúncio antes de preparar a postagem.",true);input.focus();return}
  let parsed;try{parsed=new URL(affiliateUrl)}catch{setStatus("O link afiliado não parece uma URL válida.",true);input.focus();return}
  if(!["https:","http:"].includes(parsed.protocol)){setStatus("Use um link que comece com https://.",true);input.focus();return}
  button.disabled=true;
  try{await saveAffiliate(item,affiliateUrl);await prepareAndOpen(item,affiliateUrl,button)}
  catch(error){setStatus(error?.message||"Falha ao preparar. Recarregue a página do Mercado Livre e tente de novo.",true)}
  finally{button.disabled=false;button.textContent="Arte + WhatsApp"}
}
async function generateOfficialLink(item,input,button){
  if(!item.productUrl){setStatus("Não encontrei o URL do anúncio. Recarregue a página do Mercado Livre e leia o cartão novamente.",true);return ""}
  button.disabled=true;button.textContent="Gerando…";setStatus("Abrindo o Gerador do Mercado Livre para este anúncio…");
  try{
    const result=await chrome.runtime.sendMessage({type:"AIFILIADOS_BACKGROUND_GENERATE_LINK",productUrl:item.productUrl});
    if(!result?.ok)throw new Error(result?.error||"O Gerador não retornou link.");
    input.value=result.affiliateUrl;await saveAffiliate(item,result.affiliateUrl);
    setStatus("Link afiliado salvo para “"+item.title+"”.");
    return result.affiliateUrl;
  }catch(error){setStatus((error?.message||"Não consegui gerar o link.")+" Recarregue a página do Mercado Livre e tente novamente.",true);return ""}
  finally{button.disabled=false;button.textContent="Gerar link ML"}
}
function queueStatus(item){
  if(item.status==="awaiting_confirmation")return "Aguardando você confirmar o envio no WhatsApp";
  if(item.status==="sent")return "Enviado por você";
  if(item.lastError)return "Erro no link — tente novamente";
  if(item.affiliateUrl)return "Link pronto";
  return "Aguardando gerar link";
}
function renderQueue(){
  const waiting=offerQueue.find(item=>item.status==="awaiting_confirmation");
  const sentCount=offerQueue.filter(item=>item.status==="sent").length;
  const pendingCount=offerQueue.filter(item=>item.status!=="sent").length;
  queueSummary.textContent=offerQueue.length+" item(ns) · "+sentCount+" enviado(s)";
  generateQueueLinksButton.disabled=queueBusy||pendingCount===0;
  processQueueButton.disabled=queueBusy||!!waiting||pendingCount===0;
  processQueueButton.textContent=waiting?"Aguardando confirmação no WhatsApp":pendingCount?"Preparar próxima oferta no WhatsApp":"Fila concluída";
  confirmQueueButton.hidden=!waiting;
  clearSentButton.hidden=sentCount===0;
  queueList.replaceChildren();
  if(!offerQueue.length){queueList.append(make("p","queue-empty","Adicione anúncios lidos à fila para gerar os links e preparar as ofertas."));return}
  offerQueue.forEach(item=>{
    const row=make("div","queue-entry");
    const info=make("div");
    info.append(make("strong","",item.title),make("small",item.lastError?"queue-error":"queue-status",queueStatus(item)));
    const remove=make("button","queue-remove","Remover");remove.type="button";remove.disabled=item.status==="awaiting_confirmation";
    remove.addEventListener("click",async()=>{offerQueue=offerQueue.filter(entry=>entry.id!==item.id);await persistQueue();renderQueue()});
    row.append(info,remove);queueList.append(row);
  });
}
async function enqueueItem(item,input,button){
  const existing=offerQueue.find(entry=>entry.id===item.id);
  if(existing){setStatus("Este anúncio já está na fila.");if(button){button.disabled=true;button.textContent="Na fila"}return}
  offerQueue.push({...item,affiliateUrl:input.value.trim()||affiliateLinks[item.id]||"",status:"pending",lastError:""});
  await persistQueue();renderQueue();if(button){button.disabled=true;button.textContent="Na fila"}setStatus("Anúncio adicionado à fila: "+item.title);
}
async function processNextQueueItem(){
  if(queueBusy)return;
  const awaiting=offerQueue.find(item=>item.status==="awaiting_confirmation");
  if(awaiting){setStatus("Envie a oferta atual no WhatsApp e depois clique em “Confirmar envio e preparar próxima”.");return}
  const item=offerQueue.find(entry=>entry.status!=="sent");
  if(!item){setStatus("Todas as ofertas da fila foram concluídas.");renderQueue();return}
  queueBusy=true;renderQueue();processQueueButton.textContent="Preparando oferta…";
  try{
    item.lastError="";
    const affiliateUrl=item.affiliateUrl||affiliateLinks[item.id]||"";
    if(!affiliateUrl)throw new Error("Gere os links da fila antes de preparar as conversas do WhatsApp.");
    await prepareAndOpen(item,affiliateUrl,processQueueButton,async()=>{item.status="awaiting_confirmation";item.openedAt=Date.now();await persistQueue()});
    setStatus("Oferta aberta no WhatsApp. Envie a mensagem e depois confirme aqui para continuar a fila.");
  }catch(error){
    item.status="pending";item.lastError=error?.message||"Falha ao preparar a oferta.";
    await persistQueue();
    setStatus(item.lastError+" Recarregue a página do Mercado Livre e tente novamente.",true);
  }finally{queueBusy=false;renderQueue()}
}
function updateSelectionUI(){
  const count=selectedOffers.size;
  selectedCount.textContent=count+" selecionado(s)";
  addSelectedButton.disabled=count===0;
  const visibleIds=currentOffers.map(item=>item.id);
  const selectedVisible=visibleIds.filter(id=>selectedOffers.has(id)).length;
  selectAllInput.checked=visibleIds.length>0&&selectedVisible===visibleIds.length;
  selectAllInput.indeterminate=selectedVisible>0&&selectedVisible<visibleIds.length;
}
async function saveSelection(){
  await chrome.storage.local.set({[SELECTED_KEY]:[...selectedOffers.values()]});
  updateSelectionUI();
}
async function addSelectedToQueue(){
  const selected=[...selectedOffers.values()];
  if(!selected.length)return;
  const queuedIds=new Set(offerQueue.map(item=>item.id));
  let added=0;
  for(const item of selected){
    if(queuedIds.has(item.id))continue;
    offerQueue.push({...item,affiliateUrl:affiliateLinks[item.id]||"",status:"pending",lastError:""});
    queuedIds.add(item.id);added++;
  }
  selectedOffers.clear();
  await chrome.storage.local.set({[QUEUE_KEY]:offerQueue,[SELECTED_KEY]:[]});
  renderQueue();updateSelectionUI();
  setStatus(added?added+" anúncio(s) adicionado(s) à fila.":"Os itens selecionados já estavam na fila.");
}
function renderOffer(item){
  const card=make("article","offer");
  if(item.imageUrl){const image=make("img","offer-image");image.src=item.imageUrl;image.alt="";image.loading="lazy";image.onerror=()=>image.replaceWith(make("div","offer-image no-image","Imagem indisponível"));card.append(image)}
  else card.append(make("div","offer-image no-image","Sem imagem"));
  const info=make("div","offer-info");
  const selection=make("label","offer-select");
  const checkbox=make("input");checkbox.type="checkbox";checkbox.checked=selectedOffers.has(item.id);
  checkbox.addEventListener("change",async()=>{if(checkbox.checked)selectedOffers.set(item.id,item);else selectedOffers.delete(item.id);await saveSelection()});
  selection.append(checkbox,document.createTextNode("Selecionar oferta"));
  info.append(selection,make("strong","offer-title",item.title),make("span","offer-price",money(item.price)),make("span","offer-category",item.category||""));
  const label=make("label","link-label","Link afiliado do anúncio");
  const input=make("input","affiliate-input");input.type="url";input.placeholder="Gerado para este anúncio";input.value=affiliateLinks[item.id]||"";input.setAttribute("aria-label","Link afiliado de "+item.title);
  const actions=make("div","post-actions");
  const generateButton=make("button","generate-button","Gerar link ML");generateButton.type="button";generateButton.addEventListener("click",()=>generateOfficialLink(item,input,generateButton));
  const postButton=make("button","post-button","Arte + WhatsApp");postButton.type="button";postButton.addEventListener("click",()=>preparePost(item,input,postButton));
  actions.append(generateButton,postButton);info.append(label,input,actions);card.append(info);return card;
}
loadButton.addEventListener("click",async()=>{
  loadButton.disabled=true;resultsNode.replaceChildren();const category=categorySelect.value;persistSettings();setStatus("Aplicando o filtro e lendo os anúncios da aba ativa…");
  try{
    const [tab]=await chrome.tabs.query({active:true,lastFocusedWindow:true});
    if(!tab?.id)throw new Error("Não encontrei uma aba ativa.");
    let result;
    try{result=await chrome.tabs.sendMessage(tab.id,{type:"AIFILIADOS_READ_CATEGORY",category})}
    catch{await chrome.scripting.executeScript({target:{tabId:tab.id},files:["content.js"]});result=await chrome.tabs.sendMessage(tab.id,{type:"AIFILIADOS_READ_CATEGORY",category})}
    if(!result?.ok)throw new Error(result?.error||"Não consegui ler esta página.");
    const offers=result.offers||[];
    if(!offers.length){currentOffers=[];await chrome.storage.local.set({[OFFERS_KEY]:[]});updateSelectionUI();setStatus("Categoria aplicada, mas não encontrei cartões visíveis. Role a página e tente novamente.");return}
    currentOffers=offers;
    await chrome.storage.local.set({[OFFERS_KEY]:offers});
    offers.forEach(item=>resultsNode.append(renderOffer(item)));
    updateSelectionUI();
    setStatus(offers.length+" oferta(s) lida(s) em “"+category+"”.");
  }catch(error){setStatus((error?.message||"Abra a página de Afiliados do Mercado Livre e tente novamente.")+" Recarregue a página em caso de erro.",true)}
  finally{loadButton.disabled=false}
});
async function generateQueueLinks(){
  if(queueBusy)return;
  const pending=offerQueue.filter(item=>item.status!=="sent"&&!(item.affiliateUrl||affiliateLinks[item.id]));
  if(!pending.length){setStatus("Todos os anúncios da fila já têm link afiliado.");return}
  queueBusy=true;renderQueue();let generated=0,failed=0;
  try{
    for(let index=0;index<pending.length;index++){
      const item=pending[index];
      setStatus("Gerando link "+(index+1)+" de "+pending.length+": "+item.title);
      const result=await chrome.runtime.sendMessage({type:"AIFILIADOS_BACKGROUND_GENERATE_LINK",productUrl:item.productUrl});
      if(!result?.ok){item.lastError=result?.error||"O Gerador não retornou link.";failed++;await persistQueue();renderQueue();continue}
      item.affiliateUrl=result.affiliateUrl;item.lastError="";
      affiliateLinks[item.id]=result.affiliateUrl;generated++;
      await chrome.storage.local.set({[LINKS_KEY]:affiliateLinks});
      await persistQueue();renderQueue();
    }
    setStatus(failed?"Links gerados: "+generated+". Falhas: "+failed+". Recarregue a página do Mercado Livre e tente novamente.":"Links gerados e associados a "+generated+" anúncio(s).");
  }catch(error){setStatus((error?.message||"Falha ao gerar links.")+" Recarregue a página do Mercado Livre e tente novamente.",true)}
  finally{queueBusy=false;renderQueue()}
}
generateQueueLinksButton.addEventListener("click",generateQueueLinks);
processQueueButton.addEventListener("click",processNextQueueItem);
addSelectedButton.addEventListener("click",addSelectedToQueue);
selectAllInput.addEventListener("change",async()=>{
  if(selectAllInput.checked)for(const item of currentOffers)selectedOffers.set(item.id,item);
  else selectedOffers.clear();
  await saveSelection();
  resultsNode.replaceChildren();currentOffers.forEach(item=>resultsNode.append(renderOffer(item)));
});
confirmQueueButton.addEventListener("click",async()=>{
  const item=offerQueue.find(entry=>entry.status==="awaiting_confirmation");
  if(!item)return;
  item.status="sent";item.sentAt=Date.now();await persistQueue();renderQueue();
  await processNextQueueItem();
});
clearSentButton.addEventListener("click",async()=>{offerQueue=offerQueue.filter(item=>item.status!=="sent");await persistQueue();renderQueue();setStatus("Ofertas enviadas removidas da fila.")});
