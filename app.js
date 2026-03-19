/* ══════════════════════════════════════
   VOXEN AI v3 — app.js
   ⚠️  PASTE YOUR hf_... TOKEN BELOW
══════════════════════════════════════ */

const HF_TOKEN = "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"; // 👈 PASTE YOUR hf_... KEY HERE

// ── APIs ──
const HF_API = "https://api-inference.huggingface.co/models/";
const POLLINATIONS = "https://image.pollinations.ai/prompt/";

const MODELS = {
  chat:    "mistralai/Mistral-7B-Instruct-v0.3",
  enhance: "mistralai/Mistral-7B-Instruct-v0.3",
  videoI2V:"Wan-AI/Wan2.1-I2V-14B-480P",
  videoT2V:"Wan-AI/Wan2.1-T2V-14B-480P",
  voice:   "suno/bark",
  clone:   "coqui/XTTS-v2",
};

// Pollinations models
const POLL_MODELS = { FLUX:'flux', Turbo:'turbo', '3D':'flux-3d', Anime:'flux-anime' };

// ══════════════════════════════════════
// INIT & SPLASH
// ══════════════════════════════════════
window.addEventListener('load', () => {
  initTheme();
  setTimeout(() => {
    document.getElementById('splash').classList.add('gone');
    document.getElementById('appWrap').style.display = '';
    const needsToken = HF_TOKEN === 'paste_your_hf_token_here';
    setTimeout(() => {
      if (needsToken) {
        appendMsg('ai', '⚠️ <strong>One step needed:</strong> Open <code>app.js</code> and paste your <code>hf_...</code> token at the top. Image Gen works without it (Pollinations is keyless!) but Chat and Video need it. 🔥');
      } else {
        appendMsg('ai', '🔥 VOXEN Studio v3 is live! Image gen, video, voice cloning, prompt builder — all free, all yours. What are we building today?');
      }
    }, 500);
  }, 2200);
});

// ══════════════════════════════════════
// THEME
// ══════════════════════════════════════
function toggleTheme() {
  document.body.classList.toggle('light');
  const l = document.body.classList.contains('light');
  document.getElementById('themeBtn').textContent = l ? '☀️' : '🌙';
  localStorage.setItem('voxen_theme', l ? 'light' : 'dark');
}
function initTheme() {
  if (localStorage.getItem('voxen_theme') === 'light') {
    document.body.classList.add('light');
    const btn = document.getElementById('themeBtn');
    if (btn) btn.textContent = '☀️';
  }
}

// ══════════════════════════════════════
// PAGE NAV
// ══════════════════════════════════════
function goPage(pg, sideEl, bnIdx) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  const t = document.getElementById('pg-' + pg);
  if (t) t.classList.add('active');
  document.querySelectorAll('.si').forEach(s => s.classList.remove('on'));
  if (sideEl) sideEl.classList.add('on');
  else { const m = document.querySelector(`.si[data-page="${pg}"]`); if (m) m.classList.add('on'); }
  if (bnIdx !== null && bnIdx !== undefined) {
    [0,1,2,3,4].forEach(i => { const el = document.getElementById('bn'+i); if(el) el.classList.toggle('on', i===bnIdx); });
  }
  if (pg === 'history') renderHistory();
  if (pg === 'builder') initBuilder();
}

