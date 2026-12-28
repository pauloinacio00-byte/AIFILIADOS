const INDEX_HTML_GZIP = "";

const enc = new TextEncoder();
const SESSION_COOKIE = "ml_session";
const STATE_COOKIE = "ml_oauth_state";
const PKCE_COOKIE = "ml_oauth_pkce";
const AUTH_URL = "https://auth.mercadolivre.com.br/authorization";
const TOKEN_URL = "https://api.mercadolibre.com/oauth/token";

function json(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: {
    "content-type": "application/json; charset=utf-8", "cache-control": "no-store",
    "access-control-allow-origin": "*", "access-control-allow-methods": "GET, POST, OPTIONS",
    "access-control-allow-headers": "content-type"
  }});
}
function b64(bytes) {
  let s = ""; for (const x of new Uint8Array(bytes)) s += String.fromCharCode(x);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
function unb64(s) {
  s=s.replace(/-/g,"+").replace(/_/g,"/");
  const bin=atob(s+"=".repeat((4-s.length%4)%4));
  return Uint8Array.from(bin,c=>c.charCodeAt(0));
}
function random() { const b=new Uint8Array(32); crypto.getRandomValues(b); return b64(b); }
function htmlStream() { return new Blob([unb64(INDEX_HTML_GZIP)]).stream().pipeThrough(new DecompressionStream("gzip")); }
function readCookie(req,name) {
  const row=(req.headers.get("cookie")||"").split(";").map(x=>x.trim()).find(x=>x.startsWith(name+"="));
  return row?row.slice(name.length+1):null;
}
function setCookie(name,value,age) { return name+"="+value+"; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age="+age; }
function go(path,cookies=[]) {
  const h=new Headers({location:path,"cache-control":"no-store"});
  for(const c of cookies) h.append("set-cookie",c);
  return new Response(null,{status:302,headers:h});
}
async function hmacKey(secret) {
  return crypto.subtle.importKey("raw",enc.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign","verify"]);
}
async function sign(payload,secret) {
  const msg=b64(enc.encode(JSON.stringify(payload)));
  const sig=await crypto.subtle.sign("HMAC",await hmacKey(secret),enc.encode(msg));
  return msg+"."+b64(sig);
}
async function session(req,secret) {
  const raw=readCookie(req,SESSION_COOKIE); if(!raw)return null;
  const [msg,sig,extra]=raw.split("."); if(!msg||!sig||extra)return null;
  try {
    const valid=await crypto.subtle.verify("HMAC",await hmacKey(secret),unb64(sig),enc.encode(msg));
    if(!valid)return null;
    const p=JSON.parse(new TextDecoder().decode(unb64(msg)));
    return p.uid&&p.exp>Date.now()?String(p.uid):null;
  } catch { return null; }
}
async function cryptoKey(secret,appId) {
  const base=await crypto.subtle.importKey("raw",enc.encode(secret),"HKDF",false,["deriveKey"]);
  return crypto.subtle.deriveKey({name:"HKDF",hash:"SHA-256",salt:enc.encode(appId),info:enc.encode("aifiliados-ml-token-v1")},base,{name:"AES-GCM",length:256},false,["encrypt","decrypt"]);
}
async function saveTokens(env,uid,data) {
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const ciphertext=await crypto.subtle.encrypt({name:"AES-GCM",iv},await cryptoKey(env.MERCADO_LIVRE_API,env.MERCADO_LIVRE_APP_ID),enc.encode(JSON.stringify(data)));
  await env.ML_TOKENS.put("ml:account:"+uid,JSON.stringify({iv:b64(iv),data:b64(ciphertext)}));
}
async function getTokens(env,uid) {
  const raw=await env.ML_TOKENS.get("ml:account:"+uid); if(!raw)return null;
  const item=JSON.parse(raw);
  const text=await crypto.subtle.decrypt({name:"AES-GCM",iv:unb64(item.iv)},await cryptoKey(env.MERCADO_LIVRE_API,env.MERCADO_LIVRE_APP_ID),unb64(item.data));
  return JSON.parse(new TextDecoder().decode(text));
}
async function tokenRequest(body) {
  return fetch(TOKEN_URL,{method:"POST",headers:{"content-type":"application/x-www-form-urlencoded",accept:"application/json"},body,signal:AbortSignal.timeout(10000)});
}
async function freshTokens(env,uid) {
  const t=await getTokens(env,uid); if(!t)return null;
  if(t.expiresAt>Date.now()+45000)return t;
  const r=await tokenRequest(new URLSearchParams({grant_type:"refresh_token",client_id:env.MERCADO_LIVRE_APP_ID,client_secret:env.MERCADO_LIVRE_API,refresh_token:t.refreshToken}));
  if(!r.ok)throw new Error("marketplace_reauth_required");
  const n=await r.json();
  const updated={userId:uid,accessToken:n.access_token,refreshToken:n.refresh_token||t.refreshToken,expiresAt:Date.now()+Number(n.expires_in||0)*1000};
  await saveTokens(env,uid,updated); return updated;
}
function int(value,fallback) {
  if(value===null||value.trim()==="")return fallback;
  if(!/^\d+$/.test(value))return null;
  const n=Number(value);return Number.isSafeInteger(n)?n:null;
}
function normalize(x) {
  const originalPrice=typeof x.original_price==="number"&&x.original_price>x.price?x.original_price:null;
  return {marketplace:"mercado_livre",itemId:x.id,title:x.title,price:x.price,originalPrice,
    discountPercent:originalPrice===null?null:Math.round((originalPrice-x.price)/originalPrice*100),
    currency:x.currency_id,productUrl:x.permalink,imageUrl:x.secure_thumbnail||x.thumbnail,
    categoryId:x.category_id,condition:x.condition,sellerId:x.seller?.id??null,sellerName:x.seller?.nickname??null,
    freeShipping:x.shipping?.free_shipping===true,availableQuantity:typeof x.available_quantity==="number"?x.available_quantity:null,
    soldQuantity:typeof x.sold_quantity==="number"?x.sold_quantity:null,affiliateLink:null,affiliateLinkStatus:"requires_user_account_link"};
}
function configured(env) { return Boolean(env.MERCADO_LIVRE_APP_ID&&env.MERCADO_LIVRE_API&&env.ML_TOKENS&&env.MERCADO_LIVRE_REDIRECT_URI); }

export default {
  async fetch(request,env) {
    if(request.method==="OPTIONS")return new Response(null,{status:204,headers:{"access-control-allow-origin":"*","access-control-allow-methods":"GET, POST, OPTIONS","access-control-allow-headers":"content-type"}});
    const url=new URL(request.url);
    if(request.method==="GET"&&url.pathname==="/")return new Response(htmlStream(),{headers:{"content-type":"text/html; charset=utf-8","cache-control":"no-store"}});
    if(request.method==="GET"&&url.pathname==="/api/health")return json({ok:true,service:"aifiliados",stage:"marketplace-oauth-search",oauthConfigured:configured(env)});
    if(request.method==="GET"&&url.pathname==="/api/connection/status") {
      if(!configured(env))return json({connected:false,error:"oauth_not_configured"},503);
      const uid=await session(request,env.MERCADO_LIVRE_API);
      return json({connected:Boolean(uid&&await env.ML_TOKENS.get("ml:account:"+uid))});
    }
    if(request.method==="GET"&&url.pathname==="/oauth/connect") {
      if(!configured(env))return json({error:"oauth_not_configured"},503);
      const state=random(),verifier=random(),target=new URL(AUTH_URL);
      const challenge=b64(await crypto.subtle.digest("SHA-256",enc.encode(verifier)));
      target.searchParams.set("response_type","code");target.searchParams.set("client_id",env.MERCADO_LIVRE_APP_ID);
      target.searchParams.set("redirect_uri",env.MERCADO_LIVRE_REDIRECT_URI);target.searchParams.set("state",state);
      target.searchParams.set("code_challenge",challenge);target.searchParams.set("code_challenge_method","S256");
      return go(target.toString(),[setCookie(STATE_COOKIE,state,600),setCookie(PKCE_COOKIE,verifier,600)]);
    }
    if(request.method==="GET"&&url.pathname==="/oauth/callback") {
      const state=url.searchParams.get("state"),expected=readCookie(request,STATE_COOKIE),verifier=readCookie(request,PKCE_COOKIE);
      const clearState=setCookie(STATE_COOKIE,"",0),clearPkce=setCookie(PKCE_COOKIE,"",0),clear=[clearState,clearPkce];
      if(!state||!expected||state!==expected||!verifier)return go("/?ml=state_error",clear);
      if(url.searchParams.has("error"))return go("/?ml=authorization_failed",clear);
      const code=url.searchParams.get("code");if(!code||!configured(env))return go("/?ml=configuration_error",clear);
      try {
        const r=await tokenRequest(new URLSearchParams({grant_type:"authorization_code",client_id:env.MERCADO_LIVRE_APP_ID,client_secret:env.MERCADO_LIVRE_API,code,redirect_uri:env.MERCADO_LIVRE_REDIRECT_URI,code_verifier:verifier}));
        if(!r.ok){
          let failure={};try{failure=await r.json()}catch{}
          const allowed=["invalid_client","invalid_grant","invalid_scope","unauthorized_client","unsupported_grant_type"];
          const reason=allowed.includes(failure.error)?failure.error:"exchange_failed";
          return go("/?ml=exchange_failed&reason="+reason,clear);
        }
        const x=await r.json();if(!x.access_token||!x.refresh_token||!x.user_id)return go("/?ml=exchange_failed&reason=missing_token_fields",clear);
        const uid=String(x.user_id);
        await saveTokens(env,uid,{userId:uid,accessToken:x.access_token,refreshToken:x.refresh_token,expiresAt:Date.now()+Number(x.expires_in||0)*1000});
        const signed=await sign({uid,exp:Date.now()+7*86400000},env.MERCADO_LIVRE_API);
        return go("/?ml=connected",[...clear,setCookie(SESSION_COOKIE,signed,604800)]);
      } catch { return go("/?ml=exchange_failed&reason=exchange_failed",clear); }
    }
    if(request.method==="POST"&&url.pathname==="/oauth/disconnect") {
      if(request.headers.get("origin")!==url.origin)return json({error:"origin_not_allowed"},403);
      const uid=configured(env)?await session(request,env.MERCADO_LIVRE_API):null;
      if(uid)await env.ML_TOKENS.delete("ml:account:"+uid);
      return new Response(JSON.stringify({connected:false}),{headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store","set-cookie":setCookie(SESSION_COOKIE,"",0)}});
    }
    if(request.method!=="GET"||url.pathname!=="/api/offers/search")return json({error:"not_found"},404);
    if(!configured(env))return json({error:"oauth_not_configured"},503);
    const uid=await session(request,env.MERCADO_LIVRE_API);if(!uid)return json({error:"marketplace_auth_required"},401);
    let token;try{token=await freshTokens(env,uid)}catch{return json({error:"marketplace_reauth_required"},401);}
    if(!token)return json({error:"marketplace_auth_required"},401);
    const q=url.searchParams.get("q")?.trim()||"";
    if(q.length<2||q.length>120)return json({error:"invalid_query",minimumLength:2,maximumLength:120},400);
    const limit=int(url.searchParams.get("limit"),50),offset=int(url.searchParams.get("offset"),0);
    if(limit===null||limit<1||limit>50)return json({error:"invalid_limit",minimum:1,maximum:50},400);
    if(offset===null||offset<0||offset>1000)return json({error:"invalid_offset",minimum:0,maximum:1000},400);
    const sort=url.searchParams.get("sort");if(sort&&!["relevance","price_asc","price_desc"].includes(sort))return json({error:"invalid_sort"},400);
    const category=url.searchParams.get("category")?.trim(),free=url.searchParams.get("free_shipping");
    if(free!==null&&free!=="true"&&free!=="false")return json({error:"invalid_free_shipping"},400);
    const api=new URL("https://api.mercadolibre.com/sites/MLB/search");
    api.searchParams.set("q",q);api.searchParams.set("limit",String(limit));api.searchParams.set("offset",String(offset));
    if(category)api.searchParams.set("category",category);if(sort&&sort!=="relevance")api.searchParams.set("sort",sort);
    if(free==="true")api.searchParams.set("shipping_cost","free");
    try {
      const r=await fetch(api,{headers:{accept:"application/json",authorization:"Bearer "+token.accessToken},signal:AbortSignal.timeout(10000)});
      if(!r.ok)return json({error:r.status===401||r.status===403?"marketplace_reauth_required":"marketplace_search_failed",marketplaceStatus:r.status},r.status===401||r.status===403?401:502);
      const payload=await r.json(),offers=(payload.results||[]).map(normalize);
      return json({query:q,paging:payload.paging||{total:offers.length,offset,limit},availableSorts:payload.available_sorts||[],availableFilters:payload.available_filters||[],offers,affiliateLinkNotice:"Cada usuário deve autorizar a própria conta antes de usar links afiliados."});
    } catch { return json({error:"marketplace_unavailable"},502); }
  }
};