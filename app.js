(function(root){
"use strict";
var CATS=["Comida","Transporte","Vivienda","Servicios","Salud","Educación","Ocio","Ropa","Otros"];
var ORIG=["Salario","Venta","Préstamo","Regalo","Otros"];
function parseMonto(s){s=String(s==null?"":s).trim().replace(/^gs\.?/i,"").replace(/[.\s]/g,"");
 if(!/^\d+$/.test(s))return null;var n=Number(s);return(Number.isSafeInteger(n)&&n>=1&&n<=999999999999)?n:null;}
function fmt(n){return"Gs. "+String(n).replace(/\B(?=(\d{3})+(?!\d))/g,".");}
function validDate(s){if(!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;var d=new Date(s+"T12:00:00");return!isNaN(d)&&d.toISOString().slice(0,10)===s;}
function norm(s){return String(s||"").trim().toLowerCase().replace(/\s+/g," ");}
function isDup(list,r,ignoreId){return list.some(function(x){return x.id!==ignoreId&&x.tipo===r.tipo&&x.monto===r.monto&&x.fecha===r.fecha&&norm(x.cat)===norm(r.cat)&&norm(x.desc)===norm(r.desc);});}
function totals(l){var i=0,g=0,n=0;l.forEach(function(x){if(x.tipo==="ingreso")i+=x.monto;else if(x.tipo==="gasto")g+=x.monto;else n+=x.monto;});return{ing:i,gas:g,ini:n,saldo:n+i-g};}
function validRec(r){return r&&typeof r.id==="string"&&r.id&&(r.tipo==="ingreso"||r.tipo==="gasto"||r.tipo==="inicial")&&Number.isSafeInteger(r.monto)&&r.monto>0&&validDate(r.fecha)&&typeof r.cat==="string";}
function sortM(l){return l.slice().sort(function(a,b){return a.fecha<b.fecha?1:a.fecha>b.fecha?-1:(b.creado||0)-(a.creado||0);});}
function filtrar(l,f){return l.filter(function(x){return(!f.desde||x.fecha>=f.desde)&&(!f.hasta||x.fecha<=f.hasta)&&(!f.tipo||x.tipo===f.tipo);});}
var core={parseMonto:parseMonto,fmt:fmt,validDate:validDate,isDup:isDup,totals:totals,validRec:validRec,filtrar:filtrar,sortM:sortM};
if(typeof module!=="undefined"&&module.exports){module.exports=core;}
if(typeof document==="undefined")return;

/* ---------- IndexedDB ---------- */
var db;
function openDB(){return new Promise(function(ok,no){var q=indexedDB.open("midineropy",1);
 q.onupgradeneeded=function(){q.result.createObjectStore("movs",{keyPath:"id"});};
 q.onsuccess=function(){db=q.result;ok();};q.onerror=function(){no(q.error);};});}
function tx(mode,fn){return new Promise(function(ok,no){var t=db.transaction("movs",mode),s=t.objectStore("movs"),res=fn(s);
 t.oncomplete=function(){ok(res&&res.result);};t.onerror=t.onabort=function(){no(t.error);};});}
var dbAll=function(){return tx("readonly",function(s){return s.getAll();});};
var dbPut=function(r){return tx("readwrite",function(s){s.put(r);});};
var dbDel=function(id){return tx("readwrite",function(s){s.delete(id);});};
var dbPutMany=function(l){return tx("readwrite",function(s){l.forEach(function(r){s.put(r);});});};

/* ---------- Estado ---------- */
var movs=[],tab="inicio",editId=null,busy=false,filtro={desde:"",hasta:"",tipo:""};
var $=function(id){return document.getElementById(id);};
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
function hoy(){var d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");}
function corta(f){var p=f.split("-");return p[2]+"/"+p[1]+"/"+p[0];}
function uid(){return(crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2,10));}
var tt;function toast(m,bad){var t=$("toast");t.textContent=m;t.className="show"+(bad?" bad":"");clearTimeout(tt);tt=setTimeout(function(){t.className="";},2600);}
function mirror(){try{localStorage.setItem("mdp_mirror",JSON.stringify(movs));}catch(e){}}
function fila(x,acc){var s=x.tipo==="gasto"?"−":"+";
 return'<div class="it"><div class="ic '+x.tipo+'">'+s+'</div><div class="tx"><b>'+esc(x.desc||x.cat)+'</b><span>'+esc(x.cat)+' · '+corta(x.fecha)+'</span></div><div class="am '+(x.tipo==="gasto"?"gas":"ing")+'">'+s+' '+fmt(x.monto)+'</div></div>'+
 (acc?'<div class="acts"><button class="btn sec mini" data-a="edit" data-id="'+esc(x.id)+'">Editar</button><button class="btn del mini" data-a="del" data-id="'+esc(x.id)+'">Eliminar</button></div>':"");}

/* ---------- Vistas ---------- */
function vInicio(){var t=totals(movs),lb=localStorage.getItem("mdp_lastbackup"),av="";
 if(movs.length&&(!lb||Date.now()-Number(lb)>7*864e5))av='<div class="warn">Hace más de 7 días que no haces una copia de seguridad. Ve a Respaldo.</div>';
 var rec=sortM(movs).slice(0,6).map(function(x){return fila(x,false);}).join("")||'<p class="empty">Aún no hay movimientos. Registra tu primer ingreso o gasto.</p>';
 return"<h1>Mi Dinero PY</h1>"+av+'<div class="hero"><small>Saldo disponible</small><div class="big">'+fmt(t.saldo)+'</div>'+(t.ini?'<small>Incluye saldo inicial de '+fmt(t.ini)+'</small>':'')+'</div><div class="two"><div class="card"><small>Ingresos</small><b class="ing">'+fmt(t.ing)+'</b></div><div class="card"><small>Gastos</small><b class="gas">'+fmt(t.gas)+'</b></div></div><button class="btn sec mini" data-tab="inicial" style="margin-top:12px">'+(t.ini?"Editar":"Cargar")+' saldo inicial</button><h2>Movimientos recientes</h2>'+rec;}
function vForm(tipo){if(tipo==="inicial"){var ex=movs.filter(function(x){return x.tipo==="inicial";})[0];return"<h1>Saldo inicial</h1><p class=\"note\">Cuánto dinero tienes hoy. Se suma al saldo disponible y no cuenta como ingreso. Deja 0 para quitarlo.</p><form id=\"form\" novalidate><label>Monto (Gs.)<input id=\"f_monto\" inputmode=\"numeric\" autocomplete=\"off\" placeholder=\"1.000.000\" value=\""+(ex?ex.monto:"")+"\"></label><label>Fecha<input id=\"f_fecha\" type=\"date\" value=\""+(ex?ex.fecha:hoy())+"\"></label><p class=\"err\" id=\"err\" role=\"alert\"></p><button class=\"btn\" id=\"save\" type=\"submit\">Guardar saldo inicial</button><button class=\"btn sec\" type=\"button\" data-tab=\"inicio\">Cancelar</button></form>";}var e=editId?movs.filter(function(x){return x.id===editId;})[0]:null;
 var opts=CATS.map(function(c){return"<option"+(e&&e.cat===c?" selected":"")+">"+c+"</option>";}).join("");
 var campo=tipo==="gasto"?'<label>Categoría<select id="f_cat">'+opts+'</select></label>':'<label>Procedencia<input id="f_cat" list="orig" maxlength="40" placeholder="Salario, venta…" value="'+esc(e?e.cat:"")+'"><datalist id="orig">'+ORIG.map(function(o){return"<option>"+o+"</option>";}).join("")+"</datalist></label>";
 return"<h1>"+(e?"Editar ":"Nuevo ")+tipo+"</h1><form id=\"form\" novalidate><label>Monto (Gs.)<input id=\"f_monto\" inputmode=\"numeric\" autocomplete=\"off\" placeholder=\"150.000\" value=\""+(e?e.monto:"")+"\"></label><label>Fecha<input id=\"f_fecha\" type=\"date\" value=\""+(e?e.fecha:hoy())+"\"></label>"+campo+"<label>Descripción<input id=\"f_desc\" maxlength=\"80\" placeholder=\"Detalle (opcional)\" value=\""+esc(e?e.desc:"")+"\"></label><p class=\"err\" id=\"err\" role=\"alert\"></p><button class=\"btn\" id=\"save\" type=\"submit\">"+(e?"Guardar cambios":"Guardar "+tipo)+"</button>"+(e?'<button class="btn sec" type="button" data-a="cancel">Cancelar</button>':"")+"</form>";}
function vHist(){return'<h1>Historial</h1><div class="filt"><label>Desde<input type="date" id="h_desde" value="'+filtro.desde+'"></label><label>Hasta<input type="date" id="h_hasta" value="'+filtro.hasta+'"></label><label class="full">Tipo<select id="h_tipo"><option value="">Todos</option><option value="ingreso"'+(filtro.tipo==="ingreso"?" selected":"")+'>Ingresos</option><option value="gasto"'+(filtro.tipo==="gasto"?" selected":"")+'>Gastos</option></select></label><button class="btn sec mini full" data-a="clear">Quitar filtros</button></div><div id="lista"></div>';}
function lista(){var l=sortM(filtrar(movs,filtro)),t=totals(l);
 $("lista").innerHTML=l.length?'<p class="note">'+l.length+" movimiento(s) · Saldo del filtro: "+fmt(t.saldo)+"</p>"+l.map(function(x){return fila(x,true);}).join(""):'<p class="empty">No hay movimientos para mostrar.</p>';}
function vResp(){return'<h1>Respaldo</h1><p class="note">Tus datos están en este dispositivo. Guarda una copia seguido (Archivos, iCloud, correo o WhatsApp).</p><div class="card" style="display:grid;gap:10px"><button class="btn" data-a="export">Exportar copia (JSON)</button><button class="btn sec" data-a="copy">Copiar respaldo al portapapeles</button><label class="btn sec" style="text-align:center">Importar copia<input type="file" id="imp" accept="application/json,.json" hidden></label></div><p class="note" id="lb"></p><h2>Seguridad</h2><div class="card" style="display:grid;gap:10px">'+(!canPin?'<p class="note">Este navegador no permite activar el PIN.</p>':hasPin()?'<button class="btn sec" data-a="pinchg">Cambiar PIN</button><button class="btn del" data-a="pinoff">Quitar PIN</button>':'<button class="btn" data-a="pinon">Activar PIN de 4 dígitos</button>')+'</div><p class="note">El PIN bloquea la app, pero no cifra los datos. Si lo olvidas, deberás borrar los datos de la app y restaurar tu copia de seguridad.</p>';}

var NAV=[["inicio","⌂","Inicio"],["ingreso","＋","Ingreso"],["gasto","－","Gasto"],["historial","☰","Historial"],["respaldo","⇪","Respaldo"]];
function render(){$("nav").innerHTML=NAV.map(function(n){return'<button data-tab="'+n[0]+'" class="'+(tab===n[0]?"on":"")+'"><i>'+n[1]+"</i>"+n[2]+"</button>";}).join("");
 var h=tab==="inicio"?vInicio():tab==="historial"?vHist():tab==="respaldo"?vResp():vForm(tab);
 $("app").innerHTML=h;if(tab==="historial")lista();
 if(tab==="respaldo"){var lb=localStorage.getItem("mdp_lastbackup");$("lb").textContent=lb?"Última copia: "+new Date(Number(lb)).toLocaleString("es-PY"):"Aún no hiciste ninguna copia.";}}
function go(t){tab=t;if(t!=="ingreso"&&t!=="gasto")editId=null;render();window.scrollTo(0,0);}

/* ---------- Acciones ---------- */
function guardar(e){e.preventDefault();if(busy)return;var err=$("err");err.textContent="";
 if(tab==="inicial"){var mi=$("f_monto").value.trim(),fi=$("f_fecha").value,ex=movs.filter(function(x){return x.tipo==="inicial";})[0];
  if(!validDate(fi))return err.textContent="Ingresa una fecha válida.";
  if(mi===""||mi==="0"){if(!ex){toast("No hay saldo inicial cargado");return go("inicio");}
   busy=true;return dbDel(ex.id).then(function(){movs=movs.filter(function(x){return x.tipo!=="inicial";});mirror();toast("Saldo inicial quitado");go("inicio");}).catch(function(){toast("No se pudo guardar. Intenta de nuevo.",true);}).then(function(){busy=false;});}
  var vi=parseMonto(mi);if(vi===null)return err.textContent="Ingresa un monto válido o deja 0 para quitarlo.";
  var ri={id:"saldo-inicial",tipo:"inicial",monto:vi,fecha:fi,cat:"Saldo inicial",desc:"Saldo inicial",creado:ex?ex.creado:Date.now()};
  busy=true;$("save").disabled=true;
  return dbPut(ri).then(function(){movs=movs.filter(function(x){return x.tipo!=="inicial";});movs.push(ri);mirror();toast("Saldo inicial guardado");go("inicio");}).catch(function(){toast("No se pudo guardar. Intenta de nuevo.",true);$("save").disabled=false;}).then(function(){busy=false;});}
 var monto=parseMonto($("f_monto").value),fecha=$("f_fecha").value,cat=$("f_cat").value.trim(),desc=$("f_desc").value.trim();
 if(monto===null)return err.textContent="Ingresa un monto válido: número entero mayor a 0, sin decimales.";
 if(!validDate(fecha))return err.textContent="Ingresa una fecha válida.";
 if(!cat)return err.textContent=tab==="gasto"?"Elige una categoría.":"Indica la procedencia del ingreso.";
 var r={id:editId||uid(),tipo:tab,monto:monto,fecha:fecha,cat:cat,desc:desc,creado:Date.now()};
 if(editId){var o=movs.filter(function(x){return x.id===editId;})[0];if(o)r.creado=o.creado;}
 if(isDup(movs,r,editId))return err.textContent="Ya existe un registro idéntico (mismo monto, fecha, categoría y descripción).";
 busy=true;$("save").disabled=true;
 dbPut(r).then(function(){movs=movs.filter(function(x){return x.id!==r.id;});movs.push(r);mirror();
  var fue=editId;editId=null;toast(fue?"Cambios guardados":"Guardado");go(fue?"historial":"inicio");})
 .catch(function(){toast("No se pudo guardar. Intenta de nuevo.",true);$("save").disabled=false;})
 .then(function(){busy=false;});}
function exportar(){var data=JSON.stringify({app:"MiDineroPY",version:1,fecha:new Date().toISOString(),movs:movs},null,1),
 name="midinero-respaldo-"+hoy()+".json",file=new File([data],name,{type:"application/json"});
 function marca(){localStorage.setItem("mdp_lastbackup",String(Date.now()));render();toast("Copia generada");}
 if(navigator.canShare&&navigator.canShare({files:[file]})){navigator.share({files:[file],title:"Respaldo Mi Dinero PY"}).then(marca).catch(function(){});}
 else{var a=document.createElement("a");a.href=URL.createObjectURL(file);a.download=name;document.body.appendChild(a);a.click();a.remove();marca();}}
function copiar(){var d=JSON.stringify({app:"MiDineroPY",version:1,movs:movs});
 (navigator.clipboard?navigator.clipboard.writeText(d):Promise.reject()).then(function(){localStorage.setItem("mdp_lastbackup",String(Date.now()));toast("Respaldo copiado");}).catch(function(){toast("No se pudo copiar. Usa Exportar.",true);});}
function importar(file){var fr=new FileReader();fr.onload=function(){try{var j=JSON.parse(fr.result),l=(j&&j.movs)||[];
 var ok=l.filter(validRec).map(function(x){return{id:x.id,tipo:x.tipo,monto:x.monto,fecha:x.fecha,cat:String(x.cat),desc:String(x.desc||""),creado:x.creado||Date.now()};}),
 ids={};movs.forEach(function(x){ids[x.id]=1;});var nuevos=ok.filter(function(x){return!ids[x.id]&&!isDup(movs,x);});
 dbPutMany(nuevos).then(function(){movs=movs.concat(nuevos);mirror();render();toast(nuevos.length+" importado(s), "+(l.length-nuevos.length)+" omitido(s)");});
 }catch(e){toast("Archivo de respaldo no válido",true);}};fr.readAsText(file);}

document.addEventListener("click",function(e){var b=e.target.closest("[data-tab],[data-a]");if(!b)return;
 if(b.dataset.tab)return go(b.dataset.tab);
 var a=b.dataset.a,id=b.dataset.id;
 if(a==="edit"){var m=movs.filter(function(x){return x.id===id;})[0];if(m){editId=id;go(m.tipo);editId=id;render();}}
 else if(a==="del"){if(confirm("¿Eliminar este movimiento? No se puede deshacer."))dbDel(id).then(function(){movs=movs.filter(function(x){return x.id!==id;});mirror();lista();toast("Eliminado");});}
 else if(a==="cancel"){go("historial");}
 else if(a==="clear"){filtro={desde:"",hasta:"",tipo:""};render();}
 else if(a==="export")exportar();else if(a==="copy")copiar();else if(a==="pinon"||a==="pinchg"||a==="pinoff")pinFlow(a);});
document.addEventListener("submit",function(e){if(e.target.id==="form")guardar(e);});
document.addEventListener("change",function(e){var t=e.target.id;
 if(t==="h_desde"||t==="h_hasta"||t==="h_tipo"){filtro={desde:$("h_desde").value,hasta:$("h_hasta").value,tipo:$("h_tipo").value};lista();}
 if(t==="imp"&&e.target.files[0]){importar(e.target.files[0]);e.target.value="";}});

/* ---------- PIN ---------- */
var pinRes=null,buf="",lockEl,unlocking=false,hiddenAt=0;
var canPin=typeof crypto!=="undefined"&&!!crypto.subtle;
function pinRec(){try{return JSON.parse(localStorage.getItem("mdp_pin")||"null");}catch(e){return null;}}
function hasPin(){return!!pinRec();}
function hex(b){return Array.prototype.map.call(new Uint8Array(b),function(x){return("0"+x.toString(16)).slice(-2);}).join("");}
function hashPin(pin,salt){var enc=new TextEncoder();return crypto.subtle.importKey("raw",enc.encode(pin),"PBKDF2",false,["deriveBits"]).then(function(k){return crypto.subtle.deriveBits({name:"PBKDF2",salt:enc.encode(salt),iterations:100000,hash:"SHA-256"},k,256);}).then(hex);}
function savePin(pin){var salt=hex(crypto.getRandomValues(new Uint8Array(16)));return hashPin(pin,salt).then(function(h){localStorage.setItem("mdp_pin",JSON.stringify({s:salt,h:h}));localStorage.removeItem("mdp_fails");});}
function checkPin(pin){var r=pinRec();return r?hashPin(pin,r.s).then(function(h){return h===r.h;}):Promise.resolve(true);}
function dots(){var d="";for(var i=0;i<4;i++)d+='<i class="'+(i<buf.length?"on":"")+'"></i>';lockEl.querySelector(".dots").innerHTML=d;}
function buildLock(){lockEl=document.createElement("div");lockEl.id="lock";
 lockEl.innerHTML='<div class="lk"><div class="lt"></div><div class="dots"></div><div class="lm"></div><div class="pad">'+[1,2,3,4,5,6,7,8,9,"c",0,"d"].map(function(k){return k==="c"?'<button data-k="x" class="ghost">Cancelar</button>':k==="d"?'<button data-k="d" class="ghost">⌫</button>':'<button data-k="'+k+'">'+k+"</button>";}).join("")+"</div></div>";
 document.body.appendChild(lockEl);
 lockEl.addEventListener("click",function(e){var b=e.target.closest("button");if(!b||!pinRes)return;var k=b.dataset.k;
  if(k==="x"){var r=pinRes;pinRes=null;buf="";r(null);return;}
  if(k==="d"){buf=buf.slice(0,-1);dots();return;}
  if(buf.length<4){buf+=k;dots();if(buf.length===4){var p=buf,r2=pinRes;pinRes=null;setTimeout(function(){buf="";dots();r2(p);},120);}}});}
function pinPrompt(title,msg,cancelable){if(!lockEl)buildLock();return new Promise(function(ok){buf="";dots();
 lockEl.querySelector(".lt").textContent=title;lockEl.querySelector(".lm").textContent=msg||"";
 lockEl.classList.toggle("nocancel",!cancelable);lockEl.classList.remove("off");lockEl.classList.add("show");pinRes=ok;});}
function hideLock(){if(lockEl){lockEl.classList.remove("show");pinRes=null;buf="";}}
function unlock(){if(unlocking||!hasPin())return;unlocking=true;
 (function loop(msg){var f=JSON.parse(localStorage.getItem("mdp_fails")||'{"n":0,"u":0}'),w=f.u-Date.now();
  if(w>0){if(!lockEl)buildLock();lockEl.classList.add("show","off");lockEl.querySelector(".lt").textContent="Demasiados intentos";lockEl.querySelector(".lm").textContent="Espera "+Math.ceil(w/1000)+" s";pinRes=null;setTimeout(function(){loop("");},Math.min(w,1000));return;}
  pinPrompt("Ingresa tu PIN",msg,false).then(checkPin).then(function(ok){
   if(ok){localStorage.removeItem("mdp_fails");hideLock();unlocking=false;return;}
   f.n++;if(f.n>=5){f.u=Date.now()+30000;f.n=0;}localStorage.setItem("mdp_fails",JSON.stringify(f));loop("PIN incorrecto");});})("");}
function crearPin(){return pinPrompt("Crea tu PIN de 4 dígitos","",true).then(function(a){if(a===null)return null;
 return pinPrompt("Repite tu PIN","",true).then(function(b){if(b===null)return null;if(a!==b){toast("Los PIN no coinciden",true);return null;}return savePin(a).then(function(){return true;});});});}
function verificar(){return pinPrompt("Ingresa tu PIN actual","",true).then(function(p){return p===null?false:checkPin(p).then(function(ok){if(!ok)toast("PIN incorrecto",true);return ok;});});}
function pinFlow(a){if(!canPin)return toast("Este navegador no permite activar el PIN",true);
 (a==="pinon"?Promise.resolve(true):verificar()).then(function(ok){if(!ok)return false;
  if(a==="pinoff"){localStorage.removeItem("mdp_pin");toast("PIN quitado");return true;}
  return crearPin().then(function(r){if(r)toast(a==="pinon"?"PIN activado":"PIN cambiado");return r;});}).then(function(){hideLock();render();});}
document.addEventListener("visibilitychange",function(){if(document.hidden)hiddenAt=Date.now();else if(hasPin()&&hiddenAt&&Date.now()-hiddenAt>60000)unlock();});
unlock();

/* ---------- Inicio ---------- */
openDB().then(dbAll).then(function(l){movs=l.filter(validRec);
 if(!movs.length){try{var m=JSON.parse(localStorage.getItem("mdp_mirror")||"[]").filter(validRec);
  if(m.length){movs=m;dbPutMany(m);setTimeout(function(){toast("Datos recuperados del respaldo automático");},400);}}catch(e){}}
 mirror();render();})
.catch(function(){$("app").innerHTML='<p class="warn">Este navegador no permite guardar datos (modo privado o sin IndexedDB). Abre la app en Safari normal.</p>';});
if(navigator.storage&&navigator.storage.persist)navigator.storage.persist();
if("serviceWorker"in navigator)window.addEventListener("load",function(){navigator.serviceWorker.register("sw.js").catch(function(){});});
})(typeof self!=="undefined"?self:this);