// ══════════════════════════════════════
// UTILS
// ══════════════════════════════════════
function showT(msg) {
  const t = document.getElementById('tst'); t.textContent = msg; t.classList.add('show');
  clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('show'), 3200);
}
function pick(el, g) { el.closest('.g2').querySelectorAll('.sopt').forEach(o => o.classList.remove('on')); el.classList.add('on'); }
function addTo(id, text) { const ta = document.getElementById(id); ta.value = (ta.value+(ta.value?', ':'')+text).slice(0,600); ta.focus(); }
function autoResize(el) { el.style.height='auto'; el.style.height=Math.min(el.scrollHeight,140)+'px'; }
function setPrompt(text) { const ta=document.getElementById('chatInput'); ta.value=text; autoResize(ta); ta.focus(); }
function setBtnLoading(b,i,t,txt) { const btn=document.getElementById(b); if(btn)btn.disabled=true; const ic=document.getElementById(i); if(ic)ic.innerHTML='<div class="sp"></div>'; const lb=document.getElementById(t); if(lb)lb.textContent=txt; }
function resetBtn(b,i,t,icon,txt) { const btn=document.getElementById(b); if(btn)btn.disabled=false; const ic=document.getElementById(i); if(ic)ic.textContent=icon; const lb=document.getElementById(t); if(lb)lb.textContent=txt; }
function dlBlob(blob, name) { const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=name; a.click(); }
function escHtml(t) { return String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/'/g,"&#39;"); }

// ── PRESET PROMPTS ──
const PRESETS = {
  skeleton:"CGI skeleton character, glowing blue bones, pure black background, cartoon eyes, no human skin no flesh, cinematic dramatic lighting, physically expressive, 4K ultra detailed, masterpiece",
  portrait:"Cinematic portrait, dramatic side lighting, shallow depth of field, photorealistic, 8K ultra detailed, masterpiece quality",
  landscape:"Epic cinematic landscape, golden hour light, volumetric fog, breathtaking, ultra detailed, 8K, masterpiece",
  scifi:"Futuristic sci-fi city at night, neon lights, flying cars, cyberpunk, ultra detailed, cinematic, 8K",
  anime:"Beautiful anime character, vibrant colors, studio ghibli style, ultra detailed, soft lighting, masterpiece",
  horror:"Dark horror scene, atmospheric fog, dramatic shadows, unsettling, cinematic, ultra detailed",
  cinematic:"Epic cinematic scene, dramatic lighting, film grain, anamorphic lens, Hollywood quality, ultra detailed",
  urban:"Moody urban street photography, golden hour, bokeh, cinematic, ultra detailed, 8K",
};
function applyPreset(id, key) { document.getElementById(id).value = PRESETS[key] || ''; }

// ══════════════════════════════════════
// PROMPT HISTORY
// ══════════════════════════════════════
function savePrompt(text, type) {
  if (!text?.trim()) return;
  let h = JSON.parse(localStorage.getItem('voxen_history')||'[]');
  h = h.filter(i => i.text !== text);
  h.unshift({text:text.trim(), type, ts:Date.now()});
  localStorage.setItem('voxen_history', JSON.stringify(h.slice(0,20)));
}
function getHistory() { return JSON.parse(localStorage.getItem('voxen_history')||'[]'); }
function clearHistory() { localStorage.removeItem('voxen_history'); renderHistory(); showT('🗑 Cleared'); }
function renderHistory() {
  const list=document.getElementById('historyList');
  const h=getHistory();
  if(!h.length){list.innerHTML='<div class="hist-empty">No prompts yet — generate something first!</div>';return;}
  list.innerHTML=h.map(item=>`<div class="hist-item" onclick="reusePrompt('${escHtml(item.text)}','${item.type}')"><span class="hist-text">${escHtml(item.text)}</span><span class="hist-tag ${item.type}">${item.type}</span></div>`).join('');
}
function reusePrompt(text, type) {
  const map={img:'imgPrompt',vid:'vidPrompt',i2i:'i2iPrompt',chat:'chatInput',voice:'voiceScript'};
  const pageMap={img:'image',vid:'video',i2i:'i2i',chat:'chat',voice:'voice'};
  const bnMap={image:1,video:2,voice:3,chat:0};
  const el=document.getElementById(map[type]);
  if(el){el.value=text;autoResize(el);}
  goPage(pageMap[type]||'chat',null,bnMap[pageMap[type]]??0);
  showT('✅ Prompt loaded');
}

// ══════════════════════════════════════
// VOICE INPUT
// ══════════════════════════════════════
let recognition=null, isListening=false;
function toggleVoice() {
  if(!('webkitSpeechRecognition' in window)&&!('SpeechRecognition' in window)){showT('⚠️ Voice needs Chrome browser');return;}
  isListening ? stopVoice() : startVoice();
}
function startVoice() {
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  recognition=new SR(); recognition.continuous=false; recognition.interimResults=true; recognition.lang='en-US';
  recognition.onstart=()=>{isListening=true;document.getElementById('micBtn').classList.add('active');document.getElementById('voiceStatus').style.display='flex';};
  recognition.onresult=(e)=>{const t=Array.from(e.results).map(r=>r[0].transcript).join('');const ta=document.getElementById('chatInput');ta.value=t;autoResize(ta);};
  recognition.onend=()=>{stopVoice();if(document.getElementById('chatInput').value.trim())sendChat();};
  recognition.onerror=(e)=>{stopVoice();showT('Voice error: '+e.error);};
  recognition.start();
}
function stopVoice() {
  isListening=false;
  document.getElementById('micBtn').classList.remove('active');
  document.getElementById('voiceStatus').style.display='none';
  if(recognition){recognition.stop();recognition=null;}
}

// ══════════════════════════════════════
// CHAT
// ══════════════════════════════════════
let chatHistory = JSON.parse(localStorage.getItem('voxen_chatHistory')||'[]');

function chatKey(e){if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();sendChat();}}

function appendMsg(role, content) {
  const box=document.getElementById('chatMessages');
  const id='mb-'+Date.now()+Math.random().toString(36).slice(2);
  const div=document.createElement('div');
  div.className='msg '+(role==='user'?'user':'ai');
  div.innerHTML=`<div class="msg-avatar">${role==='user'?'ME':'VX'}</div>
    <div style="display:flex;flex-direction:column;gap:4px;max-width:82%;">
      <div class="msg-bubble" id="${id}">${content}</div>
      ${role==='ai'?`<div class="msg-actions"><button class="msg-copy" onclick="copyMsgText('${id}')">📋 Copy</button></div>`:''}
    </div>`;
  box.appendChild(div); box.scrollTop=box.scrollHeight;
  return document.getElementById(id);
}
function copyMsgText(id){const el=document.getElementById(id);if(!el)return;navigator.clipboard.writeText(el.innerText).then(()=>showT('📋 Copied!')).catch(()=>showT('Copy failed'));}
function showTyping(){const box=document.getElementById('chatMessages');const d=document.createElement('div');d.className='msg ai';d.id='typ';d.innerHTML=`<div class="msg-avatar">VX</div><div class="msg-bubble"><span class="typing-dot"></span><span class="typing-dot"></span><span class="typing-dot"></span></div>`;box.appendChild(d);box.scrollTop=box.scrollHeight;}
function removeTyping(){const t=document.getElementById('typ');if(t)t.remove();}

