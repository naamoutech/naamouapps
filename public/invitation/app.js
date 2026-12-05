(()=>{"use strict";
localStorage.removeItem("vousetesinvite_rsvp");
const $=s=>document.querySelector(s), STORE="vei_event_v1", GUESTS="vei_guests_v1", PHOTOS="vei_photos_v1", GIFT="vei_gift_v1", PIN="vei_admin_pin_v1";
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}}, write=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
// Modèle générique affiché par défaut (jamais le dernier couple saisi).
const DEFAULTS={names:"Monsieur & Mme",welcome:"votre Message",date:"NOTRE MARIAGE",introTitle:"Le début d'une belle histoire",introText:"Votre présence rendra cette journée encore plus précieuse.",venue:"Conakry, Guinée",map:"https://www.google.com/maps/search/?api=1&query=Conakry%2C%20Guin%C3%A9e",dressText:"",schedule:"",colors:"",whatsapp:"",titleFont:""};
const GIFT_DEFAULT={text:"Votre présence est notre plus beau cadeau.",url:"",qr:""};
// draft = brouillon de l'organisateur sur CET appareil (alimente le formulaire et le lien), séparé de l'affichage public.
let draft=read(STORE,{}), giftDraft=read(GIFT,{});
let guests=read(GUESTS,[]),photos=read(PHOTOS,[]);
// Lien partagé : les infos voyagent dans l'adresse (#d=...). Affichage public = lien si présent, sinon modèle générique.
const b64e=s=>btoa(unescape(encodeURIComponent(s))), b64d=s=>decodeURIComponent(escape(atob(s)));
function readShared(){const m=(location.hash||"").match(/[#&]d=([^&]+)/);if(!m)return null;try{return JSON.parse(b64d(decodeURIComponent(m[1])))}catch{return null}}
const shared=readShared();
let event = shared&&shared.e ? {...DEFAULTS,...shared.e} : {...DEFAULTS};
let gift  = shared&&shared.g ? {...GIFT_DEFAULT,...shared.g} : {...GIFT_DEFAULT};
function shareLink(){const e={...DEFAULTS,...draft};const g={text:giftDraft.text||GIFT_DEFAULT.text,url:giftDraft.url||""};return location.origin+location.pathname+"#d="+encodeURIComponent(b64e(JSON.stringify({e,g})))}
function onlyDigits(s){return String(s||"").replace(/[^0-9]/g,"")}
const TITLE_FONTS={"":'"Playfair Display",Georgia,serif',moderne:'"DM Sans",Arial,sans-serif',serif:'Georgia,"Times New Roman",serif',script:'"Segoe Script","Brush Script MT",cursive'};
function render(){
 document.documentElement.style.setProperty('--title-font',TITLE_FONTS[event.titleFont]||TITLE_FONTS[""]);
 const names=event.names||DEFAULTS.names;$("#coupleNames").textContent=names;$("#footerNames").textContent="Avec amour, "+names;
 $("#welcomeText").textContent=event.welcome||DEFAULTS.welcome;
 $("#eventDate").textContent=event.date||DEFAULTS.date;
 $("#introTitle").textContent=event.introTitle||"Le début d'une belle histoire";$("#introText").textContent=event.introText||"Votre présence rendra cette journée encore plus précieuse.";
 $("#venueText").textContent=event.venue||"Conakry, Guinée — adresse à préciser";$("#mapLabel").textContent=event.venue||"Conakry, Guinée";
 $("#mapLink").href=event.map||"https://www.google.com/maps/search/?api=1&query=Conakry%2C%20Guin%C3%A9e";
 const lines=(event.schedule||"").split("\n").map(x=>x.trim()).filter(Boolean);
 $("#schedule").innerHTML=lines.length?lines.map(line=>{let [time,...desc]=line.split("|");return `<li><b>${esc(time.trim())}</b><span>${esc(desc.join("|").trim())}</span></li>`}).join(""):'<li class="empty-state">Le programme sera communiqué prochainement.</li>';
 $("#dressText").textContent=event.dressText||"Les consignes vestimentaires seront précisées par les organisateurs.";
 const colors=(event.colors||"").split(",").map(x=>x.trim()).filter(x=>/^#[0-9a-f]{6}$/i.test(x));$("#swatches").innerHTML=colors.map(c=>`<span style="background:${c}" title="${c}"></span>`).join("");$("#dressLabel").textContent=colors.join(" • ");
 $("#gallery").innerHTML=photos.map(p=>`<div style="background-image:url('${p}');background-size:cover;background-position:center"></div>`).join("");
 $("#galleryCaption").textContent=photos.length?`${photos.length} photo(s) partagée(s).`:"Les photos seront publiées ici.";
 $("#giftText").textContent=gift.text||"Votre présence est notre plus beau cadeau.";
 $("#giftPayment").innerHTML=(gift.url?`<a class="outline-button" href="${esc(gift.url)}" target="_blank" rel="noopener">Ouvrir le lien de paiement</a>`:"")+(gift.qr?`<img src="${gift.qr}" alt="QR code de paiement">`:"");
 $("#year").textContent=new Date().getFullYear();
}
function fillSettings(){const f=$("#settingsForm");for(const k of ["names","whatsapp","date","welcome","introTitle","introText","venue","map","schedule","dressText","colors","titleFont"])if(f.elements[k])f.elements[k].value=draft[k]||"";refreshShare();}
function qrSrc(link){return "https://api.qrserver.com/v1/create-qr-code/?size=600x600&margin=12&data="+encodeURIComponent(link)}
function refreshShare(){const el=$("#shareLink");if(el)el.value=shareLink();const q=$("#shareQr");if(q)q.src=qrSrc(shareLink());}
async function qrFile(){const r=await fetch(qrSrc(shareLink()));const b=await r.blob();return new File([b],"invitation-qr.png",{type:"image/png"})}
function refreshGuests(){const present=guests.filter(g=>g.attendance==="Présent(e)");$("#guestStats").innerHTML=`<div class="stat"><b>${guests.length}</b>Réponses</div><div class="stat"><b>${present.length}</b>Présences</div><div class="stat"><b>${guests.filter(g=>g.attendance==="Absent(e)").length}</b>Absences</div><div class="stat"><b>${present.reduce((n,g)=>n+Number(g.guests||1),0)}</b>Personnes attendues</div>`;
 $("#guestRows").innerHTML=guests.length?guests.map(g=>`<tr><td>${esc(g.name)}</td><td>${esc(g.phone)}</td><td>${esc(g.attendance)}</td><td>${esc(g.guests)}</td><td>${new Date(g.createdAt).toLocaleDateString("fr-FR")}</td></tr>`).join(""):'<tr><td colspan="5">Aucune réponse enregistrée.</td></tr>';}
function refreshPhotos(){$("#adminPhotos").innerHTML=photos.map((p,i)=>`<div><img src="${p}" alt="Photo ${i+1}"><button type="button" data-remove-photo="${i}">Supprimer</button></div>`).join("");$("#qrPreview").innerHTML=giftDraft.qr?`<img src="${giftDraft.qr}" alt="Aperçu du QR code">`:"";}
function showAdmin(){const modal=$("#adminModal");modal.classList.add("open");modal.setAttribute("aria-hidden","false");$("#adminLogin").hidden=!!sessionStorage.getItem("vei_admin_ok");$("#adminApp").hidden=!$("#adminLogin").hidden;if(!$("#adminApp").hidden){fillSettings();refreshGuests();refreshPhotos();$("#giftForm").elements.giftText.value=giftDraft.text||"";$("#giftForm").elements.giftUrl.value=giftDraft.url||"";}}
$("#openAdmin").addEventListener("click",showAdmin);$("#closeAdmin").addEventListener("click",()=>{$("#adminModal").classList.remove("open");$("#adminModal").setAttribute("aria-hidden","true")});
$("#loginBtn").addEventListener("click",()=>{const pin=$("#adminPin").value;if(pin.length<4){$("#loginNote").textContent="Choisissez un code d'au moins 4 caractères.";return}const saved=localStorage.getItem(PIN);if(!saved){localStorage.setItem(PIN,pin);$("#loginNote").textContent="Code créé sur cet appareil.";sessionStorage.setItem("vei_admin_ok","1")}else if(pin===saved){sessionStorage.setItem("vei_admin_ok","1")}else{$("#loginNote").textContent="Code incorrect.";return}showAdmin()});
document.querySelectorAll(".tab").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll(".tab").forEach(x=>x.classList.toggle("active",x===b));document.querySelectorAll(".admin-section").forEach(x=>x.classList.toggle("active",x.id==="tab-"+b.dataset.tab))}));
$("#settingsForm").addEventListener("submit",e=>{e.preventDefault();draft=Object.fromEntries(new FormData(e.currentTarget).entries());write(STORE,draft);event={...DEFAULTS,...draft};render();refreshShare();$("#settingsNote").textContent="Enregistré. Copiez le lien ci-dessous et envoyez-le à vos invités."});
$("#copyLink")&&$("#copyLink").addEventListener("click",async()=>{refreshShare();const v=$("#shareLink").value;try{await navigator.clipboard.writeText(v)}catch{$("#shareLink").select();document.execCommand("copy")}$("#settingsNote").textContent="Lien copié. Envoyez-le à vos invités."});
$("#dlQr")&&$("#dlQr").addEventListener("click",async()=>{try{const f=await qrFile();const a=document.createElement("a");a.href=URL.createObjectURL(f);a.download="invitation-qr.png";a.click();URL.revokeObjectURL(a.href);$("#settingsNote").textContent="QR téléchargé. Vous pouvez l'envoyer en pièce jointe sur WhatsApp."}catch{$("#settingsNote").textContent="QR indisponible (vérifiez votre connexion). Le lien seul fonctionne."}});
$("#shareWa")&&$("#shareWa").addEventListener("click",async()=>{refreshShare();const link=$("#shareLink").value;const t=`Vous êtes invité(e) au mariage de ${event.names||""}. Détails et confirmation ici : ${link}`;
 // Sur téléphone : partage natif avec le QR en pièce jointe (choisir WhatsApp).
 try{const f=await qrFile();if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],text:t});return}}catch{/* annulé ou non supporté */}
 // Sinon : ouvrir WhatsApp avec le texte + lien (le QR reste téléchargeable à côté).
 window.open("https://wa.me/?text="+encodeURIComponent(t),"_blank")});
