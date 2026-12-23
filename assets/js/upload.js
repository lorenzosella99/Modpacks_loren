(()=>{"use strict";
const $=id=>document.getElementById(id),input=$("modFiles"),drop=$("dropzone"),summary=$("fileSummary"),preview=$("modsPreview"),status=$("buildStatus"),form=$("publishForm"),button=$("buildZip");
if(!form)return;
const MAX_TOTAL=500*1024*1024,MAX_JAR=150*1024*1024,MAX_EXPANDED=500*1024*1024,MAX_COUNT=240,MAX_UPLOAD=45*1024*1024;
const SUPABASE_URL="https://tjlubucvgaeerubvldtn.supabase.co",SUPABASE_KEY="sb_publishable_dlyFM3vzsDAMzeR07ojPKg_LZxVqIAN";
let profile=null,memberCanPublish=false;const client=window.supabase?.createClient(SUPABASE_URL,SUPABASE_KEY);
const escapeHtml=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const slugify=value=>value.normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,100);
let slugEdited=false;
$("packSlug").addEventListener("input",()=>{slugEdited=true;});
$("packName").addEventListener("input",()=>{if(!slugEdited)$("packSlug").value=slugify($("packName").value);});
document.querySelectorAll("[data-loader]").forEach(c=>c.addEventListener("click",()=>{document.querySelectorAll("[data-loader]").forEach(x=>x.classList.toggle("selected",x===c));$("packLoader").value=c.dataset.loader;}));
async function loadVersions(){const s=$("mcVersion");try{const r=await fetch("https://piston-meta.mojang.com/mc/game/version_manifest_v2.json",{cache:"force-cache"});if(!r.ok)throw Error("HTTP "+r.status);const m=await r.json();s.innerHTML=m.versions.filter(v=>v.type==="release").map(v=>{const o=document.createElement("option");o.value=v.id;o.textContent=v.id;return o.outerHTML}).join("");}catch(e){s.innerHTML='<option value="">Lista indisponível — tente novamente</option>';status.textContent="Não foi possível consultar as versões do Minecraft. "+e.message;}}
function listFiles(){const f=Array.from(input.files||[]);summary.textContent=f.length?f.length+" arquivo(s) selecionado(s): "+f.slice(0,4).map(x=>x.name).join(", ")+(f.length>4?"…":""):"Nenhum arquivo selecionado.";preview.innerHTML="";}
input.addEventListener("change",listFiles);
drop.addEventListener("dragover",e=>{e.preventDefault();drop.classList.add("dragover")});
drop.addEventListener("dragleave",()=>drop.classList.remove("dragover"));
drop.addEventListener("drop",e=>{e.preventDefault();drop.classList.remove("dragover");try{input.files=e.dataTransfer.files;listFiles();}catch(_){status.textContent="Não foi possível ler o arraste. Use o seletor de arquivos.";}});
function uniqueName(name,used){let s=name.split("/").pop().replace(/[^a-zA-Z0-9._ -]/g,"_").replace(/^\.+/,"");if(!s||s.toLowerCase()===".jar")s="mod.jar";let c=s,n=2;while(used.has(c.toLowerCase())){const d=s.toLowerCase().lastIndexOf(".jar");c=s.slice(0,d)+"-"+n+".jar";n++;}used.add(c.toLowerCase());return c;}
async function checkAccess(){if(!window.ModpackHubAuth){status.textContent="Autenticação indisponível. Recarregue a página.";button.disabled=true;return;}try{profile=await window.ModpackHubAuth.me();if(profile.role==="member"){const token=sessionStorage.getItem("modpackhub_session");const r=await fetch(SUPABASE_URL+"/functions/v1/modpackhub-manage",{method:"POST",headers:{"Content-Type":"application/json","apikey":SUPABASE_KEY,"Authorization":"Bearer "+token},body:JSON.stringify({action:"can_publish"}),cache:"no-store"});const d=await r.json();memberCanPublish=!!(r.ok&&d.ok&&d.can_publish);if(!memberCanPublish){status.textContent="Sua solicitação de criação ainda não foi aprovada. Aguarde a análise de um administrador.";button.disabled=true;return;}}else if(!["owner","admin"].includes(profile.role)){status.textContent="Seu cargo não permite publicar.";button.disabled=true;return;}status.textContent="Conectado como "+profile.display_name+" ("+profile.role+"). Pronto para publicar.";button.disabled=false;}catch(e){status.textContent="Entre com sua conta antes de publicar. "+e.message;button.disabled=true;}}
form.addEventListener("submit",async e=>{
e.preventDefault();status.textContent="";
if(!profile){await checkAccess();if(!profile)return;}
if(!["owner","admin"].includes(profile.role)&&!(profile.role==="member"&&memberCanPublish)){status.textContent="Seu cargo não possui aprovação para publicar.";button.disabled=true;return;}
const files=Array.from(input.files||[]);
if(!files.length){status.textContent="Selecione ao menos um ZIP ou JAR.";return;}
if(files.reduce((n,f)=>n+f.size,0)>MAX_TOTAL){status.textContent="Os arquivos selecionados ultrapassam 500 MB.";return;}
if(typeof JSZip==="undefined"||!client){status.textContent="Biblioteca de ZIP ou Storage indisponível. Recarregue a página.";return;}
button.disabled=true;preview.innerHTML="";const out=new JSZip(),used=new Set(),seenHashes=new Set(),manifest=[];let expanded=0,duplicateCount=0;
try{
const addJar=async(blob,originalName)=>{
if(blob.size<=0||blob.size>MAX_JAR)throw Error("JAR vazio ou maior que 150 MB: "+originalName);
const bytes=await blob.arrayBuffer(),digest=await crypto.subtle.digest("SHA-256",bytes);
const hash=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,"0")).join("");
if(seenHashes.has(hash)){duplicateCount++;return;}
seenHashes.add(hash);
const filename=uniqueName(originalName,used);
out.file("mods/"+filename,blob);
manifest.push({filename,sha256:hash,size_bytes:blob.size});
if(manifest.length>MAX_COUNT)throw Error("Limite de 240 mods únicos por modpack atingido.");
};
for(const file of files){
const ext=file.name.toLowerCase().split(".").pop();
if(ext==="jar"){await addJar(file,file.name);}
else if(ext==="zip"){
const archive=await JSZip.loadAsync(file,{checkCRC32:false});
for(const entry of Object.values(archive.files)){
if(entry.dir||!entry.name.toLowerCase().endsWith(".jar"))continue;
const declared=entry._data?.uncompressedSize;
if(Number.isFinite(declared)){expanded+=declared;if(expanded>MAX_EXPANDED)throw Error("Conteúdo extraído acima de 500 MB; possível ZIP-bomb.");}
const blob=await entry.async("blob");
if(!Number.isFinite(declared)){expanded+=blob.size;if(expanded>MAX_EXPANDED)throw Error("Conteúdo extraído acima de 500 MB.");}
await addJar(blob,entry.name);
}
}else throw Error("Formato não aceito: "+file.name);
}
const count=manifest.length;
if(!count)throw Error("Nenhum JAR válido foi encontrado.");
const clientModCount=Number($("clientModCount").value),serverModCount=Number($("serverModCount").value);
if(!Number.isInteger(clientModCount)||!Number.isInteger(serverModCount)||clientModCount<0||clientModCount>50||serverModCount<0||serverModCount>190||clientModCount+serverModCount!==count)
throw Error("A soma dos mods do cliente e servidor precisa ser igual aos "+count+" JARs únicos encontrados.");
preview.innerHTML="<h4>"+count+" mods únicos encontrados</h4><ul>"+manifest.map(m=>"<li><span>"+escapeHtml(m.filename)+"</span><small>"+(m.size_bytes/1048576).toFixed(2)+" MB</small></li>").join("")+"</ul>"+(duplicateCount?"<p>"+duplicateCount+" arquivo(s) idêntico(s) removido(s) automaticamente.</p>":"");
const slug=$("packSlug").value.trim().toLowerCase(),loaderVersion=$("loaderVersion").value.trim();
if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug))throw Error("Identificador inválido. Use letras minúsculas, números e hífens.");
if(!/^[A-Za-z0-9._+-]{1,64}$/.test(loaderVersion))throw Error("Informe uma versão válida do carregador (até 64 caracteres).");
const meta={slug,name:$("packName").value.trim(),summary:$("packSummary").value.trim(),minecraft_version:$("mcVersion").value,loader:$("packLoader").value,loader_version:loaderVersion,version:$("packVersion").value.trim(),server_compatibility:$("serverMode").value,server_address:$("serverAddress").value.trim()||"Não informado",mods_count:count,client_mod_count:clientModCount,server_mod_count:serverModCount,mods:manifest,format_version:2};
out.file("modpack-info.json",JSON.stringify(meta,null,2));
status.textContent="Preparando "+count+" JARs únicos para armazenamento…";
const zip=await out.generateAsync({type:"blob",compression:"DEFLATE",compressionOptions:{level:4}});
if(zip.size>MAX_UPLOAD)throw Error("O envio temporário compactado ficou com "+(zip.size/1048576).toFixed(1)+" MB. O limite é 45 MB.");
status.textContent="Enviando arquivo temporário…";
const prep=await window.ModpackHubAuth.publish({action:"prepare",slug:meta.slug,name:meta.name,minecraft_version:meta.minecraft_version,loader:meta.loader,loader_version:meta.loader_version,server_address:meta.server_address,client_mod_count:clientModCount,server_mod_count:serverModCount});
const up=await client.storage.from(prep.bucket).uploadToSignedUrl(prep.path,prep.token,zip,{contentType:"application/zip",upsert:false});
if(up.error)throw Error("Falha no envio temporário: "+up.error.message);
status.textContent="Separando os JARs e verificando arquivos já existentes no GitHub…";
const result=await window.ModpackHubAuth.publish({action:"finalize",path:prep.path,slug:meta.slug,name:meta.name,summary:meta.summary,minecraft_version:meta.minecraft_version,loader:meta.loader,loader_version:meta.loader_version,version:meta.version,server_compatibility:meta.server_compatibility,server_address:meta.server_address,mod_count:count,client_mod_count:clientModCount,server_mod_count:serverModCount});
status.textContent="Publicado! "+count+" mods vinculados à versão "+meta.version+". Novos JARs: "+(result.new_jar_files??"—")+". Reutilizados: "+(result.reused_jar_files??"—")+".";
}catch(err){status.textContent="Não foi possível publicar: "+err.message;}finally{button.disabled=false;}
});
$("menuToggle")?.addEventListener("click",()=>{let nav=document.querySelector(".mobile-nav");if(nav){nav.remove();return;}nav=document.createElement("nav");nav.className="mobile-nav";nav.innerHTML='<a href="preview.html#/home">Início</a><a href="preview.html#/explore">Explorar</a><a href="upload.html">Publicar</a><a href="preview.html#/login">Entrar</a>';document.querySelector(".topbar").append(nav);});
loadVersions();checkAccess();
})();