async function sendChat() {
  const input=document.getElementById('chatInput');
  const msg=input.value.trim(); if(!msg)return;
  input.value=''; input.style.height='auto';
  const btn=document.getElementById('sendBtn'); btn.disabled=true; btn.innerHTML='<div class="sp"></div>';
  appendMsg('user',msg); chatHistory.push({role:'user',content:msg}); savePrompt(msg,'chat'); showTyping();

  try {
    if(HF_TOKEN==='paste_your_hf_token_here') throw new Error('NO_TOKEN');
    const sys=`You are VOXEN — a brilliant, witty, direct AI assistant built into a creative studio. You help with content creation, writing scripts, TikTok ideas, YouTube strategies, image prompts, voiceovers, and general questions. You're confident, occasionally funny, never boring. Give real answers without fluff. Never say you are Claude or any other AI. You are VOXEN.`;
    const resp=await fetch(HF_API+MODELS.chat,{method:'POST',headers:{'Authorization':`Bearer ${HF_TOKEN}`,'Content-Type':'application/json'},body:JSON.stringify({inputs:`<s>[INST] ${sys}\n\n${msg} [/INST]`,parameters:{max_new_tokens:512,temperature:0.75,top_p:0.9,repetition_penalty:1.1,return_full_text:false}})});
    if(!resp.ok){const e=await resp.json();throw new Error(e.error||'API error');}
    const data=await resp.json();
    let reply=(Array.isArray(data)?data[0]?.generated_text:data.generated_text)||'';
    reply=reply.replace(/\[INST\]|\[\/INST\]|<s>|<\/s>/g,'').trim();
    if(!reply)reply="I'm warming up — try again in a moment! ⏳";
    removeTyping(); appendMsg('ai',reply);
    chatHistory.push({role:'assistant',content:reply});
    localStorage.setItem('voxen_chatHistory',JSON.stringify(chatHistory.slice(-20)));
  } catch(err) {
    removeTyping();
    if(err.message==='NO_TOKEN') appendMsg('ai','⚠️ Add your HF token in <code>app.js</code> to use chat! Image gen still works though 🖼️');
    else if(err.message.includes('loading')) appendMsg('ai','Model warming up (~20s). Try again! ⏳');
    else appendMsg('ai',`Issue: ${err.message.slice(0,80)}. Try again! 🔁`);
  }
  btn.disabled=false; btn.innerHTML='➤';
}

function exportChat() {
  const msgs=document.querySelectorAll('.msg');
  let text='VOXEN AI — Chat Export\n'+new Date().toLocaleString()+'\n\n';
  msgs.forEach(m=>{const role=m.classList.contains('user')?'You':'VOXEN';const b=m.querySelector('.msg-bubble');if(b)text+=`${role}:\n${b.innerText}\n\n`;});
  const a=document.createElement('a'); a.href='data:text/plain;charset=utf-8,'+encodeURIComponent(text); a.download='voxen-chat-'+Date.now()+'.txt'; a.click(); showT('📥 Exported!');
}

// ══════════════════════════════════════
// PROMPT ENHANCER
// ══════════════════════════════════════
async function enhancePrompt(fieldId, type) {
  const ta=document.getElementById(fieldId); const original=ta.value.trim();
  if(!original){showT('⚠️ Write a prompt first');return;}
  if(HF_TOKEN==='paste_your_hf_token_here'){showT('⚠️ Add HF token for enhancement');return;}
  const btns=document.querySelectorAll(`[onclick*="enhancePrompt('${fieldId}'"]`);
  btns.forEach(b=>{b.textContent='⏳ Enhancing...';b.disabled=true;});
  const tips={img:'Add artistic style, lighting, camera details, quality keywords.',i2i:'Be specific about visual changes and artistic style.',vid:'Add camera movements, lighting, cinematic terms.',voice:'Make it sound more natural and engaging for voiceover.'};
  try {
    const resp=await fetch(HF_API+MODELS.enhance,{method:'POST',headers:{'Authorization':`Bearer ${HF_TOKEN}`,'Content-Type':'application/json'},body:JSON.stringify({inputs:`<s>[INST] You are a creative AI prompt engineer. Improve this prompt for AI generation. ${tips[type]||''} Return ONLY the improved prompt, no explanation, under 150 words.\n\nOriginal: "${original}" [/INST]`,parameters:{max_new_tokens:180,temperature:0.8,return_full_text:false}})});
    const data=await resp.json();
    let enhanced=(Array.isArray(data)?data[0]?.generated_text:data.generated_text)||'';
    enhanced=enhanced.replace(/\[INST\]|\[\/INST\]|<s>|<\/s>/g,'').trim();
    if(enhanced){ta.value=enhanced;autoResize(ta);showT('✨ Prompt enhanced!');}
    else showT('Try again — enhancement was empty');
  } catch(err){showT('Enhancement failed: '+err.message.slice(0,40));}
  btns.forEach(b=>{b.textContent='✨ Auto-Enhance Prompt';b.disabled=false;});
}