$("#rsvpForm").addEventListener("submit",e=>{e.preventDefault();const data=Object.fromEntries(new FormData(e.currentTarget).entries());if(!data.name.trim()||!data.phone.trim())return;guests.push({...data,createdAt:new Date().toISOString()});write(GUESTS,guests);e.currentTarget.reset();
 const phone=onlyDigits(event.whatsapp);
 if(phone){const msg=`Confirmation mariage ${event.names||""}\nNom : ${data.name}\nTéléphone : ${data.phone}\nRéponse : ${data.attendance}\nPersonnes : ${data.guests}\nMessage : ${data.message||"-"}`;window.open(`https://wa.me/${phone}?text=${encodeURIComponent(msg)}`,"_blank");$("#formNote").textContent="Merci. Envoyez le message WhatsApp qui vient de s'ouvrir pour que les mariés reçoivent votre réponse.";}
 else{$("#formNote").textContent="Merci, votre réponse est enregistrée. (Les mariés n'ont pas encore ajouté de numéro WhatsApp.)";}});
$("#exportCsv").addEventListener("click",()=>{if(!guests.length){alert("Aucune réponse à exporter.");return}const rows=[["Nom","Téléphone","Réponse","Nombre de personnes","Message","Date"],...guests.map(g=>[g.name,g.phone,g.attendance,g.guests,g.message,new Date(g.createdAt).toLocaleString("fr-FR")])];const csv="\ufeff"+rows.map(r=>r.map(v=>'"'+String(v??"").replace(/"/g,'""')+'"').join(";")).join("\n");const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));a.download="confirmations-invites.csv";a.click();URL.revokeObjectURL(a.href)});
$("#clearGuests").addEventListener("click",()=>{if(confirm("Effacer définitivement toutes les réponses enregistrées sur cet appareil ?")){guests=[];write(GUESTS,guests);refreshGuests()}});
$("#photoForm").addEventListener("submit",async e=>{e.preventDefault();const files=[...$("#photoFiles").files];if(!files.length){$("#photoNote").textContent="Sélectionnez au moins une image.";return}try{for(const file of files){if(!file.type.startsWith("image/"))continue;photos.push(await new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(file)}))}write(PHOTOS,photos);render();refreshPhotos();$("#photoNote").textContent="Photos ajoutées sur cet appareil.";e.currentTarget.reset()}catch{$("#photoNote").textContent="Impossible de lire les images."}});
$("#adminPhotos").addEventListener("click",e=>{const b=e.target.closest("[data-remove-photo]");if(!b)return;photos.splice(Number(b.dataset.removePhoto),1);write(PHOTOS,photos);render();refreshPhotos()});
$("#giftForm").addEventListener("submit",async e=>{e.preventDefault();giftDraft.text=e.currentTarget.elements.giftText.value;giftDraft.url=e.currentTarget.elements.giftUrl.value;const file=$("#giftQr").files[0];if(file){giftDraft.qr=await new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(file)})}write(GIFT,giftDraft);gift={...GIFT_DEFAULT,...giftDraft};render();refreshPhotos();refreshShare();$("#giftAdminNote").textContent="Options cadeau enregistrées sur cet appareil."});
$("#resetAll").addEventListener("click",()=>{if(confirm("Cette action efface les réglages, photos, QR code et confirmations stockés localement. Continuer ?")){[STORE,GUESTS,PHOTOS,GIFT,PIN].forEach(k=>localStorage.removeItem(k));sessionStorage.removeItem("vei_admin_ok");location.reload()}});
render();
})();