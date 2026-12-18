'use strict';
const $ = selector => document.querySelector(selector);
const all = selector => Array.from(document.querySelectorAll(selector));
const primary = $('#primary'), secondary = $('#secondary');
const downloadBox = $('#download'), watchBox = $('#watch'), video = $('video');
const platform = navigator.userAgentData?.platform || navigator.platform || '';
const phone = /Android|iPhone|iPad|iPod/.test(navigator.userAgent + platform)
  || (/Mac/.test(platform) && navigator.maxTouchPoints > 1);
const windowsPC = !phone && /Win/i.test(platform);
const applePC = !phone && /Mac/i.test(platform);

for (let n=0; n<18; n++) {
  const ember = document.createElement('i');
  ember.style.left = (Math.random()-.5)*55+'px';
  ember.style.setProperty('--dx',(Math.random()-.5)*104+'px');
  ember.style.animationDelay = -Math.random()*5+'s';
  ember.style.animationDuration = (2+Math.random()*3)+'s';
  $('#sparks').append(ember);
}
const scenes = all('.scenes button');
scenes.forEach((button, i) => button.onclick = () => {
  scenes.forEach((scene, j) => scene.setAttribute('aria-pressed',i===j));
  all('.land img').forEach((img,j)=>img.classList.toggle('active',i===j));
  $('#sparks').hidden = i!==0;
});

const keys = Object.keys(roles), pick = $('#pick');
for (const key of keys) pick.add(new Option(roles[key][0],key));
function drawCard(index) {
  const at = delta => keys[(index + delta + keys.length) % keys.length];
  pick.value = at(0);
  $('.power').textContent = roles[pick.value][1];
  all('.fan img').forEach((img,i) => {
    const role = at(i-1);
    img.src = 'roles/'+role+'.svg';
    if(i!==1) img.parentNode.setAttribute('aria-label','Voir la carte du rôle '+roles[role][0]);
    else img.alt = roles[role][0];
  });
}
pick.onchange = () => drawCard(pick.selectedIndex);
all('.fan button').forEach((button,i)=>button.onclick = ()=>drawCard(pick.selectedIndex+(i ? 1 : -1)));
drawCard(keys.indexOf('wolf'));

for (const box of all('dialog')) {
  box.querySelector('.close').onclick = ()=>box.close();
  box.addEventListener('click', event => {
    if(event.target!==box) return;
    const r=box.getBoundingClientRect();
    if(event.clientX<r.left || event.clientX>r.right || event.clientY<r.top || event.clientY>r.bottom) box.close();
  });
}
function playFilm(time=0) {
  if(downloadBox.open) downloadBox.close();
  if(!watchBox.open) watchBox.showModal();
  video.currentTime = time;
  video.play().catch(()=>{}); // Les commandes natives restent accessibles.
}
watchBox.onclose = ()=>video.pause();
all('[data-film]').forEach(b=>b.onclick=()=>playFilm(Number(b.dataset.film)));

function switchOS(pc) {
  $('#mac').setAttribute('aria-pressed',!pc);
  $('#pc').setAttribute('aria-pressed',pc);
  $('#apple').hidden = pc;
  $('#win').hidden = !pc;
}
function chooseDownload() {
  switchOS(windowsPC);
  downloadBox.showModal();
  if(!windowsPC && !phone) $('#code').focus();
}
$('#pc').onclick = ()=>switchOS(true);
$('#mac').onclick = ()=>switchOS(false);
$('[data-get]').onclick = chooseDownload;
if (windowsPC || phone) {
  primary.innerHTML = secondary.innerHTML;
  secondary.innerHTML = '<svg><use href="#get"/></svg><span>Versions</span>';
  primary.onclick = ()=>playFilm();
  secondary.onclick = chooseDownload;
  $('#support').textContent = phone ? 'Jeu sur Mac · Accès sur invitation' : 'Version Windows en préparation';
} else {
  if(applePC) $('#primary span').textContent = 'Télécharger sur Mac';
  $('#support').textContent = 'Mac avec puce Apple · 610 Mo · Sur invitation';
  primary.onclick = chooseDownload;
  secondary.onclick = ()=>playFilm();
}

const form = $('form'), statusLine = $('.status'), submit = $('form button');
let activeCheck;
downloadBox.onclose = () => {
  activeCheck?.abort();
  statusLine.textContent = '';
  form.reset();
};
form.onsubmit = async event => {
  event.preventDefault();
  if(submit.disabled) return;
  const controller = new AbortController();
  activeCheck = controller;
  const timer = setTimeout(()=>controller.abort(),15000);
  submit.disabled = true;
  $('#code').readOnly = true;
  statusLine.textContent = 'Vérification du code…';
  try {
    const check = await fetch(new URL('/verifier', form.action), {
      method:'POST', body:new URLSearchParams(new FormData(form)),
      credentials:'omit', cache:'no-store', signal:controller.signal
    });
    if(check.status===403) {
      statusLine.textContent = 'Code incorrect. Vérifie le code reçu et réessaie.';
      $('#code').select();
      return;
    }
    if(!check.ok || await check.text()!=='ok') throw new Error();
    if(!downloadBox.open || controller.signal.aborted) return;
    // Nouvelle validation côté serveur lors du POST natif pour diffuser le ZIP.
    HTMLFormElement.prototype.submit.call(form);
    form.reset();
    statusLine.textContent = 'Code accepté. Le téléchargement va démarrer.';
  } catch {
    if(downloadBox.open) statusLine.textContent = 'Serveur indisponible. Réessaie dans un instant.';
  } finally {
    clearTimeout(timer);
    $('#code').readOnly = false;
    submit.disabled = false;
    activeCheck = null;
  }
};
const shareUrl = 'https://sayanth73.github.io/boisbrume/';
$('.share').onclick = async () => {
  if(navigator.share) {
    try { await navigator.share({title:'Boisbrume',url:shareUrl}); return; }
    catch(e) { if(e.name==='AbortError') return; }
  }
  try {
    await navigator.clipboard.writeText(shareUrl);
    $('.share span').textContent = 'Lien copié';
    setTimeout(()=>$('.share span').textContent='Partager',2200);
  } catch {
    $('#address').value=shareUrl;
    $('#copy').showModal();
    $('#address').select();
  }
};