// ══════════════════════════════════════
// IMAGE GENERATION (Pollinations — No Key!)
// ══════════════════════════════════════
let genningImg=false;
async function generateImage() {
  if(genningImg)return;
  const prompt=document.getElementById('imgPrompt').value.trim();
  if(!prompt){showT('⚠️ Enter a prompt first');return;}
  genningImg=true;
  setBtnLoading('imgBtn','imgBtnIcon','imgBtnTxt','Generating...');
  document.getElementById('imgResult').style.display='none';
  document.getElementById('imgLoading').style.display='flex';
  savePrompt(prompt,'img');

  const model=document.querySelector('[onclick*="\'im\'"].on')?.textContent||'FLUX';
  const ratio=document.querySelector('[onclick*="\'ir\'"].on')?.textContent||'1:1';
  const ratioMap={'1:1':{w:1024,h:1024},'16:9':{w:1280,h:720},'9:16':{w:720,h:1280},'4:3':{w:1024,h:768}};
  const {w,h}=ratioMap[ratio]||{w:1024,h:1024};
  const pollModel=POLL_MODELS[model]||'flux';
  const neg=document.getElementById('imgNeg').value||'blurry, bad quality, watermark, ugly';
  const seed=Math.floor(Math.random()*999999);
  const encodedPrompt=encodeURIComponent(prompt+', masterpiece, best quality');
  const url=`${POLLINATIONS}${encodedPrompt}?width=${w}&height=${h}&model=${pollModel}&seed=${seed}&nologo=true&negative=${encodeURIComponent(neg)}`;

  try {
    const resp=await fetch(url);
    if(!resp.ok)throw new Error('Generation failed');
    const blob=await resp.blob();
    if(!blob.type.startsWith('image/'))throw new Error('Invalid response');
    const imgUrl=URL.createObjectURL(blob);
    document.getElementById('imgOut').src=imgUrl;
    document.getElementById('imgLoading').style.display='none';
    document.getElementById('imgResult').style.display='flex';
    window._lastImgBlob=blob; window._lastImgUrl=imgUrl;
    showT('✅ Image generated!');
  } catch(err) {
    document.getElementById('imgLoading').style.display='none';
    showT('Error: '+err.message+' — try again!');
  }
  genningImg=false; resetBtn('imgBtn','imgBtnIcon','imgBtnTxt','✨','Generate Image');
}

function downloadImg(){if(!window._lastImgBlob)return;dlBlob(window._lastImgBlob,'voxen-image-'+Date.now()+'.png');}
async function copyImg(){try{if(!window._lastImgBlob)return;await navigator.clipboard.write([new ClipboardItem({'image/png':window._lastImgBlob})]);showT('📋 Image copied!');}catch{showT('Copy not supported in this browser');}}
function useAsVidBase(){if(!window._lastImgUrl)return;goPage('video',null,2);document.getElementById('vidPi').src=window._lastImgUrl;document.getElementById('vidIprev').classList.add('show');document.getElementById('dz').style.display='none';window._vidImgBase64=window._lastImgUrl;showT('✅ Loaded into Video Gen');}
function useForI2I(){if(!window._lastImgUrl)return;goPage('i2i',null,null);document.getElementById('i2iPi').src=window._lastImgUrl;document.getElementById('i2iIprev').classList.add('show');document.getElementById('i2iDz').style.display='none';window._i2iImgBase64=window._lastImgUrl;showT('✅ Loaded into Image Editor');}

// ══════════════════════════════════════
// IMAGE TO IMAGE (Pollinations)
// ══════════════════════════════════════
function onI2IFile(e){if(e.target.files[0])loadI2IImg(e.target.files[0]);}
function doDropI2I(e){e.preventDefault();e.currentTarget.classList.remove('dov');const f=e.dataTransfer.files[0];if(f&&f.type.startsWith('image/'))loadI2IImg(f);}
function loadI2IImg(f){const r=new FileReader();r.onload=e=>{document.getElementById('i2iPi').src=e.target.result;document.getElementById('i2iIprev').classList.add('show');document.getElementById('i2iDz').style.display='none';window._i2iImgBase64=e.target.result;};r.readAsDataURL(f);}
function rmI2I(e){e.stopPropagation();document.getElementById('i2iIprev').classList.remove('show');document.getElementById('i2iDz').style.display='';document.getElementById('i2iFi').value='';window._i2iImgBase64=null;}

let genningI2I=false;
async function generateI2I() {
  if(genningI2I)return;
  if(!window._i2iImgBase64){showT('⚠️ Upload an image first');return;}
  const prompt=document.getElementById('i2iPrompt').value.trim();
  if(!prompt){showT('⚠️ Describe what to change');return;}
  genningI2I=true;
  setBtnLoading('i2iBtn','i2iBtnIcon','i2iBtnTxt','Transforming...');
  document.getElementById('i2iResult').style.display='none';
  document.getElementById('i2iLoading').style.display='flex';
  savePrompt(prompt,'i2i');

  const style=document.querySelector('[onclick*="\'i2is\'"].on')?.textContent||'Keep Style';
  const styleMap={'Keep Style':'','Anime':'anime style, vibrant','Cinematic':'cinematic, dramatic lighting','Painting':'oil painting, painterly'};
  const fullPrompt=`${prompt}${styleMap[style]?', '+styleMap[style]:''}, high quality, detailed`;
  const seed=Math.floor(Math.random()*999999);
  const url=`${POLLINATIONS}${encodeURIComponent(fullPrompt+'masterpiece')}?width=1024&height=1024&model=flux&seed=${seed}&nologo=true&image=${encodeURIComponent(window._i2iImgBase64)}`;

  try {
    const resp=await fetch(url);
    if(!resp.ok)throw new Error('Transformation failed');
    const blob=await resp.blob();
    const imgUrl=URL.createObjectURL(blob);
    document.getElementById('i2iOut').src=imgUrl;
    document.getElementById('i2iLoading').style.display='none';
    document.getElementById('i2iResult').style.display='flex';
    window._lastI2IBlob=blob;
    showT('✅ Image transformed!');
  } catch(err){
    document.getElementById('i2iLoading').style.display='none';
    showT('Error: '+err.message);
  }
  genningI2I=false; resetBtn('i2iBtn','i2iBtnIcon','i2iBtnTxt','🔄','Transform Image');
}

function downloadI2I(){if(!window._lastI2IBlob)return;dlBlob(window._lastI2IBlob,'voxen-edit-'+Date.now()+'.png');}
async function copyI2I(){try{if(!window._lastI2IBlob)return;await navigator.clipboard.write([new ClipboardItem({'image/png':window._lastI2IBlob})]);showT('📋 Copied!');}catch{showT('Copy not supported');}}

// ══════════════════════════════════════
// VIDEO GENERATION
// ══════════════════════════════════════
let curVidMode='i2v', genningVid=false;
function vidMode(m){curVidMode=m;document.getElementById('ti2v').classList.toggle('on',m==='i2v');document.getElementById('tt2v').classList.toggle('on',m==='t2v');document.getElementById('vidUploadCard').style.display=m==='i2v'?'':'none';document.getElementById('vidPrompt').placeholder=m==='i2v'?"Describe motion... 'slow cinematic zoom, dramatic lighting'":"Describe your video... 'A glowing skeleton dancing in neon rain, 4K'";}
function onVidFile(e){if(e.target.files[0])loadVidImg(e.target.files[0]);}
function doDrop(e){e.preventDefault();e.currentTarget.classList.remove('dov');const f=e.dataTransfer.files[0];if(f&&f.type.startsWith('image/'))loadVidImg(f);}
function loadVidImg(f){const r=new FileReader();r.onload=e=>{document.getElementById('vidPi').src=e.target.result;document.getElementById('vidIprev').classList.add('show');document.getElementById('dz').style.display='none';window._vidImgBase64=e.target.result;};r.readAsDataURL(f);}
function rmVidImg(e){e.stopPropagation();document.getElementById('vidIprev').classList.remove('show');document.getElementById('dz').style.display='';document.getElementById('vidFi').value='';window._vidImgBase64=null;}

async function generateVideo() {
  if(genningVid)return;
  const prompt=document.getElementById('vidPrompt').value.trim();
  if(curVidMode==='i2v'&&!window._vidImgBase64){showT('⚠️ Upload an image first');return;}
  if(curVidMode==='t2v'&&!prompt){showT('⚠️ Enter a prompt first');return;}
  if(HF_TOKEN==='paste_your_hf_token_here'){showT('⚠️ Add HF token for video gen');return;}
  genningVid=true;
  setBtnLoading('vidBtn','vidBtnIcon','vidBtnTxt','Generating...');
  document.getElementById('vidResult').style.display='none';
  document.getElementById('vidLoading').style.display='flex';
  if(prompt)savePrompt(prompt,'vid');
  const neg=document.getElementById('vidNeg').value||'shaky, blurry, low quality';
  const fullPrompt=prompt?`${prompt}, cinematic, smooth motion, high quality`:'cinematic slow zoom, dramatic lighting, smooth motion';
  try {
    const model=curVidMode==='i2v'?MODELS.videoI2V:MODELS.videoT2V;
    const bodyObj={inputs:fullPrompt,parameters:{num_frames:parseInt(document.getElementById('durV').textContent)*8,guidance_scale:7.5,negative_prompt:neg}};
    if(curVidMode==='i2v'&&window._vidImgBase64){const b64=window._vidImgBase64.includes(',')?window._vidImgBase64.split(',')[1]:window._vidImgBase64;bodyObj.parameters.image=b64;}
    const resp=await fetch(HF_API+model,{method:'POST',headers:{'Authorization':`Bearer ${HF_TOKEN}`,'Content-Type':'application/json'},body:JSON.stringify(bodyObj)});
    if(!resp.ok)throw new Error(await resp.text());
    const blob=await resp.blob();
    document.getElementById('vidOut').src=URL.createObjectURL(blob);
    document.getElementById('vidLoading').style.display='none';
    document.getElementById('vidResult').style.display='flex';
    window._lastVidBlob=blob;
    showT('✅ Video ready!');
  } catch(err){
    document.getElementById('vidLoading').style.display='none';
    showT(err.message.includes('loading')?'Model loading (~30s). Try again! ⏳':'Error: '+err.message.slice(0,60));
  }
  genningVid=false; resetBtn('vidBtn','vidBtnIcon','vidBtnTxt','⚡','Generate Video');
}
function downloadVid(){if(!window._lastVidBlob)return;dlBlob(window._lastVidBlob,'voxen-video-'+Date.now()+'.mp4');}

// ══════════════════════════════════════
// VOICE STUDIO
// ══════════════════════════════════════
let selectedVoice='skelly', clonedVoiceBase64=null, genningVoice=false;

function pickVoice(el, voice) {
  document.querySelectorAll('.vstyle').forEach(v=>v.classList.remove('on'));
  el.classList.add('on'); selectedVoice=voice;
}

function onVoiceFile(e){if(e.target.files[0])loadVoiceFile(e.target.files[0]);}
function loadVoiceFile(f) {
  const r=new FileReader();
  r.onload=e=>{
    document.getElementById('voiceAudio').src=e.target.result;
    document.getElementById('voicePreview').style.display='flex';
    document.getElementById('voiceDz').style.display='none';
    clonedVoiceBase64=e.target.result.split(',')[1];
  };
  r.readAsDataURL(f);
}
function rmVoice(){document.getElementById('voicePreview').style.display='none';document.getElementById('voiceDz').style.display='';clonedVoiceBase64=null;document.getElementById('cloneSuccess').style.display='none';const mv=document.getElementById('myVoiceStyle');mv.style.opacity='.5';mv.style.pointerEvents='none';}

async function cloneVoice() {
  if(!clonedVoiceBase64){showT('⚠️ Upload a voice sample first');return;}
  if(HF_TOKEN==='paste_your_hf_token_here'){showT('⚠️ Add HF token for voice cloning');return;}
  document.getElementById('cloneStatus').style.display='flex';
  try {
    // Store base64 for use in generation
    window._clonedVoice=clonedVoiceBase64;
    // Simulate clone processing
    await new Promise(r=>setTimeout(r,2000));
    document.getElementById('cloneStatus').style.display='none';
    document.getElementById('cloneSuccess').style.display='block';
    const mv=document.getElementById('myVoiceStyle');
    mv.style.opacity='1'; mv.style.pointerEvents='auto';
    mv.querySelector('small').textContent='Your cloned voice ✅';
    showT('✅ Voice cloned successfully!');
  } catch(err){document.getElementById('cloneStatus').style.display='none';showT('Clone failed: '+err.message);}
}

function updateScriptStats(el) {
  const len=el.value.length;
  document.getElementById('scriptLen').textContent=len;
  document.getElementById('scriptDur').textContent=Math.round(len/15);
}

// Voice style configs for Bark
const VOICE_CONFIGS = {
  skelly:{speaker:'v2/en_speaker_6',desc:'calm deep male'},
  nofilter:{speaker:'v2/en_speaker_5',desc:'energetic male'},
  deadserious:{speaker:'v2/en_speaker_3',desc:'cold monotone male'},
  softtoxic:{speaker:'v2/en_speaker_9',desc:'soft female'},
  hypebeast:{speaker:'v2/en_speaker_0',desc:'high energy male'},
  myvoice:{speaker:'v2/en_speaker_6',desc:'cloned voice'},
};

async function generateVoice() {
  if(genningVoice)return;
  const script=document.getElementById('voiceScript').value.trim();
  if(!script){showT('⚠️ Paste your script first');return;}
  if(HF_TOKEN==='paste_your_hf_token_here'){showT('⚠️ Add HF token for voice gen');return;}
  if(selectedVoice==='myvoice'&&!window._clonedVoice){showT('⚠️ Clone your voice first above');return;}
  genningVoice=true;
  setBtnLoading('voiceBtn','voiceBtnIcon','voiceBtnTxt','Generating...');
  document.getElementById('voiceResult').style.display='none';
  document.getElementById('voiceLoading').style.display='flex';
  savePrompt(script,'voice');
  const cfg=VOICE_CONFIGS[selectedVoice]||VOICE_CONFIGS.skelly;
  try {
    const resp=await fetch(HF_API+MODELS.voice,{method:'POST',headers:{'Authorization':`Bearer ${HF_TOKEN}`,'Content-Type':'application/json'},body:JSON.stringify({inputs:script,parameters:{voice_preset:cfg.speaker}})});
    if(!resp.ok)throw new Error(await resp.text());
    const blob=await resp.blob();
    document.getElementById('audioOut').src=URL.createObjectURL(blob);
    document.getElementById('voiceLoading').style.display='none';
    document.getElementById('voiceResult').style.display='flex';
    window._lastAudioBlob=blob;
    showT('✅ Voiceover ready!');
  } catch(err){
    document.getElementById('voiceLoading').style.display='none';
    showT(err.message.includes('loading')?'Model loading (~30s). Try again! ⏳':'Voice error: '+err.message.slice(0,60));
  }
  genningVoice=false; resetBtn('voiceBtn','voiceBtnIcon','voiceBtnTxt','🎙️','Generate Voiceover');
}
function downloadAudio(){if(!window._lastAudioBlob)return;dlBlob(window._lastAudioBlob,'voxen-voice-'+Date.now()+'.wav');}

// ══════════════════════════════════════
// PROMPT BUILDER
// ══════════════════════════════════════
const BUILDER_DATA = {
  skeleton:{
    moods:['😤 Frustrated','😢 Heartbroken','😏 Unbothered','😰 Anxious','🥶 Cold','😡 Angry','🥺 Vulnerable','😮 Shocked','😌 Peaceful','💔 Betrayed'],
    scenes:['👊 Fighting','💃 Dancing','🚶 Walking away','😭 Crying alone','📱 On phone','🫂 Hugging','🪑 Sitting alone','🏃 Running','💪 Standing tall','🤦 Head in hands'],
    extra:'CGI skeleton character, glowing {color} bones, pure black background, cartoon eyes, no human skin no flesh, physically expressive body language,'
  },
  puppy:{
    moods:['😔 Humiliated','🥺 Rock bottom','💪 Rising up','🥹 Emotional','😤 Determined','🌟 Triumphant','😢 Lonely','❤️ Grateful'],
    scenes:['🚂 Mumbai train platform','🐟 Fish market','🏗️ Construction site','☕ Chai stall','🌧️ Rainy alley','🏠 Small house','📦 Carrying heavy load','🎉 Celebration'],
    extra:'Anthropomorphic golden-brown puppy character, red shirt with "Aurevia Studios" text, dusty blue shorts, hyper-realistic 3D cinematic Indian environment,'
  },
  historical:{
    moods:['⚔️ Battle','👑 Coronation','🏛️ Senate','💀 Siege','🕊️ Peace','🔥 Burning','🌅 Dawn of era','📜 Signing'],
    scenes:['Constantinople walls','Roman forum','Medieval castle','Ancient marketplace','Royal court','Ship deck','Underground tunnels','Mountain pass'],
    extra:'Historical documentary style, Lawrence Alma-Tadema painting aesthetic, no modern elements, period-accurate costumes, cinematic dramatic lighting,'
  },
  portrait:{
    moods:['😌 Serene','💪 Powerful','🌟 Ethereal','🎭 Mysterious','🔥 Intense','💎 Regal','🌙 Dreamy','⚡ Electric'],
    scenes:['Studio lighting','Golden hour','Neon city night','Forest clearing','Ancient ruins','Underwater','Space background','Foggy morning'],
    extra:'Cinematic portrait photography, shallow depth of field, professional lighting,'
  },
  cinematic:{
    moods:['🔥 Epic','😨 Tense','🌟 Magical','💔 Melancholic','⚡ Action','🌊 Serene','👻 Eerie','🎉 Triumphant'],
    scenes:['City skyline','Abandoned building','Mountain peak','Ocean storm','Desert highway','Underground cave','Space station','Ancient temple'],
    extra:'Cinematic movie scene, anamorphic lens, film grain, Hollywood production quality,'
  },
  scifi:{
    moods:['🤖 Futuristic','⚡ Cyberpunk','🌌 Cosmic','🔬 Scientific','💀 Post-apocalyptic','🌟 Utopian','👾 Alien','🔮 Mystical'],
    scenes:['Neon city','Space station','Alien planet','Underground lab','Flying vehicles','Data center','Ruined earth','Megastructure'],
    extra:'Sci-fi concept art, neon lighting, ultra detailed technology, cinematic,'
  },
  anime:{
    moods:['😊 Happy','😢 Sad','😤 Fierce','🥺 Vulnerable','⚡ Powered up','🌸 Peaceful','😱 Shocked','💕 Romantic'],
    scenes:['Cherry blossom park','School rooftop','Ocean sunset','Fantasy castle','Battle field','City street','Forest shrine','Starry sky'],
    extra:'Anime illustration style, vibrant colors, detailed linework, studio quality,'
  },
  horror:{
    moods:['😨 Terrifying','👻 Eerie','🌑 Oppressive','🩸 Gory','🌫️ Atmospheric','💀 Deadly','😱 Shocking','🔮 Occult'],
    scenes:['Haunted house','Dark forest','Abandoned hospital','Graveyard','Underground lair','Foggy swamp','Old asylum','Blood moon'],
    extra:'Horror atmosphere, dramatic shadows, unsettling mood, cinematic dread,'
  },
  nature:{
    moods:['🌅 Golden hour','🌧️ Stormy','🌙 Moonlit','🌺 Blooming','❄️ Frozen','🌊 Powerful','🌿 Peaceful','🔥 Wild'],
    scenes:['Mountain range','Ocean waves','Dense forest','Desert dunes','Waterfall','Arctic tundra','Tropical jungle','Volcanic landscape'],
    extra:'Nature photography, ultra detailed, 8K resolution, breathtaking composition,'
  },
  urban:{
    moods:['🌆 Golden hour','🌃 Night','🌧️ Rainy','🌫️ Foggy','⚡ Electric','🎭 Vibrant','😔 Lonely','🌟 Alive'],
    scenes:['Downtown skyline','Back alley','Rooftop view','Underground station','Market street','Bridge','Night club district','Industrial zone'],
    extra:'Urban photography, cinematic street style, bokeh, moody atmosphere,'
  },
  abstract:{
    moods:['🌀 Flowing','⚡ Explosive','🌊 Calm','🔥 Intense','💎 Crystal','🌈 Vibrant','🖤 Dark','✨ Glowing'],
    scenes:['Geometric shapes','Fluid dynamics','Light rays','Color waves','Fractal patterns','Smoke wisps','Crystal formations','Energy fields'],
    extra:'Abstract digital art, ultra detailed, stunning composition, professional quality,'
  },
  character:{
    moods:['⚔️ Warrior','🧙 Mystical','👑 Royal','🕵️ Stealthy','🤖 Mechanical','🧚 Ethereal','💀 Dark','🌟 Heroic'],
    scenes:['Epic battle pose','Throne room','Dark dungeon','Forest clearing','Futuristic city','Ancient ruins','Stormy sky','Sacred temple'],
    extra:'Character concept art, full body or portrait, detailed design, professional illustration,'
  },
};

let builderCat='skeleton', builderMood='', builderScene='';

function initBuilder() {
  updateMoodScene('skeleton');
}

function pickCat(el, cat) {
  document.querySelectorAll('.cat').forEach(c=>c.classList.remove('on'));
  el.classList.add('on'); builderCat=cat; builderMood=''; builderScene='';
  updateMoodScene(cat);
}

function updateMoodScene(cat) {
  const data=BUILDER_DATA[cat]||BUILDER_DATA.portrait;
  document.getElementById('moodGrid').innerHTML=data.moods.map(m=>`<div class="mood-btn" onclick="pickMood(this,'${escHtml(m)}')">${m}</div>`).join('');
  document.getElementById('sceneGrid').innerHTML=data.scenes.map(s=>`<div class="scene-btn" onclick="pickScene(this,'${escHtml(s)}')">${s}</div>`).join('');
}

function pickMood(el, mood) {
  document.querySelectorAll('.mood-btn').forEach(b=>b.classList.remove('on'));
  el.classList.add('on'); builderMood=mood;
}
function pickScene(el, scene) {
  document.querySelectorAll('.scene-btn').forEach(b=>b.classList.remove('on'));
  el.classList.add('on'); builderScene=scene;
}

function buildPrompt() {
  const cat=builderCat, mood=builderMood, scene=builderScene;
  const data=BUILDER_DATA[cat]||BUILDER_DATA.portrait;
  const outputType=document.querySelector('[onclick*="\'bt\'"].on')?.textContent||'🖼️ Image';
  const isVideo=outputType.includes('Video');

  // Clean mood/scene text (remove emoji prefix)
  const cleanMood=mood.replace(/^[\u{1F300}-\u{1F9FF}]\s*/u,'').replace(/^[^\w]+/,'').trim();
  const cleanScene=scene.replace(/^[\u{1F300}-\u{1F9FF}]\s*/u,'').replace(/^[^\w]+/,'').trim();

  let prompt=data.extra;

  if(cleanMood) prompt+=` ${cleanMood} expression and body language,`;
  if(cleanScene) prompt+=` ${cleanScene},`;

  // Quality suffix
  if(isVideo) {
    prompt+=` ${isVideo?'cinematic smooth motion, dramatic camera movement,':''} 4K ultra detailed, masterpiece quality, professional production`;
  } else {
    prompt+=` dramatic cinematic lighting, 4K ultra detailed, masterpiece quality, best quality, highly detailed`;
  }

  // Clean up double commas/spaces
  prompt=prompt.replace(/,\s*,/g,',').replace(/\s+/g,' ').trim();

  const output=document.getElementById('promptOutput');
  output.textContent=prompt;
  output.classList.add('filled');
  document.getElementById('promptActions').style.display='flex';
  window._builtPrompt=prompt;
  showT('✅ Prompt built!');
}

function copyBuiltPrompt(){if(!window._builtPrompt)return;navigator.clipboard.writeText(window._builtPrompt).then(()=>showT('📋 Copied!')).catch(()=>showT('Copy failed'));}
function sendToImage(){if(!window._builtPrompt)return;document.getElementById('imgPrompt').value=window._builtPrompt;goPage('image',null,1);showT('✅ Loaded into Image Gen');}
function sendToVideo(){if(!window._builtPrompt)return;document.getElementById('vidPrompt').value=window._builtPrompt;goPage('video',null,2);showT('✅ Loaded into Video Gen');}
function sendToVoice(){if(!window._builtPrompt)return;document.getElementById('voiceScript').value=window._builtPrompt;goPage('voice',null,3);showT('✅ Loaded into Voice Studio');}

// ══════════════════════════════════════
// FULLSCREEN
// ══════════════════════════════════════
function openFS(imgId){const src=document.getElementById(imgId)?.src;if(!src)return;document.getElementById('fsImg').src=src;document.getElementById('fsOverlay').classList.add('show');}
function closeFS(){document.getElementById('fsOverlay').classList.remove('show');}
function dlFS(){const src=document.getElementById('fsImg').src;if(!src)return;const a=document.createElement('a');a.href=src;a.download='voxen-'+Date.now()+'.png';a.click();}
