{

{
const V=document.getElementById('view');
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const TYPES={tn:'Trắc nghiệm',ds:'Đúng – sai',tln:'Trả lời ngắn',tl:'Tự luận'};
const LV={NB:'Nhận biết',TH:'Thông hiểu',VD:'Vận dụng'};
const ORDER=['tn','ds','tln','tl'];
const KIND={'de-thi':'Đề thi','co-ban':'Luyện tập cơ bản','nang-cao':'Nâng cao','loi-giai':'Có lời giải','tu-nhap':'Tự nhập'};
let D={exams:[],questions:[]}, Q={}, EX={}, db=null, user=null, uid=null, canEdit=false, dl=null;
const LS={get(k,d){try{const v=localStorage.getItem('kdt_'+k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem('kdt_'+k,JSON.stringify(v))}catch(e){}}};
let C=Object.assign({title:'Đề kiểm tra',school:'',subject:'Toán',time:'90 phút',ids:[],shuffle:false,versions:1,ver:0},LS.get('comp',{}));
const saveC=()=>{LS.set('comp',C);updUnsaved()};
const F=Object.assign({grade:0,topic:'',subs:[],types:[],levels:[],text:'',page:1},LS.get('flt',{}));
let localSaved=LS.get('saved',[]), customQ=LS.get('customQ',[]), customE=LS.get('customE',[]);

function toast(m){const t=document.createElement('div');t.className='toast';t.textContent=m;document.body.appendChild(t);setTimeout(()=>t.remove(),2700)}
function typeset(el){const go=()=>window.MathJax?.typesetPromise?MathJax.typesetPromise([el]).catch(()=>{}):null;if(window.MathJax?.typesetPromise)go();else{let n=0;const iv=setInterval(()=>{if(window.MathJax?.typesetPromise||++n>80){clearInterval(iv);go()}},150)}}
function seeded(seed){let s=seed%2147483647;if(s<=0)s+=2147483646;return()=>(s=s*16807%2147483647)/2147483647}
function shuffle(a,r=Math.random){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}

/* ---------- LaTeX -> HTML (for imported questions) ---------- */
function tex2html(s){
  s=String(s||'').replace(/(^|[^\\])%.*$/gm,'$1').trim();
  let out='',pos=0;const re=/\\begin\{(center|tikzpicture|tabular|enumerate)\}/g;let m;
  while((m=re.exec(s))){
    out+=inl(s.slice(pos,m.index));const env=m[1];
    const rx=new RegExp('\\\\(begin|end)\\{'+env+'\\}','g');rx.lastIndex=m.index;let d=0,mm,end=s.length,inner=s.slice(m.index+m[0].length);
    while((mm=rx.exec(s))){d+=mm[1]==='begin'?1:-1;if(d===0){end=mm.index+mm[0].length;inner=s.slice(m.index+m[0].length,mm.index);break}}
    if(env==='center')out+='<div class="ctr">'+tex2html(inner)+'</div>';
    else if(env==='tikzpicture')out+='<div class="note">Hình vẽ TikZ – xem trong mã LaTeX</div>';
    else if(env==='tabular'){const body=inner.trim().replace(/^\{[^}]*\}/,'').replace(/\\hline/g,'');out+='<div class="tbw"><table class="tb">'+body.split('\\\\').map(r=>r.trim()).filter(Boolean).map(r=>'<tr>'+splitAmp(r).map(c=>'<td>'+inl(c.trim())+'</td>').join('')+'</tr>').join('')+'</table></div>'}
    else{const body=inner.trim().replace(/^\[[^\]]*\]/,'');out+='<ol pathLength="1" class="sub">'+body.split(/\\item\b/).slice(1).map(x=>'<li>'+tex2html(x)+'</li>').join('')+'</ol>'}
    pos=end;re.lastIndex=end}
  out+=inl(s.slice(pos));return out.replace(/(\s*\n\s*){2,}/g,'<br>')}
function splitAmp(r){const p=[];let d=0,c='',mth=false;for(const ch of r){if(ch==='$')mth=!mth;if(ch==='{')d++;if(ch==='}')d--;if(ch==='&'&&!d&&!mth){p.push(c);c=''}else c+=ch}p.push(c);return p}
function inl(s){const e=esc(s).replace(/&#39;/g,"'").replace(/&quot;/g,'"');return e.split(/(\$\$[\s\S]*?\$\$|\$[\s\S]*?\$|\\\[[\s\S]*?\\\])/).map((p,i)=>i%2?p:p.replace(/\\textbf\{([^{}]*)\}/g,'<b>$1</b>').replace(/\\(textit|emph)\{([^{}]*)\}/g,'<i>$2</i>').replace(/\\ldots(\{\})?|\\dots/g,'…').replace(/---/g,'—').replace(/--/g,'–').replace(/\\%/g,'%').replace(/~/g,'&nbsp;').replace(/\\(noindent|hfill|centering|par|newpage|small|large|bfseries)\b/g,' ').replace(/\\\\/g,'<br>').replace(/``/g,'“').replace(/''/g,'”').replace(/[{}]/g,'')).join('')}

/* ---------- question rendering ---------- */
function prep(q){if(!q.stem)q.stem=tex2html(q.stem_tex);if(q.opts_tex&&!q.opts)q.opts=q.opts_tex.map(tex2html);if(q.sol_tex&&!q.sol)q.sol=tex2html(q.sol_tex);if(q.type==='tln')q.ans_html=q.ans!=null?esc(q.ans):'';return q}
function qHTML(q,o={}){
  prep(q);const n=o.num!=null?`<span class="qn">Câu ${o.num}.</span>`:'';
  const tags=o.tags===false?'':`<span class="tag">${TYPES[q.type]}</span><span class="tag lv-${q.level}">${LV[q.level]||q.level}</span><span class="tag">Lớp ${q.grade}</span><span class="tag">${esc(q.sub)}</span>`;
  let body='';const opts=o.opts||q.opts,ans=o.ans!=null?o.ans:q.ans;
  if(q.type==='tn')body=`<ol class="op c${q.cols||4}">${opts.map((t,i)=>`<li class="${i===ans?'ok':''}"><b>${'ABCD'[i]}</b><span>${t}</span></li>`).join('')}</ol>`;
  else if(q.type==='ds')body=`<ol class="dsl">${q.opts.map((t,i)=>`<li><b>${'abcd'[i]})</b><span>${t}</span>${q.ans&&q.ans[i]?`<em class="tf ${q.ans[i]==='Đ'?'d':'s'}">${q.ans[i]==='Đ'?'Đúng':'Sai'}</em>`:''}</li>`).join('')}</ol>`;
  else if(q.type==='tln')body=`<div class="ansbox">Đáp án <span>${q.ans_html||'—'}</span></div>`;
  if(q.sol)body+=`<div pathLength="1" class="sol"><b>Lời giải.</b> ${q.sol}</div>`;
  const add=o.add?`<div class="qa"><button class="add ${C.ids.includes(q.id)?'in':''}" data-add="${esc(q.id)}" aria-label="Thêm vào đề đang soạn" title="Thêm vào đề">+</button></div>`:'';
  return `<article class="q ${o.add?'has-a':''}" data-id="${esc(q.id)}">${add}<div class="qh">${n}${tags}</div><div class="qs">${o.stem||q.stem}</div>${body}</article>`}

/* ---------- cart ---------- */
function flyTo(btn){const a=btn.getBoundingClientRect(),b=$('#bellb').getBoundingClientRect();const d=document.createElement('div');d.className='dot';document.body.appendChild(d);
  const x0=a.left+a.width/2-7,y0=a.top+a.height/2-7,x1=b.left+b.width/2-7,y1=b.top+b.height/2-7;
  const an=d.animate([{transform:`translate(${x0}px,${y0}px) scale(1)`},{transform:`translate(${(x0+x1)/2}px,${Math.min(y0,y1)-120}px) scale(1.3)`,offset:.5},{transform:`translate(${x1}px,${y1}px) scale(.5)`}],{duration:650,easing:'cubic-bezier(.5,0,.4,1)'});
  an.onfinish=()=>{d.remove();const c=$('#bellb');c.classList.remove('bump');void c.offsetWidth;c.classList.add('bump')}}
function addQ(id,btn){const q=Q[id];if(!q)return;
  if(C.ids.includes(id)){C.ids=C.ids.filter(x=>x!==id&&Q[x]?.dep!==id);if(btn)btn.classList.remove('in');saveC();toast('Đã bỏ câu khỏi đề');return}
  if(q.dep&&Q[q.dep]&&!C.ids.includes(q.dep)){C.ids.push(q.dep);toast('Đã thêm kèm câu gốc mà câu này tham chiếu')}
  C.ids.push(id);if(btn){btn.classList.add('in');flyTo(btn)}saveC()}
document.addEventListener('click',e=>{const b=e.target.closest('[data-add]');if(b){e.preventDefault();addQ(b.dataset.add,b);return}
  const r=e.target.closest('[data-rm]');if(r){const id=r.dataset.rm;const li=r.closest('li');li.animate([{opacity:1},{opacity:0,transform:'translateX(40px)'}],{duration:250}).onfinish=()=>{C.ids=C.ids.filter(x=>x!==id&&Q[x]?.dep!==id);saveC();render()}}});

/* ---------- router with directional transitions ---------- */
let stack=[],ptr=-1;
const routes={'huong-dan':vGuide,'xuat-word':vWord,'thi-on-tap':()=>vTree('thi-on-tap','t','take'),'thi-phan-dang':()=>vTree('thi-phan-dang','p','take'),'lich-su':vHistory,'xep-hang':vRank,'gioi-thieu':vAbout,'lam-bai':vTake,'cham-thi':vGrade,'trang-chu':vHome,'de-thi':()=>{const ps=cur().split('/');vTree('de-thi',ps[1]==='p'?'p':'t','view')},'cau-hoi':vBank,'soan-de':vComp,'ma-tran':vMatrix,'de-cua-toi':vMine,'nhap-lieu':vImport,'tron-de':vShuffle,'chua-luu':vUnsaved,'tai-khoan':vAccount,'hoi-bai':vInbox,'khoa-hoc':vCourse,'ly-thuyet':()=>vDoc('ly-thuyet'),'cong-thuc':()=>vDoc('cong-thuc'),'quan-ly':vManage,'tim-kiem':vSearch};
function cur(){return (location.hash||'#trang-chu').slice(1)||'trang-chu'}
function render(){const r=cur(),base=r.split('/')[0];let f=routes[base];
  if(!f&&r.startsWith('de-'))f=()=>vExam(r.slice(3));
  if(!f)f=vHome;document.body.classList.toggle('pg-home',f===vHome);V.innerHTML='';f();typeset(V);updUnsaved();
  const isEx=r.startsWith('de-')&&!routes[base],ex=isEx?allE().find(x=>x.id===r.slice(3)):null;const rb=isEx?'de-thi':base;const rr=rb==='de-thi'?'de-thi/'+((isEx?ex?.tree:r.split('/')[1])==='p'?'p':'t'):rb;$$('#nav [data-r],#tlinks [data-r]').forEach(a=>a.classList.toggle('on',a.dataset.r===rr));$$('#nav .sg').forEach(m=>{const on=m.dataset.g.split(' ').includes(rb);m.classList.toggle('on',on);if(on&&!m.dataset.closed)sgOpen(m,true)});document.body.classList.remove('side-open');
  window.scrollTo({top:0})}
function nav(){const h=cur();let dir='fwd';
  if(stack[ptr-1]===h){ptr--;dir='back'}else if(stack[ptr+1]===h){ptr++}else if(stack[ptr]!==h){stack=stack.slice(0,ptr+1);stack.push(h);ptr++}
  document.documentElement.dataset.dir=dir;
  if(document.startViewTransition&&!matchMedia('(prefers-reduced-motion:reduce)').matches&&!window._vt){try{const t=document.startViewTransition(render);window._vt=t;t.finished.catch(()=>{}).finally(()=>{window._vt=null});t.ready.catch(()=>{});t.updateCallbackDone.catch(()=>render())}catch(e){window._vt=null;render()}}
  else{render();V.classList.remove('fb-in','fb-back');void V.offsetWidth;V.classList.add(dir==='back'?'fb-back':'fb-in')}}
addEventListener('hashchange',nav);

/* hiện dần nội dung, hình ảnh khi cuộn xuống */
const RV_SEL='.band .ph,.way,.gcol,.pack,.demo,.gstep,.q,.acard,.hero>.st,.hero>svg,.box,figure,img';
const rvIO='IntersectionObserver' in window?new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');rvIO.unobserve(e.target)}}),{rootMargin:'0px 0px -6% 0px',threshold:.06}):null;
function reveal(root){if(!rvIO||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  $$(RV_SEL,root).forEach(el=>{if(el.dataset.rvl||el.closest('.rvl:not(.in)')&&el.tagName!=='IMG'&&!el.matches('.q'))return;el.dataset.rvl=1;
    const r=el.getBoundingClientRect();if(r.top<innerHeight*0.98&&r.bottom>0&&r.height)return;el.classList.add('rvl');rvIO.observe(el)})}
{let pend=0;new MutationObserver(()=>{if(pend)return;pend=requestAnimationFrame(()=>{pend=0;reveal(V)})}).observe(V,{childList:true,subtree:true})}
function sgOpen(m,o){m.classList.toggle('open',o);m.querySelector('.sb').setAttribute('aria-expanded',String(o));}
$$('#nav .sg').forEach(m=>{m.querySelector('.sb').onclick=()=>{const o=!m.classList.contains('open');sgOpen(m,o);if(o)delete m.dataset.closed;else m.dataset.closed=1;try{const st=LS.get('sgopen')||{};st[m.dataset.g]=o;LS.set('sgopen',st)}catch(e){}}});
try{const st=LS.get('sgopen')||{};$$('#nav .sg').forEach(m=>{if(st[m.dataset.g])sgOpen(m,true);else if(st[m.dataset.g]===false)m.dataset.closed=1})}catch(e){}
$('#sidetg').onclick=()=>{if(innerWidth>1000){const off=!document.body.classList.contains('rail-off');document.body.classList.toggle('rail-off',off);$('#sidetg').setAttribute('aria-expanded',String(!off));try{LS.set('railoff',off)}catch(e){}}else{const o=!document.body.classList.contains('side-open');document.body.classList.toggle('side-open',o);$('#sidetg').setAttribute('aria-expanded',String(o))}};
try{if(LS.get('railoff',false))document.body.classList.add('rail-off')}catch(e){}
$('#sidebg').onclick=()=>document.body.classList.remove('side-open');
addEventListener('keydown',e=>{if(e.key==='Escape')document.body.classList.remove('side-open')});

addEventListener('keydown',e=>{if(e.altKey&&e.key==='ArrowLeft')history.back();if(e.altKey&&e.key==='ArrowRight')history.forward()});


/* ---------- mục chưa lưu ---------- */
function unsavedItems(){const it=[];
  try{if(C.ids.length)it.push({k:'comp',i:'S',t:'Đề đang soạn',d:`${C.ids.length} câu · “${C.title||'Đề kiểm tra'}”`,h:'#soan-de',go:'Mở đề đang soạn'})}catch(e){}
  try{if(A&&!A.submitted&&(A.items?.length||A.meta?.tl?.length)){const done=A.items.filter((x,i)=>itemState(i)==='done').length;it.push({k:'att',i:'T',t:'Bài thi đang làm dở',d:`${A.title} · đã làm ${done}/${A.items.length} câu`,h:'#lam-bai',go:'Làm tiếp'})}}catch(e){}
  try{const n=Object.values(M.cells||{}).reduce((a,v)=>a+(+v||0),0);if(n)it.push({k:'mx',i:'M',t:'Đề đang sinh theo ma trận',d:`Toán ${M.grade} · đã chọn ${n} câu trong ma trận, chưa sinh đề`,h:'#ma-tran',go:'Tiếp tục sinh đề'})}catch(e){}
  return it}
function updUnsaved(){try{updBell()}catch(e){}}
function vUnsaved(){const it=unsavedItems();
  V.innerHTML=`<section class="band"><div class="wrap"><div class="ph"><div><h1>Mục chưa lưu</h1><p>Những việc đang làm dở trên trình duyệt này: đề đang soạn, bài thi đang làm dở và đề đang sinh theo ma trận. Mở lại để làm tiếp hoặc bỏ đi.</p></div></div>
   <div class="uns st">${it.length?it.map(x=>`<div class="unc u-${x.k}"><i>${x.i}</i><div class="ub"><b>${esc(x.t)}</b><span>${esc(x.d)}</span></div><div class="ua"><a class="btn pr sm" href="${x.h}">${x.go}</a><button class="btn sm" data-drop="${x.k}">Bỏ</button></div></div>`).join('')
   :`<div class="empty"><h2 style="font-size:24px;color:var(--ink)">Không có mục nào chưa lưu</h2><p>Khi em soạn đề, làm bài thi hoặc sinh đề theo ma trận mà chưa xong, mục đó sẽ hiện ở đây.</p><div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap"><a class="btn pr" href="#thi-on-tap">Thi thử</a><a class="btn" href="#ma-tran">Sinh đề theo ma trận</a></div></div>`}</div></div></section>`;
  $$('[data-drop]',V).forEach(b=>b.onclick=()=>{const k=b.dataset.drop,lab={comp:'đề đang soạn',att:'bài thi đang làm dở',mx:'ma trận đang chọn'}[k];
    modal('Bỏ '+lab+'?','Nội dung này chưa được lưu và sẽ bị xóa khỏi trình duyệt.',[['Giữ lại',''],['Bỏ','red',()=>{if(k==='comp'){C.ids=[];saveC()}else if(k==='att'){clearInterval(tick);A=null;saveA()}else{M.cells={};LS.set('mx',M)}render()}]])})}
/* túi đề: phóng to, kéo nhẹ về giữa màn hình */
document.addEventListener('pointerover',e=>{const p=e.target.closest&&e.target.closest('.pack');if(!p||p.contains(e.relatedTarget))return;const r=p.getBoundingClientRect(),cl=(v,m)=>Math.max(-m,Math.min(m,v));
  p.style.setProperty('--tx',cl((innerWidth/2-(r.left+r.width/2))*.06,18).toFixed(1)+'px');p.style.setProperty('--ty',cl((innerHeight/2-(r.top+r.height/2))*.06,14).toFixed(1)+'px')});
/* ================= TÀI KHOẢN · HỘP THƯ HỎI BÀI · THÔNG BÁO ================= */
let ACC=LS.get('acct',null),isAdmin=false,assetsCap=null,PROF={},BANNED={},INBOX=null,ADMIN_IN=[],NOTI_SEEN=LS.get('notiSeen',0);
const SECQ=['Tên trường tiểu học đầu tiên của bạn?','Tên thú cưng đầu tiên của bạn?','Tên người bạn thân nhất thời thơ ấu?','Món ăn bạn thích nhất?','Tên thầy/cô giáo chủ nhiệm bạn nhớ nhất?','Thành phố nơi bạn sinh ra?'];
const nkey=s=>String(s||'').trim().toLowerCase();
const nans=s=>nrm(String(s||'').trim()).replace(/\s+/g,' ');
const okName=s=>/^[a-z0-9_.]{3,20}$/.test(nkey(s));
const rnd=()=>{const a=new Uint8Array(16);crypto.getRandomValues(a);return [...a].map(x=>x.toString(16).padStart(2,'0')).join('')};
async function pbk(pw,salt){if(!crypto?.subtle)throw new Error('Trình duyệt không hỗ trợ mã hóa mật khẩu');const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveBits']);
  const b=await crypto.subtle.deriveBits({name:'PBKDF2',salt:new TextEncoder().encode(salt),iterations:150000,hash:'SHA-256'},k,256);return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
const setAcc=a=>{ACC=a;LS.set('acct',a);updAcct()};
function updAcct(){const b=document.getElementById('acctb');if(!b)return;b.innerHTML=ACC?`<span class="av">${esc(ACC.name.slice(0,1).toUpperCase())}</span><span class="lb">${esc(ACC.name)}</span>`:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg><span class="lb">Đăng nhập</span>`;b.setAttribute('aria-label',ACC?'Tài khoản '+ACC.name:'Đăng nhập hoặc tạo tài khoản')}
async function loadProfiles(){if(!db)return PROF;try{const s=await db.collection('profiles').get();PROF={};s.docs.forEach(d=>{const x=d.data();if(x&&x.name)PROF[d.id]={name:String(x.name),key:String(x.key||''),at:x.at||0,fullName:String(x.fullName||''),age:x.dob?ageOf(String(x.dob)):(x.age?+x.age:''),dob:String(x.dob||''),cls:String(x.cls||''),grade:String(x.grade||''),school:String(x.school||'')}})}catch(e){}
  try{const s=await db.collection('banned').get();BANNED={};s.docs.forEach(d=>BANNED[d.id]=true)}catch(e){}return PROF}
async function findByName(n){const k=nkey(n);try{const s=await db.collection('profiles').where('key','==',k).limit(3).get();if(s.docs.length)return{uid:s.docs[0].id,...s.docs[0].data()}}catch(e){await loadProfiles();const u=Object.keys(PROF).find(id=>PROF[id].key===k);if(u)return{uid:u,...PROF[u]}}return null}
function needDB(box,what){if(FBERR||(window.TIEP_FB&&!FBM)){box.innerHTML=`<div class="empty"><h2 style="font-size:24px;color:var(--ink)">${what} chưa được bật</h2><p>${esc(FBERR||'File firebase-config.js chưa có apiKey.')} Quản trị viên cần kiểm tra file firebase-config.js rồi tải web lên lại.</p></div>`;return}if(FBM){box.innerHTML=`<div class="empty"><h2 style="font-size:24px;color:var(--ink)">Chưa kết nối được máy chủ</h2><p>${esc(FBERR||'Kiểm tra kết nối mạng rồi tải lại trang.')}</p></div>`;return}box.innerHTML=`<div class="empty"><h2 style="font-size:24px;color:var(--ink)">${what} cần kết nối</h2><p>Tính năng này hoạt động khi mở Tiệp Math qua đường dẫn trên claude.ai và bạn đã đăng nhập claude.ai. Khi mở bản chạy riêng trên máy, tài khoản và hộp thư không dùng được.</p></div>`}
const fld=(id,label,type='text',extra='')=>`<div class="fld"><label class="lbl" for="${id}">${label}</label><input class="inp" id="${id}" type="${type}" ${extra}></div>`;
const msg=(el,t,ok)=>{el.textContent=t;el.className='amsg '+(ok?'ok':'bad')};

function vAccount(){
  V.innerHTML=`<section class="band"><div class="wrap narrow" id="accw"><div class="loading">Đang tải…</div></div></section>`;const W=$('#accw');
  if(!db){if(window._capsReady)needDB(W,'Tài khoản');else setTimeout(()=>{if(cur()==='tai-khoan')render()},1500);return}
  if(FBM)return fbAccount(W);
  if(ACC&&ACC.uid!==uid)setAcc(null);
  if(ACC)return accHome(W);
  const tab=sessionStorage.getItem('acctab')||'in';
  W.innerHTML=`<div class="acard"><div class="ahead">${$('.brand svg')?.outerHTML||''}<div><h1>${tab==='up'?'Tạo tài khoản':tab==='fg'?'Lấy lại mật khẩu':'Đăng nhập'}</h1><p>Tài khoản Tiệp Math dùng để lưu điểm, hiện tên trên bảng xếp hạng và gửi câu hỏi cho thầy.</p></div></div>
    <div class="atabs"><button data-t="in" class="${tab==='in'?'on':''}">Đăng nhập</button><button data-t="up" class="${tab==='up'?'on':''}">Tạo tài khoản</button><button data-t="fg" class="${tab==='fg'?'on':''}">Quên mật khẩu</button></div><div id="af"></div></div>`;
  $$('.atabs button',W).forEach(b=>b.onclick=()=>{sessionStorage.setItem('acctab',b.dataset.t);vAccount()});
  const F=$('#af',W);
  if(tab==='in'){F.innerHTML=`<form id="fin">${fld('lu','Tên đăng nhập','text','autocomplete="username" required')}${fld('lp','Mật khẩu','password','autocomplete="current-password" required')}<div class="amsg" id="lm"></div><button class="btn red wide">Đăng nhập</button></form>`;
    $('#fin').onsubmit=async e=>{e.preventDefault();const m=$('#lm'),b=e.submitter||$('#fin .btn');b.disabled=true;msg(m,'Đang kiểm tra…',true);
      try{const p=await findByName($('#lu').value);if(!p)return msg(m,'Tên đăng nhập không tồn tại.');
        if(BANNED[p.uid]||(await db.doc('banned/'+p.uid).get()).exists)return msg(m,'Tài khoản này đã bị khóa. Liên hệ thầy Tiệp để được mở lại.');
        if(p.uid!==uid)return msg(m,'Tài khoản này được tạo khi đăng nhập claude.ai bằng một người dùng khác. Hãy đăng nhập claude.ai đúng người dùng đó rồi thử lại.');
        const a=await db.doc('accounts/'+uid).get();if(!a.exists)return msg(m,'Không tìm thấy dữ liệu mật khẩu của tài khoản này.');const d=a.data();
        if(await pbk($('#lp').value,d.salt)!==d.hash)return msg(m,'Mật khẩu chưa đúng.');
        setAcc({uid,name:p.name,at:Date.now()});toast('Xin chào '+p.name+'!');vAccount()}catch(err){msg(m,'Chưa đăng nhập được: '+(err.message||'lỗi kết nối'))}finally{b.disabled=false}}}
  if(tab==='up'){const qs=(id,def)=>`<select class="inp" id="${id}">${SECQ.map((q,i)=>`<option value="${i}" ${i===def?'selected':''}>${q}</option>`).join('')}</select>`;
    F.innerHTML=`<form id="fup" autocomplete="off"><div class="fld"><label class="lbl" for="ru">Tên đăng nhập</label><input class="inp" id="ru" required maxlength="20" placeholder="3–20 kí tự: chữ thường không dấu, số, _ hoặc ."><div class="hint" id="rum"></div></div>
      <div class="row2">${fld('rp','Mật khẩu','password','minlength="6" required autocomplete="new-password" placeholder="Ít nhất 6 kí tự"')}${fld('rp2','Nhập lại mật khẩu','password','required autocomplete="new-password"')}</div>
      <div class="fld"><label class="lbl" for="q1">Câu hỏi phụ 1 (dùng khi quên mật khẩu)</label>${qs('q1',0)}<input class="inp" id="a1" required placeholder="Câu trả lời" style="margin-top:6px"></div>
      <div class="fld"><label class="lbl" for="q2">Câu hỏi phụ 2</label>${qs('q2',1)}<input class="inp" id="a2" required placeholder="Câu trả lời" style="margin-top:6px"></div>
      <details class="optf"><summary>Thông tin thêm <em>(không bắt buộc, có thể bổ sung sau)</em></summary>${profFields({},'rg')}</details>
      <div class="amsg" id="rm"></div><button class="btn red wide">Tạo tài khoản</button></form>`;
    let tm,free=false;const chk=async()=>{const v=$('#ru').value,m=$('#rum');free=false;if(!v){m.textContent='';return}if(!okName(v)){m.className='hint bad';m.textContent='Chỉ dùng 3–20 kí tự: chữ thường không dấu, số, dấu _ hoặc dấu chấm.';return}
      m.className='hint';m.textContent='Đang kiểm tra…';const p=await findByName(v);if($('#ru').value!==v)return;if(p){m.className='hint bad';m.textContent='✗ Tên này đã có người dùng, hãy chọn tên khác.'}else{free=true;m.className='hint ok';m.textContent='✓ Tên đăng nhập dùng được.'}};
    $('#ru').oninput=()=>{clearTimeout(tm);tm=setTimeout(chk,350)};
    $('#fup').onsubmit=async e=>{e.preventDefault();const m=$('#rm');const u=nkey($('#ru').value),p1=$('#rp').value,p2=$('#rp2').value,q1=+$('#q1').value,q2=+$('#q2').value,a1=nans($('#a1').value),a2=nans($('#a2').value);
      if(!okName(u))return msg(m,'Tên đăng nhập chưa hợp lệ.');if(p1.length<6)return msg(m,'Mật khẩu cần ít nhất 6 kí tự.');if(p1!==p2)return msg(m,'Hai lần nhập mật khẩu chưa khớp.');if(q1===q2)return msg(m,'Hãy chọn hai câu hỏi phụ khác nhau.');if(!a1||!a2)return msg(m,'Hãy trả lời cả hai câu hỏi phụ.');let pf;try{pf=readProf('rg')}catch(er){return msg(m,er.message)}
      const b=$('#fup .btn');b.disabled=true;msg(m,'Đang tạo tài khoản…',true);
      try{const mine=await db.doc('accounts/'+uid).get();if(mine.exists){const pp=await db.doc('profiles/'+uid).get();return msg(m,`Người dùng claude.ai này đã có tài khoản “${pp.exists?pp.data().name:'?'}”. Hãy đăng nhập bằng tài khoản đó.`)}
        if(await findByName(u))return msg(m,'Tên đăng nhập vừa có người dùng, hãy chọn tên khác.');
        const salt=rnd();await db.doc('accounts/'+uid).set({salt,hash:await pbk(p1,salt),q1:SECQ[q1],q2:SECQ[q2],a1:await pbk(a1,salt+'1'),a2:await pbk(a2,salt+'2'),at:Date.now()});
        await db.doc('profiles/'+uid).set({name:u,key:u,at:Date.now(),...pf});PROF[uid]={name:u,key:u,at:Date.now(),...pf};
        setAcc({uid,name:u,at:Date.now()});toast('Đã tạo tài khoản '+u);vAccount()}catch(err){msg(m,'Chưa tạo được tài khoản: '+(err.message||'lỗi kết nối')+'. Nếu bạn chỉ có quyền xem, hãy nhờ thầy cấp quyền tham gia.')}finally{b.disabled=false}}}
  if(tab==='fg'){F.innerHTML=`<form id="ffg">${fld('fu','Tên đăng nhập','text','required')}<div id="fq"></div><div class="amsg" id="fm"></div><button class="btn red wide" id="fgo">Tiếp tục</button></form>`;let acc=null;
    $('#ffg').onsubmit=async e=>{e.preventDefault();const m=$('#fm');
      try{if(!acc){const p=await findByName($('#fu').value);if(!p)return msg(m,'Tên đăng nhập không tồn tại.');if(p.uid!==uid)return msg(m,'Tài khoản này gắn với một người dùng claude.ai khác. Hãy đăng nhập claude.ai đúng người dùng đó.');
          const a=await db.doc('accounts/'+uid).get();if(!a.exists)return msg(m,'Không tìm thấy dữ liệu tài khoản.');acc={...a.data(),name:p.name};$('#fu').disabled=true;
          $('#fq').innerHTML=fld('fa1',esc(acc.q1),'text','required')+fld('fa2',esc(acc.q2),'text','required')+`<div class="row2">${fld('fn1','Mật khẩu mới','password','minlength="6" required')}${fld('fn2','Nhập lại mật khẩu mới','password','required')}</div>`;$('#fgo').textContent='Đặt lại mật khẩu';m.textContent='';return}
        if(await pbk(nans($('#fa1').value),acc.salt+'1')!==acc.a1||await pbk(nans($('#fa2').value),acc.salt+'2')!==acc.a2)return msg(m,'Câu trả lời câu hỏi phụ chưa đúng.');
        if($('#fn1').value.length<6)return msg(m,'Mật khẩu mới cần ít nhất 6 kí tự.');if($('#fn1').value!==$('#fn2').value)return msg(m,'Hai lần nhập mật khẩu chưa khớp.');
        const d={...acc};delete d.name;d.hash=await pbk($('#fn1').value,acc.salt);d.at2=Date.now();await db.doc('accounts/'+uid).set(d);setAcc({uid,name:acc.name,at:Date.now()});toast('Đã đặt lại mật khẩu');vAccount()}catch(err){msg(m,'Lỗi: '+(err.message||'không kết nối được'))}}}}
function profFields(p,px){return `<div class="row2"><div class="fld"><label class="lbl" for="${px}fn">Họ và tên</label><input class="inp" id="${px}fn" maxlength="60" value="${esc(p.fullName||'')}" placeholder="Ví dụ: Nguyễn Văn An"></div>
  <div class="fld"><label class="lbl" for="${px}db">Ngày tháng năm sinh</label><input class="inp" id="${px}db" type="date" min="1940-01-01" max="${new Date().toISOString().slice(0,10)}" value="${esc(p.dob||'')}"></div>
  <div class="fld"><label class="lbl" for="${px}gr">Khối</label><select class="inp" id="${px}gr"><option value="">— Chọn khối —</option>${['6','7','8','9','10','11','12','Đã tốt nghiệp','Giáo viên','Khác'].map(g=>`<option value="${g}" ${String(p.grade||'')===g?'selected':''}>${/^\d+$/.test(g)?'Lớp '+g:g}</option>`).join('')}</select></div>
  <div class="fld"><label class="lbl" for="${px}sc">Trường</label><input class="inp" id="${px}sc" maxlength="100" value="${esc(p.school||'')}" placeholder="Ví dụ: THPT Huỳnh Thúc Kháng"></div>
  <div class="fld"><label class="lbl" for="${px}cl">Lớp</label><input class="inp" id="${px}cl" maxlength="20" value="${esc(p.cls||'')}" placeholder="Ví dụ: 11A1"></div></div>`}
function ageOf(dob){if(!/^\d{4}-\d{2}-\d{2}$/.test(dob||''))return '';const d=new Date(dob),n=new Date();let a=n.getFullYear()-d.getFullYear();if(n.getMonth()<d.getMonth()||(n.getMonth()===d.getMonth()&&n.getDate()<d.getDate()))a--;return a}
function readProf(px){const dob=$('#'+px+'db').value;if(dob){const a=ageOf(dob);if(!(a>=4&&a<=99))throw new Error('Ngày sinh chưa hợp lệ.')}return{fullName:$('#'+px+'fn').value.trim().slice(0,60),dob,age:dob?ageOf(dob):'',grade:$('#'+px+'gr').value,cls:$('#'+px+'cl').value.trim().slice(0,20),school:$('#'+px+'sc').value.trim().slice(0,100)}}
async function saveProf(id,v){const ref=db.doc('profiles/'+id);const s=await ref.get();if(!s.exists)throw new Error('Không tìm thấy tài khoản');const d=JSON.parse(JSON.stringify(s.data()));Object.assign(d,v,{upd:Date.now()});await ref.set(d);PROF[id]={...(PROF[id]||{}),...v}}
async function accHome(W){
  const it=unsavedItems();let sc=null;try{const s=await db.doc('scores/'+uid).get();if(s.exists)sc=s.data()}catch(e){}
  const res=sc?.results?Object.entries(sc.results).map(([k,v])=>({k,...v,e:allE().find(x=>x.id===k)})).sort((a,b)=>b.at-a.at):[];
  const avg=res.length?res.reduce((a,x)=>a+x.s,0)/res.length:0;const since=PROF[uid]?.at||ACC.at;
  W.innerHTML=`<div class="acard"><div class="ahead"><span class="bigav">${esc(ACC.name.slice(0,1).toUpperCase())}</span><div><h1>${esc(ACC.name)}</h1><p>Thành viên từ ${new Date(since).toLocaleDateString('vi-VN')}${isAdmin?' · <b style="color:var(--pen)">Quản trị viên</b>':''}</p></div></div>
     <div class="astat"><div><b>${res.length}</b><span>đề đã làm</span></div><div><b>${res.length?fmt(avg):'–'}</b><span>điểm trung bình</span></div><div><b>${it.length}</b><span>mục chưa lưu</span></div></div>
     <div class="alinks"><a class="btn" href="#chua-luu">Mục chưa lưu (${it.length})</a><a class="btn" href="#hoi-bai">Hộp thư hỏi đáp</a><a class="btn" href="#xep-hang">Bảng xếp hạng</a>${isAdmin?'<a class="btn red" href="#quan-ly">Quản lý tài khoản</a>':''}</div></div>
   <div class="acard"><h3>Kết quả gần đây</h3>${res.length?`<div class="scroll"><table class="rtab"><tr><th>Đề</th><th>Điểm cao nhất</th><th>Ngày</th></tr>${res.slice(0,12).map(r=>`<tr><td>${r.e?`<a href="#de-${esc(r.e.id)}">${esc(r.e.title)}</a>`:'Đề đã xóa'}</td><td><b>${fmt(r.p)}/${fmt(r.m)}</b></td><td>${new Date(r.at).toLocaleDateString('vi-VN')}</td></tr>`).join('')}</table></div>`:'<p class="cnt">Bạn chưa làm đề thi thử nào. <a href="#thi-on-tap">Vào làm bài thi</a></p>'}</div>
   <div class="acard"><h3>Thông tin cá nhân</h3><p class="cnt" style="margin-top:-6px">Thông tin này hiện trên bảng xếp hạng và giúp thầy biết em là ai. Thầy có thể chỉnh sửa giúp nếu cần.</p><form id="fpi">${profFields(PROF[uid]||{},'me')}<div class="amsg" id="pim"></div><button class="btn pr">Lưu thông tin</button></form></div>
   <div class="acard"><h3>Đổi mật khẩu</h3><form id="fpw"><div class="row2">${fld('op','Mật khẩu hiện tại','password','required autocomplete="current-password"')}<div></div>${fld('np','Mật khẩu mới','password','minlength="6" required autocomplete="new-password"')}${fld('np2','Nhập lại mật khẩu mới','password','required autocomplete="new-password"')}</div><div class="amsg" id="pm"></div><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn pr">Đổi mật khẩu</button><button type="button" class="btn" id="lout">Đăng xuất</button></div></form></div>`;
  $('#fpi').onsubmit=async e=>{e.preventDefault();const m=$('#pim');try{await saveProf(uid,readProf('me'));msg(m,'Đã lưu thông tin cá nhân.',true)}catch(err){msg(m,'Chưa lưu được: '+(err.message||err.code||'lỗi kết nối'))}};
  $('#lout').onclick=async()=>{if(FBM){await fbAuth.signOut().catch(()=>{});setAcc(null);location.reload();return}setAcc(null);sessionStorage.setItem('acctab','in');toast('Đã đăng xuất');vAccount()};
  $('#fpw').onsubmit=async e=>{e.preventDefault();const m=$('#pm');if(FBM){if($('#np').value.length<6)return msg(m,'Mật khẩu mới cần ít nhất 6 kí tự.');if($('#np').value!==$('#np2').value)return msg(m,'Hai lần nhập mật khẩu mới chưa khớp.');try{await fbChangePw($('#op').value,$('#np').value);msg(m,'Đã đổi mật khẩu.',true);e.target.reset()}catch(err){msg(m,fbErr(err))}return}try{const a=await db.doc('accounts/'+uid).get();const d=JSON.parse(JSON.stringify(a.data()));if(await pbk($('#op').value,d.salt)!==d.hash)return msg(m,'Mật khẩu hiện tại chưa đúng.');
      if($('#np').value.length<6)return msg(m,'Mật khẩu mới cần ít nhất 6 kí tự.');if($('#np').value!==$('#np2').value)return msg(m,'Hai lần nhập mật khẩu mới chưa khớp.');d.hash=await pbk($('#np').value,d.salt);d.at2=Date.now();await db.doc('accounts/'+uid).set(d);msg(m,'Đã đổi mật khẩu.',true);e.target.reset()}catch(err){msg(m,'Lỗi: '+(err.message||'không kết nối được'))}}}

/* ---- quản lý tài khoản (chỉ thầy) ---- */
async function vManage(){V.innerHTML=`<section class="band"><div class="wrap"><div class="ph"><div><h1>Quản lý tài khoản</h1><p>Danh sách tài khoản học sinh, số đề đã làm và điểm trung bình. Thầy có thể khóa, mở khóa hoặc xóa tài khoản.</p></div></div><div id="mgb"><div class="loading">Đang tải…</div></div></div></section>`;const B=$('#mgb');
  if(!db){needDB(B,'Quản lý tài khoản');return}if(!isAdmin){B.innerHTML='<div class="empty">Chỉ thầy (chủ website) mới mở được trang này.</div>';return}
  await loadProfiles();let SC={};try{const s=await db.collection('scores').get();s.docs.forEach(d=>SC[d.id]=d.data().results||{})}catch(e){}
  const rows=Object.entries(PROF).map(([id,p])=>{const r=Object.values(SC[id]||{});return{id,name:p.name,at:p.at,n:r.length,avg:r.length?r.reduce((a,x)=>a+x.s,0)/r.length:null,ban:!!BANNED[id],p,last:r.length?Math.max(...r.map(x=>x.last||x.at)):0}}).sort((a,b)=>b.at-a.at);
  const draw=(q='')=>{const f=rows.filter(r=>!q||r.name.includes(nkey(q)));B.innerHTML=`<div class="tools"><input class="inp" id="mgq" placeholder="Tìm tên đăng nhập" value="${esc(q)}" style="max-width:320px"><span class="cnt">${rows.length} tài khoản · ${rows.filter(r=>r.ban).length} đang khóa</span><button class="btn" id="mgcsv">Tải danh sách (.csv)</button></div>
    <div class="box"><div class="scroll"><table class="rtab"><tr><th>Tên đăng nhập</th><th>Họ tên · Khối · Trường</th><th>Ngày tạo</th><th>Số đề đã làm</th><th>Điểm TB</th><th>Trạng thái</th><th></th></tr>${f.map(r=>`<tr><td><b>${esc(r.name)}</b>${r.id===uid?' <span class="tag">Thầy</span>':''}${r.last?`<small class="rksub">Làm bài gần nhất: ${fmtDT(r.last)}</small>`:''}</td><td>${esc([r.p.fullName,r.p.age?r.p.age+' tuổi':'',r.p.grade?(/^\d+$/.test(r.p.grade)?'Khối '+r.p.grade:r.p.grade):'',r.p.cls?'Lớp '+r.p.cls:'',r.p.school].filter(Boolean).join(' · ')||'–')}</td><td>${new Date(r.at).toLocaleDateString('vi-VN')}</td><td>${r.n}</td><td>${r.avg==null?'–':fmt(r.avg)}</td><td>${r.ban?'<span class="tag" style="background:#fde8eb;color:#c0182f">Đã khóa</span>':'<span class="tag">Hoạt động</span>'}</td><td style="white-space:nowrap"><button class="btn sm" data-edit="${esc(r.id)}">Sửa</button> <a class="btn sm" href="#hoi-bai/${esc(r.id)}">Thư</a> <button class="btn sm" data-ban="${esc(r.id)}">${r.ban?'Mở khóa':'Khóa'}</button> <button class="btn sm" data-del="${esc(r.id)}">Xóa</button></td></tr>`).join('')||'<tr><td colspan="7" class="cnt">Chưa có tài khoản nào.</td></tr>'}</table></div></div>`;
    $('#mgq').oninput=e=>{const v=e.target.value,p=e.target.selectionStart;draw(v);const i=$('#mgq');i.focus();i.setSelectionRange(p,p)};
    $('#mgcsv').onclick=()=>saveBlob('tai_khoan_tiep_math.csv',new Blob(['﻿Tên đăng nhập,Họ tên,Ngày sinh,Tuổi,Khối,Lớp,Trường,Ngày tạo,Số đề đã làm,Điểm TB,Trạng thái\n'+rows.map(r=>[r.name,r.p.fullName,r.p.dob,r.p.age,r.p.grade,r.p.cls,r.p.school,new Date(r.at).toLocaleDateString('vi-VN'),r.n,r.avg==null?'':fmt(r.avg),r.ban?'Đã khóa':'Hoạt động'].map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(',')).join('\n')],{type:'text/csv'}));
    $$('[data-edit]',B).forEach(b=>b.onclick=()=>{const r=rows.find(x=>x.id===b.dataset.edit);const m=document.createElement('div');m.className='modal';m.innerHTML=`<div class="box" style="max-width:620px;width:94vw"><h3 style="margin-top:0">Sửa thông tin: ${esc(r.name)}</h3><form id="fadm">${profFields(r.p,'ad')}<div class="amsg" id="adm"></div><div style="display:flex;gap:8px;justify-content:flex-end"><button type="button" class="btn" id="adc">Hủy</button><button class="btn pr">Lưu</button></div></form></div>`;document.body.appendChild(m);
      const close=()=>m.remove();$('#adc').onclick=close;m.onclick=e=>{if(e.target===m)close()};
      $('#fadm').onsubmit=async e=>{e.preventDefault();try{const v=readProf('ad');await saveProf(r.id,v);Object.assign(r.p,v);toast('Đã lưu thông tin '+r.name);close();draw($('#mgq')?.value||'')}catch(err){msg($('#adm'),'Chưa lưu được: '+(err.message||err.code||'lỗi'))}}});
    $$('[data-ban]',B).forEach(b=>b.onclick=async()=>{const r=rows.find(x=>x.id===b.dataset.ban);try{if(r.ban)await db.doc('banned/'+r.id).delete();else await db.doc('banned/'+r.id).set({at:Date.now()});r.ban=!r.ban;BANNED[r.id]=r.ban||undefined;if(!r.ban)delete BANNED[r.id];toast((r.ban?'Đã khóa ':'Đã mở khóa ')+r.name);draw($('#mgq').value)}catch(e){toast('Chưa thực hiện được')}});
    $$('[data-del]',B).forEach(b=>b.onclick=()=>{const r=rows.find(x=>x.id===b.dataset.del);modal('Xóa tài khoản '+r.name+'?','Tên đăng nhập, mật khẩu và điểm số trên bảng xếp hạng của tài khoản này sẽ bị xóa và không khôi phục được. Học sinh có thể tạo tài khoản mới.',[['Giữ lại',''],['Xóa tài khoản','red',async()=>{try{await db.doc('profiles/'+r.id).delete();await db.doc('accounts/'+r.id).delete();await db.doc('scores/'+r.id).delete().catch(()=>{});if(FBM){await db.doc('usernames/'+r.name).delete().catch(()=>{});await db.doc('recovery/'+r.name).delete().catch(()=>{});await db.doc('banned/'+r.id).set({at:Date.now(),deleted:true}).catch(()=>{})}rows.splice(rows.indexOf(r),1);delete PROF[r.id];toast('Đã xóa '+r.name);draw($('#mgq')?.value||'')}catch(e){toast('Chưa xóa được')}}]])})};
  draw()}

/* ---- hộp thư hỏi bài ---- */
async function shrinkImg(file,max,q){const im=await new Promise((ok,no)=>{const u=URL.createObjectURL(file),i=new Image();i.onload=()=>{ok(i);setTimeout(()=>URL.revokeObjectURL(u),500)};i.onerror=no;i.src=u});
  const k=Math.min(1,max/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement('canvas');c.width=Math.round(im.naturalWidth*k);c.height=Math.round(im.naturalHeight*k);const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(im,0,0,c.width,c.height);
  return new Promise(ok=>c.toBlob(b=>ok({blob:b,url:c.toDataURL('image/jpeg',q)}),'image/jpeg',q))}
const imgSrc=x=>{if(x&&typeof x==='object'&&/^[\w-]+$/.test(x.id||''))return '/_blob/'+x.id;if(typeof x==='string'&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(x))return x;return ''};
function bubbles(list,me){return list.map(m=>`<div class="bub ${m.from===me?'me':'them'}"><div class="msgb">${m.from==='a'?'<b class="who">Thầy Tiệp</b>':''}${m.text?`<div class="bt">${esc(m.text).replace(/\n/g,'<br>')}</div>`:''}${(m.imgs||[]).map(x=>x&&typeof x==='object'&&/^fs_[A-Za-z0-9]+_[a-f0-9]+$/.test(x.id||'')?`<img data-fs="${x.id}" alt="Ảnh đính kèm" data-zoomimg>`:(imgSrc(x)?`<img src="${esc(imgSrc(x))}" alt="Ảnh đính kèm" data-zoomimg>`:'')).join('')}<time>${new Date(m.at).toLocaleString('vi-VN',{hour:'2-digit',minute:'2-digit',day:'2-digit',month:'2-digit'})}</time></div></div>`).join('')}
function composer(id){return `<form class="mcmp" id="${id}"><textarea class="inp" id="${id}t" rows="4" placeholder="Nhập câu hỏi hoặc lời nhắn. Có thể dùng công thức LaTeX trong dấu $…$"></textarea><div class="cimgs" id="${id}i"></div>
  <div class="cbar"><label class="btn"><input type="file" accept="image/*" multiple hidden id="${id}f"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-8 8"/></svg> Đính kèm ảnh</label><span class="cnt">Tối đa 4 ảnh</span><span style="flex:1"></span><button class="btn red">Gửi</button></div></form>`}
function bindComposer(id,send){const P=[];const draw=()=>{$('#'+id+'i').innerHTML=P.map((p,i)=>`<span><img src="${p.url}" alt=""><button type="button" data-rm="${i}" aria-label="Bỏ ảnh">×</button></span>`).join('');$$('#'+id+'i [data-rm]').forEach(b=>b.onclick=()=>{P.splice(+b.dataset.rm,1);draw()})};
  $('#'+id+'f').onchange=async e=>{for(const f of [...e.target.files]){if(P.length>=4){toast('Tối đa 4 ảnh mỗi lần gửi');break}if(!/^image\//.test(f.type))continue;try{P.push(await shrinkImg(f,FBM?1400:assetsCap?1600:900,FBM?.78:assetsCap?.85:.7))}catch(_){toast('Không đọc được ảnh '+f.name)}}e.target.value='';draw()};
  $('#'+id).onsubmit=async e=>{e.preventDefault();const t=$('#'+id+'t').value.trim();if(!t&&!P.length)return toast('Hãy nhập nội dung hoặc đính kèm ảnh');const b=$('#'+id+' .btn.red');b.disabled=true;b.textContent='Đang gửi…';
    try{const imgs=[];for(const p of P){if(assetsCap){const r=await assetsCap.upload(p.blob);imgs.push({id:r.id})}else imgs.push(p.url)}P.length=0;const ta=$('#'+id+'t');if(ta)ta.value='';await send({text:t.slice(0,4000),imgs,at:Date.now()})}catch(err){toast('Chưa gửi được: '+(err.message||'lỗi kết nối'))}finally{if(b.isConnected){b.disabled=false;b.textContent='Gửi';draw()}}}}
async function pushMsg(owner,m,from){const ref=db.doc('inbox/'+owner);const s=await ref.get();const d=s.exists?JSON.parse(JSON.stringify(s.data())):{msgs:[],uA:0,uU:0};d.msgs=(d.msgs||[]).concat({...m,from}).slice(-120);d.at=m.at;d.last=(m.text||'[ảnh]').slice(0,120);
  if(from==='u'){d.uA=(d.uA||0)+1;d.name=ACC?.name||d.name||''}else d.uU=(d.uU||0)+1;await ref.set(d);return d}
async function markRead(owner,field){try{const ref=db.doc('inbox/'+owner);const s=await ref.get();if(s.exists&&s.data()[field]){const d=JSON.parse(JSON.stringify(s.data()));d[field]=0;await ref.set(d)}}catch(e){}}
function zoomImgs(root){if(FBM)fsImgs(root);$$('[data-zoomimg]',root).forEach(im=>im.onclick=()=>{const m=document.createElement('div');m.className='modal';m.innerHTML=`<div class="box" style="max-width:92vw;max-height:92vh;overflow:auto;padding:10px"><img src="${esc(im.src)}" style="max-width:100%;display:block" alt=""><button class="btn" style="margin-top:8px">Đóng</button></div>`;document.body.appendChild(m);m.onclick=e=>{if(e.target===m||e.target.tagName==='BUTTON')m.remove()}})}
async function vInbox(){
  V.innerHTML=`<section class="band"><div class="wrap"><div class="ph"><div><h1>${isAdmin?'Hộp thư học sinh':'Hỏi đáp cùng thầy Tiệp'}</h1><p>${isAdmin?'Các câu hỏi học sinh gửi đến. Bấm vào một học sinh để xem và trả lời.':'Gửi bài tập cần giải hoặc câu hỏi cho thầy, có thể chụp ảnh đề bài đính kèm. Khi thầy trả lời, chuông thông báo sẽ báo cho bạn.'}</p></div></div><div id="ibx"><div class="loading">Đang tải…</div></div></div></section>`;const B=$('#ibx');
  if(!db){if(window._capsReady)needDB(B,'Hộp thư');else setTimeout(()=>{if(cur().startsWith('hoi-bai'))render()},1500);return}
  if(isAdmin){const sel=cur().split('/')[1]||'';await loadProfiles();
    const list=ADMIN_IN.slice().sort((a,b)=>(b.at||0)-(a.at||0));
    B.innerHTML=`<div class="ibg"><aside class="box thl">${list.length?list.map(t=>`<a href="#hoi-bai/${esc(t.id)}" class="${t.id===sel?'on':''}"><span class="av">${esc((PROF[t.id]?.name||t.name||'?').slice(0,1).toUpperCase())}</span><span class="tx"><b>${esc(PROF[t.id]?.name||t.name||'Học sinh')}</b><em>${esc(t.last||'')}</em></span>${t.uA?`<i class="ub">${t.uA}</i>`:''}</a>`).join(''):'<p class="cnt" style="padding:12px">Chưa có thư nào.</p>'}</aside><div class="box thv" id="thv">${sel?'<div class="loading">Đang tải…</div>':'<p class="cnt">Chọn một học sinh ở cột bên trái.</p>'}</div></div>`;
    if(sel){const ref=db.doc('inbox/'+sel);const s=await ref.get().catch(()=>null);const d=s?.exists?s.data():{msgs:[]};const T=$('#thv');if(!T)return;
      MSG_OWNER=sel;T.innerHTML=`<h3 style="margin-top:0">${esc(PROF[sel]?.name||d.name||'Học sinh')}</h3><div class="thr" id="thr">${bubbles(d.msgs||[],'a')||'<p class="cnt">Chưa có tin nhắn.</p>'}</div>${composer('rpl')}`;
      typeset(T);zoomImgs(T);const th=$('#thr');th.scrollTop=th.scrollHeight;
      bindComposer('rpl',async m=>{await pushMsg(sel,m,'a');toast('Đã gửi trả lời');vInbox()});if(d.uA)markRead(sel,'uA')}
    return}
  if(!ACC){B.innerHTML=`<div class="empty"><h2 style="font-size:24px;color:var(--ink)">Hãy đăng nhập để gửi câu hỏi</h2><p>Thầy cần biết câu hỏi là của ai để trả lời đúng người.</p><div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap"><a class="btn red" href="#tai-khoan" onclick="sessionStorage.setItem('acctab','in')">Đăng nhập</a><a class="btn" href="#tai-khoan" onclick="sessionStorage.setItem('acctab','up')">Tạo tài khoản</a></div></div>`;return}
  let d=INBOX;if(!d){try{const s=await db.doc('inbox/'+uid).get();d=s.exists?s.data():{msgs:[]}}catch(e){d={msgs:[]}}}
  MSG_OWNER=uid;B.innerHTML=`<div class="box thv solo"><div class="thr" id="thr">${(d.msgs||[]).length?bubbles(d.msgs,'u'):'<div class="cnt" style="text-align:center;padding:30px 10px">Chưa có tin nhắn. Hãy gửi câu hỏi đầu tiên cho thầy!</div>'}</div>${composer('ask')}</div>`;
  typeset(B);zoomImgs(B);const th=$('#thr');th.scrollTop=th.scrollHeight;
  bindComposer('ask',async m=>{INBOX=await pushMsg(uid,m,'u');toast('Đã gửi câu hỏi cho thầy');vInbox()});if(d.uU)markRead(uid,'uU')}

/* ---- chuông thông báo ---- */
function notiList(){const L=[];
  if(isAdmin){const n=ADMIN_IN.filter(t=>t.uA);if(n.length)L.push({ic:'mail',t:`${n.reduce((a,t)=>a+t.uA,0)} tin nhắn mới từ ${n.length} học sinh`,h:'#hoi-bai'+(n.length===1?'/'+n[0].id:''),at:Math.max(...n.map(t=>t.at||0)),hot:1})}
  else if(INBOX?.uU)L.push({ic:'mail',t:'Thầy Tiệp đã trả lời câu hỏi của bạn',h:'#hoi-bai',at:INBOX.at||0,hot:1});
  const it=unsavedItems();if(it.length)L.push({ic:'save',t:`Bạn có ${it.length} mục chưa lưu`,h:'#chua-luu',at:0});
  const seen=LS.get('seenE',null),ids=allE().filter(e=>!e.gen&&!e.custom).map(e=>e.id);
  if(seen){const nw=allE().filter(e=>!e.gen&&ids.includes(e.id)&&!seen.includes(e.id)).slice(0,6);nw.forEach(e=>L.push({ic:'new',t:'Đề mới: '+e.title,h:'#de-'+e.id,at:1,nw:1}))}else if(ids.length)LS.set('seenE',ids);
  if(db&&!ACC&&!isAdmin)L.push({ic:'user',t:'Tạo tài khoản để lưu điểm và hỏi bài thầy',h:'#tai-khoan',at:0});
  return L}
function updBell(){const b=$('#bellb');if(!b)return;const L=notiList(),n=L.filter(x=>x.hot||x.nw).length;const c=$('#belln');c.textContent=n>9?'9+':n;c.classList.toggle('z',!n);
  const ICO={mail:'<path d="M3 6h18v12H3z"/><path d="M3 7l9 6 9-6"/>',save:'<path d="M5 3h11l3 3v15H5z"/><path d="M8 3v5h8V3M8 21v-6h8v6"/>',new:'<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>',user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'};
  $('#bellp').innerHTML=`<div class="bh"><b>Thông báo</b>${L.some(x=>x.nw)?'<button type="button" id="bclr">Đánh dấu đã xem</button>':''}</div>`+(L.length?L.map(x=>`<a href="${x.h}" class="${x.hot||x.nw?'hot':''}"><i><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${ICO[x.ic]}</svg></i><span>${esc(x.t)}</span></a>`).join(''):'<div class="bx">Không có thông báo mới.</div>');
  const cl=$('#bclr');if(cl)cl.onclick=e=>{e.stopPropagation();LS.set('seenE',allE().filter(x=>!x.gen).map(x=>x.id));updBell()}}
(function(){const b=$('#bellb'),p=$('#bellp');if(!b)return;b.onclick=e=>{e.stopPropagation();updBell();p.classList.toggle('on')};p.addEventListener('click',e=>{const a=e.target.closest('a');if(a){p.classList.remove('on');if(/^#de-/.test(a.getAttribute('href'))){const s=LS.get('seenE',[]);s.push(a.getAttribute('href').slice(4));LS.set('seenE',s)}}});document.addEventListener('click',e=>{if(!e.target.closest('#bellw'))p.classList.remove('on')})})();
async function hookAcct(){window._capsReady=true;
  if(!FBM){try{isAdmin=!!(await user?.isOwner?.())}catch(e){isAdmin=false}
  try{assetsCap=await window.claude?.use?.('assets')}catch(e){assetsCap=null}}
  if(ACC&&ACC.uid!==uid)setAcc(null);updAcct();
  if(db){loadProfiles().then(()=>{if(ACC&&BANNED[ACC.uid]){setAcc(null);toast('Tài khoản của bạn đang bị khóa')}if(cur()==='xep-hang')render()});
    if(isAdmin){try{db.collection('inbox').onSnapshot(s=>{ADMIN_IN=s.docs.map(d=>{const x=d.data();return{id:d.id,at:x.at||0,last:String(x.last||''),uA:+x.uA||0,name:String(x.name||'')}});updBell();if(cur().startsWith('hoi-bai')&&!document.activeElement?.closest?.('.mcmp'))vInbox()},()=>{})}catch(e){}}
    else if(uid){try{db.doc('inbox/'+uid).onSnapshot(s=>{const old=INBOX?.uU||0;INBOX=s.exists?s.data():null;updBell();if((INBOX?.uU||0)>old&&old>=0&&INBOX)toast('Thầy Tiệp vừa trả lời câu hỏi của bạn');if(cur()==='hoi-bai'&&!document.activeElement?.closest?.('.mcmp'))vInbox()},()=>{})}catch(e){}}}
  updBell();if(['tai-khoan','hoi-bai','quan-ly'].includes(cur().split('/')[0]))render()}

/* ================= CHẾ ĐỘ WEBSITE RIÊNG (Firebase) ================= */
let FBM=!!(window.TIEP_FB&&window.TIEP_FB.apiKey),FBERR='';let fbAuth=null,MSG_OWNER=null;
/* đọc firebase-config.js dạng chữ: chấp nhận cả khi dán nguyên đoạn mã Firebase (import…, const firebaseConfig = {…}) */
async function fbDetect(){if(FBM||window.claude?.use||location.protocol==='file:'||/claude|claudeusercontent/.test(location.hostname))return;
  let t='';try{const r=await fetch('firebase-config.js',{cache:'no-store'});if(!r.ok){FBERR='Không tìm thấy file firebase-config.js trên máy chủ.';return}t=await r.text()}catch(e){return}
  t=t.replace(/\/\*[\s\S]*?\*\//g,'').replace(/(^|[^:])\/\/.*$/gm,'$1');
  const g=k=>{const m=t.match(new RegExp('["\']?'+k+'["\']?\\s*:\\s*["\'`]([^"\'`]+)["\'`]'));return m?m[1].trim():''};
  const c={apiKey:g('apiKey'),authDomain:g('authDomain'),projectId:g('projectId'),storageBucket:g('storageBucket'),messagingSenderId:g('messagingSenderId'),appId:g('appId')};
  if(!c.apiKey){FBERR='File firebase-config.js chưa có apiKey.';window.TIEP_FB=window.TIEP_FB||{};return}
  c.admin=g('admin')||'thaytiepadmin';c.emailDomain=g('emailDomain')||'hs.tiepmath.io.vn';Object.keys(c).forEach(k=>{if(!c[k])delete c[k]});window.TIEP_FB=c;FBM=true}
const FBV='10.12.2',FBDOM=()=>(window.TIEP_FB.emailDomain||'hs.tiepmath.io.vn'),FBADMIN=()=>nkey(window.TIEP_FB.admin||'thaytiepadmin');
const fbMail=u=>nkey(u)+'@'+FBDOM();
async function fbInit(){
  for(const m of['app','auth','firestore'])await loadLib(`https://www.gstatic.com/firebasejs/${FBV}/firebase-${m}-compat.js`);
  const cfg={...window.TIEP_FB};delete cfg.admin;delete cfg.emailDomain;
  if(!firebase.apps.length)firebase.initializeApp(cfg);fbAuth=firebase.auth();db=firebase.firestore();
  const u=await new Promise(ok=>{const off=fbAuth.onAuthStateChanged(x=>{off();ok(x)})});
  uid=u?u.uid:null;const name=u?String(u.email||'').split('@')[0]:'';
  isAdmin=!!u&&name===FBADMIN();canEdit=isAdmin;
  if(u){if(!ACC||ACC.uid!==u.uid)LS.set('acct',ACC={uid:u.uid,name,at:Date.now()})}else if(ACC){ACC=null;LS.set('acct',null)}
  assetsCap={upload:async blob=>{const owner=MSG_OWNER||uid;const d=await new Promise(ok=>{const r=new FileReader();r.onload=()=>ok(r.result);r.readAsDataURL(blob)});const rid=rnd().slice(0,16);await db.doc('inbox/'+owner+'/imgs/'+rid).set({d,at:Date.now()});return{id:'fs_'+owner+'_'+rid}}}}
/* mã hóa phục hồi mật khẩu bằng câu hỏi phụ */
const b64=a=>btoa(String.fromCharCode(...new Uint8Array(a))),unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function kdfKey(pass,salt){const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(pass),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',salt:new TextEncoder().encode(salt),iterations:200000,hash:'SHA-256'},k,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
async function aesKey(raw){return crypto.subtle.importKey('raw',raw,{name:'AES-GCM'},false,['encrypt','decrypt'])}
async function seal(key,bytes){const iv=crypto.getRandomValues(new Uint8Array(12));const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,bytes);return b64(iv)+'.'+b64(ct)}
async function open_(key,s){const[iv,ct]=s.split('.');return new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(iv)},key,unb64(ct)))}
const ansKey=(a1,a2,salt)=>kdfKey(nans(a1)+'|'+nans(a2),salt);
const fbErr=e=>{const c=e&&e.code||'';return{'auth/wrong-password':'Mật khẩu chưa đúng.','auth/invalid-credential':'Mật khẩu chưa đúng.','auth/invalid-login-credentials':'Mật khẩu chưa đúng.','auth/user-not-found':'Tên đăng nhập không tồn tại.','auth/too-many-requests':'Bạn nhập sai quá nhiều lần, hãy đợi vài phút rồi thử lại.','auth/network-request-failed':'Không có kết nối mạng.','auth/weak-password':'Mật khẩu cần ít nhất 6 kí tự.','auth/email-already-in-use':'Tên đăng nhập này đã có người dùng.','permission-denied':'Không có quyền thực hiện thao tác này.'}[c]||(e&&e.message)||'Lỗi không xác định'};
async function fbRegister(u,pw,q1,q2,a1,a2,pf={}){
  if((await db.doc('usernames/'+u).get()).exists)throw{message:'Tên đăng nhập này đã có người dùng.'};
  const cr=await fbAuth.createUserWithEmailAndPassword(fbMail(u),pw);const id=cr.user.uid;
  try{await db.doc('usernames/'+u).set({uid:id,at:Date.now()})}catch(e){await cr.user.delete().catch(()=>{});throw{message:'Tên đăng nhập vừa có người dùng, hãy chọn tên khác.'}}
  const DK=crypto.getRandomValues(new Uint8Array(32)),dk=await aesKey(DK),saltR=rnd(),saltP=rnd();
  await db.doc('recovery/'+u).set({uid:id,q1,q2,saltR,wrapA:await seal(await ansKey(a1,a2,saltR),DK),encPw:await seal(dk,new TextEncoder().encode(pw)),at:Date.now()});
  await db.doc('accounts/'+id).set({saltP,wrapP:await seal(await kdfKey(pw,saltP),DK),at:Date.now()});
  await db.doc('profiles/'+id).set({name:u,key:u,at:Date.now(),...pf});return id}
async function fbReset(u,a1,a2,npw){const r=await db.doc('recovery/'+u).get();if(!r.exists)throw{message:'Tên đăng nhập không tồn tại.'};const d=r.data();
  let DK;try{DK=await open_(await ansKey(a1,a2,d.saltR),d.wrapA)}catch(e){throw{message:'Câu trả lời câu hỏi phụ chưa đúng.'}}
  const dk=await aesKey(DK),old=new TextDecoder().decode(await open_(dk,d.encPw));const cr=await fbAuth.signInWithEmailAndPassword(fbMail(u),old);
  await cr.user.updatePassword(npw);await fbRewrap(u,cr.user.uid,DK,npw)}
async function fbRewrap(u,id,DK,npw){const dk=await aesKey(DK);const r=JSON.parse(JSON.stringify((await db.doc('recovery/'+u).get()).data()));r.encPw=await seal(dk,new TextEncoder().encode(npw));r.at2=Date.now();await db.doc('recovery/'+u).set(r);
  const saltP=rnd();await db.doc('accounts/'+id).set({saltP,wrapP:await seal(await kdfKey(npw,saltP),DK),at:Date.now()})}
async function fbChangePw(old,npw){const u=fbAuth.currentUser;const cred=firebase.auth.EmailAuthProvider.credential(u.email,old);await u.reauthenticateWithCredential(cred);
  const a=(await db.doc('accounts/'+u.uid).get()).data();const DK=await open_(await kdfKey(old,a.saltP),a.wrapP);await u.updatePassword(npw);await fbRewrap(ACC.name,u.uid,DK,npw)}
function fbAccount(W){
  if(ACC)return accHome(W);
  const tab=sessionStorage.getItem('acctab')||'in';const go=()=>{sessionStorage.setItem('acctab','in');location.reload()};
  W.innerHTML=`<div class="acard"><div class="ahead">${$('.brand svg')?.outerHTML||''}<div><h1>${tab==='up'?'Tạo tài khoản':tab==='fg'?'Lấy lại mật khẩu':'Đăng nhập'}</h1><p>Tài khoản Tiệp Math dùng để lưu điểm, hiện tên trên bảng xếp hạng và gửi câu hỏi cho thầy.</p></div></div>
    <div class="atabs"><button data-t="in" class="${tab==='in'?'on':''}">Đăng nhập</button><button data-t="up" class="${tab==='up'?'on':''}">Tạo tài khoản</button><button data-t="fg" class="${tab==='fg'?'on':''}">Quên mật khẩu</button></div><div id="af"></div></div>`;
  $$('.atabs button',W).forEach(b=>b.onclick=()=>{sessionStorage.setItem('acctab',b.dataset.t);vAccount()});const F=$('#af',W);
  if(tab==='in'){F.innerHTML=`<form id="fin">${fld('lu','Tên đăng nhập','text','autocomplete="username" required')}${fld('lp','Mật khẩu','password','autocomplete="current-password" required')}<div class="amsg" id="lm"></div><button class="btn red wide">Đăng nhập</button></form>`;
    $('#fin').onsubmit=async e=>{e.preventDefault();const m=$('#lm'),b=$('#fin .btn'),u=nkey($('#lu').value);b.disabled=true;msg(m,'Đang kiểm tra…',true);
      try{const n=await db.doc('usernames/'+u).get();if(!n.exists)return msg(m,'Tên đăng nhập không tồn tại.');if((await db.doc('banned/'+n.data().uid).get()).exists)return msg(m,'Tài khoản này đã bị khóa. Liên hệ thầy Tiệp để được mở lại.');
        await fbAuth.signInWithEmailAndPassword(fbMail(u),$('#lp').value);go()}catch(err){msg(m,fbErr(err))}finally{b.disabled=false}}}
  if(tab==='up'){const qs=(id,def)=>`<select class="inp" id="${id}">${SECQ.map((q,i)=>`<option value="${i}" ${i===def?'selected':''}>${q}</option>`).join('')}</select>`;
    F.innerHTML=`<form id="fup" autocomplete="off"><div class="fld"><label class="lbl" for="ru">Tên đăng nhập</label><input class="inp" id="ru" required maxlength="20" placeholder="3–20 kí tự: chữ thường không dấu, số, _ hoặc ."><div class="hint" id="rum"></div></div>
      <div class="row2">${fld('rp','Mật khẩu','password','minlength="6" required autocomplete="new-password" placeholder="Ít nhất 6 kí tự"')}${fld('rp2','Nhập lại mật khẩu','password','required autocomplete="new-password"')}</div>
      <div class="fld"><label class="lbl" for="q1">Câu hỏi phụ 1 (dùng khi quên mật khẩu)</label>${qs('q1',0)}<input class="inp" id="a1" required placeholder="Câu trả lời" style="margin-top:6px"></div>
      <div class="fld"><label class="lbl" for="q2">Câu hỏi phụ 2</label>${qs('q2',1)}<input class="inp" id="a2" required placeholder="Câu trả lời" style="margin-top:6px"></div>
      <details class="optf"><summary>Thông tin thêm <em>(không bắt buộc, có thể bổ sung sau)</em></summary>${profFields({},'rg')}</details>
      <div class="amsg" id="rm"></div><button class="btn red wide">Tạo tài khoản</button></form>`;
    let tm;const chk=async()=>{const v=$('#ru').value,m=$('#rum');if(!v){m.textContent='';return}if(!okName(v)){m.className='hint bad';m.textContent='Chỉ dùng 3–20 kí tự: chữ thường không dấu, số, dấu _ hoặc dấu chấm.';return}
      m.className='hint';m.textContent='Đang kiểm tra…';let ex=false;try{ex=(await db.doc('usernames/'+nkey(v)).get()).exists}catch(e){}if($('#ru').value!==v)return;m.className='hint '+(ex?'bad':'ok');m.textContent=ex?'✗ Tên này đã có người dùng, hãy chọn tên khác.':'✓ Tên đăng nhập dùng được.'};
    $('#ru').oninput=()=>{clearTimeout(tm);tm=setTimeout(chk,350)};
    $('#fup').onsubmit=async e=>{e.preventDefault();const m=$('#rm');const u=nkey($('#ru').value),p1=$('#rp').value,p2=$('#rp2').value,q1=+$('#q1').value,q2=+$('#q2').value,a1=$('#a1').value,a2=$('#a2').value;
      if(!okName(u))return msg(m,'Tên đăng nhập chưa hợp lệ.');if(p1.length<6)return msg(m,'Mật khẩu cần ít nhất 6 kí tự.');if(p1!==p2)return msg(m,'Hai lần nhập mật khẩu chưa khớp.');if(q1===q2)return msg(m,'Hãy chọn hai câu hỏi phụ khác nhau.');if(!nans(a1)||!nans(a2))return msg(m,'Hãy trả lời cả hai câu hỏi phụ.');let pf;try{pf=readProf('rg')}catch(er){return msg(m,er.message)}
      const b=$('#fup .btn');b.disabled=true;msg(m,'Đang tạo tài khoản…',true);
      try{await fbRegister(u,p1,SECQ[q1],SECQ[q2],a1,a2,pf);toast('Đã tạo tài khoản '+u);go()}catch(err){msg(m,'Chưa tạo được tài khoản: '+fbErr(err))}finally{b.disabled=false}}}
  if(tab==='fg'){F.innerHTML=`<form id="ffg">${fld('fu','Tên đăng nhập','text','required')}<div id="fq"></div><div class="amsg" id="fm"></div><button class="btn red wide" id="fgo">Tiếp tục</button></form>`;let rec=null;
    $('#ffg').onsubmit=async e=>{e.preventDefault();const m=$('#fm'),u=nkey($('#fu').value);
      try{if(!rec){const r=await db.doc('recovery/'+u).get();if(!r.exists)return msg(m,'Tên đăng nhập không tồn tại.');rec=r.data();$('#fu').disabled=true;
          $('#fq').innerHTML=fld('fa1',esc(rec.q1),'text','required')+fld('fa2',esc(rec.q2),'text','required')+`<div class="row2">${fld('fn1','Mật khẩu mới','password','minlength="6" required')}${fld('fn2','Nhập lại mật khẩu mới','password','required')}</div>`;$('#fgo').textContent='Đặt lại mật khẩu';m.textContent='';return}
        if($('#fn1').value.length<6)return msg(m,'Mật khẩu mới cần ít nhất 6 kí tự.');if($('#fn1').value!==$('#fn2').value)return msg(m,'Hai lần nhập mật khẩu chưa khớp.');
        msg(m,'Đang kiểm tra…',true);await fbReset(u,$('#fa1').value,$('#fa2').value,$('#fn1').value);toast('Đã đặt lại mật khẩu');go()}catch(err){msg(m,fbErr(err))}}}}
async function fsImgs(root){for(const im of $$('img[data-fs]',root||document)){const[,o,r]=im.dataset.fs.split('_');try{const s=await db.doc('inbox/'+o+'/imgs/'+r).get();const d=s.exists?s.data().d:'';if(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(d))im.src=d}catch(e){}im.removeAttribute('data-fs')}}

/* ---------- tìm kiếm ---------- */
const nrm=s=>(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[đĐ]/g,'d').toLowerCase();
const SYN=[[/\bky\b/g,'ki'],[/\bgk\s*(\d)/g,'giua ki $1'],[/\bhk\s*(\d)/g,'hoc ki $1'],[/\bck\s*(\d)/g,'cuoi ki $1'],[/\bthpt\s*qg\b/g,'thpt quoc gia'],[/\bdh\b/g,'dai hoc'],[/\bdhv\b/g,'dai hoc vinh'],[/\bki ii\b/g,'ki 2'],[/\bki i\b/g,'ki 1']];
const snrm=s=>{let t=' '+nrm(s).replace(/[–—\-_/.()]+/g,' ').replace(/\s+/g,' ')+' ';SYN.forEach(([a,b])=>t=t.replace(a,b));return t.replace(/\s+/g,' ')};
function eHay(e){let x=[e.title,e.topic,e.note||'','toan '+e.grade,'lop '+e.grade,'khoi '+e.grade];const p=ePath(e);
  if(p){for(let i=1;i<=p.length;i++){try{x.push(nodeName(eTree(e),p.slice(0,i)))}catch(_){}}if(eTree(e)==='t'&&p[2]){x.push(TRB[p[2]]||'');x.push((nodeName('t',p.slice(0,3))||'').replace(/^THPT\s*/i,''))}if(p[1]==='hoc-ki-1'||p[1]==='hoc-ki-2')x.push('cuoi ki '+p[1].slice(-1)+' cuoi hoc ki')}
  if(e.kind)x.push(KIND[e.kind]||'');return snrm(x.join(' | '))}
function qTerms(q){return String(q).split(/[,;]+/).map(t=>snrm(t).trim()).filter(Boolean)}
function termHit(h,t){if(/^(hoc ki|ki) \d/.test(t)&&!/giua/.test(t)){const re=new RegExp('(^|[^a])( giua)? '+t.replace(/ /g,' '),'g');let ok=false,m;while((m=re.exec(h)))if(!m[2]){ok=true;break}return ok}if(h.includes(' '+t)||h.includes(t))return true;const w=t.split(' ').filter(Boolean);return w.length>1&&w.every(x=>h.includes(' '+x))}
function searchE(q){const ts=qTerms(q);if(!ts.length)return[];return allE().filter(e=>{const h=eHay(e);return ts.every(t=>termHit(h,t))}).sort((a,b)=>(a.gen?1:0)-(b.gen?1:0)||String(b.title).localeCompare(String(a.title),'vi'))}
function searchQ(q){const t=nrm(q).replace(/[,;]/g,' ').split(/\s+/).filter(Boolean);if(!t.length)return[];return allQ().filter(x=>{const h=nrm((x.stem_tex||x.stem||'')+' '+(x.opts_tex||[]).join(' ')+' '+x.sub);return t.every(w=>h.includes(w))})}
(function(){const f=$('#srch'),i=$('#sq'),r=$('#sres');let tm;
  $('#sbtn').onclick=()=>{const o=!f.classList.contains('open');f.classList.toggle('open',o);if(o)setTimeout(()=>i.focus(),60)};
  const show=()=>{const q=i.value.trim();if(q.length<2){r.classList.remove('on');return}const es=searchE(q).slice(0,6),nq=searchQ(q).length;
    r.innerHTML=(es.length?es.map(e=>`<a href="#de-${esc(e.id)}"><i>${e.grade}</i><span><b>${esc(e.title)}</b><em>${esc(e.topic)}</em></span></a>`).join(''):'<div class="sx">Không có đề nào khớp</div>')+`<a class="all" href="#tim-kiem/${encodeURIComponent(q)}">Xem tất cả kết quả · ${nq} câu hỏi</a>`;r.classList.add('on')};
  i.addEventListener('input',()=>{clearTimeout(tm);tm=setTimeout(show,160)});i.addEventListener('focus',show);
  f.addEventListener('submit',e=>{e.preventDefault();const q=i.value.trim();if(q){r.classList.remove('on');f.classList.remove('open');i.blur();location.hash='tim-kiem/'+encodeURIComponent(q)}});
  r.addEventListener('click',e=>{if(e.target.closest('a')){r.classList.remove('on');f.classList.remove('open')}});
  document.addEventListener('click',e=>{if(!e.target.closest('#srch'))f.classList.remove('open')});
  addEventListener('keydown',e=>{if(e.key==='Escape')f.classList.remove('open');if(e.key==='/'&&!/INPUT|TEXTAREA/.test(document.activeElement.tagName)){e.preventDefault();f.classList.add('open');i.focus()}})})();
function vSearch(){const q=decodeURIComponent(cur().split('/').slice(1).join('/')||'');const es=searchE(q),qs=searchQ(q),lim=+(sessionStorage.getItem('slim')||30);
  V.innerHTML=`<section class="band"><div class="wrap"><div class="ph"><div><h1>Kết quả tìm kiếm</h1><p>${qTerms(q).length>1?'Đề thỏa mãn đồng thời: '+String(q).split(/[,;]+/).filter(x=>x.trim()).map(x=>`<span class="tchip">${esc(x.trim())}</span>`).join(' + '):'“'+esc(q)+'”'} · ${es.length} đề thi · ${qs.length} câu hỏi</p></div></div>
   <form class="sbig" id="sbig"><input class="inp" id="sq2" value="${esc(q)}" placeholder="Nhập đề thi hoặc tên trường mà bạn muốn tìm kiếm, ví dụ: giữa kì, huỳnh thúc kháng"><button class="btn pr">Tìm</button></form>
   ${es.length?`<h2 class="sec">Đề thi</h2><div class="sheets st">${es.slice(0,48).map(sheetCard).join('')}</div>`:''}
   ${qs.length?`<h2 class="sec">Câu hỏi</h2><div class="st">${qs.slice(0,lim).map(x=>{const e=allE().find(z=>z.id===x.exam);return qHTML(x,{add:true})+(e?`<div class="qfrom">Thuộc đề: <a href="#de-${esc(e.id)}">${esc(e.title)}</a></div>`:'')}).join('')}</div>${qs.length>lim?`<div style="text-align:center;margin:18px 0"><button class="btn" id="smore">Xem thêm câu hỏi</button></div>`:''}`:''}
   ${!es.length&&!qs.length?`<div class="empty"><h2 style="font-size:24px;color:var(--ink)">Không tìm thấy kết quả</h2><p>Thử từ khóa ngắn hơn, ví dụ “tiệm cận”, “Huỳnh Thúc Kháng”, “giữa kì 1”.</p></div>`:''}</div></section>`;
  $('#sbig').onsubmit=e=>{e.preventDefault();sessionStorage.setItem('slim',30);const v=$('#sq2').value.trim();if(v)location.hash='tim-kiem/'+encodeURIComponent(v)};
  if($('#smore'))$('#smore').onclick=()=>{sessionStorage.setItem('slim',lim+30);render()};
  if($('#sq'))$('#sq').value=q}

/* ---------- helpers on data ---------- */
const allQ=()=>D.questions.concat(customQ);
const allE=()=>{const seen=new Set();return D.exams.concat(customE).filter(e=>e&&!seen.has(e.id)&&seen.add(e.id))};
function grades(){return [9,10,11,12]}
function topicsOf(g){const m={};allQ().filter(q=>!g||q.grade===g).forEach(q=>m[q.topic]=(m[q.topic]||0)+1);return m}
function subsOf(g,t){const m={};allQ().filter(q=>(!g||q.grade===g)&&(!t||q.topic===t)).forEach(q=>m[q.sub]=(m[q.sub]||0)+1);return m}

/* ---------- HOME ---------- */
function ah(x,y,a,l=10){const c=Math.cos,s=Math.sin;return `M${(x-l*c(a-.45)).toFixed(1)} ${(y-l*s(a-.45)).toFixed(1)}L${x} ${y}L${(x-l*c(a+.45)).toFixed(1)} ${(y-l*s(a+.45)).toFixed(1)}`}
function chalkSVG(){
  const d=(t,del,cls='')=>`pathLength="1" class="s ${cls}" style="animation-delay:${del}s;--dl:${del}s"`;
  // cubic
  let cub='';for(let x=-2.1;x<=2.1001;x+=0.05){const X=115+x*42,Y=82-(x*x*x-3*x)*17;cub+=(cub?'L':'M')+X.toFixed(1)+' '+Y.toFixed(1)}
  const P=[121.2,93.8];
  return `<svg class="chalk" viewBox="0 0 560 410" role="img" aria-label="Hình vẽ phấn: xúc xắc, lá bài và đồng xu; hệ trục Oxyz với vectơ u; biểu đồ cột; đồ thị hàm số bậc ba">
   <g transform="translate(16,14)">
    <path ${d(0,0,'fl f-face')} d="M20 40 H82 V102 H20 Z"/><path ${d(0,.15,'fl f-top')} d="M20 40 L38 26 H100 L82 40 Z"/><path ${d(0,.3,'fl f-side')} d="M100 26 V88 L82 102 V40 Z"/>
    ${[[34,54],[68,54],[51,71],[34,88],[68,88]].map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="4.6" class="pip" style="animation-delay:${.6+i*.08}s"/>`).join('')}
    <ellipse cx="60" cy="33" rx="5.5" ry="2.6" class="pip" style="animation-delay:1s"/><ellipse cx="88" cy="50" rx="2.4" ry="4.4" class="pip" style="animation-delay:1.05s"/><ellipse cx="94" cy="78" rx="2.4" ry="4.4" class="pip" style="animation-delay:1.1s"/>
    <g transform="rotate(10 160 66)"><path ${d(0,.4,'fl f-card')} d="M135 22 H183 Q190 22 190 29 V101 Q190 108 183 108 H135 Q128 108 128 101 V29 Q128 22 135 22 Z"/>
     <text x="134" y="42" style="animation-delay:1s;font-style:normal;font-weight:700">A</text><text x="174" y="103" style="animation-delay:1s;font-style:normal;font-weight:700">A</text>
     <path ${d(0,.9,'r fl f-heart')} d="M159 80 C142 68 146 54 153 54 C156 54 158 56 159 59 C160 56 162 54 165 54 C172 54 176 68 159 80 Z"/></g>
    <circle ${d(0,.55,'fl f-coin')} cx="62" cy="152" r="27"/><circle ${d(0,.75)} cx="62" cy="152" r="20"/><text x="56" y="159" style="animation-delay:1.2s;font-style:normal;font-weight:700;font-size:20px">1</text>
    <text x="104" y="160" style="animation-delay:1.4s">P(A) = ½</text>
   </g>
   <g transform="translate(290,14)">
    <path ${d(0,.2)} d="M90 132 L14 200"/><path ${d(0,.25)} d="M90 132 L236 132"/><path ${d(0,.3)} d="M90 132 L90 6"/>
    <path ${d(0,.9)} d="${ah(14,200,Math.atan2(68,-76))}"/><path ${d(0,.9)} d="${ah(236,132,0)}"/><path ${d(0,.9)} d="${ah(90,6,-Math.PI/2)}"/>
    <path ${d(0,1.1,'dash')} d="M${P[0]} ${P[1]} V169.4 L48.2 169.4 M121.2 169.4 L163 132"/>
    <path ${d(0,1.3,'r')} d="M90 132 L${P[0]} ${P[1]}"/><path ${d(0,1.7,'r')} d="${ah(P[0],P[1],Math.atan2(P[1]-132,P[0]-90),11)}"/>
    <circle cx="90" cy="132" r="3" class="pip" style="animation-delay:.5s"/>
    <text x="2" y="214" style="animation-delay:1.2s">x</text><text x="232" y="152" style="animation-delay:1.2s">y</text><text x="98" y="14" style="animation-delay:1.2s">z</text><text x="70" y="128" style="animation-delay:1.2s">O</text>
    <text x="128" y="90" style="animation-delay:1.8s">u</text><path ${d(0,1.9)} d="M126 74 H140 ${ah(140,74,0,5).replace('M','M')}" style="animation-delay:1.9s;stroke-width:1.6"/>
   </g>
   <g transform="translate(24,238)">
    <path ${d(0,.5)} d="M0 140 H236"/><path ${d(0,.5)} d="M0 140 V6"/><path ${d(0,1)} d="${ah(236,140,0)}"/><path ${d(0,1)} d="${ah(0,6,-Math.PI/2)}"/>
    ${[[38,.8],[72,.92],[110,1.04],[84,1.16],[46,1.28]].map(([h,dl],i)=>`<path ${d(0,dl,'fl f-bar'+(i===2?' f-bar2':''))} d="M${14+i*42} 140 V${140-h} H${50+i*42} V140 Z"/>`).join('')}
   </g>
   <g transform="translate(300,236)">
    <path ${d(0,.6)} d="M4 82 H234"/><path ${d(0,.6)} d="M115 164 V4"/><path ${d(0,1)} d="${ah(234,82,0)}"/><path ${d(0,1)} d="${ah(115,4,-Math.PI/2)}"/>
    <path ${d(0,1.1,'dash')} d="M73 48 V82 M73 48 H115 M157 116 V82 M157 116 H115"/>
    <path ${d(0,1.2,'r')} d="${cub}"/>
    <circle cx="73" cy="48" r="3.6" class="pip" style="animation-delay:2.1s"/><circle cx="157" cy="116" r="3.6" class="pip" style="animation-delay:2.2s"/><circle cx="115" cy="82" r="3" class="pip" style="animation-delay:2.3s"/>
    <text x="150" y="30" style="animation-delay:2.3s">y = x³ − 3x</text><text x="224" y="100" style="animation-delay:1.2s">x</text><text x="122" y="14" style="animation-delay:1.2s">y</text>
   </g></svg>`}
const HOB=[
 ['Giải toán','<svg viewBox="0 0 48 48"><rect x="8" y="8" width="26" height="32" rx="3" class="hf1"/><path d="M13 17h16M13 23h16M13 29h10" class="hl"/><g class="h-pen"><path d="M30 34l10-14 4 3-10 14-5 1z" class="hf2"/></g></svg>'],
 ['Lập trình','<svg viewBox="0 0 48 48"><rect x="5" y="9" width="38" height="26" rx="3" class="hf1"/><path d="M17 18l-5 4 5 4M31 18l5 4-5 4M26 16l-4 12" class="hl"/><rect x="18" y="38" width="12" height="3" rx="1.5" class="hf3"/><rect x="33" y="27" width="5" height="2" class="h-cur"/></svg>'],
 ['Cờ vua','<svg viewBox="0 0 48 48"><ellipse cx="24" cy="43" rx="12" ry="2.5" class="hsh"/><g class="h-bob"><circle cx="24" cy="13" r="6" class="hf2"/><path d="M19 21h10l-2 4 4 11H17l4-11z" class="hf2"/><rect x="14" y="36" width="20" height="5" rx="2" class="hf2"/></g></svg>'],
 ['Cầu lông','<svg viewBox="0 0 48 48"><g class="h-swing"><path d="M14 8l20 0-6 22h-8z" class="hf1"/><path d="M19 8l3 22M24 8v22M29 8l-3 22" class="hl"/><path d="M17 15h14M18.5 22h11" class="hl"/><path d="M20 30h8v3a4 4 0 0 1-8 0z" class="hf3"/></g></svg>'],
 ['Bóng đá','<svg viewBox="0 0 48 48"><ellipse cx="24" cy="44" rx="11" ry="2.4" class="hsh"/><g class="h-spin"><clipPath id="fbc"><circle cx="24" cy="24" r="15"/></clipPath><circle cx="24" cy="24" r="15" class="hf1"/><g clip-path="url(#fbc)"><path d="M24 17l6.2 4.5-2.4 7.3h-7.6l-2.4-7.3z" class="hf2"/><path d="M24 17V10M30.2 21.5l6.6-2.2M27.8 28.8l4.1 5.7M20.2 28.8l-4.1 5.7M17.8 21.5l-6.6-2.2" class="hl"/><path d="M19 6h10l2 4-7 2-7-2z M39 17l3 9-4 3-3-6z M34 38l-8 4-2-4 5-5z M14 38l8 4 2-4-5-5z M9 17l-3 9 4 3 3-6z" class="hf2"/></g><circle cx="24" cy="24" r="15" fill="none" stroke="var(--ink)" stroke-width="2.2"/></g></svg>'],
 ['Billiards','<svg viewBox="0 0 48 48"><ellipse cx="24" cy="44" rx="11" ry="2.4" class="hsh"/><g class="h-roll"><circle cx="24" cy="25" r="15" class="hf2"/><circle cx="24" cy="21" r="6.5" class="hf4"/><text x="24" y="24.6" text-anchor="middle" class="h8">8</text></g></svg>']];
function teacherSVG(){return `<svg class="teach" viewBox="0 0 260 230" role="img" aria-label="Hình minh họa thầy giáo giảng xác suất có điều kiện P(A|B) = P(AB)/P(B) bên bảng">
  <defs><linearGradient id="tbd" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#21463c"/><stop offset="1" stop-color="#173029"/></linearGradient></defs>
  <ellipse cx="130" cy="214" rx="110" ry="9" fill="#00000022"/>
  <rect x="104" y="18" width="146" height="104" rx="8" fill="#8a5a2b"/><rect x="110" y="24" width="134" height="92" rx="5" fill="url(#tbd)"/>
  <rect x="150" y="122" width="54" height="6" rx="3" fill="#6d4520"/>
  <path class="t-lens" d="M149 55 A17 17 0 0 1 149 85 A17 17 0 0 1 149 55 Z"/>
  <g class="t-draw" fill="none" stroke="#f2efe4" stroke-width="1.8" stroke-linecap="round">
   <path pathLength="1" d="M116 32 H184 V108 H116 Z" style="stroke-opacity:.55"/><path pathLength="1" class="y" d="M124 70 a17 17 0 1 0 34 0 a17 17 0 1 0 -34 0"/><path pathLength="1" d="M140 70 a17 17 0 1 0 34 0 a17 17 0 1 0 -34 0"/>
   <path pathLength="1" class="r" d="M199 77.5 H233"/></g>
  <text x="125" y="51" class="t-txt t-s" style="fill:#ffd36b">B</text><text x="168" y="51" class="t-txt t-s">A</text><text x="120" y="104" class="t-txt t-s" style="font-size:9px;opacity:.8">Ω</text>
  <text x="214" y="48" class="t-txt t-f" text-anchor="middle">P(A|B)</text><text x="192" y="81" class="t-txt t-f">=</text><text x="216" y="73" class="t-txt t-f" text-anchor="middle" style="fill:#ff8a97">P(AB)</text><text x="216" y="91" class="t-txt t-f" text-anchor="middle" style="fill:#ffd36b">P(B)</text>
  <g class="t-body">
   <rect x="40" y="150" width="17" height="58" rx="6" fill="#26324a"/><rect x="61" y="150" width="17" height="58" rx="6" fill="#1e2940"/>
   <rect x="34" y="204" width="25" height="9" rx="4" fill="#1a1a1a"/><rect x="58" y="204" width="25" height="9" rx="4" fill="#1a1a1a"/>
   <path d="M32 98 Q59 86 86 98 L90 158 H28 Z" fill="#9cc7ef"/><path d="M59 96 l-6 10 6 44 6-44z" fill="#d4213d"/><path d="M51 92 h16 l-8 10z" fill="#fff"/>
   <g class="t-arm"><path d="M84 102 Q104 92 122 76" stroke="#9cc7ef" stroke-width="13" stroke-linecap="round" fill="none"/><circle cx="123" cy="75" r="6.5" fill="#f3cda7"/><path d="M126 72 l8 -6" stroke="#f2efe4" stroke-width="3.4" stroke-linecap="round"/></g>
   <path d="M36 104 Q24 130 34 152" stroke="#9cc7ef" stroke-width="13" stroke-linecap="round" fill="none"/><circle cx="34" cy="154" r="6" fill="#f3cda7"/>
   <rect x="52" y="78" width="14" height="14" rx="4" fill="#f3cda7"/>
   <g class="t-head"><circle cx="59" cy="60" r="22" fill="#f3cda7"/><path d="M37 58 Q36 34 60 34 Q84 34 82 56 Q74 44 58 46 Q46 47 37 58z" fill="#2a2320"/>
    <circle cx="51" cy="62" r="6" fill="none" stroke="#2a2320" stroke-width="2"/><circle cx="68" cy="62" r="6" fill="none" stroke="#2a2320" stroke-width="2"/><path d="M57 62h5" stroke="#2a2320" stroke-width="2"/>
    <circle cx="51" cy="62" r="1.8" fill="#2a2320" class="t-eye"/><circle cx="68" cy="62" r="1.8" fill="#2a2320" class="t-eye"/><path d="M53 73 Q59 78 66 73" stroke="#b5654a" stroke-width="2" fill="none" stroke-linecap="round"/></g>
  </g></svg>`}
let DOCS=null,DOCSP=null;
function loadDocs(){if(DOCS)return Promise.resolve(DOCS);if(!DOCSP)DOCSP=fetch('docs.json').then(r=>{if(!r.ok)throw 0;return r.json()}).then(d=>DOCS=d);return DOCSP}
function vDoc(kind){const name=kind==='ly-thuyet'?'Lý thuyết':'Công thức';const want=+(cur().split('/')[1])||0;
  V.innerHTML=`<section class="band"><div class="wrap"><div class="ph"><div><h1 id="dttl">${name}</h1><p>${kind==='ly-thuyet'?'Tóm tắt lý thuyết trọng tâm theo từng lớp, có hình minh họa.':'Tóm tắt công thức, các dạng toán thường gặp và ví dụ có lời giải.'}</p></div></div>
   <div class="ktabs" id="dtabs"></div><div id="dwrap"><div class="empty kempty"><p>Đang tải tài liệu…</p></div></div></div></section>`;
  loadDocs().then(D=>{if(cur().split('/')[0]!==kind)return;const have=Object.keys(D[kind]||{}).map(Number);
    const g=want||have[0]||12;const d=(D[kind]||{})[g];
    $('#dttl').textContent=`${name} Toán ${g}`;
    $('#dtabs').innerHTML=[9,10,11,12].map(x=>`<a href="#${kind}/${x}" class="${x===g?'on':''}">Toán ${x}${have.includes(x)?'':' <small>(sắp có)</small>'}</a>`).join('');
    const w=$('#dwrap');
    if(!d){w.innerHTML=`<div class="empty kempty"><h2>Đang cập nhật</h2><p>Tài liệu ${name.toLowerCase()} Toán ${g} đang được thầy Tiệp biên soạn.${have.length?` Hiện đã có: ${have.map(x=>`<a href="#${kind}/${x}">Toán ${x}</a>`).join(', ')}.`:''}</p></div>`;return}
    w.innerHTML=`<div class="dlay"><nav class="dtoc"><b>Mục lục</b>${d.toc.map(t=>`<a data-go="${t[0]}" class="l${t[1]}">${esc(t[2])}</a>`).join('')}</nav><article class="doc"><h1 class="dtitle">${esc(d.title)}</h1>${d.html}</article></div>`;
    $$('.dtoc a',w).forEach(a=>a.onclick=()=>{const t=document.getElementById(a.dataset.go);if(t)t.scrollIntoView({behavior:'smooth',block:'start'})});
    $$('.doc .fg img',w).forEach(im=>im.setAttribute('data-zoomimg',''));
    typeset(w);zoomImgs(w)}).catch(()=>{$('#dwrap').innerHTML='<div class="empty kempty"><p>Không tải được tài liệu. Vui lòng tải lại trang.</p></div>'})}
function vCourse(){const g=+(cur().split('/')[1])||12;
  V.innerHTML=`<section class="band"><div class="wrap"><div class="ph"><div><h1>Khóa học Toán ${g}</h1><p>Các khóa học trực tuyến theo chương trình Toán ${g} của thầy Tiệp.</p></div></div>
   <div class="ktabs">${[9,10,11,12].map(x=>`<a href="#khoa-hoc/${x}" class="${x===g?'on':''}">Toán ${x}</a>`).join('')}</div>
   <div class="empty kempty"><svg viewBox="0 0 24 24" width="56" height="56" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2.5 9 2.5 12 0v-5M22 9v6"/></svg><h2>Chưa có khóa học nào</h2><p>Các khóa học Toán ${g} đang được thầy Tiệp chuẩn bị và sẽ cập nhật sớm. Trong lúc chờ, em có thể luyện đề hoặc gửi câu hỏi cho thầy.</p><div class="kact"><a class="btn red" href="#thi-on-tap">Vào làm bài thi</a><a class="btn" href="#hoi-bai">Hỏi đáp với thầy</a></div></div></div></section>`}
function aboutHTML(){return `<section class="ab2"><div class="wrap"><h2 class="ab2h">Giới thiệu</h2>
 <div class="ab2g">
  <div class="ab2c ab2me">${teacherSVG()}<h3>Thầy Tiệp</h3><p>Giáo viên Toán · Thạc sĩ Lý thuyết xác suất và thống kê Toán học</p>
   <a class="zalo" href="https://zalo.me/0928968909" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>Nhắn Zalo · 0928 968 909</a><a class="fbk" href="https://fb.me/tiepkcdhv" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.2"/><path d="M3 20a6 6 0 0 1 12 0"/><circle cx="17" cy="9" r="2.4"/><path d="M15.5 14.2A5 5 0 0 1 21 19"/></svg>Facebook · fb.me/tiepkcdhv</a><p class="ph2">Điện thoại / Zalo: <b>0928 968 909</b></p></div>
  <div class="ab2r">
   <div class="ab2c ab2xp"><div class="big"><b>8</b><span>năm kinh nghiệm<br>ôn thi THPT Quốc gia</span></div>
    <ul class="ach"><li>Nhiều học sinh đạt kết quả cao trong kì thi THPT Quốc gia</li><li>Nhiều học sinh đỗ vào các trường đại học top đầu</li></ul>
    <div class="vals">${['Uy tín','Kinh nghiệm','Tận tâm','Trách nhiệm'].map((v,i)=>`<span style="--d:${i*0.12}s">${v}</span>`).join('')}</div></div>
   <div class="ab2c"><h4>Hành trình học vấn và công tác</h4><ol class="jr">
    ${[['2014 – 2017','THPT Chuyên Đại học Vinh','Học sinh trung học phổ thông','M24 14c-6-4-13-4-18-2v24c5-2 12-2 18 2 6-4 13-4 18-2V12c-5-2-12-2-18 2z M24 14v24'],
       ['2017 – 2021','Sư phạm Toán chất lượng cao – Trường Đại học Vinh','Cử nhân Sư phạm Toán','M8 38V18l16-8 16 8v20 M8 38h32 M16 38V24h16v14'],
       ['2022 – 2024','Thạc sĩ Lý thuyết xác suất và thống kê Toán học – Trường Đại học Vinh','Cao học','M4 18l20-10 20 10-20 10z M36 22v12 M12 23v8c0 3 6 5 12 5s12-2 12-5v-8'],
       ['Từ tháng 10/2026','Giáo viên Toán tại Phân hiệu 2 – Trường Thiếu sinh quân miền Trung','Công tác hiện tại','M6 16h36v22H6z M18 16v-5h12v5 M6 26h36']].map(([y,t,s,ic],i)=>`<li class="${i===3?'now':''}"><span class="ic"><svg viewBox="0 0 48 48"><path d="${ic}"/></svg></span><div><em>${y}</em><b>${t}</b><small>${s}</small></div></li>`).join('')}</ol></div>
   <div class="ab2c"><h4>Sở thích và đam mê</h4><div class="hobs">${HOB.map(([n,svg])=>`<div class="hb">${svg}<span>${n}</span></div>`).join('')}</div></div>
  </div></div></div></section>`}
function vAbout(){V.innerHTML=aboutHTML()}

const GUIDE=[
 {id:'tong-quan',t:'Làm quen với giao diện',img:'guide/trang-chu.jpg',cap:'Thanh menu dọc bên trái và thanh ngang phía trên',
  p:['<b>Thanh menu dọc</b> bên trái (logo Tiệp Math ở trên cùng) gồm các mục chính: Trang chủ, Đề thi, Làm bài thi, Soạn đề thi, Chấm thi, Khóa học và Hướng dẫn ở dưới cùng.',
     'Bấm vào một mục lớn (có mũi tên nhỏ) để <b>xổ ra các mục con</b> ngay bên dưới. Các mục con luôn mở cho đến khi em bấm lại vào mục lớn đó lần nữa.',
     'Nút <b>«</b> ở đầu thanh ngang dùng để thu gọn hoặc mở lại thanh menu dọc. Trên điện thoại, bấm nút này để mở menu.',
     '<b>Thanh ngang</b> phía trên có: Giới thiệu, Hỏi đáp, chuông thông báo, kính lúp tìm kiếm và nút Đăng nhập / tài khoản.']},
 {id:'tai-khoan',t:'Tạo tài khoản và đăng nhập',img:'guide/dang-ky.jpg',cap:'Biểu mẫu tạo tài khoản',
  p:['Bấm nút <b>Đăng nhập</b> ở góc phải trên cùng, chọn thẻ <b>Tạo tài khoản</b>.',
     'Nhập <b>tên đăng nhập</b> (3–20 kí tự: chữ thường không dấu, số, dấu _ hoặc dấu chấm). Trang tự kiểm tra tên đã có người dùng hay chưa.',
     'Nhập <b>mật khẩu</b> (ít nhất 6 kí tự) hai lần và trả lời <b>hai câu hỏi phụ</b> – dùng để lấy lại mật khẩu khi quên.',
     'Mục <b>Thông tin thêm</b> (họ tên, ngày sinh, khối, lớp, trường) không bắt buộc; có thể điền sau trong trang tài khoản.',
     'Quên mật khẩu: chọn thẻ <b>Quên mật khẩu</b>, nhập tên đăng nhập, trả lời đúng hai câu hỏi phụ rồi đặt mật khẩu mới.']},
 {id:'de-thi',t:'Tìm và xem đề thi',img:'guide/de-thi-tree.jpg',cap:'Đề thi các trường xếp theo khối → kì thi → trường → năm học',
  p:['Mở <b>Đề thi → Đề thi các trường</b>: chọn khối, kì thi (giữa kì, cuối kì, thi thử…), trường và năm học.',
     '<b>Đề phân dạng</b> xếp theo chương, bài trong SGK và theo mức độ (nhận biết, thông hiểu, vận dụng).',
     'Cách nhanh nhất: bấm <b>kính lúp</b> hoặc ô tìm kiếm ở trang chủ, gõ nhiều điều kiện cách nhau bởi dấu phẩy, ví dụ <i>giữa kì, huỳnh thúc kháng</i>.']},
 {id:'xem-de',t:'Xem đề, đáp án và tải LaTeX',img:'guide/de-thi.jpg',cap:'Trang xem đề',
  p:['Trong trang đề, bật <b>Hiện đáp án</b> để xem đáp án tô đỏ như bút chấm bài và lời giải (nếu có).',
     'Các nút phía trên cho phép <b>làm đề này</b> trực tuyến hoặc tải, sao chép mã LaTeX của đề.']},
 {id:'cau-hoi',t:'Ngân hàng câu hỏi',img:'guide/cau-hoi.jpg',cap:'Bộ lọc bên trái, danh sách câu hỏi bên phải',
  p:['Mở <b>Đề thi → Ngân hàng câu hỏi</b>. Lọc theo khối lớp, chủ đề, dạng toán, loại câu (trắc nghiệm, đúng sai, trả lời ngắn, tự luận) và mức độ.',
     'Ở trang chủ, mục <b>Câu hỏi theo khối lớp</b> liệt kê các chương; bấm chương để thấy các dạng, bấm dạng để mở ngay danh sách đã lọc.',
     'Bấm dấu <b>＋</b> ở mỗi câu để gom vào đề đang soạn.']},
 {id:'lam-bai',t:'Làm bài thi trực tuyến',img:'guide/lam-bai.jpg',cap:'Màn hình làm bài',
  p:['Mở <b>Làm bài thi → Thi thử đề các trường</b> hoặc <b>Luyện đề phân dạng</b>, chọn một đề và bấm bắt đầu.',
     'Chọn câu ở <b>bảng câu hỏi</b> để làm theo thứ tự em muốn; đồng hồ hiện thời gian còn lại. Bài làm dở được lưu, có thể quay lại làm tiếp.',
     'Bấm <b>Nộp bài</b> để xem điểm ngay, kèm đáp án đúng của từng câu. Phần tự luận (nếu có) em làm ra giấy và đối chiếu lời giải.']},
 {id:'ket-qua',t:'Kết quả, lịch sử và bảng xếp hạng',img:'guide/xep-hang.jpg',cap:'Bảng xếp hạng có nhãn loại đề và nút Chi tiết',
  p:['<b>Lịch sử thi</b> lưu các bài em đã làm và điểm số.',
     '<b>Bảng xếp hạng</b> xếp theo điểm cao nhất trên từng đề hoặc điểm trung bình trong khối. Bấm <b>Chi tiết ▾</b> để xem từng đề đã làm, thời điểm làm bài.',
     'Cần <b>đăng nhập</b> thì điểm mới được lưu và hiện tên trên bảng xếp hạng.']},
 {id:'soan-de',t:'Soạn đề thi',img:'guide/ma-tran.jpg',cap:'Sinh đề theo ma trận',
  p:['<b>Sinh đề theo ma trận</b>: chọn khối, chủ đề rồi điền số câu cho từng dạng theo loại câu và mức độ. Hệ thống bốc ngẫu nhiên câu trong kho và trộn nhiều mã đề.',
     '<b>Đề đang soạn</b>: kéo thả sắp xếp câu, đặt tên đề, chọn số mã đề, xem trước và <b>xuất LaTeX</b> kèm bảng đáp án.',
     '<b>Đề của tôi</b> lưu các đề đã soạn. <b>Nhập câu hỏi</b> cho phép dán mã LaTeX để thêm câu vào kho.',
     '<b>Trộn đề từ file</b>: tải đề gốc .tex hoặc .docx có đáp án, hệ thống trộn câu, trộn phương án và xuất từng mã đề.']},
 {id:'xuat-word',t:'Sinh đề ra file Word',img:'guide/xuat-word.jpg',cap:'Trang Sinh đề ra file Word',
  p:['Mở <b>Soạn đề thi → Sinh đề ra file Word</b>, hoặc bấm <b>Sinh đề và tải file Word</b> ngay ở trang Sinh đề theo ma trận.','Chọn số mã đề, trộn phương án, cỡ chữ, kèm bảng đáp án hoặc lời giải rồi bấm <b>Tải file Word (.docx)</b>.','Công thức trong file là <b>phương trình (Equation) của Word</b>: bấm vào để sửa; nếu dùng MathType, chọn <i>MathType → Convert Equations</i> để chuyển toàn bộ. Hình vẽ được cắt từ hình TikZ gốc của đề.']},
 {id:'soan-de-2',t:'Xuất đề đã soạn',img:'guide/soan-de.jpg',cap:'Đề đang soạn: danh sách câu và bản xem trước',
  p:['Sau khi gom câu, mở <b>Soạn đề thi → Đề đang soạn</b>. Bên trái là danh sách câu, bên phải là bản xem trước.','Bấm <b>Xuất LaTeX</b> để tải file .tex theo cấu trúc tn / dsaibang / \\dapan, hoặc <b>Lưu đề</b> để dùng lại sau.']},
 {id:'cham-thi',t:'Chấm thi trắc nghiệm',img:'guide/phieu.jpg',cap:'Công cụ chấm thi gồm 4 bước',
  p:['<b>1. Đáp án mã đề</b>: nhập đáp án cho từng mã đề (hoặc lấy từ đề đã sinh).',
     '<b>2. Chấm bài học sinh</b>: bấm vào các ô để tô phiếu của từng học sinh, điểm tính ngay.',
     '<b>3. Bảng điểm</b>: xem điểm cả lớp, sao chép hoặc tải file CSV để mở bằng Excel.',
     '<b>4. Chấm bằng ảnh</b>: chọn mẫu phiếu (SBD 6 hoặc 8 ô, mã đề 3 hoặc 4 số, mẫu theo phiếu thi tốt nghiệp THPT, mẫu 12 câu môn Toán, mẫu 50 câu…), tải PDF để in. Chụp ảnh phiếu đã tô, hệ thống tự nhận ra mẫu phiếu, đọc ô tô và chấm điểm.']},
 {id:'hoi-dap',t:'Hỏi đáp và thông báo',img:'guide/hoi-dap.jpg',cap:'Gửi câu hỏi cho thầy, có thể kèm ảnh',
  p:['Bấm <b>Hỏi đáp</b> ở thanh trên cùng để gửi bài tập hoặc câu hỏi cho thầy, có thể chụp ảnh đề bài đính kèm.',
     'Khi thầy trả lời, <b>chuông thông báo</b> sẽ hiện số tin mới. Bấm chuông để xem.']},
 {id:'khoa-hoc',t:'Khóa học',img:'',cap:'',
  p:['Mục <b>Khóa học</b> gồm <b>Lý thuyết</b> (tóm tắt kiến thức theo lớp) và <b>Công thức</b> (công thức, dạng toán thường gặp, ví dụ có lời giải), mỗi trang có mục lục để chuyển nhanh giữa các phần.','Các khóa học trực tuyến theo lớp 9, 10, 11, 12 đang được thầy chuẩn bị và sẽ cập nhật tại đây.']}
];
function vGuide(){
  V.innerHTML=`<section class="band"><div class="wrap"><div class="ph"><div><h1>Hướng dẫn sử dụng Tiệp Math</h1><p>Tóm tắt cách dùng toàn bộ website: tạo tài khoản, tìm đề, ngân hàng câu hỏi, làm bài thi, soạn đề và chấm thi. Bấm một mục bên dưới để nhảy tới phần đó.</p></div></div>
   <nav class="gtoc">${GUIDE.map((g,i)=>`<a href="#huong-dan" data-to="g-${g.id}"><b>${i+1}</b>${esc(g.t)}</a>`).join('')}</nav>
   ${GUIDE.map((g,i)=>`<article class="gstep" id="g-${g.id}"><div class="gtx"><h2><span>${i+1}</span>${esc(g.t)}</h2><ol>${g.p.map(x=>`<li>${x}</li>`).join('')}</ol></div>${g.img?`<figure class="shot"><div class="bbar"><i></i><i></i><i></i><span>tiepmath.io.vn</span></div><a href="${g.img}" target="_blank" rel="noopener"><img src="${g.img}" alt="${esc(g.cap)}" loading="lazy" decoding="async"></a><figcaption>${esc(g.cap)}</figcaption></figure>`:''}</article>`).join('')}
   <div class="box" style="margin-top:20px"><b>Cần giúp thêm?</b> Gửi câu hỏi ở mục <a href="#hoi-bai">Hỏi đáp</a> hoặc nhắn Zalo thầy Tiệp: 0928 968 909.</div></div></section>`;
  $$('.gtoc a',V).forEach(a=>a.onclick=e=>{e.preventDefault();document.getElementById(a.dataset.to)?.scrollIntoView({behavior:'smooth',block:'start'})});
}
function vWord(){C.ids=(C.ids||[]).filter(id=>Q[id]);const o=Object.assign({key:true,sol:false,solInline:false,size:24},LS.get('wordopt',{}));const cnt=t=>C.ids.filter(id=>Q[id].type===t).length;
  V.innerHTML=`<section class="band"><div class="wrap"><div class="ph"><div><h1>Sinh đề ra file Word</h1><p>Tạo file Word (.docx) từ đề đang soạn hoặc đề sinh theo ma trận. Công thức được chuyển thành <b>phương trình (Equation) của Word</b>, sửa được trực tiếp trong Word hoặc chuyển sang MathType; hình vẽ được cắt từ hình TikZ gốc của đề.</p></div></div>
   <div class="wgrid"><div class="box"><h3 style="margin-top:0">1. Chọn câu hỏi cho đề</h3>
     ${C.ids.length?`<p style="margin:0 0 8px"><b>${esc(C.title)}</b></p><div class="sum">${ORDER.map(t=>`<div><b>${cnt(t)}</b><span>${TYPES[t]}</span></div>`).join('')}</div><p class="cnt" style="margin:10px 0 0">Muốn đổi câu hỏi? Mở <a href="#soan-de">Đề đang soạn</a> hoặc sinh lại theo ma trận.</p>`
      :`<div class="empty" style="padding:18px"><p style="margin:0 0 10px">Chưa có câu hỏi nào trong đề.</p></div>`}
     <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><a class="btn red" href="#ma-tran">Sinh đề theo ma trận</a><a class="btn" href="#cau-hoi">Chọn câu từ ngân hàng</a></div></div>
    <div class="box"><h3 style="margin-top:0">2. Tùy chọn file Word</h3>
     <div class="row2"><div class="fld"><label class="lbl" for="wt">Tên đề</label><input class="inp" id="wt" value="${esc(C.title||'')}"></div><div class="fld"><label class="lbl" for="ws">Trường / đơn vị</label><input class="inp" id="ws" value="${esc(C.school||'')}" placeholder="Có thể để trống"></div></div>
     <div class="row2"><div class="fld"><label class="lbl" for="wtm">Thời gian</label><input class="inp" id="wtm" value="${esc(C.time||'90 phút')}"></div><div class="fld"><label class="lbl" for="wv">Số mã đề</label><select class="inp" id="wv">${[1,2,3,4,6,8].map(n=>`<option ${C.versions===n?'selected':''}>${n}</option>`).join('')}</select></div></div>
     <div class="row2"><div class="fld"><label class="lbl" for="wz">Cỡ chữ</label><select class="inp" id="wz">${[[22,'11'],[24,'12'],[26,'13']].map(([v,l])=>`<option value="${v}" ${o.size==v?'selected':''}>${l} pt</option>`).join('')}</select></div><div class="fld" style="display:flex;flex-direction:column;gap:6px;justify-content:flex-end">
      <label class="sw"><input type="checkbox" id="wsh" ${C.shuffle?'checked':''}> Trộn phương án A–D</label></div></div>
     <label class="sw"><input type="checkbox" id="wk" ${o.key?'checked':''}> Kèm bảng đáp án cuối file</label><br>
     <label class="sw"><input type="checkbox" id="wsl" ${o.sol?'checked':''}> Kèm lời giải chi tiết (với câu có lời giải)</label>
     <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px"><button class="btn pr" id="wgo" ${C.ids.length?'':'disabled'}>Tải file Word (.docx)</button></div>
     <p class="cnt" style="margin:12px 0 0;font-size:13.5px">Mẹo: trong Word, bấm vào công thức để sửa bằng thẻ <i>Equation</i>. Nếu dùng MathType, chọn <i>MathType → Convert Equations</i> để đổi toàn bộ sang đối tượng MathType.</p></div></div>
  </div></section>`;
  const sync=()=>{C.title=$('#wt').value;C.school=$('#ws').value;C.time=$('#wtm').value;C.versions=+$('#wv').value;C.shuffle=$('#wsh').checked;saveC();o.key=$('#wk').checked;o.sol=$('#wsl').checked;o.size=+$('#wz').value;LS.set('wordopt',o)};
  $$('#wt,#ws,#wtm,#wv,#wsh,#wk,#wsl,#wz').forEach(e=>e.onchange=sync);
  $('#wgo').onclick=()=>{sync();wordExport(C,o)}}
const DEMOF=[
 {t:'Đề thi thử giữa kì I · Toán 11',f:'de-thi-thu-gk1-toan11',m:{"title": "Đề thi thử giữa kì I Toán 11 – ma trận THPT Huỳnh Thúc Kháng – Đề số 1", "shuffle": false, "versions": 1, "school": "Tiệp Math", "subject": "Toán", "time": "90 phút", "ids": ["de-thi-thu-gk1-htk-2026-2027-toan11-de1-tn1", "de-thi-thu-gk1-htk-2026-2027-toan11-de1-tn2", "de-thi-thu-gk1-htk-2026-2027-toan11-de1-tn3", "de-thi-thu-gk1-htk-2026-2027-toan11-de1-tn4", "de-thi-thu-gk1-htk-2026-2027-toan11-de1-tn5", "de-thi-thu-gk1-htk-2026-2027-toan11-de1-tn6", "de-thi-thu-gk1-htk-2026-2027-toan11-de1-tn7", "de-thi-thu-gk1-htk-2026-2027-toan11-de1-tn8", "de-thi-thu-gk1-htk-2026-2027-toan11-de1-tn9", "de-thi-thu-gk1-htk-2026-2027-toan11-de1-tn10", "de-thi-thu-gk1-htk-2026-2027-toan11-de1-tn11", "de-thi-thu-gk1-htk-2026-2027-toan11-de1-tn12", "de-thi-thu-gk1-htk-2026-2027-toan11-de1-tn13", "de-thi-thu-gk1-htk-2026-2027-toan11-de1-tn14", "de-thi-thu-gk1-htk-2026-2027-toan11-de1-tn15", "de-thi-thu-gk1-htk-2026-2027-toan11-de1-tn16", "de-thi-thu-gk1-htk-2026-2027-toan11-de1-ds1", "de-thi-thu-gk1-htk-2026-2027-toan11-de1-ds2", "de-thi-thu-gk1-htk-2026-2027-toan11-de1-tln1", "de-thi-thu-gk1-htk-2026-2027-toan11-de1-tln2", "de-thi-thu-gk1-htk-2026-2027-toan11-de1-tl1", "de-thi-thu-gk1-htk-2026-2027-toan11-de1-tl2", "de-thi-thu-gk1-htk-2026-2027-toan11-de1-tl3", "de-thi-thu-gk1-htk-2026-2027-toan11-de1-tl4"]},n:4,info:'16 câu trắc nghiệm · 2 câu đúng sai · 2 câu trả lời ngắn · 4 câu tự luận'},
 {t:'Đề sinh theo ma trận · Toán 12 (2 mã đề)',f:'de-ma-tran-toan12',m:{"title": "Đề kiểm tra Toán 12 – sinh theo ma trận", "shuffle": true, "versions": 2, "school": "Tiệp Math", "subject": "Toán", "time": "90 phút", "ids": ["chuyen-de-tiem-can-toan12-tn16", "chuyen-de-gtln-gtnn-toan12-tn5", "on-tap-vecto-toa-do-khong-gian-toan12-tn8", "on-tap-vecto-toa-do-khong-gian-toan12-tn30", "chuyen-de-tiem-can-toan12-tn27", "chuyen-de-tiem-can-toan12-tn15", "chuyen-de-tinh-don-dieu-cuc-tri-toan12-tn10", "chuyen-de-tinh-don-dieu-cuc-tri-toan12-tn26", "chuyen-de-tinh-don-dieu-cuc-tri-toan12-tn2", "chuyen-de-tiem-can-toan12-tn5", "chuyen-de-gtln-gtnn-toan12-tn26", "chuyen-de-gtln-gtnn-toan12-tn21", "chuyen-de-tinh-don-dieu-cuc-tri-toan12-ds18", "chuyen-de-tinh-don-dieu-cuc-tri-toan12-ds3", "de-kscl-hk1-toan12-de2-ds1", "chuyen-de-tinh-don-dieu-cuc-tri-toan12-ds19", "on-tap-vecto-khong-gian-nang-cao-toan12-tln6", "ung-dung-tich-phan-vdc-toan12-tln20", "chuyen-de-gtln-gtnn-toan12-tln2", "chuyen-de-tinh-don-dieu-cuc-tri-toan12-tln15", "on-tap-vecto-toa-do-khong-gian-toan12-tln3", "on-tap-vecto-toa-do-khong-gian-toan12-tln10"]},n:4,info:'Sinh ngẫu nhiên theo cấu trúc 12 – 4 – 6, đã trộn câu và phương án'},
 {t:'Đề sinh theo ma trận · Toán 10 (2 mã đề)',f:'de-ma-tran-toan10',m:{"title": "Đề kiểm tra Toán 10 – sinh theo ma trận", "shuffle": true, "versions": 2, "school": "Tiệp Math", "subject": "Toán", "time": "90 phút", "ids": ["de-gk1-htk-2025-2026-toan10-tn12", "chuyen-de-gk1-tap-hop-toan10-tn29", "trac-nghiem-vecto-toan10-tn26", "de-on-tap-cki-toan10-de1-tn8", "de-on-tap-cki-toan10-de3-tn6", "chuyen-de-gk1-tap-hop-toan10-tn21", "de-on-tap-cki-toan10-de4-tn11", "trac-nghiem-menh-de-toan10-tn14", "de-on-tap-cki-toan10-de5-tn8", "de-on-tap-cki-toan10-de4-tn9", "trac-nghiem-tap-hop-toan10-tn2", "trac-nghiem-do-phan-tan-co-ban-toan10-tn26", "de-on-tap-cki-toan10-de4-ds2", "de-on-tap-cki-toan10-de1-ds2", "chuyen-de-gk1-bpt-bac-nhat-hai-an-toan10-ds3", "de-on-tap-cki-toan10-de4-ds1", "de-thi-thu-cki-htk-2026-2027-de2-toan10-tln2", "de-thi-thu-cki-htk-2026-2027-de3-toan10-tln2", "de-thi-thu-cki-htk-2026-2027-de1-toan10-tln1", "chuyen-de-gk1-tap-hop-toan10-tln10", "de-thi-thu-cki-htk-2026-2027-de1-toan10-tln2", "de-on-tap-cki-toan10-de1-tln5"]},n:4,info:'Sinh ngẫu nhiên theo cấu trúc 12 – 4 – 6, đã trộn câu và phương án'}];
function bindDemoViewer(){const box=$('#dvw');if(!box)return;let cur=0;
  const show=i=>{cur=i;const d=DEMOF[i];$$('[data-dv]',box).forEach(b=>b.classList.toggle('on',+b.dataset.dv===i));
    $('#dvs').innerHTML=Array.from({length:d.n},(_,k)=>`<figure class="dpg"><img src="demo/${d.f}-${k+1}.jpg" alt="${esc(d.t)} – trang ${k+1}" loading="lazy" decoding="async"><figcaption>Trang ${k+1}</figcaption></figure>`).join('');$('#dvs').scrollLeft=0;
    $('#dvf').innerHTML=`<span class="cnt">${esc(d.info)}</span><span style="flex:1"></span><button class="btn sm pr" id="dvdw">Tải file Word</button><a class="btn sm" href="demo/${d.f}.pdf" target="_blank" rel="noopener">Xem file PDF</a>`;$('#dvdw').onclick=()=>wordExport(d.m,{key:true,sol:false})};
  $$('[data-dv]',box).forEach(b=>b.onclick=()=>show(+b.dataset.dv));
  $$('.dvp',box).forEach(b=>b.onclick=()=>{const s=$('#dvs');s.scrollBy({left:+b.dataset.dir*(s.firstElementChild?.offsetWidth+16||300),behavior:'smooth'})});
  show(0)}
function chalkLoop(){clearInterval(window._chalkT);window._chalkT=setInterval(()=>{const sv=document.querySelector('#view .chalk');if(!sv){clearInterval(window._chalkT);return}if(document.hidden||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  sv.classList.add('erase');setTimeout(()=>{if(!sv.isConnected)return;const n=sv.cloneNode(true);n.classList.remove('erase');sv.replaceWith(n)},1000)},8000)}
function demoQs(){const Q=allQ();const pick=(f)=>Q.find(f);const a=pick(q=>q.type==='tn'&&q.grade===11&&q.sub==='Cấp số cộng'&&q.level==='TH')||pick(q=>q.type==='tn');const b=pick(q=>q.type==='ds'&&q.grade===11)||pick(q=>q.type==='ds');const c=pick(q=>q.type==='tln'&&q.grade===11&&!(q.stem||'').includes('<img'))||pick(q=>q.type==='tln');return [a,b,c].filter(Boolean)}
function vHome(){
  const qs=allQ(),es=allE().filter(e=>!e.gen),tps=new Set(qs.map(q=>q.grade+q.sub)),figs=qs.filter(q=>(q.stem||'').includes('<img')).length;
  const GCOL={9:'#60a5fa',10:'#3b82f6',11:'#2563eb',12:'#1e3a8a'};
  V.innerHTML=`<section class="hsearch"><div class="wrap"><form class="hs" id="hs" autocomplete="off"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg><input id="hsq" placeholder="Nhập đề thi hoặc tên trường mà bạn muốn tìm kiếm" aria-label="Tìm đề thi"><button class="btn red">Tìm kiếm</button><div class="hsr" id="hsr"></div></form>
   <div class="hsh">Có thể nhập nhiều điều kiện, cách nhau bởi dấu phẩy. Thử: ${['giữa kì, huỳnh thúc kháng','học kì 1, toán 12','chuyên đại học vinh','toán 9, ôn tập'].map(x=>`<a href="#tim-kiem/${encodeURIComponent(x)}">${x}</a>`).join('')}</div></div></section>
  <section class="board"><div class="wrap hero">
   <div class="st"><h1>Chào mừng bạn đến với website của thầy Tiệp dạy Toán</h1>
    <p>Kho lưu trữ đề thi, câu hỏi và làm bài thi thử Toán miễn phí, có đáp án đầy đủ cho lớp 9 – 12. Giáo viên soạn đề theo ma trận, xuất file Word, LaTeX và chấm phiếu trắc nghiệm nhanh chóng.</p>
    <div style="display:flex;gap:10px;flex-wrap:wrap"><a class="btn red" href="#thi-on-tap">Vào làm bài thi</a><a class="btn" href="#de-thi/t">Xem kho đề thi</a></div>
    <div class="stats"><div><b data-n="${es.length}">0</b><span>đề thi, đề ôn</span></div><div><b data-n="${qs.length}">0</b><span>câu hỏi<br>có đáp án</span></div><div><b data-n="${tps.size}">0</b><span>dạng toán</span></div><div><b data-n="${figs}">0</b><span>câu có hình vẽ</span></div></div></div>
   ${chalkSVG()}</div></section>
  <section class="band"><div class="wrap">
   <div class="ph"><div><h1 style="font-size:clamp(26px,3vw,34px)">Một số cách dùng kho</h1></div></div>
   <div class="ways st">
    <a class="way" href="#de-thi"><svg class="ic" viewBox="0 0 48 48"><rect x="10" y="6" width="28" height="36" rx="3" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M16 16h16M16 23h16M16 30h10" stroke="#d4213d" stroke-width="2.4" stroke-linecap="round"/></svg><h3>Ngân hàng đề</h3><p>Mở nguyên đề thi, đề ôn tập; bật đáp án như bút đỏ chấm bài, tải mã LaTeX gốc.</p></a>
    <a class="way" href="#cau-hoi"><svg class="ic" viewBox="0 0 48 48"><circle cx="21" cy="21" r="12" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M30 30l10 10" stroke="#d4213d" stroke-width="3" stroke-linecap="round"/></svg><h3>Ngân hàng câu hỏi</h3><p>Lọc theo khối, chủ đề, dạng toán, loại câu và mức độ; gom câu vào đề đang soạn.</p></a>
    <a class="way" href="#thi-on-tap"><svg class="ic" viewBox="0 0 48 48"><circle cx="24" cy="26" r="16" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M24 26V16M20 6h8" stroke="#d4213d" stroke-width="2.6" stroke-linecap="round"/></svg><h3>Thi thử trực tuyến</h3><p>Làm đề ngay trên trang, tự chọn thứ tự câu, đặt đồng hồ, nộp bài xem điểm và đáp án.</p></a>
    <a class="way" href="#ma-tran"><svg class="ic" viewBox="0 0 48 48"><rect x="6" y="6" width="36" height="36" rx="4" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M6 18h36M6 30h36M18 6v36M30 6v36" stroke="currentColor" stroke-width="1.6"/><circle cx="24" cy="24" r="4" fill="#d4213d"/></svg><h3>Tạo đề theo ma trận</h3><p>Điền số câu cho từng dạng và mức độ, bốc ngẫu nhiên, trộn phương án, tạo nhiều mã đề.</p></a>
    <a class="way" href="#cham-thi"><svg class="ic" viewBox="0 0 48 48"><rect x="8" y="6" width="32" height="36" rx="3" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="17" cy="17" r="3.4" fill="currentColor"/><circle cx="27" cy="17" r="3.4" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="17" cy="28" r="3.4" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="27" cy="28" r="3.4" fill="#d4213d"/></svg><h3>Chấm thi</h3><p>Nhập đáp án theo mã đề, tô phiếu của học sinh bằng chuột, điểm hiện ngay, xuất bảng điểm.</p></a>
   </div></div></section>
<section class="band dband"><div class="wrap"><div class="ph"><div><h1 style="font-size:clamp(26px,3vw,34px)">Demo giao diện câu hỏi</h1><p>Mỗi câu trong kho đều có nhãn loại câu, mức độ, khối lớp và dạng toán. Bật “Hiện đáp án” để xem đáp án và lời giải; bấm dấu cộng để gom câu vào đề đang soạn.</p></div><label class="sw"><input type="checkbox" id="dqa"> Hiện đáp án</label></div>
   <div class="demo dq st" id="dq">${demoQs().map(q=>qHTML(q,{add:true})).join('')}</div>
   <p style="margin-top:12px"><a class="btn" href="#cau-hoi">Mở ngân hàng câu hỏi →</a></p></div></section>
  <section class="band"><div class="wrap"><div class="ph"><div><h1 style="font-size:clamp(26px,3vw,34px)">Demo giao diện đề thi</h1><p>Một số đề được sinh tự động từ kho rồi xuất ra file Word: công thức là phương trình của Word (chuyển sang MathType được), hình vẽ cắt từ hình TikZ gốc, cuối file có bảng đáp án. Lướt để xem từng trang, hoặc tải file Word/PDF về.</p></div></div>
   <div class="dvw" id="dvw"><div class="dvt">${DEMOF.map((d,i)=>`<button class="chip ${i?'':'on'}" data-dv="${i}">${esc(d.t)}</button>`).join('')}</div>
    <div class="dvb"><button class="ib dvp" data-dir="-1" aria-label="Trang trước">‹</button><div class="dvs" id="dvs"></div><button class="ib dvp" data-dir="1" aria-label="Trang sau">›</button></div>
    <div class="dvf" id="dvf"></div></div>
   <p style="margin-top:12px;display:flex;gap:10px;flex-wrap:wrap"><a class="btn pr" href="#xuat-word">Tự sinh đề ra file Word</a><a class="btn" href="#ma-tran">Sinh đề theo ma trận</a></p></div></section>
  <section class="band"><div class="wrap"><div class="ph"><div><h1 style="font-size:clamp(26px,3vw,34px)">Demo giao diện thi thử</h1><p>Khi làm bài, đề hiện ở giữa, bảng câu hỏi và đồng hồ ở bên cạnh. Nộp bài là có điểm ngay, kèm đáp án từng câu và vị trí trên bảng xếp hạng.</p></div></div>
   <div class="demo dx">${[['guide/lam-bai.jpg','Màn hình làm bài: chọn câu ở bảng câu hỏi, đồng hồ đếm giờ'],['guide/ket-qua.jpg','Sau khi nộp bài: điểm số, câu đúng sai và đáp án'],['guide/de-thi.jpg','Xem đề: bật đáp án như bút đỏ chấm bài, tải mã LaTeX']].map(([src,c])=>`<figure class="shot"><div class="bbar"><i></i><i></i><i></i><span>tiepmath.io.vn</span></div><a href="${src}" target="_blank" rel="noopener"><img src="${src}" alt="${esc(c)}" loading="lazy" decoding="async"></a><figcaption>${esc(c)}</figcaption></figure>`).join('')}</div>
   <p style="margin-top:12px;display:flex;gap:10px;flex-wrap:wrap"><a class="btn red" href="#thi-on-tap">Thử làm một đề</a><a class="btn" href="#huong-dan">Xem hướng dẫn sử dụng</a></p></div></section>
  <section class="band gband"><div class="wrap"><div class="ph"><div><h1 style="font-size:clamp(26px,3vw,34px)">Câu hỏi theo khối lớp</h1><p>Bấm vào một khối lớp để mở các chương, bấm tiếp vào chương để xem các dạng toán, bấm vào dạng để mở danh sách câu hỏi.</p></div></div>
   <div class="grades st">${grades().map(g=>{const Q=qs.filter(q=>q.grade===g);const S=((D.sgk||{})[g]||[]);const chs=S.map(ch=>{const m={};Q.forEach(q=>{const p=Array.isArray(q.pd)?q.pd:null;if(p&&+p[1]===ch.c)m[q.sub]=(m[q.sub]||0)+1});return{ch,m,n:Object.values(m).reduce((a,b)=>a+b,0)}}).filter(x=>x.n);
     return `<details class="gcol gpk" style="--gc:${GCOL[g]}"><summary><h3><span>Lớp ${g}</span><small>${Q.length} câu · ${chs.length} chương</small><svg class="gcar" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 9l6 6 6-6"/></svg></h3><p class="gtip">${chs.slice(0,3).map(x=>esc(x.ch.name)).join(' · ')}${chs.length>3?' …':''}</p></summary><div class="gch">${chs.map(({ch,m,n})=>`<details class="chp"><summary><span class="t">${esc(ch.name)}</span><span class="c">${n}</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 9l6 6 6-6"/></svg></summary><div class="gl">${Object.entries(m).sort((a,b)=>b[1]-a[1]).map(([k,v])=>`<a href="#cau-hoi" data-go='${esc(JSON.stringify({grade:g,sub:k}))}'><span class="t">${esc(k)}</span><span class="c">${v}</span></a>`).join('')}</div></details>`).join('')||'<p class="cnt">Chưa có câu hỏi</p>'}</div></details>`}).join('')}</div>
  </div></section>${aboutHTML()}`;
  $$('.stats b',V).forEach(b=>{const n=+b.dataset.n,t0=performance.now();const step=t=>{const k=Math.min(1,(t-t0)/1100);b.textContent=Math.round(n*(1-Math.pow(1-k,3)));if(k<1)requestAnimationFrame(step)};requestAnimationFrame(step)});
  {const c=$('#dqa');if(c)c.onchange=()=>$('#dq').classList.toggle('show',c.checked)}bindDemoViewer();chalkLoop();
  $$('[data-go]',V).forEach(a=>a.onclick=()=>{const g=JSON.parse(a.dataset.go);Object.assign(F,{grade:g.grade,topic:'',subs:[g.sub],types:[],levels:[],text:'',page:1});LS.set('flt',F)});
  {const f=$('#hs'),i=$('#hsq'),r=$('#hsr');let tm;
   const show=()=>{const q=i.value.trim();if(q.length<2){r.classList.remove('on');return}const all=searchE(q),es=all.slice(0,7);
     r.innerHTML=(es.length?es.map(e=>`<a href="#de-${esc(e.id)}"><i>${e.grade}</i><span><b>${esc(e.title)}</b><em>${esc(e.topic)}</em></span></a>`).join(''):'<div class="sx">Chưa có đề nào khớp. Thử bớt một điều kiện.</div>')+(all.length?`<a class="all" href="#tim-kiem/${encodeURIComponent(q)}">Xem tất cả ${all.length} đề thi khớp</a>`:'');r.classList.add('on')};
   i.addEventListener('input',()=>{clearTimeout(tm);tm=setTimeout(show,140)});i.addEventListener('focus',show);
   f.onsubmit=e=>{e.preventDefault();const q=i.value.trim();if(q)location.hash='tim-kiem/'+encodeURIComponent(q)};
   document.addEventListener('click',e=>{if(!e.target.closest('#hs'))r.classList.remove('on')});
   if(matchMedia('(hover:hover)').matches)setTimeout(()=>i.focus({preventScroll:true}),50)}
}

/* ---------- EXAM TREES ---------- */
/* 't': Lớp -> Kỳ thi -> Trường -> Năm học ; 'p': Lớp -> Chương -> Bài / Ôn tập chương -> Mức độ (phanloai.py) */
const ROM=['','I','II','III','IV','V','VI','VII','VIII','IX','X'];
const LVC={nb:'#2f8f5b',th:'#2b6f8f',vd:'#c47a00',vdc:'#c0182f','th-hop':'#6b3fa0'};
let EF={text:''};
const KYB={'giua-ki-1':'GK1','hoc-ki-1':'HK1','giua-ki-2':'GK2','hoc-ki-2':'HK2','khao-sat':'KS','thi-thu':'TT'};
const GDB={'giua-ki-1':'GK1','hoc-ki-1':'HK1','giua-ki-2':'GK2','hoc-ki-2':'HK2','khao-sat':'KS','vao-10':'V10','thpt-qg':'QG'};
const TRB={'le-viet-thuat':'LVT','ha-huy-tap':'HHT','huynh-thuc-khang':'HTK','chuyen-dh-vinh':'ĐHV','chuyen-phan-boi-chau':'PBC','nghi-loc-1':'NL1','nghi-loc-3':'NL3','on-tap-tiep':'GV'};
function ePath(e){return e.path||(e.tree?null:[e.grade,'khac'])}
function eTree(e){return e.tree||'t'}
function extraTruong(){const have=new Set((D.truong||[]).map(x=>x.k)),out=[];allE().forEach(e=>{if(e.tree==='t'&&e.path&&e.path[2]&&e.truongName){const k=String(e.path[e.path[1]==='thi-thu'?2:2]);if(!have.has(k)){have.add(k);out.push({k,name:String(e.truongName)})}}});return out}
function treeKids(tr,path){
  if(!path.length)return grades().map(g=>({k:String(g),name:'Toán '+g,badge:g}));
  const g=+path[0];
  if(tr==='t'){
    if(path.length===1){const k=(D.ky||[]).map(x=>({k:x.k,name:x.name,badge:KYB[x.k]||x.name.split(' ').pop()}));
      if(customE.some(e=>!e.tree&&e.grade===g))k.push({k:'khac',name:'Đề giáo viên tự nhập',badge:'+',sub:'Chưa phân loại kỳ thi, trường'});return k}
    if(path[1]==='khac')return null;
    if(path.length===2&&path[1]==='thi-thu'&&g===9&&(D.vao10||[]).length){const t=(D.truong||[]).concat(extraTruong()).filter(x=>x.k!=='on-tap-tiep'||examsUnder(tr,[...path,x.k]).length).map(x=>({k:x.k,name:x.name,badge:TRB[x.k]||x.name.replace(/^THPT\s*/,'').split(/\s+/).map(w=>w[0]).join('').slice(0,3)}));return [{k:'vao-10',name:'Thi thử 9 lên 10',badge:'9→10',sub:'Đề thi thử vào lớp 10 của các trường'},...t]}
    if(path[1]==='thi-thu'&&path[2]==='vao-10'){if(path.length===3)return (D.vao10||[]).map(x=>({k:x.k,name:x.name,badge:x.name.replace(/^(THCS|Phường)\s*/,'').split(/\s+/).map(w=>w[0]).join('').slice(0,3)}));return null}
    if(path.length===2)return (D.truong||[]).concat(extraTruong()).filter(x=>x.k!=='on-tap-tiep'||examsUnder(tr,[...path,x.k]).length).map(x=>({k:x.k,name:x.name,badge:TRB[x.k]||x.name.replace(/^THPT\s*/,'').split(/\s+/).map(w=>w[0]).join('').slice(0,3)}));
    const tt=path[1]==='thi-thu',NAM=()=>[...new Set((D.nam||[]).concat(allE().filter(e=>e.tree==='t'&&e.path).map(e=>String(e.path[e.path.length-1])).filter(n=>/^\d{4}-\d{4}$/.test(n))))].sort().map(n=>({k:n,name:'Năm học '+n.replace('-',' – '),badge:n.slice(2,4)+'–'+n.slice(7,9)}));
    if(path.length===3)return tt?(D.giaidoan||[]).filter(x=>!x.grades||x.grades.includes(g)).map(x=>({k:x.k,name:x.name,badge:GDB[x.k]||x.name[0]})):NAM();
    if(path.length===4&&tt)return NAM();
    return null}
  const S=(D.sgk||{})[g]||[];
  if(path.length===1)return S.map(c=>({k:'c'+c.c,name:'Chương '+ROM[c.c]+'. '+c.name,badge:ROM[c.c],sub:c.bai.length+' bài'}));
  if(path.length===2){const c=S.find(x=>'c'+x.c===path[1]);if(!c)return [];return [...c.bai.map(x=>({k:'b'+x.b,name:'Bài '+x.b+'. '+x.name,badge:x.b})),{k:'on',name:'Ôn tập chương '+ROM[c.c],badge:'Σ',sub:'Đề tổng hợp nhiều bài trong chương'}]}
  if(path.length===3)return (D.levels||[]).map(l=>({k:l.k,name:l.name,badge:l.k==='th-hop'?'TH+':l.k.toUpperCase(),col:LVC[l.k]}));
  return null}
function nodeName(tr,path){if(!path.length)return tr==='t'?'Đề thi các trường':'Đề phân dạng';const k=treeKids(tr,path.slice(0,-1))||[];return (k.find(x=>x.k===String(path[path.length-1]))||{}).name||path[path.length-1]}
function examsUnder(tr,path,take){return allE().filter(e=>eTree(e)===tr&&ePath(e)&&path.every((p,i)=>String(ePath(e)[i])===String(p))&&(!take||hasTake(e)))}
function packTop(e){return `<div class="flap"></div><span class="seal">${e.grade}</span>`}
function sheetCard(e){const c={tn:0,ds:0,tln:0,tl:0};e.sections.forEach(s=>s.qs.forEach(id=>{const q=Q[id];if(q)c[q.type]++}));const tot=c.tn+c.ds+c.tln+c.tl||1;
  return `<a class="pack" href="#de-${esc(e.id)}">${packTop(e)}<div class="lbl"><div class="lk"><span>TÚI ĐỀ THI · TOÁN ${e.grade}</span><em>${esc(e.gen?'Theo mức độ':(KIND[e.kind]||''))}</em></div><h3>${esc(e.title)}</h3><div class="tp">${esc(e.topic)}</div>
   <div class="mix">${ORDER.map(k=>c[k]?`<i class="c-${k}" style="width:${c[k]/tot*100}%"></i>`:'').join('')}</div>
   <div class="legend">${ORDER.filter(k=>c[k]).map(k=>`<span><i class="c-${k}"></i>${c[k]} ${TYPES[k].toLowerCase()}</span>`).join('')}</div></div></a>`}
function treeHref(base,tr,path){return '#'+base+(base==='de-thi'?'/'+tr:'')+(path.length?'/'+path.join('/'):'')}
function vTree(base,tr,mode){
  const take=mode==='take',ps=cur().split('/').slice(base==='de-thi'?2:1).filter(Boolean),path=[];
  for(const p of ps){const k=treeKids(tr,path);if(!k||!k.some(x=>x.k===p))break;path.push(p)}
  const kids=treeKids(tr,path),title=take?(tr==='t'?'Thi thử đề các trường':'Luyện đề phân dạng'):(tr==='t'?'Đề thi các trường':'Đề phân dạng');
  const desc=tr==='t'?'Chọn khối lớp, kỳ thi, trường và năm học. Mỗi đề mở ra như một tờ giấy thi, có đáp án và mã LaTeX gốc.':'Sắp xếp theo chương, bài của SGK Toán (bộ Kết nối tri thức) và theo mức độ: nhận biết, thông hiểu, vận dụng, vận dụng cao, tổng hợp.';
  const crumbs=[{n:tr==='t'?'Đề thi':'Phân dạng',h:treeHref(base,tr,[])}].concat(path.map((p,i)=>({n:nodeName(tr,path.slice(0,i+1)),h:treeHref(base,tr,path.slice(0,i+1))})));
  const LV=(tr==='t'?['Khối lớp','Kỳ thi','Trường',path[1]==='thi-thu'?(path[2]==='vao-10'?'Trường':'Giai đoạn'):'Năm học','Năm học']:['Khối lớp','Chương','Bài','Mức độ'])[path.length]||'';
  V.innerHTML=`<section class="band"><div class="wrap"><div class="ph"><div><h1>${title}</h1><p>${desc}</p></div>
    ${base==='de-thi'?`<div class="chips ttabs"><a class="chip ${tr==='t'?'on':''}" href="#de-thi/t">Đề thi các trường</a><a class="chip ${tr==='p'?'on':''}" href="#de-thi/p">Đề phân dạng</a></div>`:''}</div>
   ${take?resumeBanner():''}
   ${take&&tr==='p'&&!path.length?practiceBox():''}
   ${base==='de-thi'&&!path.length?`<div class="tools"><input class="inp" id="et" placeholder="Tìm nhanh theo tên đề, chủ đề…" value="${esc(EF.text)}" aria-label="Tìm đề"></div>`:''}
   <nav class="crumb" aria-label="Vị trí">${crumbs.map((c,i)=>i<crumbs.length-1?`<a href="${c.h}">${esc(c.n)}</a><span>›</span>`:`<b>${esc(c.n)}</b>`).join('')}</nav>
   <div id="tbody"></div></div></section>`;
  const body=$('#tbody');
  const drawTree=()=>{
    if(EF.text&&base==='de-thi'&&!path.length){const t=EF.text.toLowerCase();const list=allE().filter(e=>(e.title+' '+e.topic).toLowerCase().includes(t));body.innerHTML=`<p class="cnt" style="margin:0 0 12px">${list.length} đề khớp từ khóa</p><div class="sheets st">${list.map(sheetCard).join('')||'<div class="empty">Không có đề phù hợp.</div>'}</div>`;return}
    if(kids){body.innerHTML=`<p class="tlv">${LV}</p><div class="tnodes st ${path.length===3&&tr==='p'?'lv':''}">${kids.map(k=>{const n=examsUnder(tr,[...path,k.k],take).length;
      return `<a class="tnode ${n?'':'zero'}" href="${treeHref(base,tr,[...path,k.k])}" ${k.col?`style="--nc:${k.col}"`:''}><span class="tb">${esc(String(k.badge??''))}</span><span class="tt"><b>${esc(k.name)}</b><small>${n?n+' đề':'Chưa có đề'}${k.sub?' · '+esc(k.sub):''}</small></span></a>`}).join('')}</div>`;return}
    const list=examsUnder(tr,path,take),notes=[...new Set(list.map(e=>e.note).filter(Boolean))];
    body.innerHTML=(list.length?`<div class="sheets st">${take?takeCards(list.map(e=>({e,n:examItems(e).length,t:tlOf(e).length}))):list.map(sheetCard).join('')}</div>`:`<div class="empty">Mục này chưa có đề. Thầy sẽ cập nhật thêm sau.</div>`);
    if(take)bindTake()};
  drawTree();
  if($('#et'))$('#et').oninput=e=>{EF.text=e.target.value;drawTree();typeset(body)};
  if(take&&tr==='p'&&!path.length)bindPractice();
}
/* ---------- EXAM VIEW ---------- */
function secTitle(t,i){return ['PHẦN I. Câu trắc nghiệm nhiều phương án lựa chọn','PHẦN II. Câu trắc nghiệm đúng sai','PHẦN III. Câu trắc nghiệm trả lời ngắn','PHẦN IV. Tự luận'][ORDER.indexOf(t)]}
function vExam(id){
  const e=allE().find(x=>x.id===id);if(!e){V.innerHTML='<div class="wrap band"><div class="empty">Không tìm thấy đề này.</div></div>';return}
  const ids=e.sections.flatMap(s=>s.qs).filter(x=>Q[x]);
  const NUM={};if(e.gen){const c={};ids.forEach(x=>{const t=Q[x].type;c[t]=(c[t]||0)+1;NUM[x]=c[t]})}const nOf=x=>NUM[x]??Q[x].num;
  const qv=x=>{const q=Q[x];return e.gen&&q.dep&&NUM[q.dep]?{...q,stem:q.stem.replace(/((?:ở|của)\s+Câu\s+)(\d+)/,'$1'+NUM[q.dep])}:q};
  const tp=ePath(e),tr=eTree(e),back=tp?treeHref('de-thi',tr,tp):'#de-thi';
  const crumb=tp?tp.map((p,i)=>nodeName(tr,tp.slice(0,i+1))).join(' › '):'';
  V.innerHTML=`<section class="band"><div class="wrap">
   <div class="bar2"><a class="btn sm" href="${back}">← Quay lại danh mục</a><label pathLength="1" class="sw"><input type="checkbox" id="sa"> Hiện đáp án</label><span style="flex:1"></span>
    <button class="btn sm red" id="etake">Làm bài này</button><button class="btn sm" id="ea">Đưa cả đề vào đề đang soạn</button><label class="sw" title="Chèn sẵn preamble, header, footer để biên dịch thẳng bằng XeLaTeX"><input type="checkbox" class="xpre" ${texPre()?'checked':''}> Kèm preamble</label><button class="btn sm" id="ec">Sao chép LaTeX</button>${dl?'<button class="btn sm pr" id="ed">Tải file .tex</button>':''}</div>
   ${crumb?`<p class="ecrumb">${esc(crumb)}</p>`:''}<div class="paper" id="pp"><div class="xh"><h2>${esc(e.title)}</h2><p>Môn Toán · Lớp ${e.grade} · ${esc(e.topic)} · ${ids.length} câu</p></div>
   ${e.sections.map(s=>`<div pathLength="1" class="sec">${esc(s.title)}</div>`+s.qs.filter(x=>Q[x]).map(x=>qHTML(qv(x),{num:nOf(x),tags:false,add:true})).join('')).join('')}
   <div pathLength="1" class="sec">Bảng đáp án</div>${keyTable(ids.map(x=>({q:Q[x],num:nOf(x)})))}</div></div></section>`;
  $('#sa').onchange=ev=>$('#pp').classList.toggle('show',ev.target.checked);
  $('#ea').onclick=()=>{let n=0;ids.forEach(x=>{if(!C.ids.includes(x)){C.ids.push(x);n++}});saveC();$$('.add',V).forEach(b=>b.classList.add('in'));flyTo($('#ea'));toast(`Đã thêm ${n} câu vào đề đang soạn`)};
  const tex=()=>texPre()?texDoc(examTex({title:e.title,ids,shuffle:false},0,true),{L:e.title,R:'Toán '+e.grade}):(e.tex||examTex({title:e.title,ids,shuffle:false},0));bindPre();
  $('#etake').onclick=()=>{const its=examItems(e);const go=()=>startAttempt(e.title,its,{exam:e.id,grade:e.grade,tl:tlOf(e)});if(A&&!A.submitted&&A.items?.length){modal('Đang có bài làm dở','Bắt đầu đề mới sẽ bỏ bài đang làm dở.',[['Tiếp tục bài cũ','',()=>location.hash='lam-bai'],['Làm đề này','red',go]])}else go()};
  $('#ec').onclick=()=>copy(tex());if($('#ed'))$('#ed').onclick=()=>save(e.id+'.tex',tex());
}
function keyTable(items){const g={};items.forEach(it=>{(g[it.q.type]=g[it.q.type]||[]).push(it)});
  return ORDER.filter(k=>g[k]&&k!=='tl').map(k=>`<div style="margin-top:10px"><b style="font-size:14px">${TYPES[k]}</b><div pathLength="1" class="scroll" style="overflow-x:auto"><table class="keyt"><tr><th>Câu</th>${g[k].map(it=>`<th>${it.num}</th>`).join('')}</tr><tr><th>Đáp án</th>${g[k].map(it=>`<td>${k==='tn'?'ABCD'[it.ans??it.q.ans]??'?':k==='ds'?(it.q.ans||[]).join(''):esc(it.q.ans??'?')}</td>`).join('')}</tr></table></div></div>`).join('')}

/* ---------- QUESTION BANK ---------- */
function vBank(){
  V.innerHTML=`<section class="band"><div class="wrap"><div class="ph"><div><h1>Ngân hàng câu hỏi</h1><p>Lọc câu hỏi, xem đáp án và bấm dấu cộng để gom vào đề đang soạn. Câu nào tham chiếu bảng số liệu của câu khác sẽ được thêm kèm câu gốc.</p></div><a class="btn pr" href="#soan-de">Mở đề đang soạn</a></div>
   <div class="bank"><div class="res" style="order:2"><div class="tools"><button class="btn sm" id="ftog">Bộ lọc</button><input class="inp" id="ft" placeholder="Tìm trong nội dung câu hỏi…" value="${esc(F.text)}" aria-label="Tìm câu hỏi"><label pathLength="1" class="sw"><input type="checkbox" id="fa"> Hiện đáp án</label><button class="btn sm" id="fall">Thêm cả trang</button><span class="cnt" id="fc"></span></div><div id="fr"></div><div class="pg" id="fp"></div></div><aside class="flt" id="flt" style="order:1"></aside></div></div></section>`;
  const side=()=>{const tps=topicsOf(F.grade),sb=subsOf(F.grade,F.topic);
    $('#flt').innerHTML=`<h3>Khối lớp</h3><div class="chips">${[0,...grades()].map(g=>`<button class="chip ${F.grade===g?'on':''}" data-k="grade" data-v="${g}">${g?'Lớp '+g:'Tất cả'}</button>`).join('')}</div>
     <h3>Chủ đề</h3><select class="inp" id="ftp" aria-label="Chủ đề"><option value="">Tất cả chủ đề</option>${Object.entries(tps).map(([k,v])=>`<option ${F.topic===k?'selected':''} value="${esc(k)}">${esc(k)} (${v})</option>`).join('')}</select>
     <h3>Dạng toán</h3><div pathLength="1" class="subl">${Object.entries(sb).map(([k,v])=>`<label><input type="checkbox" data-sub="${esc(k)}" ${F.subs.includes(k)?'checked':''}><span>${esc(k)}</span><em>${v}</em></label>`).join('')}</div>
     <h3>Loại câu</h3><div class="chips">${ORDER.map(t=>`<button class="chip ${F.types.includes(t)?'on':''}" data-k="types" data-v="${t}">${TYPES[t]}</button>`).join('')}</div>
     <h3>Mức độ</h3><div class="chips">${Object.keys(LV).map(t=>`<button class="chip ${F.levels.includes(t)?'on':''}" data-k="levels" data-v="${t}">${LV[t]}</button>`).join('')}</div>
     <button class="btn sm" id="frs" style="margin-top:16px;width:100%">Xóa bộ lọc</button>`;
    $$('#flt .chip').forEach(b=>b.onclick=()=>{const k=b.dataset.k,v=b.dataset.v;if(k==='grade'){F.grade=+v;F.topic='';F.subs=[]}else{F[k]=F[k].includes(v)?F[k].filter(x=>x!==v):F[k].concat(v)}F.page=1;side();list()});
    $('#ftp').onchange=e=>{F.topic=e.target.value;F.subs=[];F.page=1;side();list()};
    $$('#flt [data-sub]').forEach(c=>c.onchange=()=>{F.subs=$$('#flt [data-sub]:checked').map(x=>x.dataset.sub);F.page=1;list()});
    $('#frs').onclick=()=>{Object.assign(F,{grade:0,topic:'',subs:[],types:[],levels:[],text:'',page:1});$('#ft').value='';side();list()}};
  let shown=[];
  const list=()=>{LS.set('flt',F);const t=F.text.toLowerCase();
    const r=allQ().filter(q=>(!F.grade||q.grade===F.grade)&&(!F.topic||q.topic===F.topic)&&(!F.subs.length||F.subs.includes(q.sub))&&(!F.types.length||F.types.includes(q.type))&&(!F.levels.length||F.levels.includes(q.level))&&(!t||(q.stem_tex||'').toLowerCase().includes(t)));
    const per=12,pages=Math.max(1,Math.ceil(r.length/per));F.page=Math.min(F.page,pages);shown=r.slice((F.page-1)*per,F.page*per);
    $('#fc').textContent=`${r.length} câu`;
    $('#fr').innerHTML=shown.length?`<div pathLength="1" class="st">${shown.map(q=>qHTML(q,{add:true})).join('')}</div>`:'<div class="empty">Không có câu hỏi nào khớp bộ lọc. Thử bỏ bớt điều kiện.</div>';
    $('#fr').classList.toggle('show',$('#fa').checked);
    const pb=[];for(let i=1;i<=pages;i++)if(i<=2||i>pages-2||Math.abs(i-F.page)<=1)pb.push(i);else if(pb[pb.length-1]!=='…')pb.push('…');
    $('#fp').innerHTML=pages>1?pb.map(i=>i==='…'?'<span style="padding:8px">…</span>':`<button class="${i===F.page?'on':''}" data-p="${i}">${i}</button>`).join(''):'';
    $$('#fp [data-p]').forEach(b=>b.onclick=()=>{F.page=+b.dataset.p;list();$('.res').scrollIntoView({behavior:'smooth'})});
    typeset($('#fr'))};
  side();list();
  $('#ft').oninput=e=>{F.text=e.target.value;F.page=1;clearTimeout(window._ft);window._ft=setTimeout(list,250)};
  $('#ftog').onclick=()=>$('#flt').classList.toggle('open');
  $('#fa').onchange=e=>$('#fr').classList.toggle('show',e.target.checked);
  $('#fall').onclick=()=>{let n=0;shown.forEach(q=>{if(!C.ids.includes(q.id)){addQ(q.id);n++}});$$('#fr .add').forEach(b=>b.classList.add('in'));flyTo($('#fall'));toast(`Đã thêm ${n} câu`)};
}

/* ---------- COMPOSER ---------- */
function ordered(ids){return ORDER.flatMap(t=>ids.filter(id=>Q[id]?.type===t))}
function version(ids,v,shuf){
  // returns [{q,num,opts,opts_tex,ans}] ; v=0 keeps original order
  const r=seeded(1000+v*7919);let out=[];
  ORDER.forEach(t=>{let g=ids.filter(id=>Q[id]?.type===t);
    if(v>0){const groups=[];g.forEach(id=>{const q=Q[id];const p=groups.find(G=>G.includes(q.dep));p?p.push(id):groups.push([id])});g=shuffle(groups,r).flat()}
    g.forEach(id=>{const q=prep(Q[id]);let opts=q.opts,ot=q.opts_tex,ans=q.ans,perm=null;
      if(q.type==='tn'&&v>0&&shuf){const p=shuffle([0,1,2,3].slice(0,q.opts.length),r);opts=p.map(i=>q.opts[i]);ot=p.map(i=>q.opts_tex[i]);ans=p.indexOf(q.ans);perm=p}
      out.push({q,opts,opts_tex:ot,ans,perm})})});
  const pos={};out.forEach((it,i)=>{it.num=out.filter((o,j)=>j<=i&&o.q.type===it.q.type).length;pos[it.q.id]=it.num});
  out.forEach(it=>{if(it.q.dep&&pos[it.q.dep]){const re=/((?:ở|của)\s+Câu\s+)(\d+)/;it.stem=it.q.stem.replace(re,'$1'+pos[it.q.dep]);it.stem_tex=it.q.stem_tex.replace(re,'$1'+pos[it.q.dep])}});
  return out}
function vComp(){
  C.ids=C.ids.filter(id=>Q[id]);C.ids=ordered(C.ids);saveC();
  const cnt=t=>C.ids.filter(id=>Q[id].type===t).length;
  V.innerHTML=`<section class="band"><div class="wrap"><div class="ph"><div><h1>Đề đang soạn</h1><p>Kéo thả để sắp xếp, đặt tên đề, chọn trộn phương án và số mã đề. Xem trước ngay bên phải, kèm bảng đáp án.</p></div></div>
   ${C.ids.length?`<div class="comp"><aside pathLength="1" class="side">
    <div class="box"><h3>Thông tin đề</h3>
     <div class="fld"><label class="lbl" for="ct">Tên đề</label><input class="inp" id="ct" value="${esc(C.title)}"></div>
     <div class="fld"><label class="lbl" for="cs">Trường / đơn vị</label><input class="inp" id="cs" value="${esc(C.school)}" placeholder="Có thể để trống"></div>
     <div class="row2"><div class="fld"><label class="lbl" for="cm">Môn</label><input class="inp" id="cm" value="${esc(C.subject)}"></div><div class="fld"><label class="lbl" for="ctm">Thời gian</label><input class="inp" id="ctm" value="${esc(C.time)}"></div></div>
     <div pathLength="1" class="sum">${ORDER.map(t=>`<div><b>${cnt(t)}</b><span>${TYPES[t]}</span></div>`).join('')}</div></div>
    <div class="box"><h3>Thứ tự câu</h3><ol class="ord" id="ord">${C.ids.map((id,i)=>{const q=Q[id];return `<li draggable="true" data-id="${esc(id)}"><span class="tag">${TYPES[q.type]}</span><span class="t">${esc((q.stem_tex||'').replace(/\\[a-zA-Z]+|[{}$]/g,'').slice(0,80))}</span><button class="x" data-rm="${esc(id)}" aria-label="Bỏ câu">×</button></li>`}).join('')}</ol></div>
    <div class="box"><h3>Trộn đề</h3><label pathLength="1" class="sw"><input type="checkbox" id="csh" ${C.shuffle?'checked':''}> Trộn phương án A–D</label>
     <div class="fld" style="margin-top:8px"><label class="lbl" for="cv">Số mã đề</label><select class="inp" id="cv">${[1,2,3,4,6,8].map(n=>`<option ${C.versions===n?'selected':''}>${n}</option>`).join('')}</select></div>
     <div class="acts"><button class="btn red" id="ctry">Làm thử đề này</button><button class="btn" id="cgr">Tạo đáp án để chấm thi</button><button class="btn pr" id="csave">Lưu vào Đề của tôi</button><label class="sw" title="Chèn sẵn preamble, header, footer để biên dịch thẳng bằng XeLaTeX"><input type="checkbox" class="xpre" ${texPre()?'checked':''}> Kèm preamble (XeLaTeX)</label><button class="btn pr" id="cword">Tải file Word (.docx)</button><button class="btn" id="ccopy">Sao chép LaTeX tất cả mã đề</button>${dl?'<button class="btn" id="cdl">Tải file .tex</button>':''}<button class="btn" id="cclr" style="color:var(--pen)">Xóa đề đang soạn</button></div></div>
    ${pdfBox()}
   </aside><div><div class="bar2"><div class="vers" id="vers"></div><span style="flex:1"></span><label pathLength="1" class="sw"><input type="checkbox" id="cans"> Hiện đáp án</label></div><div class="paper" id="cp"></div></div></div>`
   :`<div class="empty st"><h2 style="font-size:26px;color:var(--ink)">Đề đang soạn còn trống</h2><p>Vào ngân hàng câu hỏi để chọn từng câu, hoặc để hệ thống sinh đề theo ma trận.</p><div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap"><a class="btn pr" href="#cau-hoi">Chọn câu hỏi</a><a class="btn" href="#ma-tran">Sinh đề theo ma trận</a></div></div>`}</div></section>`;
  if(!C.ids.length)return;
  const prev=()=>{const n=C.versions;C.ver=Math.min(C.ver,n-1);
    $('#vers').innerHTML=Array.from({length:n},(_,v)=>`<button class="chip ${v===C.ver?'on':''}" data-v="${v}">${n>1?'Mã '+(101+v):'Bản gốc'}</button>`).join('');
    $$('#vers .chip').forEach(b=>b.onclick=()=>{C.ver=+b.dataset.v;saveC();prev()});
    const its=version(C.ids,n>1?C.ver+1:0,C.shuffle);
    $('#cp').innerHTML=`<div class="xh">${C.school?`<p style="font-weight:600;color:var(--ink)">${esc(C.school)}</p>`:''}<h2>${esc(C.title)}</h2><p>Môn ${esc(C.subject)} · Thời gian làm bài: ${esc(C.time)}${n>1?' · Mã đề '+(101+C.ver):''}</p></div>`+
     ORDER.filter(t=>its.some(i=>i.q.type===t)).map(t=>`<div pathLength="1" class="sec">${secTitle(t)}</div>`+its.filter(i=>i.q.type===t).map(i=>qHTML(i.q,{num:i.num,tags:false,opts:i.opts,ans:i.ans,stem:i.stem})).join('')).join('')+
     `<div pathLength="1" class="sec">Bảng đáp án</div>${keyTable(its)}`;
    $('#cp').classList.toggle('show',$('#cans').checked);typeset($('#cp'))};
  prev();
  [['ct','title'],['cs','school'],['cm','subject'],['ctm','time']].forEach(([i,k])=>$('#'+i).oninput=e=>{C[k]=e.target.value;saveC();clearTimeout(window._cp);window._cp=setTimeout(prev,400)});
  $('#csh').onchange=e=>{C.shuffle=e.target.checked;saveC();prev()};
  $('#cv').onchange=e=>{C.versions=+e.target.value;C.ver=0;saveC();prev()};
  $('#cans').onchange=e=>$('#cp').classList.toggle('show',e.target.checked);
  bindPre();const ctex=()=>{const b=allVersionsTex(texPre());return texPre()?texDoc(b,{L:C.pdfL||C.title,R:C.pdfR||('Toán '+gradeGuess()).trim()}):b};$('#ccopy').onclick=()=>copy(ctex());if($('#cdl'))$('#cdl').onclick=()=>save(slug(C.title)+'.tex',ctex());
  $('#cclr').onclick=()=>{if($('#cclr').dataset.sure){C.ids=[];saveC();render()}else{$('#cclr').dataset.sure=1;$('#cclr').textContent='Bấm lần nữa để xóa hẳn'}};
  $('#csave').onclick=saveExam;
  $('#cword').onclick=()=>wordExport(C,LS.get('wordopt',{key:true,sol:false}));
  bindPdfBox();
  $('#ctry').onclick=()=>{const items=compItems(C.versions>1?C.ver+1:0);const tl=C.ids.filter(id=>Q[id]?.type==='tl');if(!items.length&&!tl.length){toast('Đề chưa có câu hỏi');return}startAttempt(C.title+(C.versions>1?' – Mã '+(101+C.ver):''),items,{tl})};
  $('#cgr').onclick=()=>{location.hash='cham-thi';setTimeout(()=>$('#gfc')?.click(),500)};
  let dragId=null;$$('#ord li').forEach(li=>{li.ondragstart=()=>{dragId=li.dataset.id;li.classList.add('drag')};li.ondragend=()=>{li.classList.remove('drag');$$('#ord li').forEach(x=>x.classList.remove('over'))};
    li.ondragover=e=>{e.preventDefault();li.classList.add('over')};li.ondragleave=()=>li.classList.remove('over');
    li.ondrop=e=>{e.preventDefault();const to=li.dataset.id;if(!dragId||dragId===to)return;if(Q[dragId].type!==Q[to].type){toast('Chỉ sắp xếp trong cùng một loại câu');return}const a=C.ids.filter(x=>x!==dragId);a.splice(a.indexOf(to),0,dragId);C.ids=a;saveC();render()}});
}
const slug=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').replace(/[^A-Za-z0-9]+/g,'_').replace(/^_|_$/g,'')||'de';

/* ================= XUẤT ĐỀ RA WORD (.docx) =================
   Công thức: LaTeX → MathML (MathJax) → OMML (phương trình của Word, sửa được bằng Equation/MathType)
   Hình: ảnh SVG vẽ từ TikZ gốc → PNG độ phân giải cao */
const WX=(()=>{
  const X=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const INV=/[\u2061\u2062\u2063\u2064\u200b]/g;
  const NARY=/^[∑∏∐∫∬∭∮∯∰⋃⋂⋁⋀]$/;
  const ACC={'→':'⃗','⟶':'⃗','⃗':'⃗','←':'⃖','¯':'̅','‾':'̅','_':'̲','^':'̂','ˆ':'̂','̂':'̂','~':'̃','˜':'̃','̃':'̃','˙':'̇','¨':'̈','ˇ':'̌','´':'́','`':'̀','˘':'̆','⌢':'⌒','⌒':'⌒','⏜':'⌒'};
  const DS={R:'ℝ',N:'ℕ',Z:'ℤ',Q:'ℚ',C:'ℂ',P:'ℙ',H:'ℍ'};
  const MF='<w:rPr><w:rFonts w:ascii="Cambria Math" w:hAnsi="Cambria Math"/></w:rPr>';
  const TF='<w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/></w:rPr>';
  const mr=(t,sty,nor)=>{t=String(t).replace(INV,'').replace(/\u2225/g,'\u2215\u2215');if(!t)return '';const p=(sty||nor)?`<m:rPr>${nor?'<m:nor/>':''}${sty?`<m:sty m:val="${sty}"/>`:''}</m:rPr>`:'';return `<m:r>${p}${nor?TF:MF}<m:t xml:space="preserve">${X(t)}</m:t></m:r>`};
  const K=n=>[...n.children];
  const tc=n=>(n.getAttribute&&n.getAttribute('data-mjx-texclass'))||'';
  const isMo=(n,ch)=>n&&n.localName==='mo'&&(ch==null||n.textContent.replace(INV,'').trim()===ch);
  const naryBase=n=>{if(!n)return null;if(n.localName==='mo'&&NARY.test(n.textContent.trim()))return n.textContent.trim();if(['msubsup','munderover','msub','msup','munder','mover'].includes(n.localName)){const b=K(n)[0];if(b&&b.localName==='mo'&&NARY.test(b.textContent.trim()))return b.textContent.trim()}return null};
  function nary(n,rest){const ch=naryBase(n);let sub='',sup='';const k=K(n);
    if(n.localName==='msubsup'||n.localName==='munderover'){sub=cv(k[1]);sup=cv(k[2])}else if(n.localName==='msub'||n.localName==='munder')sub=cv(k[1]);else if(n.localName==='msup'||n.localName==='mover')sup=cv(k[1]);
    const lim=(n.localName==='munderover'||n.localName==='munder'||n.localName==='mover')?'undOvr':'subSup';
    return `<m:nary><m:naryPr><m:chr m:val="${X(ch)}"/><m:limLoc m:val="${lim}"/>${sub?'':'<m:subHide m:val="1"/>'}${sup?'':'<m:supHide m:val="1"/>'}</m:naryPr><m:sub>${sub}</m:sub><m:sup>${sup}</m:sup><m:e>${row(rest)}</m:e></m:nary>`}
  function table(t,mode){const rows=K(t).filter(r=>r.localName==='mtr'||r.localName==='mlabeledtr');
    if(mode==='eq')return `<m:eqArr>${rows.map(r=>`<m:e>${K(r).filter(c=>c.localName==='mtd').map(c=>row(K(c))).join(mr(' ','p'))}</m:e>`).join('')}</m:eqArr>`;
    const nc=Math.max(1,...rows.map(r=>K(r).filter(c=>c.localName==='mtd').length));
    return `<m:m><m:mPr><m:mcs><m:mc><m:mcPr><m:count m:val="${nc}"/><m:mcJc m:val="center"/></m:mcPr></m:mc></m:mcs></m:mPr>${rows.map(r=>`<m:mr>${Array.from({length:nc},(_,i)=>{const c=K(r).filter(c=>c.localName==='mtd')[i];return `<m:e>${c?row(K(c)):''}</m:e>`}).join('')}</m:mr>`).join('')}</m:m>`}
  const OPN='([{⟨⌊⌈',CLS=')]}⟩⌋⌉';
  const unwrap=n=>{while(n&&(n.localName==='mrow'||n.localName==='TeXAtom')&&n.children.length===1&&n.firstElementChild.localName==='mo')n=n.firstElementChild;return n};
  const brk=(n,set)=>n&&n.localName==='mo'&&n.getAttribute('stretchy')!=='true'&&set.includes(n.textContent.trim())&&n.textContent.trim().length===1;
  function row(list){let out='';list=list.filter(n=>n.nodeType===1).map(unwrap);
    for(let i=0;i<list.length;i++){const n=list[i];
      if(naryBase(n)){out+=nary(n,list.slice(i+1));break}
      // \left( ... \right) hoặc ngoặc mở/đóng cùng cấp
      if(n.localName==='mo'&&tc(n)==='OPEN'&&(n.getAttribute('fence')==='true'||n.getAttribute('stretchy')==='true')){let d=0,j=i+1;for(;j<list.length;j++){const m=list[j];if(m.localName==='mo'&&tc(m)==='OPEN'&&(m.getAttribute('fence')==='true'||m.getAttribute('stretchy')==='true'))d++;if(m.localName==='mo'&&tc(m)==='CLOSE'&&(m.getAttribute('fence')==='true'||m.getAttribute('stretchy')==='true')){if(!d)break;d--}}
        if(j<list.length){out+=fence(n.textContent.trim(),list[j].textContent.trim(),list.slice(i+1,j));i=j;continue}}
      if(isMo(n,'/')&&isMo(list[i+1],'/')){out+=mr('\u2215\u2215','p');i++;continue}
      if(brk(n,OPN)){let d=0,j=i+1;for(;j<list.length;j++){if(brk(list[j],OPN))d++;else if(brk(list[j],CLS)){if(!d)break;d--}}
        if(j<list.length){out+=fence(n.textContent.trim(),list[j].textContent.trim(),list.slice(i+1,j));i=j;continue}}
      if(isMo(n,'|')&&n.getAttribute('stretchy')!=='true'){let j=i+1;for(;j<list.length;j++)if(isMo(list[j],'|'))break;if(j<list.length&&j>i+1){out+=fence('|','|',list.slice(i+1,j));i=j;continue}}
      out+=cv(n)}
    return out}
  function fence(b,e,inner){const one=inner.length===1&&inner[0].localName==='mtable';const body=one?table(inner[0],b==='{'&&!e?'eq':'m'):row(inner);
    return `<m:d><m:dPr><m:begChr m:val="${X(b)}"/><m:endChr m:val="${X(e)}"/><m:grow m:val="1"/></m:dPr><m:e>${body}</m:e></m:d>`}
  function cv(n){if(!n||n.nodeType!==1)return '';const k=K(n),N=n.localName;
    switch(N){
      case 'math':case 'mrow':case 'mstyle':case 'mpadded':case 'menclose':case 'mlabeledtr':case 'mtd':case 'TeXAtom':
        if(N==='mrow'&&k.length>=2&&isMo(k[0])&&tc(k[0])==='OPEN'&&isMo(k[k.length-1])&&tc(k[k.length-1])==='CLOSE'&&tc(n)==='INNER')return fence(k[0].textContent.trim(),k[k.length-1].textContent.trim(),k.slice(1,-1));
        return row(k);
      case 'semantics':return cv(k[0]);
      case 'mphantom':return '';
      case 'mi':{let t=n.textContent;const v=n.getAttribute('mathvariant');if(v==='double-struck'){return mr([...t].map(c=>DS[c]||c).join(''),'p')}
        if(v==='bold'||v==='bold-italic')return mr(t,v==='bold'?'b':'bi');if(v==='normal'||t.replace(INV,'').length>1)return mr(t,'p');return mr(t)}
      case 'mn':return mr(n.textContent,'p');
      case 'mo':{const t=n.textContent;return mr(t,'p')}
      case 'mtext':case 'ms':return mr(n.textContent.replace(/\u00a0/g,' '),'p',true);
      case 'mspace':{const w=parseFloat(n.getAttribute('width')||'0');return w>=0.9?mr('\u2003','p'):w>=0.45?mr('\u2002','p'):w>=0.2?mr('\u2005','p'):''}
      case 'mfrac':{const lt=n.getAttribute('linethickness');return `<m:f>${lt==='0'||lt==='0px'?'<m:fPr><m:type m:val="noBar"/></m:fPr>':''}<m:num>${cv(k[0])}</m:num><m:den>${cv(k[1])}</m:den></m:f>`}
      case 'msqrt':return `<m:rad><m:radPr><m:degHide m:val="1"/></m:radPr><m:deg/><m:e>${row(k)}</m:e></m:rad>`;
      case 'mroot':return `<m:rad><m:deg>${cv(k[1])}</m:deg><m:e>${cv(k[0])}</m:e></m:rad>`;
      case 'msup':return `<m:sSup><m:e>${cv(k[0])}</m:e><m:sup>${cv(k[1])}</m:sup></m:sSup>`;
      case 'msub':return `<m:sSub><m:e>${cv(k[0])}</m:e><m:sub>${cv(k[1])}</m:sub></m:sSub>`;
      case 'msubsup':return `<m:sSubSup><m:e>${cv(k[0])}</m:e><m:sub>${cv(k[1])}</m:sub><m:sup>${cv(k[2])}</m:sup></m:sSubSup>`;
      case 'mover':{const a=k[1],at=a&&a.textContent.trim();
        if(a&&a.localName==='mo'&&ACC[at]!=null)return (at==='¯'||at==='‾')&&a.getAttribute('stretchy')==='true'&&false?'':`<m:acc><m:accPr><m:chr m:val="${X(ACC[at])}"/></m:accPr><m:e>${cv(k[0])}</m:e></m:acc>`;
        return `<m:limUpp><m:e>${cv(k[0])}</m:e><m:lim>${cv(a)}</m:lim></m:limUpp>`}
      case 'munder':{const a=k[1],at=a&&a.textContent.trim();if(a&&a.localName==='mo'&&(at==='_'||at==='‾'||at==='¯'))return `<m:bar><m:barPr><m:pos m:val="bot"/></m:barPr><m:e>${cv(k[0])}</m:e></m:bar>`;
        return `<m:limLow><m:e>${cv(k[0])}</m:e><m:lim>${cv(a)}</m:lim></m:limLow>`}
      case 'munderover':return `<m:limUpp><m:e><m:limLow><m:e>${cv(k[0])}</m:e><m:lim>${cv(k[1])}</m:lim></m:limLow></m:e><m:lim>${cv(k[2])}</m:lim></m:limUpp>`;
      case 'mtable':return table(n,'m');
      case 'merror':return mr(n.textContent,'p');
      default:return row(k)}}
  let mjOK=null;
  async function mj(){if(mjOK!==null)return mjOK;for(let i=0;i<100&&!(window.MathJax&&MathJax.startup&&MathJax.startup.promise);i++)await new Promise(r=>setTimeout(r,100));
    try{await MathJax.startup.promise;mjOK=typeof MathJax.tex2mml==='function'}catch(e){mjOK=false}return mjOK}
  function omml(tex,disp){tex=String(tex).trim();if(!tex)return '';
    if(!mjOK)return `<m:oMath>${mr(tex)}</m:oMath>`;
    try{const s=MathJax.tex2mml(tex,{display:!!disp});const d=new DOMParser().parseFromString(s,'application/xml');const m=d.documentElement;if(m.querySelector('parsererror'))throw 0;return `<m:oMath>${cv(m)}</m:oMath>`}
    catch(e){return `<m:oMath>${mr(tex)}</m:oMath>`}}
  // ---------- văn bản ----------
  const wr=(t,f={})=>{if(!t)return '';return `<w:r><w:rPr>${f.b?'<w:b/>':''}${f.i?'<w:i/>':''}${f.u?'<w:u w:val="single"/>':''}${f.color?`<w:color w:val="${f.color}"/>`:''}${f.sz?`<w:sz w:val="${f.sz}"/><w:szCs w:val="${f.sz}"/>`:''}${f.sup?'<w:vertAlign w:val="superscript"/>':''}${f.sub?'<w:vertAlign w:val="subscript"/>':''}</w:rPr><w:t xml:space="preserve">${X(t)}</w:t></w:r>`};
  const TAB='<w:r><w:tab/></w:r>';
  const P=(runs,o={})=>`<w:p><w:pPr>${o.keep?'<w:keepNext/>':''}${o.tabs?`<w:tabs>${o.tabs.map(t=>`<w:tab w:val="left" w:pos="${t}"/>`).join('')}</w:tabs>`:''}<w:spacing w:before="${o.before||0}" w:after="${o.after==null?40:o.after}" w:line="${o.line||276}" w:lineRule="auto"/>${o.ind?`<w:ind w:left="${o.ind}"${o.hang?` w:hanging="${o.hang}"`:''}/>`:''}${o.align?`<w:jc w:val="${o.align}"/>`:''}</w:pPr>${runs}</w:p>`;
  // ---------- hình ----------
  function mkCtx(){return{imgs:[],id:1}}
  async function raster(src){return new Promise(ok=>{const im=new Image();im.onload=()=>{let w=im.naturalWidth||300,h=im.naturalHeight||200;
      const m=decodeURIComponent(src).match(/<svg[^>]*\swidth=['"]([\d.]+)(pt|px)?['"][^>]*\sheight=['"]([\d.]+)(pt|px)?['"]/);let wpt=w*0.75,hpt=h*0.75;if(m){wpt=+m[1]*(m[2]==='px'?0.75:1);hpt=+m[3]*(m[4]==='px'?0.75:1)}
      const sc=Math.min(4,2400/Math.max(wpt,hpt));const cv=document.createElement('canvas');cv.width=Math.max(1,Math.round(wpt*sc*1.3333));cv.height=Math.max(1,Math.round(hpt*sc*1.3333));const g=cv.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,cv.width,cv.height);g.drawImage(im,0,0,cv.width,cv.height);
      cv.toBlob(b=>ok({blob:b,wpt,hpt}),'image/png')};im.onerror=()=>ok(null);im.src=src})}
  async function imgRun(ctx,src,maxCm=15.5){const r=await raster(src);if(!r||!r.blob)return '';const id=ctx.id++,rid='rIdI'+id;ctx.imgs.push({rid,name:`image${id}.png`,blob:r.blob});
    let cx=Math.round(r.wpt*12700),cy=Math.round(r.hpt*12700);const mx=maxCm*360000;if(cx>mx){cy=Math.round(cy*mx/cx);cx=mx}
    return `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${id}" name="Hinh ${id}"/><wp:cNvGraphicFramePr><a:graphicFrameLocks xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${id}" name="image${id}.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${rid}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`}
  // ---------- HTML của câu hỏi → các đoạn Word ----------
  const MRE=/\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\$((?:\\\$|[^$])+?)\$|\\\(([\s\S]+?)\\\)/g;
  async function blocks(ctx,html,opt={}){
    const doc=new DOMParser().parseFromString(`<div id="r">${html||''}</div>`,'text/html');const root=doc.getElementById('r');
    const out=[];let cur='';let first=true;const pre=opt.prefix||'';
    const flush=(o={})=>{if(!cur.trim()&&!o.force){cur='';return}out.push(P((first?pre:'')+cur,Object.assign({ind:opt.ind,hang:opt.hang},o)));first=false;cur=''};
    const text=(t,f)=>{t=t.replace(/\s+/g,' ');let last=0,m;MRE.lastIndex=0;
      while((m=MRE.exec(t))){cur+=wr(t.slice(last,m.index),f);const disp=m[1]!=null||m[2]!=null;const tex=m[1]??m[2]??m[3]??m[4];
        if(disp){flush();out.push(P(`<m:oMathPara>${omml(tex,true)}</m:oMathPara>`,{align:'center'}));first=false}else cur+=omml(tex);last=m.index+m[0].length}
      cur+=wr(t.slice(last),f)};
    const BLK=/^(div|p|figure|ol|ul|li|table|center|h\d|section)$/;
    async function walk(n,f){for(const c of [...n.childNodes]){
      if(c.nodeType===3){text(c.nodeValue,f);continue}if(c.nodeType!==1)continue;const t=c.localName;
      if(t==='br'){flush();continue}
      if(t==='img'){const centered=!!c.closest('.ctr,figure');const run=await imgRun(ctx,c.getAttribute('src'),centered?15.5:5);if(centered){flush();out.push(P(run,{align:'center',after:80}));first=false}else cur+=run;continue}
      if(t==='table'){flush();out.push(await tbl(ctx,c));first=false;continue}
      if(t==='li'){flush();const ol=c.parentElement&&c.parentElement.localName==='ol';const idx=[...c.parentElement.children].indexOf(c);cur+=wr(ol?`${idx+1}. `:'– ',f);await walk(c,f);flush({ind:(opt.ind||0)+284});continue}
      const nf=Object.assign({},f);if(t==='b'||t==='strong')nf.b=1;if(t==='i'||t==='em')nf.i=1;if(t==='u')nf.u=1;if(t==='sup')nf.sup=1;if(t==='sub'&&!c.classList.contains('sub'))nf.sub=1;
      if(BLK.test(t)){flush();await walk(c,nf);flush({align:c.classList.contains('ctr')?'center':undefined});continue}
      await walk(c,nf)}}
    await walk(root,{});flush();
    if(first&&pre)out.push(P(pre,{ind:opt.ind,hang:opt.hang}));
    return out}
  async function tbl(ctx,t){const rows=[...t.querySelectorAll('tr')];const nc=Math.max(1,...rows.map(r=>[...r.children].reduce((s,c)=>s+(+c.getAttribute('colspan')||1),0)));
    const W=9600,cw=Math.floor(W/nc);let x=`<w:tbl><w:tblPr><w:tblW w:w="0" w:type="auto"/><w:jc w:val="center"/><w:tblBorders>${['top','left','bottom','right','insideH','insideV'].map(s=>`<w:${s} w:val="single" w:sz="4" w:space="0" w:color="000000"/>`).join('')}</w:tblBorders><w:tblCellMar><w:left w:w="80" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${Array.from({length:nc},()=>`<w:gridCol w:w="${cw}"/>`).join('')}</w:tblGrid>`;
    for(const r of rows){x+='<w:tr>';for(const c of [...r.children]){const sp=+c.getAttribute('colspan')||1;const bl=await blocks(ctx,c.innerHTML);x+=`<w:tc><w:tcPr><w:tcW w:w="${cw*sp}" w:type="dxa"/>${sp>1?`<w:gridSpan w:val="${sp}"/>`:''}<w:vAlign w:val="center"/></w:tcPr>${(bl.length?bl:[P('')]).map(p=>p.replace('<w:pPr>','<w:pPr><w:jc w:val="center"/>')).join('')}</w:tc>`}x+='</w:tr>'}
    return x+'</w:tbl>'+P('',{after:0})}
  // ---------- dựng đề ----------
  const BLUE='0B3D91',RED='C00000';
  const plain=h=>{const d=document.createElement('div');d.innerHTML=h||'';return d.textContent||''};
  const hasBlock=h=>/<(img|table|div|figure|br|ol|ul)\b/i.test(h||'');
  async function optsTN(ctx,it){const o=it.opts||[];const lens=o.map(h=>plain(h).replace(/\$[^$]*\$/g,m=>'x'.repeat(Math.ceil(m.length*0.55))).length);const mx=Math.max(0,...lens);
    let cols=hasBlock(o.join(''))?(o.some(h=>/<img/i.test(h))?2:1):(mx<=22?4:mx<=48?2:1);if(it.q.cols&&it.q.cols<cols)cols=it.q.cols;
    const lab=i=>wr('ABCD'[i]+'. ',{b:1,color:BLUE});const out=[];
    if(cols>1&&!hasBlock(o.join('').replace(/<img[^>]*>/g,''))){const step=Math.floor(9638/cols),tabs=Array.from({length:cols-1},(_,i)=>284+step*(i+1));
      for(let r=0;r<o.length;r+=cols){let runs='';for(let i=r;i<Math.min(o.length,r+cols);i++){if(i>r)runs+=TAB;const b=await blocks(ctx,o[i]);runs+=lab(i)+b.map(p=>p.replace(/^<w:p><w:pPr>[\s\S]*?<\/w:pPr>/,'').replace(/<\/w:p>$/,'')).join(' ')}
        out.push(P(runs,{tabs,ind:284}))}}
    else for(let i=0;i<o.length;i++)out.push(...await blocks(ctx,o[i],{prefix:lab(i),ind:568,hang:284}));
    return out}
  const SECT={tn:'PHẦN I. Câu trắc nghiệm nhiều phương án lựa chọn.',ds:'PHẦN II. Câu trắc nghiệm đúng sai.',tln:'PHẦN III. Câu trắc nghiệm trả lời ngắn.',tl:'PHẦN IV. Tự luận.'};
  const SECD={tn:' Thí sinh trả lời từ câu 1 đến câu {n}. Mỗi câu hỏi thí sinh chỉ chọn một phương án.',ds:' Thí sinh trả lời từ câu 1 đến câu {n}. Trong mỗi ý a), b), c), d) ở mỗi câu, thí sinh chọn đúng hoặc sai.',tln:' Thí sinh trả lời từ câu 1 đến câu {n}.',tl:''};
  function header(meta,code){const L=[],R=[];
    L.push(P(wr((meta.school||'TIỆP MATH').toUpperCase(),{b:1}),{align:'center',after:0}));L.push(P(wr('—————————',{sz:20}),{align:'center',after:0}));
    R.push(P(wr(String(meta.title||'ĐỀ KIỂM TRA').toUpperCase(),{b:1}),{align:'center',after:0}));R.push(P(wr(`Môn: ${meta.subject||'Toán'}`,{b:1}),{align:'center',after:0}));R.push(P(wr(`Thời gian làm bài: ${meta.time||''}`,{i:1}),{align:'center',after:0}));
    const cell=(ps,w)=>`<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/></w:tcPr>${ps.join('')}</w:tc>`;
    const nb=`<w:tblBorders>${['top','left','bottom','right','insideH','insideV'].map(s=>`<w:${s} w:val="nil"/>`).join('')}</w:tblBorders>`;
    let x=`<w:tbl><w:tblPr><w:tblW w:w="9638" w:type="dxa"/>${nb}</w:tblPr><w:tblGrid><w:gridCol w:w="3800"/><w:gridCol w:w="5838"/></w:tblGrid><w:tr>${cell(L,3800)}${cell(R,5838)}</w:tr></w:tbl>`;
    x+=P('',{after:0});
    x+=P(wr('Họ và tên thí sinh: ..................................................   Số báo danh: ....................')+(code?TAB+`<w:r><w:rPr><w:b/><w:bdr w:val="single" w:sz="6" w:space="1" w:color="000000"/></w:rPr><w:t xml:space="preserve"> Mã đề ${code} </w:t></w:r>`:''),{tabs:[8000],after:120});
    return x}
  async function examBody(ctx,meta,its,o){let x='';
    for(const t of ['tn','ds','tln','tl']){const g=its.filter(i=>i.q.type===t);if(!g.length)continue;
      x+=P(wr(SECT[t],{b:1})+wr(SECD[t].replace('{n}',g.length)),{before:120,after:60,keep:true});
      for(const it of g){const q=it.q,stem=it.stem||q.stem;
        const bl=await blocks(ctx,stem,{prefix:wr(`Câu ${it.num}. `,{b:1,color:BLUE})});x+=bl.join('');
        if(t==='tn')x+=(await optsTN(ctx,it)).join('');
        if(t==='ds')for(let k=0;k<(q.opts||[]).length;k++)x+=(await blocks(ctx,q.opts[k],{prefix:wr('abcd'[k]+') ',{b:1,color:BLUE}),ind:568,hang:284})).join('');
        if(o.solInline&&q.sol){x+=(await blocks(ctx,q.sol,{prefix:wr('Lời giải. ',{b:1,i:1,color:RED})})).join('')}}}
    x+=P(wr('------------- HẾT -------------',{b:1}),{align:'center',before:200});
    return x}
  function keyTable(its){const tn=its.filter(i=>i.q.type==='tn');let x='';
    if(tn.length){const per=10;const cw=Math.floor(9638/per);const bd=`<w:tblBorders>${['top','left','bottom','right','insideH','insideV'].map(s=>`<w:${s} w:val="single" w:sz="4" w:space="0" w:color="000000"/>`).join('')}</w:tblBorders>`;
      x+=P(wr('Phần I',{b:1}),{keep:true});x+=`<w:tbl><w:tblPr><w:tblW w:w="9638" w:type="dxa"/>${bd}</w:tblPr><w:tblGrid>${Array.from({length:per},()=>`<w:gridCol w:w="${cw}"/>`).join('')}</w:tblGrid>`;
      for(let r=0;r<tn.length;r+=per){const sl=tn.slice(r,r+per);const cell=t=>`<w:tc><w:tcPr><w:tcW w:w="${cw}" w:type="dxa"/></w:tcPr>${P(t,{align:'center',after:0})}</w:tc>`;
        x+=`<w:tr>${Array.from({length:per},(_,i)=>cell(sl[i]?wr(String(sl[i].num),{b:1}):''))}</w:tr><w:tr>${Array.from({length:per},(_,i)=>cell(sl[i]?wr('ABCD'[sl[i].ans],{b:1,color:RED}):''))}</w:tr>`.replace(/>,</g,'><')}
      x+='</w:tbl>'+P('')}
    const ds=its.filter(i=>i.q.type==='ds');if(ds.length){x+=P(wr('Phần II',{b:1}),{keep:true});ds.forEach(i=>{x+=P(wr(`Câu ${i.num}: `,{b:1})+(i.q.ans||[]).map((a,k)=>wr(`${'abcd'[k]}) ${a==='Đ'?'Đúng':a==='S'?'Sai':a}`+(k<3?';   ':''))).join(''))})}
    const tl=its.filter(i=>i.q.type==='tln');if(tl.length){x+=P(wr('Phần III',{b:1}),{keep:true});x+=P(tl.map(i=>wr(`Câu ${i.num}: `,{b:1})+wr(String(i.q.ans??'')+'     ')).join(''))}
    return x}
  async function solutions(ctx,its){let x='';const g=its.filter(i=>i.q.sol);if(!g.length)return '';
    x+=P(wr('LỜI GIẢI CHI TIẾT',{b:1,color:BLUE}),{align:'center',before:200,after:120});
    for(const t of ['tn','ds','tln','tl'])for(const it of g.filter(i=>i.q.type===t))x+=(await blocks(ctx,it.q.sol,{prefix:wr(`${{tn:'Phần I',ds:'Phần II',tln:'Phần III',tl:'Tự luận'}[t]} – Câu ${it.num}. `,{b:1,color:BLUE})})).join('');
    return x}
  const PB='<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
  // meta: {title,school,subject,time,ids,shuffle,versions}; o: {key,sol,solInline,size}
  async function build(meta,o={}){await mj();await loadLib('https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js');
    const ctx=mkCtx();const n=Math.max(1,meta.versions||1);let body='';const vers=[];
    for(let v=0;v<n;v++){const vi=n>1?v+1:0,code=n>1?100+vi:'';const its=version(meta.ids,vi,meta.shuffle);vers.push({code,its});
      if(v)body+=PB;body+=header(meta,code)+await examBody(ctx,meta,its,o)}
    if(o.key!==false){body+=PB+P(wr('ĐÁP ÁN',{b:1,sz:28,color:BLUE}),{align:'center',after:120});
      for(const V of vers){if(V.code)body+=P(wr('Mã đề '+V.code,{b:1,u:1}),{before:120,keep:true});body+=keyTable(V.its)}}
    if(o.sol)body+=PB+await solutions(ctx,vers[0].its);
    const sz=o.size||24;
    const NS='xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math"';
    const docXml=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${NS}><w:body>${body}<w:sectPr><w:footerReference w:type="default" r:id="rIdF1"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1021" w:right="1134" w:bottom="1021" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>`;
    const styles=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:eastAsia="Times New Roman" w:cs="Times New Roman"/><w:sz w:val="${sz}"/><w:szCs w:val="${sz}"/><w:lang w:val="vi-VN"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="40" w:line="276" w:lineRule="auto"/><w:jc w:val="both"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style><w:style w:type="paragraph" w:styleId="Footer"><w:name w:val="footer"/><w:basedOn w:val="Normal"/></w:style></w:styles>`;
    const settings=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:settings xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math"><w:defaultTabStop w:val="720"/><m:mathPr><m:mathFont m:val="Cambria Math"/><m:brkBin m:val="before"/><m:smallFrac m:val="0"/><m:dispDef/><m:lMargin m:val="0"/><m:rMargin m:val="0"/><m:defJc m:val="centerGroup"/><m:intLim m:val="subSup"/><m:naryLim m:val="undOvr"/></m:mathPr><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>`;
    const footer=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:ftr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:p><w:pPr><w:pStyle w:val="Footer"/><w:jc w:val="center"/></w:pPr><w:r><w:rPr><w:sz w:val="20"/></w:rPr><w:t xml:space="preserve">Trang </w:t></w:r><w:r><w:rPr><w:sz w:val="20"/></w:rPr><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:rPr><w:sz w:val="20"/></w:rPr><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r><w:r><w:rPr><w:sz w:val="20"/></w:rPr><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:rPr><w:sz w:val="20"/></w:rPr><w:t>1</w:t></w:r><w:r><w:rPr><w:sz w:val="20"/></w:rPr><w:fldChar w:fldCharType="end"/></w:r><w:r><w:rPr><w:sz w:val="20"/></w:rPr><w:t xml:space="preserve"> · Tiệp Math</w:t></w:r></w:p></w:ftr>`;
    const rels=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdS" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rIdT" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/><Relationship Id="rIdF1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/>${ctx.imgs.map(i=>`<Relationship Id="${i.rid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/${i.name}"/>`).join('')}</Relationships>`;
    const ct=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/><Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`;
    const core=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${X(meta.title||'Đề thi')}</dc:title><dc:creator>Tiệp Math</dc:creator></cp:coreProperties>`;
    const z=new JSZip();z.file('[Content_Types].xml',ct);z.file('_rels/.rels',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`);
    z.file('docProps/core.xml',core);z.file('word/document.xml',docXml);z.file('word/styles.xml',styles);z.file('word/settings.xml',settings);z.file('word/footer1.xml',footer);z.file('word/_rels/document.xml.rels',rels);
    ctx.imgs.forEach(i=>z.file('word/media/'+i.name,i.blob));
    return {blob:await z.generateAsync({type:'blob',mimeType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'}),mathOK:mjOK,imgs:ctx.imgs.length}}
  return{build,omml:async t=>{await mj();return omml(t)}}})();
window.TiepWX={WX,allE:()=>allE(),allQ:()=>allQ()};
async function wordExport(meta,o){toast('Đang tạo file Word…');try{const r=await WX.build(meta,o);await saveBlob(slug(meta.title||'de')+'.docx',r.blob);if(!r.mathOK)toast('Chưa tải được bộ chuyển công thức – công thức được ghi dạng chữ')}catch(e){console.error(e);toast('Chưa tạo được file Word: '+(e.message||'lỗi'))}}

/* ---------- LaTeX export ---------- */
function examTex(meta,v,pre){
  const its=version(meta.ids,v,meta.shuffle);const L=[];const vs=v>0?` -- Mã đề ${100+v}`:'';
  L.push('%===================================================================',`% ${meta.title}${vs}`,'% Xuất từ Tiệp Math','%===================================================================','',
   '\\begin{center}',(meta.school?`\t{\\bfseries ${meta.school}}\\\\`:'')+`\t{\\large\\bfseries ${meta.title.toUpperCase()}}\\\\`,`\t\\textit{Môn ${meta.subject||'Toán'} -- Thời gian làm bài: ${meta.time||''}}${v>0?`\\\\\n\t\\textbf{Mã đề ${100+v}}`:''}`,'\\end{center}','');
  const head={tn:'\\noindent\\textbf{PHẦN I. Câu trắc nghiệm nhiều phương án lựa chọn.} Mỗi câu hỏi thí sinh chỉ chọn một phương án.',ds:'\\noindent\\textbf{PHẦN II. Câu trắc nghiệm đúng sai.} Trong mỗi ý a), b), c), d) ở mỗi câu, thí sinh chọn đúng hoặc sai.',tln:'\\noindent\\textbf{PHẦN III. Câu trắc nghiệm trả lời ngắn.}',tl:'\\noindent\\textbf{PHẦN IV. Tự luận.}'};
  const key=[];
  ORDER.forEach(t=>{const g=its.filter(i=>i.q.type===t);if(!g.length)return;L.push(head[t],'',pre?'\\begin{enumerate}':'\\begin{enumerate}[label=\\textbf{Câu \\arabic*.},leftmargin=*]','');
    g.forEach(i=>{const q=i.q,st=(i.stem_tex||q.stem_tex).trim();L.push('\t\\item '+st.replace(/\n/g,'\n\t'));
      if(t==='tn'){L.push(`\t\\begin{tn}${q.cols&&q.cols!==4?'('+q.cols+')':''}`);i.opts_tex.forEach(o=>L.push('\t\t\\task '+o.replace(/\n/g,'\n\t\t')));L.push('\t\\end{tn}');key.push(i.num+'ABCD'[i.ans])}
      if(t==='ds'){L.push('\t\\par\\begin{dsaibang}');q.opts_tex.forEach((o,k)=>L.push(`\t\t\\yitem{${o}} % ${(q.ans||[])[k]||''}`));L.push('\t\\end{dsaibang}')}
      if(t==='tln'){L.push('\t\\dapan')}
      if(t==='tl'&&q.sol_tex){L.push('\t% Lời giải: '+q.sol_tex.replace(/\n/g,'\n\t% '))}
      L.push('')});
    L.push('\\end{enumerate}','')});
  L.push('% ===================== ĐÁP ÁN =====================');
  const tn=its.filter(i=>i.q.type==='tn');if(tn.length){L.push('% PHẦN I:');for(let k=0;k<tn.length;k+=10)L.push('% '+tn.slice(k,k+10).map(i=>i.num+'ABCD'[i.ans]).join(' '))}
  const ds=its.filter(i=>i.q.type==='ds');if(ds.length){L.push('% PHẦN II:');L.push('% '+ds.map(i=>`Câu ${i.num}: ${(i.q.ans||[]).join(' ')}`).join(' | '))}
  const tl=its.filter(i=>i.q.type==='tln');if(tl.length){L.push('% PHẦN III:');L.push('% '+tl.map(i=>`${i.num}) ${i.q.ans??''}`).join(' | '))}
  return L.join('\n')+'\n'}
function allVersionsTex(pre){const n=C.versions;return Array.from({length:n},(_,v)=>examTex(C,n>1?v+1:0,pre)).join(pre?'\n\\newpage\\setcounter{page}{1}\n\n':'\n\\newpage\n\n')}
const texPre=()=>LS.get('texpre',true)!==false;
function bindPre(){$$('.xpre').forEach(x=>x.onchange=()=>{LS.set('texpre',x.checked);$$('.xpre').forEach(y=>y.checked=x.checked);toast(x.checked?'Mã LaTeX sẽ kèm preamble, biên dịch bằng XeLaTeX':'Mã LaTeX chỉ gồm phần nội dung đề')})}
const texEsc=s=>String(s||'').replace(/[\\{}]/g,c=>c==='\\'?'\\textbackslash{}':'\\'+c).replace(/[&%$#_]/g,c=>'\\'+c).replace(/~/g,'\\textasciitilde{}').replace(/\^/g,'\\textasciicircum{}');
function texDoc(body,o){const T=LS.get('teacher',{});
  const f={L:texEsc(o.L||''),R:texEsc(o.R||'Toán'),GV:texEsc(T.name||'Nguyễn Đức Tiệp'),SDT:texEsc(T.phone||'0928 968 909')};
  return TEXPRE.replace(/@@(L|R|GV|SDT)@@/g,(_,k)=>f[k])+'\n\\begin{document}\n\n'+body+'\n\\end{document}\n'}
const TEXPRE=String.raw`% ===== Preamble của thầy Tiệp — biên dịch bằng XeLaTeX =====
\documentclass[11pt,a4paper]{article}
\usepackage[utf8]{inputenc}
\usepackage{amsmath,amssymb}
\usepackage{amsfonts}
\usepackage{multicol}
\usepackage{enumitem}
\usepackage{geometry}
\usepackage{tikz}
\usepackage{pgfplots}
\usepackage{tkz-tab}
\usepackage{fontawesome5}
\usepackage{fontspec}
\usepackage{amsmath,amssymb}
%\setmainfont{Times New Roman}

%\usepackage{newtxtext}
%\usepackage{newtxmath}
\usepackage{fancyhdr}
\usepackage{lastpage} % Để tự động lấy tổng số trang
\usepackage{array}
\usepackage{float}
\usepackage{tasks}
\usepackage[dvipsnames]{xcolor}
\usetikzlibrary{arrows}
\pgfplotsset{compat=1.18}
\usetikzlibrary{calc, patterns, arrows.meta}
\geometry{
	a4paper,
	total={170mm,257mm},
	left=20mm,
	top=20mm,
}

% Font gốc của LaTeX (Latin Modern), có sẵn trong TeX Live/MiKTeX
\newfontfamily\answerfont{lmsans10}[Extension=.otf,UprightFont=*-regular,BoldFont=*-bold]
\newfontfamily\headerfontfamily{lmsans10}[Extension=.otf,UprightFont=*-regular,BoldFont=*-bold]

\newcommand{\fontheader}{\headerfontfamily}

% Định nghĩa môi trường tn
\NewTasksEnvironment[
label=\textcolor{violet}{\answerfont\Alph*.},
label-width=2em,
item-indent=2.5em
]{tn}[\task](4)

\NewTasksEnvironment[
label=\textcolor{blue!60!black}{\fontheader \textbf{\alph*)}},
label-width=1.5em,
label-format={\bfseries},
item-indent=2em
]{dsai}[\task](1) % Mặc định chia 4 cột (có thể chỉnh thành 1, 2, 4)


\newcounter{dsaictr}
\newenvironment{dsaibang}{%
	\setcounter{dsaictr}{0}%
	\renewcommand{\arraystretch}{1.35}%
	\setlength{\tabcolsep}{4pt}% Co hẹp khoảng cách viền để tối ưu diện tích chữ
	\noindent
	\begin{tabular}{|>{\centering\arraybackslash}p{0.8cm}|p{0.76\linewidth}|>{\centering\arraybackslash}p{1.1cm}|>{\centering\arraybackslash}p{1.1cm}|}
		\hline
		\textbf{STT} & \textbf{Phát biểu} & \textbf{Đúng} & \textbf{Sai} \\ \hline
	}{%
	\end{tabular}%
	\par\vspace{0.2cm}%
}

\newcommand{\yitem}[1]{%
	\stepcounter{dsaictr}%
	\textbf{\alph{dsaictr})} & #1 & & \\ \hline
}

\newcommand{\dapan}{%
	\hfill\textbf{\color{violet!80!black}KQ:}\,\,%
	\begin{tikzpicture}[baseline=0.25em, scale=0.45]
		\draw[step=1cm, black, thin] (0,0) grid (4,1);
	\end{tikzpicture}%
}

\setlist[enumerate,1]{
	label=\textcolor{violet}{\sffamily\bfseries\textbf{Câu \arabic*.}},leftmargin=0pt, labelsep=*, itemindent=*% Khoảng cách giữa các câu hỏi lớn với nhau
}

\usepackage{xcolor}
\usepackage{fancyhdr}

\usepackage{tcolorbox}    % Thư viện tạo khối bo góc màu đỏ ở header/footer

% -------------------------------------------------------------
% ĐỊNH NGHĨA MÀU SẮC ĐỎ THƯƠNG HIỆU
% -------------------------------------------------------------
\definecolor{maincolor}{RGB}{195, 35, 45}    % Đỏ vừa (chủ đạo)
\definecolor{subcolor}{RGB}{110, 90, 90}     % Xám nâu nhạt (phụ)
\definecolor{lightbg}{RGB}{253, 242, 242}   % Nền đỏ nhạt

% Cấu hình fancyhdr
\pagestyle{fancy}
\fancyhf{} % Xóa sạch Header/Footer mặc định

% --- CẤU HÌNH HEADER ---
\fancyhead[L]{%
	\begin{tikzpicture}[baseline=(current bounding box.south)]
		\node[inner sep=0pt, outer sep=0pt] (text) {%
			\large%
			\color{violet}\faBookOpen\ \fontheader{@@L@@}
			\textbf{\color{violet}\leftmark} % Số chương màu tối sang trọng
		};
		% Họa tiết gạch chân đôi cách điệu phía dưới chữ
	\end{tikzpicture}%
}
\fancyhead[R]{\faGraduationCap\ \fontheader{@@R@@}}

\newcommand{\vt}[1]{\overrightarrow{#1}}

% Đường kẻ Header màu xanh lá cây
\renewcommand{\headrulewidth}{0.8pt}
\renewcommand{\headrule}{\color{violet}\hrule width\headwidth height\headrulewidth}

% --- CẤU HÌNH FOOTER ---
% Đánh số trang dạng khối màu xanh lá bo góc
\fancyfoot[L]{%
	\begin{tikzpicture}[baseline=(current bounding box.center)]
		\node[fill=violet, text=white, font=\bfseries\small, inner sep=4pt, minimum width=24pt, minimum height=16pt, rounded corners=3pt] {\thepage};
	\end{tikzpicture}%
}

% Thông tin GV & SĐT bên phải
\fancyfoot[R]{%
	\begin{tikzpicture}[baseline=(current bounding box.center)]
		\node[
		fill=lightbg, 
		draw=maincolor!40, 
		line width=0.5pt, 
		rounded corners=4pt, 
		inner sep=4pt, 
		inner xsep=8pt
		] {%
			\small%
			\color{violet}\faUserTie\ GV: \textbf{\color{violet}@@GV@@}%
			\quad\textcolor{violet!30}{\textbar}\quad%
			\color{violet}\faPhone*\ \textbf{\color{violet}@@SDT@@}%
		};
	\end{tikzpicture}%
}

% Đường kẻ Footer nhạt
\renewcommand{\footrulewidth}{0.4pt}
\renewcommand{\footrule}{\color{maincolor!25}\hrule width\headwidth height\footrulewidth}
% Tăng khoảng cách margin header/footer tránh đè chữ
\setlength{\headheight}{15pt}

% ----- Macro dùng trong một số câu hình học -----
\tikzset{diem/.style={circle,fill,inner sep=1.2pt}}
\providecommand{\goc}[3]{\path ($(#1)!0.18cm!(#2)$) coordinate (g1) ($(#1)!0.18cm!(#3)$) coordinate (g2); \draw (g1) -- ($(g1)+(g2)-(#1)$) -- (g2);}
`;
async function copy(t){try{await navigator.clipboard.writeText(t);toast('Đã sao chép mã LaTeX')}catch(e){showCode(t)}}
function showCode(t){const w=document.createElement('div');w.className='shuf';w.style.background='color-mix(in srgb,var(--bg) 92%,transparent)';w.innerHTML=`<div class="box" style="width:min(900px,94vw)"><h3>Mã LaTeX</h3><p class="cnt">Trình duyệt chặn sao chép tự động. Bấm vào ô rồi chọn tất cả để sao chép.</p><textarea class="inp" style="min-height:50vh">${esc(t)}</textarea><button class="btn pr" style="margin-top:10px">Đóng</button></div>`;document.body.appendChild(w);w.querySelector('button').onclick=()=>w.remove();w.querySelector('textarea').select()}
async function save(name,data){if(!dl)return copy(data);try{await dl.save({filename:name,data});toast('Đã gửi file '+name)}catch(e){toast('Chưa tải được file, đã mở mã để sao chép');showCode(data)}}

/* ---------- MATRIX ---------- */
let M=Object.assign({grade:10,topics:[],cells:{}},LS.get('mx',{}));
const COLS=[['tn','NB'],['tn','TH'],['tn','VD'],['ds',''],['tln',''],['tl','']];
const colName=c=>c[0]==='tn'?'TN · '+c[1]:TYPES[c[0]];
function pool(sub,c){return allQ().filter(q=>q.grade===M.grade&&(!M.topics.length||M.topics.includes(q.topic))&&q.sub===sub&&q.type===c[0]&&(c[0]!=='tn'||q.level===c[1])&&!q.dep)}
function vMatrix(){
  const tps=topicsOf(M.grade);M.topics=M.topics.filter(t=>tps[t]);
  V.innerHTML=`<section class="band"><div class="wrap"><div class="ph"><div><h1>Sinh đề theo ma trận</h1><p>Chọn khối và chủ đề, điền số câu cho từng dạng toán theo loại câu và mức độ. Số nhỏ dưới mỗi ô là số câu đang có trong kho.</p></div></div>
   <div class="mset"><div class="box"><h3>1. Khối và chủ đề</h3><div class="chips" id="mg">${grades().map(g=>`<button class="chip ${M.grade===g?'on':''}" data-g="${g}">Lớp ${g}</button>`).join('')}</div>
     <div pathLength="1" class="subl" style="margin-top:12px">${Object.entries(tps).map(([k,v])=>`<label><input type="checkbox" data-tp="${esc(k)}" ${M.topics.includes(k)?'checked':''}><span>${esc(k)}</span><em>${v}</em></label>`).join('')||'<p class="cnt">Khối này chưa có câu hỏi.</p>'}</div><p class="cnt" style="margin:8px 0 0">Không chọn chủ đề nào nghĩa là lấy tất cả.</p></div>
    <div class="box"><h3>2. Phân bổ nhanh</h3><div class="dist">
      <div><label class="lbl" for="dtn">Số câu TN</label><input class="inp" id="dtn" type="number" min="0" value="12"></div>
      <div><label class="lbl" for="dnb">% Nhận biết</label><input class="inp" id="dnb" type="number" min="0" max="100" value="50"></div>
      <div><label class="lbl" for="dth">% Thông hiểu</label><input class="inp" id="dth" type="number" min="0" max="100" value="35"></div>
      <div><label class="lbl" for="dds">Số câu Đ–S</label><input class="inp" id="dds" type="number" min="0" value="4"></div>
      <div><label class="lbl" for="dtl">Số câu TLN</label><input class="inp" id="dtl" type="number" min="0" value="6"></div>
      <div><label class="lbl" for="dtu">Số câu tự luận</label><input class="inp" id="dtu" type="number" min="0" value="0"></div></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="btn pr sm" id="dgo">Phân bổ vào ma trận</button><button class="btn sm" data-pre="12,4,6">Cấu trúc 2025: 12 – 4 – 6</button><button class="btn sm" data-pre="20,0,0">20 câu TN</button><button class="btn sm" data-pre="0,0,0">Xóa ma trận</button></div></div></div>
   <div class="mx"><div class="mxs"><table class="mxt" id="mxt"></table></div></div>
   <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:18px;align-items:center"><button class="btn red" id="mgo">Sinh đề ngẫu nhiên</button><button class="btn pr" id="mgw">Sinh đề và tải file Word</button><span class="cnt" id="mmsg"></span></div></div></section>`;
  const subs=()=>Object.keys(subsOf(M.grade,'')).filter(s=>allQ().some(q=>q.grade===M.grade&&q.sub===s&&(!M.topics.length||M.topics.includes(q.topic))));
  const table=()=>{const S=subs();LS.set('mx',M);
    $('#mxt').innerHTML=`<thead><tr><th>Dạng toán</th>${COLS.map(c=>`<th>${colName(c)}</th>`).join('')}<th>Cộng</th></tr></thead><tbody>${S.map(s=>`<tr><td>${esc(s)}</td>${COLS.map(c=>{const k=s+'|'+c.join(':'),av=pool(s,c).length,v=M.cells[k]||0;return `<td>${av?`<input type="number" min="0" max="${av}" value="${v||''}" data-k="${esc(k)}" aria-label="${esc(s)} ${colName(c)}" class="${v>=av&&v?'full':''}"><small>/ ${av}</small>`:'<small>–</small>'}</td>`}).join('')}<td data-row="${esc(s)}"></td></tr>`).join('')}</tbody><tfoot><tr><td>Tổng</td>${COLS.map((c,i)=>`<td data-col="${i}"></td>`).join('')}<td id="mtot"></td></tr></tfoot>`;
    sums();$$('#mxt input').forEach(i=>i.oninput=()=>{let v=Math.max(0,Math.min(+i.max,+i.value||0));if(+i.value>+i.max){i.value=i.max;toast('Kho chỉ có '+i.max+' câu cho ô này')}M.cells[i.dataset.k]=v;i.classList.toggle('full',v&&v>=+i.max);sums();LS.set('mx',M);updUnsaved()})};
  const sums=()=>{const S=subs();let tot=0;S.forEach(s=>{let r=0;COLS.forEach(c=>r+=M.cells[s+'|'+c.join(':')]||0);const td=$(`[data-row="${CSS.escape(s)}"]`);if(td)td.textContent=r||'';tot+=r});
    COLS.forEach((c,i)=>{$(`[data-col="${i}"]`).textContent=S.reduce((a,s)=>a+(M.cells[s+'|'+c.join(':')]||0),0)||''});$('#mtot').textContent=tot;$('#mmsg').textContent=tot?`Đề sẽ có ${tot} câu.`:'Điền số câu vào ma trận hoặc dùng phân bổ nhanh.'};
  const distribute=(tn,ds,tl,tu,pnb,pth)=>{M.cells={};const S=subs();const nb=Math.round(tn*pnb/100),th=Math.round(tn*pth/100),vd=Math.max(0,tn-nb-th);
    const need=[[['tn','NB'],nb],[['tn','TH'],th],[['tn','VD'],vd],[['ds',''],ds],[['tln',''],tl],[['tl',''],tu]];let miss=0;
    need.forEach(([c,n])=>{const av=S.map(s=>({s,a:pool(s,c).length})).filter(x=>x.a);let i=0,guard=0;
      while(n>0&&av.length&&guard++<500){const x=av[i%av.length];const k=x.s+'|'+c.join(':');if((M.cells[k]||0)<x.a){M.cells[k]=(M.cells[k]||0)+1;n--}i++;if(av.every(y=>(M.cells[y.s+'|'+c.join(':')]||0)>=y.a))break}
      if(n>0&&c[0]==='tn'){const alt=[['tn','TH'],['tn','NB'],['tn','VD']];for(const c2 of alt){S.forEach(s=>{const a=pool(s,c2).length,k=s+'|'+c2.join(':');while(n>0&&(M.cells[k]||0)<a){M.cells[k]=(M.cells[k]||0)+1;n--}})}}
      miss+=n});
    table();$$('#mxt input').forEach(i=>{if(+i.value){i.classList.remove('pulse');void i.offsetWidth;i.classList.add('pulse')}});
    if(miss)toast(`Kho chưa đủ câu, còn thiếu ${miss} câu so với yêu cầu`)};
  table();
  $$('#mg .chip').forEach(b=>b.onclick=()=>{M.grade=+b.dataset.g;M.topics=[];M.cells={};vMatrix();typeset(V)});
  $$('[data-tp]').forEach(c=>c.onchange=()=>{M.topics=$$('[data-tp]:checked').map(x=>x.dataset.tp);M.cells={};table()});
  const rd=id=>Math.max(0,+$('#'+id).value||0);
  $('#dgo').onclick=()=>distribute(rd('dtn'),rd('dds'),rd('dtl'),rd('dtu'),rd('dnb'),rd('dth'));
  $$('[data-pre]').forEach(b=>b.onclick=()=>{const [a,b2,c]=b.dataset.pre.split(',').map(Number);$('#dtn').value=a;$('#dds').value=b2;$('#dtl').value=c;$('#dtu').value=0;if(!a&&!b2&&!c){M.cells={};table()}else distribute(a,b2,c,0,rd('dnb'),rd('dth'))});
  $('#mgo').onclick=()=>{const S=subs();let ids=[];let short=0;
    S.forEach(s=>COLS.forEach(c=>{const n=M.cells[s+'|'+c.join(':')]||0;if(!n)return;const p=shuffle(pool(s,c));short+=Math.max(0,n-p.length);ids=ids.concat(p.slice(0,n).map(q=>q.id))}));
    if(!ids.length){toast('Ma trận đang trống');return}
    const w=document.createElement('div');w.className='shuf';w.innerHTML='<div><div class="deck"><div class="cd">A</div><div class="cd">B</div><div class="cd">C</div></div><p>Đang bốc ngẫu nhiên '+ids.length+' câu…</p></div>';document.body.appendChild(w);
    setTimeout(()=>{w.remove();C.ids=ordered(ids);C.title=`Đề kiểm tra Toán ${M.grade}${M.topics.length===1?' – '+M.topics[0]:''}`;C.ver=0;saveC();if(short)toast('Một số ô thiếu câu, đã lấy tối đa có thể');location.hash='soan-de';if(window._mword){window._mword=0;setTimeout(()=>wordExport(C,LS.get('wordopt',{key:true,sol:false})),700)}},1100)};
  $('#mgw').onclick=()=>{window._mword=1;$('#mgo').click()};
}

/* ---------- SAVED EXAMS ---------- */
let savedCache=null;
async function loadSaved(){if(db&&uid){try{const s=await db.collection('data/users/'+uid).get();savedCache=s.docs.filter(d=>d.id.startsWith('exam_')).map(d=>({id:d.id,...d.data()}));return savedCache}catch(e){}}savedCache=localSaved;return savedCache}
async function saveExam(){const rec={title:C.title,school:C.school,subject:C.subject,time:C.time,ids:C.ids.slice(),shuffle:C.shuffle,versions:C.versions,at:Date.now()};
  if(db&&uid){try{await db.collection('data/users/'+uid).doc('exam_'+rec.at).set(rec);toast('Đã lưu vào Đề của tôi');savedCache=null;return}catch(e){}}
  localSaved.unshift({id:'exam_'+rec.at,...rec});LS.set('saved',localSaved);toast('Đã lưu trên trình duyệt này')}
function vMine(){
  V.innerHTML=`<section class="band"><div class="wrap"><div class="ph"><div><h1>Đề của tôi</h1><p>Các đề bạn đã soạn và lưu lại. Mở để chỉnh tiếp, trộn mã đề hoặc xuất LaTeX.</p></div><a class="btn pr" href="#soan-de">Đề đang soạn</a></div><div class="mine st" id="mine"><div class="loading">Đang tải…</div></div>
   <p class="cnt" style="margin-top:14px">${db?'Đề được lưu riêng cho tài khoản của bạn, mở được trên mọi thiết bị.':'Đề đang được lưu trên trình duyệt này.'}</p></div></section>`;
  loadSaved().then(list=>{const box=$('#mine');if(!box)return;list=list.slice().sort((a,b)=>b.at-a.at);
    box.innerHTML=list.length?list.map(r=>{const c={};(r.ids||[]).forEach(id=>{const t=Q[id]?.type;if(t)c[t]=(c[t]||0)+1});const d=new Date(r.at);
      return `<div class="mi"><div><h3>${esc(r.title)}</h3><p>${ORDER.filter(t=>c[t]).map(t=>c[t]+' '+TYPES[t].toLowerCase()).join(' · ')} · lưu lúc ${d.toLocaleString('vi-VN')}</p></div><div class="b"><button class="btn sm pr" data-open="${esc(r.id)}">Mở</button><button class="btn sm" data-del="${esc(r.id)}">Xóa</button></div></div>`}).join(''):'<div class="empty">Chưa có đề nào được lưu. Soạn đề rồi bấm “Lưu vào Đề của tôi”.</div>';
    $$('[data-open]',box).forEach(b=>b.onclick=()=>{const r=list.find(x=>x.id===b.dataset.open);Object.assign(C,{title:r.title,school:r.school||'',subject:r.subject||'Toán',time:r.time||'',ids:(r.ids||[]).filter(id=>Q[id]),shuffle:!!r.shuffle,versions:r.versions||1,ver:0});saveC();location.hash='soan-de'});
    $$('[data-del]',box).forEach(b=>b.onclick=async()=>{const id=b.dataset.del;if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Chắc chắn?';return}
      if(db&&uid){try{await db.collection('data/users/'+uid).doc(id).delete()}catch(e){}}localSaved=localSaved.filter(x=>x.id!==id);LS.set('saved',localSaved);b.closest('.mi').animate([{opacity:1},{opacity:0,transform:'scale(.96)'}],{duration:250}).onfinish=()=>vMine()})})}

/* ---------- IMPORT ---------- */
let IMP=[];
function parseTex(src,def){
  const lines=src.split('\n');let sec='tn';const out=[];let keyTN=[],keyTL=[],in3=false;
  lines.forEach(L=>{if(/^\s*%/.test(L)){const t=L.replace(/^\s*%+/,'');if(/PHẦN III|Phần III/.test(t))in3=true;const pr=[...t.matchAll(/\b(\d+)([A-D])\b/g)];if(pr.length)pr.forEach(m=>keyTN.push('ABCD'.indexOf(m[2])));else if(in3&&/\|/.test(t))t.replace(/^.*?:/,'').split('|').forEach(p=>{p=p.replace(/^\s*\d+\)\s*/,'').trim();if(p)keyTL.push(p)})}});
  let i=0,tnI=0,tlI=0;
  while(i<lines.length){const L=lines[i];
    if(/\\textbf\{PHẦN III/.test(L))sec='tln';else if(/\\textbf\{PHẦN II/.test(L))sec=/TỰ LUẬN/.test(L)?'tl':'ds';else if(/\\textbf\{PHẦN I\b/.test(L))sec='tn';
    if(/^\s*\\begin\{enumerate\}/.test(L)){let d=0,j=i,buf=[];for(;j<lines.length;j++){d+=(lines[j].match(/\\begin\{enumerate\}/g)||[]).length-(lines[j].match(/\\end\{enumerate\}/g)||[]).length;buf.push(lines[j]);if(d===0)break}
      let raw=buf.join('\n');raw=raw.slice(raw.indexOf('\n')+1,raw.lastIndexOf('\\end{enumerate}'));
      const items=[];let dep=0,pos=0,started=false;for(const m of raw.matchAll(/\\begin\{enumerate\}|\\end\{enumerate\}|\\item\b/g)){if(m[0]==='\\begin{enumerate}')dep++;else if(m[0]==='\\end{enumerate}')dep--;else if(!dep){if(started)items.push(raw.slice(pos,m.index));started=true;pos=m.index+5}}if(started)items.push(raw.slice(pos));
      items.forEach(it=>{const dsA=[...it.matchAll(/\\yitem\{.*\}\s*%\s*(Đ|S)\b/g)].map(m=>m[1]);const c=it.replace(/(^|[^\\])%.*$/gm,'$1');let q={type:sec,...def};
        let m;if((m=c.match(/\\begin\{tn\}(\((\d)\))?([\s\S]*?)\\end\{tn\}/))){q.type='tn';q.stem_tex=c.slice(0,m.index).trim();q.cols=m[2]?+m[2]:4;q.opts_tex=m[3].split(/\\task\b/).slice(1).map(s=>s.trim());q.ans=keyTN[tnI++]??0}
        else if((m=c.match(/\\begin\{dsaibang\}([\s\S]*?)\\end\{dsaibang\}/))){q.type='ds';q.stem_tex=c.slice(0,m.index).trim();const st=[];let b=m[1],k=0;while((k=b.indexOf('\\yitem{',k))>=0){let d2=0,e=k+6;for(;e<b.length;e++){if(b[e]==='{')d2++;if(b[e]==='}'){d2--;if(!d2)break}}st.push(b.slice(k+7,e).trim());k=e+1}q.opts_tex=st;q.ans=st.map((_,x)=>dsA[x]||'Đ')}
        else if((m=c.match(/\\dapan(\{([^}]*)\})?/))){q.type='tln';q.stem_tex=c.slice(0,m.index).trim();q.ans=m[1]?m[2]:(keyTL[tlI]??'');tlI++}
        else{q.type='tl';const p=c.split('\\textbf{Lời giải.}');q.stem_tex=p[0].trim();if(p[1])q.sol_tex=p[1].trim()}
        out.push(q)});i=j}
    i++}
  return out}
function vImport(){
  const tps=Object.keys(topicsOf(0));
  V.innerHTML=`<section class="band"><div class="wrap"><div class="ph"><div><h1>Nhập câu hỏi từ LaTeX</h1><p>Dán mã theo đúng cấu trúc quen thuộc: enumerate → \\item, trắc nghiệm trong tn → \\task, đúng sai trong dsaibang → \\yitem kèm chú thích % Đ / % S, trả lời ngắn kết thúc bằng \\dapan. Đáp án trắc nghiệm đọc từ dòng chú thích “% 1A 2B …”.</p></div></div>
   ${canEdit||!db?'':'<div class="note">Bạn đang xem với quyền chỉ đọc. Câu hỏi nhập ở đây chỉ lưu trên trình duyệt của bạn; chủ kho hoặc người được cấp quyền chỉnh sửa mới đưa được câu hỏi vào kho chung.</div>'}
   <div class="imp"><div class="box"><div class="row2"><div class="fld"><label class="lbl" for="ig">Khối</label><select class="inp" id="ig">${grades().map(g=>`<option ${g===10?'selected':''}>${g}</option>`).join('')}</select></div><div class="fld"><label class="lbl" for="il">Mức độ mặc định</label><select class="inp" id="il">${Object.entries(LV).map(([k,v])=>`<option value="${k}" ${k==='TH'?'selected':''}>${v}</option>`).join('')}</select></div></div>
    <div class="fld"><label class="lbl" for="itp">Chủ đề</label><input class="inp" id="itp" list="itpl" placeholder="Ví dụ: Hàm số mũ và lôgarit"><datalist id="itpl">${tps.map(t=>`<option value="${esc(t)}">`).join('')}</datalist></div>
    <div class="fld"><label class="lbl" for="isb">Dạng toán</label><input class="inp" id="isb" placeholder="Ví dụ: Tính đạo hàm"></div>
    <div class="fld"><label class="lbl" for="isrc">Mã LaTeX</label><textarea class="inp" id="isrc" placeholder="\\begin{enumerate}[label=\\textbf{Câu \\arabic*.},leftmargin=*]&#10;\t\\item Giá trị của ...&#10;\t\\begin{tn}&#10;\t\t\\task ...&#10;\t\\end{tn}&#10;\\end{enumerate}&#10;% 1A"></textarea></div>
    <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn pr" id="ipar">Đọc và xem trước</button><label class="sw"><input type="checkbox" id="iex"> Lưu thành một đề trong ngân hàng đề</label></div>
    <div id="iplace" class="iplace" hidden><h3>Đặt đề vào mục nào?</h3>
     <div class="row2"><div class="fld"><label class="lbl" for="ipt">Loại đề</label><select class="inp" id="ipt"><option value="ct">Đề thi chính thức của trường</option><option value="tt">Đề thi thử</option><option value="khac">Chưa phân loại (Đề giáo viên tự nhập)</option></select></div>
      <div class="fld"><label class="lbl" for="ipk">Kỳ thi</label><select class="inp" id="ipk"></select></div>
      <div class="fld"><label class="lbl" for="ips">Trường</label><select class="inp" id="ips">${(D.truong||[]).concat(extraTruong()).map(x=>`<option value="${esc(x.k)}">${esc(x.name)}</option>`).join('')}<option value="__new">+ Trường khác…</option></select><input class="inp" id="ipsn" placeholder="Tên trường mới, ví dụ: THPT Nguyễn Du" hidden style="margin-top:6px"></div>
      <div class="fld"><label class="lbl" for="ipn">Năm học</label><input class="inp" id="ipn" list="ipnl" value="2026-2027" placeholder="2026-2027"><datalist id="ipnl">${(D.nam||[]).map(n=>`<option value="${n}">`).join('')}</datalist></div></div>
     <p class="cnt" id="ipwhere"></p></div></div>
   <div class="pv" id="ipv"><div class="empty">Phần xem trước sẽ hiện ở đây. Bạn sửa đáp án, mức độ, dạng toán của từng câu trước khi lưu.</div></div></div></div></section>`;
  const slug=t=>nrm(t).replace(/^thpt\s*/,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'truong';
  const kyOpts=()=>{const g=+$('#ig').value,tt=$('#ipt').value==='tt';$('#ipk').innerHTML=(tt?(D.giaidoan||[]):(D.ky||[]).filter(x=>x.k!=='thi-thu')).filter(x=>!x.grades||x.grades.includes(g)).map(x=>`<option value="${esc(x.k)}">${esc(x.name)}</option>`).join('');where()};
  const where=()=>{const p=placeOf();if(!p){$('#ipwhere').textContent=$('#ipt').value==='khac'?'Đề sẽ nằm ở mục “Đề giáo viên tự nhập” của khối đã chọn.':'Hãy nhập tên trường mới.';return}const tt=p.path[1]==='thi-thu',on=(L,k)=>((L||[]).find(x=>x.k===k)||{}).name||k,sch=p.truongName||on((D.truong||[]).concat(extraTruong()),p.path[2]);
    $('#ipwhere').textContent='Đề sẽ nằm ở: Đề thi các trường → Toán '+p.path[0]+' → '+(tt?['Đề thi thử',sch,on(D.giaidoan,p.path[3]),'Năm học '+p.path[4]]:[on(D.ky,p.path[1]),sch,'Năm học '+p.path[3]]).join(' → ')};
  const placeOf=()=>{const t=$('#ipt').value;if(t==='khac')return null;const g=+$('#ig').value,nm=$('#ipn').value.trim().replace(/\s*[–—]\s*/,'-');let sk=$('#ips').value,sn=null;if(sk==='__new'){sn=$('#ipsn').value.trim();if(!sn)return null;sk=slug(sn)}
    const path=t==='tt'?[g,'thi-thu',sk,$('#ipk').value,nm]:[g,$('#ipk').value,sk,nm];return{path,truongName:sn}};
  $('#iex').onchange=()=>{$('#iplace').hidden=!$('#iex').checked;kyOpts()};$('#ipt').onchange=kyOpts;$('#ig').addEventListener('change',kyOpts);
  $('#ips').onchange=()=>{$('#ipsn').hidden=$('#ips').value!=='__new';where()};['ipk','ipn','ipsn'].forEach(i=>$('#'+i).addEventListener('input',where));$('#ipk').addEventListener('change',where);
  $('#ipar').onclick=()=>{const def={grade:+$('#ig').value,level:$('#il').value,topic:$('#itp').value.trim()||'Chưa phân loại',sub:$('#isb').value.trim()||$('#itp').value.trim()||'Chưa phân loại'};IMP=parseTex($('#isrc').value,def);drawImp()};
  const drawImp=()=>{const box=$('#ipv');if(!IMP.length){box.innerHTML='<div class="empty">Chưa đọc được câu nào. Kiểm tra lại khối \\begin{enumerate} … \\end{enumerate}.</div>';return}
    box.innerHTML=`<div class="tools"><b>${IMP.length} câu đọc được</b><span style="flex:1"></span><input class="inp" id="iet" placeholder="Tên đề (nếu lưu thành đề)" style="max-width:260px"><button class="btn red" id="isave">Lưu vào ngân hàng</button></div>`+IMP.map((q,k)=>{q.id='tmp'+k;q.num=k+1;delete q.stem;delete q.opts;const ed=q.type==='tn'?`<select data-i="${k}" data-f="ans" aria-label="Đáp án">${'ABCD'.split('').slice(0,q.opts_tex.length).map((l,x)=>`<option value="${x}" ${q.ans===x?'selected':''}>Đáp án ${l}</option>`).join('')}</select>`:q.type==='ds'?`<input data-i="${k}" data-f="ans" value="${esc(q.ans.join(''))}" aria-label="Đáp án Đ/S" placeholder="ĐSĐĐ" style="width:110px">`:q.type==='tln'?`<input data-i="${k}" data-f="ans" value="${esc(q.ans)}" aria-label="Đáp án" placeholder="Đáp án" style="width:120px">`:'';
      return qHTML(q,{num:k+1}).replace('</article>',`<div class="ed">${ed}<select data-i="${k}" data-f="level" aria-label="Mức độ">${Object.entries(LV).map(([a,b])=>`<option value="${a}" ${q.level===a?'selected':''}>${b}</option>`).join('')}</select><input data-i="${k}" data-f="sub" value="${esc(q.sub)}" aria-label="Dạng toán" style="flex:1;min-width:160px"></div></article>`)}).join('');
    box.classList.add('show');typeset(box);
    $$('[data-f]',box).forEach(el=>el.onchange=()=>{const q=IMP[+el.dataset.i],f=el.dataset.f;q[f]=f==='ans'?(q.type==='tn'?+el.value:q.type==='ds'?[...el.value.toUpperCase().replace(/D/g,'Đ')].filter(c=>'ĐS'.includes(c)):el.value):el.value});
    $('#isave').onclick=saveImp};
  const saveImp=async()=>{const stamp=Date.now(),asExam=$('#iex').checked;const recs=IMP.map((q,k)=>{const r={type:q.type,grade:q.grade,topic:q.topic,sub:q.sub,level:q.level,stem_tex:q.stem_tex,ans:q.ans??null,cols:q.cols||4,opts_tex:q.opts_tex||null,sol_tex:q.sol_tex||null,num:k+1,dep:null,at:stamp};r.id='u'+stamp+'_'+k;return r});
    let shared=false;
    if(db&&canEdit){try{for(const r of recs)await db.doc('questions/'+r.id).set(r);shared=true}catch(e){}}
    if(!shared){customQ=customQ.concat(recs);LS.set('customQ',customQ)}
    recs.forEach(r=>{Q[r.id]=r});if(shared)customQ=customQ.concat(recs);
    if(asExam){const pl=$('#iplace')&&!$('#iplace').hidden?(()=>{const t=$('#ipt').value;if(t==='khac')return null;const g=+$('#ig').value,nm=$('#ipn').value.trim().replace(/\s*[–—]\s*/,'-');let sk=$('#ips').value,sn=null;if(sk==='__new'){sn=$('#ipsn').value.trim();if(!sn)return null;sk=nrm(sn).replace(/^thpt\s*/,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'truong'}return{path:t==='tt'?[g,'thi-thu',sk,$('#ipk').value,nm]:[g,$('#ipk').value,sk,nm],truongName:sn}})():null;
      const ex={id:'u'+stamp,title:$('#iet')?.value.trim()||'Đề tự nhập',grade:recs[0].grade,topic:recs[0].topic,kind:pl?'de-thi':'tu-nhap',...(pl?{tree:'t',path:pl.path,...(pl.truongName?{truongName:pl.truongName}:{})}:{}),sections:ORDER.filter(t=>recs.some(r=>r.type===t)).map(t=>({type:t,title:secTitle(t),qs:recs.filter(r=>r.type===t).map(r=>r.id)})),tex:$('#isrc').value,at:stamp};
      let ok=false;if(db&&canEdit){try{await db.doc('exams/'+ex.id).set(ex);ok=true}catch(e){}}if(!ok){customE=customE.concat(ex);LS.set('customE',customE)}else customE=customE.concat(ex)}
    toast(shared?`Đã đưa ${recs.length} câu vào kho chung`:`Đã lưu ${recs.length} câu trên trình duyệt này`);IMP=[];location.hash='cau-hoi'};
}

/* ---------- SCORING ---------- */
let GC=Object.assign({tn:0.25,tln:0.5,ds:[0,0.1,0.25,0.5,1]},LS.get('gcfg',{}));
const normA=s=>String(s??'').trim().replace(/\s+/g,'').replace(/\./g,',').replace(/−/g,'-').toLowerCase();
function eqTLN(a,b){a=normA(a);b=normA(b);if(!a||!b)return false;if(/^-?\d*,?\d+$/.test(a)&&/^-?\d*,?\d+$/.test(b))return Math.abs(parseFloat(a.replace(',','.'))-parseFloat(b.replace(',','.')))<1e-9;return a===b}
function dsPts(k,n){if(n!==4)k=Math.round(k*4/n);return GC.ds[k]||0}
function scoreItem(type,key,val){
  if(type==='tn'){const ok=val!=null&&val===key;return{pts:ok?GC.tn:0,max:GC.tn,state:val==null?'empty':ok?'ok':'bad'}}
  if(type==='ds'){const n=(key||[]).length||4;let k=0,any=false;for(let i=0;i<n;i++){if(val&&val[i]){any=true;if(val[i]===key[i])k++}}return{pts:dsPts(k,n),max:GC.ds[4],k,n,state:!any?'empty':k===n?'ok':k?'part':'bad'}}
  const ok=eqTLN(val,key);return{pts:ok?GC.tln:0,max:GC.tln,state:!normA(val)?'empty':ok?'ok':'bad'}}
const r2=x=>Math.round(x*100)/100, fmt=x=>String(r2(x)).replace('.',',');

/* ---------- TAKE AN EXAM ---------- */
let A=LS.get('attempt',null), tick=null;
const saveA=()=>{LS.set('attempt',A);updUnsaved()};
function keyOf(it){const q=Q[it.id];if(q.type==='tn')return it.perm?it.perm.indexOf(q.ans):q.ans;return q.ans}
function tlOf(e){return e.sections.flatMap(s=>s.qs).filter(id=>Q[id]&&Q[id].type==='tl')}
const hasTake=e=>examItems(e).length>0||tlOf(e).length>0;
const scoreTxt=x=>x.max!=null?(x.max?`${fmt(x.pts)}/${fmt(x.max)}`:'Tự luận'):fmt(x.score);
function tlBlock(ids,withSol){if(!ids||!ids.length)return'';return `<div class="box tlbox ${withSol?'':'nosol'}" id="tlbox"><div class="tlh"><h3>Phần tự luận <small>${ids.length} câu</small></h3>${withSol&&ids.some(id=>Q[id]?.sol_tex||Q[id]?.sol)?'<button class="btn sm" id="tlsol">Xem lời giải tham khảo</button>':''}</div><p class="cnt">Em trình bày lời giải ra giấy. Phần này không có ô điền đáp án và không chấm điểm trên web${withSol?'; em tự đối chiếu với lời giải tham khảo (nếu có)':''}.</p>${ids.filter(id=>Q[id]).map((id,k)=>qHTML(Q[id],{num:k+1,tags:false})).join('')}</div>`}
function startAttempt(title,items,meta={}){const nt=(meta.tl||[]).length;A={title,items,meta,answers:{},cur:0,timer:{mode:'down',total:items.length*90+nt*600,left:items.length*90+nt*600,el:0,running:false,last:0},submitted:false,at:Date.now()};saveA();location.hash==='#lam-bai'?render():location.hash='lam-bai'}
function examItems(e){const out=[];ORDER.filter(t=>t!=='tl').forEach(t=>e.sections.filter(s=>s.type===t).forEach(s=>s.qs.forEach(id=>{const q=Q[id];if(q&&q.type===t)out.push({id,num:q.num,perm:null})})));const cnt={};out.forEach(it=>{const t=Q[it.id].type;cnt[t]=(cnt[t]||0)+1;it.num=cnt[t]});return out}
function compItems(v){return version(C.ids,v,C.shuffle).filter(i=>i.q.type!=='tl').map(i=>({id:i.q.id,num:i.num,perm:i.perm||null}))}
function itemState(i){const it=A.items[i],q=Q[it.id],v=A.answers[i];if(v==null||v==='')return'';if(q.type==='ds'){const n=q.opts_tex.length;const c=(v||[]).filter(Boolean).length;return c===0?'':c===n?'done':'part'}return'done'}
function stemFor(it){const q=prep(Q[it.id]);if(!q.dep)return q.stem;const par=A.items.find(x=>x.id===q.dep);return par?q.stem.replace(/((?:ở|của)\s+Câu\s+)(\d+)/,'$1'+par.num):q.stem}
const PART={tn:'Phần I',ds:'Phần II',tln:'Phần III'};
function resumeBanner(){return A&&!A.submitted&&(A.items?.length||A.meta?.tl?.length)?`<div class="resume"><div><b>Bài đang làm dở:</b> ${esc(A.title)} · đã làm ${A.items.filter((x,i)=>itemState(i)==='done').length}/${A.items.length} câu</div><a class="btn sm red" href="#lam-bai">Làm tiếp</a></div>`:''}
function takeCards(list){return list.map(({e,n,t=0})=>`<div class="pack">${packTop(e)}<div class="lbl"><div class="lk"><span>TÚI ĐỀ THI · TOÁN ${e.grade}</span><em>Thi thử</em></div><h3>${esc(e.title)}</h3><div class="tp">${esc(e.topic)} · ${n?n+' câu chấm điểm':''}${n&&t?' + ':''}${t?t+' câu tự luận':''} · khoảng ${Math.round(n*1.5+t*10)} phút</div><div class="mybest">${bestOf(e.id)}</div><button class="btn red sm" style="margin-top:12px" data-take="${esc(e.id)}">Làm bài này</button></div></div>`).join('')||'<div class="empty">Chưa có đề phù hợp.</div>'}
function bestOf(id){const h=LS.get('history',[]).filter(x=>x.exam===id);if(!h.length)return '<span class="cnt">Em chưa làm đề này</span>';const g=h.filter(x=>x.max!==0);if(!g.length)return `<span class="cnt">Đã làm ${h.length} lần</span>`;const b=g.reduce((a,x)=>x.score>a.score?x:a);return `<span class="cnt">Đã làm ${h.length} lần · cao nhất <b style="color:var(--pen)">${scoreTxt(b)}</b></span>`}
function bindTake(){$$('[data-take]').forEach(b=>b.onclick=()=>{const e=allE().find(x=>x.id===b.dataset.take);const go=()=>startAttempt(e.title,examItems(e),{exam:e.id,grade:e.grade,tl:tlOf(e)});if(A&&!A.submitted&&A.items?.length)modal('Đang có bài làm dở','Bắt đầu đề mới sẽ bỏ bài đang làm dở.',[['Làm tiếp bài cũ','',()=>location.hash='lam-bai'],['Làm đề này','red',go]]);else go()})}
function practiceBox(){return `<div class="box prac"><h3>Tự luyện nhanh theo dạng</h3><div class="pr-g"><div><label class="lbl" for="pg">Khối</label><select class="inp" id="pg">${grades().map(g=>`<option ${g===10?'selected':''}>${g}</option>`).join('')}</select></div><div><label class="lbl" for="ps">Dạng toán</label><select class="inp" id="ps"></select></div><div><label class="lbl" for="pn">Số câu</label><select class="inp" id="pn">${[5,10,15,20].map(n=>`<option ${n===10?'selected':''}>${n}</option>`).join('')}</select></div><div style="display:flex;align-items:flex-end"><button class="btn red" id="pgo" style="width:100%">Bắt đầu luyện</button></div></div></div>`}
function bindPractice(){const subs={};allQ().filter(q=>q.type!=='tl'&&q.ans!=null).forEach(q=>{const k=q.grade+'|'+q.sub;subs[k]=(subs[k]||0)+1});
  const fill=()=>{const g=$('#pg').value;$('#ps').innerHTML=Object.entries(subs).filter(([k])=>k.split('|')[0]===g).map(([k,v])=>`<option value="${esc(k.split('|').slice(1).join('|'))}">${esc(k.split('|').slice(1).join('|'))} (${v})</option>`).join('')||'<option value="">Chưa có dạng nào</option>'};fill();$('#pg').onchange=fill;
  $('#pgo').onclick=()=>{const g=+$('#pg').value,sub=$('#ps').value,n=+$('#pn').value;const pool=allQ().filter(q=>q.grade===g&&q.sub===sub&&q.type!=='tl'&&q.ans!=null&&!q.dep);if(!pool.length){toast('Dạng này chưa có câu hỏi');return}
    const pick=shuffle(pool).slice(0,n);const its=ORDER.flatMap(t=>pick.filter(q=>q.type===t)).map(q=>({id:q.id,num:0,perm:null}));const c={};its.forEach(it=>{const t=Q[it.id].type;c[t]=(c[t]||0)+1;it.num=c[t]});startAttempt('Luyện dạng: '+sub,its,{grade:g,practice:true})}}
function vTake(){if(A&&A.submitted)return vResult();if(A&&(A.items?.length||A.meta?.tl?.length))return vPlay();setTimeout(()=>location.replace('#thi-on-tap'),0)}
function vHistory(){const h=LS.get('history',[]);
  const hg=h.filter(x=>x.max!==0),avg=hg.length?hg.reduce((a,b)=>a+b.score,0)/hg.length:0;
  V.innerHTML=`<section class="band"><div class="wrap"><div class="ph"><div><h1>Lịch sử thi</h1><p>Các bài em đã làm trên trình duyệt này, mới nhất ở trên.</p></div>${h.length?'<button class="btn" id="hclr" style="color:var(--pen)">Xóa lịch sử</button>':''}</div>${resumeBanner()}
   ${h.length?`<div class="bk" style="margin-bottom:16px"><div><b>${h.length}</b><span>bài đã làm</span></div><div><b>${fmt(avg)}</b><span>điểm trung bình (thang 10)</span></div><div><b>${hg.length?fmt(Math.max(...hg.map(x=>x.score))):'–'}</b><span>điểm cao nhất (thang 10)</span></div></div>
   <div class="box"><div class="scroll"><table class="rtab"><tr><th>#</th><th>Đề</th><th>Khối</th><th>Đúng (TN · Đ–S · TLN)</th><th>Thời gian</th><th>Điểm</th><th>Ngày</th></tr>${h.map((x,i)=>`<tr><td>${i+1}</td><td>${esc(x.title)}</td><td>${x.grade?'Lớp '+x.grade:''}</td><td>${esc(x.right)}</td><td>${x.dur!=null?Math.floor(x.dur/60)+'′'+String(x.dur%60).padStart(2,'0')+'″':''}</td><td><b style="color:var(--pen)">${scoreTxt(x)}</b></td><td>${new Date(x.at).toLocaleString('vi-VN')}</td></tr>`).join('')}</table></div></div>`
   :'<div class="empty">Em chưa làm bài nào. Vào <a href="#thi-on-tap">Đề ôn tập</a> hoặc <a href="#thi-phan-dang">Đề phân dạng</a> để bắt đầu.</div>'}</div></section>`;
  if($('#hclr'))$('#hclr').onclick=()=>modal('Xóa lịch sử thi?','Toàn bộ kết quả đã lưu trên trình duyệt này sẽ bị xóa.',[['Giữ lại',''],['Xóa','red',()=>{LS.set('history',[]);render()}]])}
let RK={grade:0,exam:'',kind:''};
async function postScore(){if(!(db&&uid&&A?.meta?.exam&&A.result?.max))return;try{const ref=db.doc('scores/'+uid);const s=await ref.get();const d=s.exists?JSON.parse(JSON.stringify(s.data())):{results:{}};d.results=d.results||{};const k=A.meta.exam,old=d.results[k];const sc=r2(A.result.score);
  if(!old||sc>old.s||(sc===old.s&&A.result.dur<old.d))d.results[k]={s:sc,p:r2(A.result.pts),m:r2(A.result.max),d:A.result.dur,at:Date.now(),g:A.meta.grade||0};d.results[k].last=Date.now();d.results[k].k=((old&&old.k)||(old?1:0))+1;d.results[k].ls=sc;d.n=(d.n||0)+1;d.at=Date.now();await ref.set(d)}catch(e){}}
const fmtDT=t=>t?new Date(t).toLocaleString('vi-VN',{hour:'2-digit',minute:'2-digit',day:'2-digit',month:'2-digit',year:'numeric'}):'';
function examInfo(e){if(!e)return{kind:'Đề đã xóa',k:'x'};const p=ePath(e)||[],tr=eTree(e),nn=(t,n)=>{try{return nodeName(t,p.slice(0,n))}catch(_){return ''}};
  if(tr==='p'){const parts=[3,4].filter(n=>p.length>=n).map(n=>nn('p',n));return{kind:'Đề phân dạng',k:'p',dang:parts.join(' · ')}}
  if(p[1]==='thi-thu'&&p[2]==='vao-10')return{kind:'Đề thi thử',k:'tt',truong:nn('t',4),ky:'Thi thử 9 lên 10',nam:''};
  if(p[1]==='thi-thu')return{kind:'Đề thi thử',k:'tt',truong:nn('t',3),ky:nn('t',4),nam:p[4]?'Năm học '+p[4]:''};
  if(p[1]==='khac'||!p[1])return{kind:'Đề giáo viên tự nhập',k:'x'};
  return{kind:'Đề thi chính thức',k:'ct',ky:nn('t',2),truong:nn('t',3),nam:p[3]?'Năm học '+p[3]:''}}
const KINDS=[['','Tất cả loại đề'],['tt','Đề thi thử'],['p','Đề phân dạng'],['ct','Đề thi chính thức']];
function rkDetail(res){const L=Object.entries(res||{}).map(([id,x])=>{const e=allE().find(y=>y.id===id);return{e,id,x,i:examInfo(e)}}).sort((a,b)=>(b.x.last||b.x.at)-(a.x.last||a.x.at));
  return `<div class="rkdet"><table><tr><th>Đề đã làm</th><th>Loại</th><th>Dạng / Trường</th><th>Năm học</th><th>Điểm cao nhất</th><th>Số lần</th><th>Lần gần nhất</th></tr>${L.map(({e,id,x,i})=>`<tr><td>${e?`<a href="#de-${esc(id)}">${esc(e.title)}</a>`:'Đề đã xóa'}<small>${e?'Toán '+e.grade:''}</small></td><td><span class="kb k-${i.k}">${esc(i.kind)}</span></td><td>${esc(i.dang||[i.ky,i.truong].filter(Boolean).join(' · ')||'–')}</td><td>${esc(i.nam||'–')}</td><td><b>${x.m?fmt(x.p)+'/'+fmt(x.m):fmt(x.s)}</b></td><td>${x.k||1}</td><td>${fmtDT(x.last||x.at)}</td></tr>`).join('')}</table></div>`}
function vRank(){
  const exs=allE().filter(e=>examItems(e).length&&(!RK.grade||e.grade===RK.grade));if(RK.exam&&!exs.some(e=>e.id===RK.exam))RK.exam='';
  V.innerHTML=`<section class="band"><div class="wrap"><div class="ph"><div><h1>Bảng xếp hạng</h1><p>Xếp hạng theo điểm cao nhất của mỗi người trên từng đề, hoặc điểm trung bình các đề đã làm trong khối. Đề luyện tự tạo không tính vào bảng xếp hạng.</p></div></div>
   <div class="tools"><div class="chips" id="rkg">${[0,...grades()].map(g=>`<button class="chip ${RK.grade===g?'on':''}" data-g="${g}">${g?'Lớp '+g:'Tất cả các khối'}</button>`).join('')}</div>
   <div class="chips" id="rkk">${KINDS.map(([k,n])=>`<button class="chip ${RK.kind===k?'on':''}" data-k="${k}">${n}</button>`).join('')}</div>
   <select class="inp" id="rke" style="max-width:380px" aria-label="Chọn đề"><option value="">Xếp hạng chung theo khối</option>${[['t','Đề thi các trường'],['p','Đề phân dạng']].map(([t,n])=>{const g=exs.filter(e=>eTree(e)===t&&(!RK.kind||examInfo(e).k===RK.kind));return g.length?`<optgroup label="${n}">${g.map(e=>`<option value="${esc(e.id)}" ${RK.exam===e.id?'selected':''}>${esc((e.grade?'Lớp '+e.grade+' · ':'')+e.title)}</option>`).join('')}</optgroup>`:''}).join('')}</select></div>
   <div id="rkb"><div class="loading">Đang tải bảng xếp hạng…</div></div></div></section>`;
  $$('#rkg .chip').forEach(b=>b.onclick=()=>{RK.grade=+b.dataset.g;RK.exam='';vRank()});$('#rke').onchange=e=>{RK.exam=e.target.value;vRank()};$$('#rkk .chip').forEach(b=>b.onclick=()=>{RK.kind=b.dataset.k;RK.exam='';vRank()});
  const box=$('#rkb');
  if(!db){const h=LS.get('history',[]).filter(x=>x.exam&&(!RK.grade||x.grade===RK.grade)&&(!RK.exam||x.exam===RK.exam));box.innerHTML=`<div class="note">Bảng xếp hạng chung giữa nhiều người hoạt động khi website được mở qua đường dẫn chia sẻ trên claude.ai. Ở chế độ chạy riêng trên máy, đây là các kết quả của em.</div>`+(h.length?`<div class="box"><table class="rtab"><tr><th>Hạng</th><th>Đề</th><th>Điểm</th><th>Ngày</th></tr>${h.slice().sort((a,b)=>b.score-a.score).map((x,i)=>`<tr><td>${i+1}</td><td>${esc(x.title)}</td><td><b>${fmt(x.score)}</b></td><td>${new Date(x.at).toLocaleDateString('vi-VN')}</td></tr>`).join('')}</table></div>`:'<div class="empty">Chưa có kết quả nào.</div>');return}
  const tm=setTimeout(()=>{if(box.querySelector('.loading'))box.innerHTML='<div class="empty">Chưa tải được bảng xếp hạng. Thử mở lại trang sau.</div>'},10000);
  db.collection('scores').get().then(async s=>{clearTimeout(tm);let rows=[];
    s.docs.forEach(d=>{const r=d.data().results||{};const id=d.id;
      if(RK.exam){const x=r[RK.exam];if(x)rows.push({id,s:x.s,p:x.p,m:x.m,d:x.d,at:x.last||x.at,n:1,res:{[RK.exam]:x}})}
      else{const ks=Object.keys(r).filter(k=>(!RK.grade||r[k].g===RK.grade)&&(!RK.kind||examInfo(allE().find(e=>e.id===k)).k===RK.kind));if(ks.length){const res={};ks.forEach(k=>res[k]=r[k]);rows.push({id,s:ks.reduce((a,k)=>a+r[k].s,0)/ks.length,n:ks.length,at:Math.max(...ks.map(k=>r[k].last||r[k].at)),res})}}});
    rows.sort((a,b)=>b.s-a.s||(a.d??0)-(b.d??0));rows=rows.slice(0,100);
    if(!Object.keys(PROF).length)await loadProfiles();rows=rows.filter(r=>!BANNED[r.id]);let names={};try{if(user?.profiles)names=JSON.parse(JSON.stringify(await user.profiles(rows.map(r=>r.id))||{}))}catch(e){}rows.forEach(r=>{if(PROF[r.id])names[r.id]={name:PROF[r.id].name}});
    if(!rows.length){box.innerHTML='<div class="empty">Chưa có ai làm bài trong mục này. Hãy là người đầu tiên!</div>';return}
    const medal=i=>i<3?`<span class="md m${i}">${i+1}</span>`:i+1;
    box.innerHTML=`<div class="podium st">${rows.slice(0,3).map((r,i)=>`<div class="pd p${i}"><div class="av">${esc((names[r.id]?.name||'?').trim().slice(0,1).toUpperCase())}</div><b>${esc(names[r.id]?.name||'Người dùng')}</b><span>${RK.exam&&r.m?fmt(r.p)+'/'+fmt(r.m):fmt(r.s)} điểm</span></div>`).join('')}</div>
     ${RK.exam?(()=>{const e=allE().find(x=>x.id===RK.exam),i=examInfo(e);return `<div class="rkinfo"><span class="kb k-${i.k}">${esc(i.kind)}</span> ${esc([i.dang,i.ky,i.truong,i.nam].filter(Boolean).join(' · '))}</div>`})():''}
     <div class="box"><div class="scroll"><table class="rtab rkt"><tr><th>Hạng</th><th>Tên đăng nhập</th><th>${RK.exam?'Thời gian':'Số đề đã làm'}</th><th>Điểm${RK.exam?' cao nhất':' trung bình (thang 10)'}</th><th>Lần gần nhất</th></tr>${rows.map((r,i)=>{const P=PROF[r.id]||{},kinds=[...new Set(Object.keys(r.res||{}).map(k=>examInfo(allE().find(e=>e.id===k))).map(x=>x.k+'|'+x.kind))];return `<tr class="${r.id===uid?'me':''}"><td>${medal(i)}</td><td><b>${esc(names[r.id]?.name||'Người dùng')}</b>${r.id===uid?' <span class="tag">Bạn</span>':''}${P.fullName||P.school?`<small class="rksub">${esc([P.fullName,P.grade?(/^\d+$/.test(P.grade)?'Lớp '+P.grade:P.grade):'',P.school].filter(Boolean).join(' · '))}</small>`:''}<div class="rkk">${kinds.map(x=>{const[k,n]=x.split('|');return `<span class="kb k-${k}">${esc(n)}</span>`}).join('')}<button class="rkmore" data-rk="${i}">Chi tiết ▾</button></div></td><td>${RK.exam?(r.d!=null?Math.floor(r.d/60)+'′'+String(r.d%60).padStart(2,'0')+'″':''):r.n}</td><td><b>${RK.exam&&r.m?fmt(r.p)+'/'+fmt(r.m):fmt(r.s)}</b></td><td>${fmtDT(r.at)}</td></tr><tr class="rkrow" id="rkd${i}" hidden><td colspan="5">${rkDetail(r.res)}</td></tr>`}).join('')}</table></div></div>`;
    $$('.rkmore',box).forEach(b=>b.onclick=()=>{const t=$('#rkd'+b.dataset.rk);t.hidden=!t.hidden;b.textContent=t.hidden?'Chi tiết ▾':'Thu gọn ▴'})}).catch(()=>{clearTimeout(tm);box.innerHTML='<div class="empty">Chưa tải được bảng xếp hạng. Hãy đăng nhập claude.ai để xem.</div>'})}

function clockText(){const t=A.timer,s=t.mode==='down'?Math.max(0,t.left):t.el;const m=Math.floor(s/60),x=s%60;return String(m).padStart(2,'0')+':'+String(x).padStart(2,'0')}
function vPlay(){
  const T=A.timer;if(T.running&&T.last){const d=Math.floor((Date.now()-T.last)/1000);if(T.mode==='down')T.left-=d;else T.el+=d;T.last=Date.now()}
  V.innerHTML=`<section class="band"><div class="wrap"><div class="ph"><div><h1 style="font-size:clamp(24px,3vw,34px)">${esc(A.title)}</h1><p>${A.items.length?A.items.length+' câu chấm điểm · chọn câu ở bảng câu hỏi để làm theo thứ tự em muốn.':''}${A.meta?.tl?.length?(A.items.length?' Phần tự luận ('+A.meta.tl.length+' câu) ở cuối trang.':'Đề gồm '+A.meta.tl.length+' câu tự luận, em làm ra giấy.'):''}</p></div><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" id="tquit">Bỏ bài, chọn đề khác</button><button class="btn red" id="tsub">Nộp bài</button></div></div>
   <div class="play"><div>${A.items.length?'<div class="pcard" id="pc"></div>':''}${tlBlock(A.meta?.tl,false)}</div>
   <aside class="pside"><div class="clock"><div class="dial" id="dial"><div id="clk">${clockText()}</div></div>
     <div class="row"><button class="btn sm ${T.mode==='down'?'on':''}" data-mode="down">Đếm ngược</button><button class="btn sm ${T.mode==='up'?'on':''}" data-mode="up">Bấm giờ</button></div>
     <div class="row" id="setr" ${T.mode==='up'?'style="display:none"':''}><input id="tmin" type="number" min="1" max="300" value="${Math.round(T.total/60)}" aria-label="Số phút"><span style="align-self:center">phút</span>${[15,45,90].map(m=>`<button class="btn sm" data-min="${m}">${m}′</button>`).join('')}</div>
     <div class="row"><button class="btn sm on" id="tgo">${T.running?'Tạm dừng':'Bắt đầu'}</button><button class="btn sm" id="trs">Đặt lại</button></div></div>
    <div class="box" ${A.items.length?'':'style="display:none"'}><h3>Bảng câu hỏi</h3><div class="ngrid" id="ng"></div><div class="leg"><span><i style="background:light-dark(#e3f1ea,#173027);border-color:#2f8a63"></i>Đã làm</span><span><i style="background:light-dark(#fff3d6,#3a2f10);border-color:#e0a100"></i>Làm dở</span><span><i></i>Chưa làm</span></div></div></aside></div></div></section>`;
  let dir='in';
  const nav2=()=>{$('#ng').innerHTML=['tn','ds','tln'].filter(t=>A.items.some(it=>Q[it.id].type===t)).map(t=>`<h4>${PART[t]} · ${TYPES[t]}</h4><div class="nb">${A.items.map((it,i)=>Q[it.id].type===t?`<button class="nbtn ${itemState(i)} ${i===A.cur?'cur':''}" data-go="${i}" aria-label="Câu ${it.num}">${it.num}</button>`:'').join('')}</div>`).join('');
    $$('#ng [data-go]').forEach(b=>b.onclick=()=>{dir=+b.dataset.go<A.cur?'back':'in';A.cur=+b.dataset.go;saveA();card();const r=$('#pc').getBoundingClientRect();if(r.top<70||r.top>innerHeight*0.6)$('#pc').scrollIntoView({behavior:'smooth',block:'start'})})};
  const card=()=>{const i=A.cur,it=A.items[i],q=prep(Q[it.id]),v=A.answers[i];const opts=it.perm?it.perm.map(k=>q.opts[k]):q.opts;let ctl='';
    if(q.type==='tn')ctl=`<div class="pick">${opts.map((o,k)=>`<button class="pk ${v===k?'on':''}" data-pk="${k}"><b>${'ABCD'[k]}</b><span>${o}</span></button>`).join('')}</div>`;
    else if(q.type==='ds')ctl=`<div class="dsp">${q.opts.map((o,k)=>`<div class="dsr"><b>${'abcd'[k]})</b><span>${o}</span><div class="tfb"><button data-ds="${k}" data-v="Đ" class="${v&&v[k]==='Đ'?'on':''}">Đúng</button><button data-ds="${k}" data-v="S" class="${v&&v[k]==='S'?'on':''}">Sai</button></div></div>`).join('')}</div>`;
    else ctl=`<div class="tlp"><label class="lbl" for="tlin">Đáp án của em</label><input class="inp tlin" id="tlin" inputmode="decimal" maxlength="8" autocomplete="off" value="${esc(v??'')}" placeholder="Ví dụ: 3,75"></div>`;
    const pc=$('#pc');pc.innerHTML=`<div class="${dir==='back'?'pk-back':'pk-in'}"><div class="qh"><span class="qn">${PART[q.type]} · Câu ${it.num}</span><span class="tag">${TYPES[q.type]}</span><span class="tag lv-${q.level}">${LV[q.level]}</span><span class="tag">${i+1}/${A.items.length}</span><span class="tag" id="clk2" style="margin-left:auto;font-variant-numeric:tabular-nums">⏱ ${clockText()}</span></div><div class="qs">${stemFor(it)}</div>${ctl}
      <div class="pnav"><button class="btn" id="pprev" ${i?'':'disabled'}>← Câu trước</button><button class="btn" id="pclr">Xóa lựa chọn</button><span style="flex:1"></span><button class="btn" id="pskip">Bỏ qua</button><button class="btn pr" id="pnext">${i<A.items.length-1?'Câu tiếp →':'Xong, nộp bài'}</button></div></div>`;
    typeset(pc);nav2();
    $$('[data-pk]',pc).forEach(b=>b.onclick=()=>{A.answers[i]=+b.dataset.pk;saveA();$$('[data-pk]',pc).forEach(x=>x.classList.toggle('on',x===b));nav2()});
    $$('[data-ds]',pc).forEach(b=>b.onclick=()=>{const a=(A.answers[i]||Array(q.opts.length).fill(null)).slice();a[+b.dataset.ds]=b.dataset.v;A.answers[i]=a;saveA();$$(`[data-ds="${b.dataset.ds}"]`,pc).forEach(x=>x.classList.toggle('on',x===b));nav2()});
    if($('#tlin'))$('#tlin').oninput=e=>{A.answers[i]=e.target.value.trim()||null;saveA();nav2()};
    $('#pclr').onclick=()=>{delete A.answers[i];saveA();card()};
    const go=d=>{let n=A.cur+d;if(n<0||n>=A.items.length)return;dir=d<0?'back':'in';A.cur=n;saveA();card()};
    $('#pprev').onclick=()=>go(-1);
    $('#pskip').onclick=()=>{const n=A.items.findIndex((x,k)=>k>A.cur&&!itemState(k));if(n>=0){dir='in';A.cur=n;saveA();card()}else{const m=A.items.findIndex((x,k)=>!itemState(k)&&k!==A.cur);if(m>=0){dir=m<A.cur?'back':'in';A.cur=m;saveA();card()}else toast('Em đã làm hết các câu khác')}};
    $('#pnext').onclick=()=>A.cur<A.items.length-1?go(1):askSubmit()};
  if(A.items.length)card();else typeset($('#tlbox'));
  const paint=()=>{const T=A.timer;$('#clk')&&($('#clk').textContent=clockText());$('#clk2')&&($('#clk2').textContent='⏱ '+clockText());const d=$('#dial');if(!d)return;d.style.setProperty('--p',T.mode==='down'?Math.max(0,T.left)/Math.max(1,T.total):(T.el%3600)/3600);d.classList.toggle('warn',T.mode==='down'&&T.running&&T.left<=60)};
  paint();
  clearInterval(tick);tick=setInterval(()=>{if(!A||A.submitted||!$('#clk')){clearInterval(tick);return}const T=A.timer;if(!T.running)return;if(T.mode==='down'){T.left--;if(T.left<=0){T.left=0;T.running=false;saveA();paint();$('#tgo').textContent='Bắt đầu';timeUp();return}}else T.el++;T.last=Date.now();saveA();paint()},1000);
  $$('[data-mode]').forEach(b=>b.onclick=()=>{A.timer.mode=b.dataset.mode;A.timer.running=false;saveA();vPlay()});
  const setMin=m=>{m=Math.max(1,Math.min(300,m||1));A.timer.total=A.timer.left=m*60;A.timer.running=false;saveA();$('#tmin').value=m;$('#tgo').textContent='Bắt đầu';paint()};
  if($('#tmin'))$('#tmin').onchange=e=>setMin(+e.target.value);
  $$('[data-min]').forEach(b=>b.onclick=()=>setMin(+b.dataset.min));
  $('#tgo').onclick=()=>{const T=A.timer;if(T.mode==='down'&&T.left<=0)T.left=T.total;T.running=!T.running;T.last=Date.now();saveA();$('#tgo').textContent=T.running?'Tạm dừng':'Tiếp tục';paint()};
  $('#trs').onclick=()=>{A.timer.left=A.timer.total;A.timer.el=0;A.timer.running=false;saveA();$('#tgo').textContent='Bắt đầu';paint()};
  $('#tsub').onclick=askSubmit;
  $('#tquit').onclick=()=>modal('Bỏ bài đang làm?','Các câu trả lời của bài này sẽ bị xóa.',[['Ở lại làm tiếp',''],['Bỏ bài','red',()=>{const pr=A?.meta?.practice;A=null;saveA();location.hash=pr?'thi-phan-dang':'thi-on-tap'}]]);
}
function modal(title,text,btns){const m=document.createElement('div');m.className='modal';m.innerHTML=`<div class="box" role="dialog" aria-modal="true"><h3>${title}</h3><p style="margin:0 0 16px;color:var(--mute)">${text}</p><div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap">${btns.map((b,i)=>`<button class="btn ${b[1]==='red'?'red':b[1]==='pr'?'pr':''}" data-b="${i}">${b[0]}</button>`).join('')}</div></div>`;document.body.appendChild(m);
  $$('[data-b]',m).forEach(x=>x.onclick=()=>{m.remove();const f=btns[+x.dataset.b][2];f&&f()});m.onclick=e=>{if(e.target===m)m.remove()};$('[data-b]',m).focus()}
function askSubmit(){if(!A.items.length){modal('Kết thúc bài làm?','Đề này chỉ có tự luận nên không chấm điểm trên web. Kết thúc để xem lời giải tham khảo (nếu có).',[['Làm tiếp',''],['Kết thúc','red',submitA]]);return}const left=A.items.filter((x,i)=>itemState(i)!=='done').length;modal('Nộp bài?',(left?`Em còn ${left} câu chưa làm xong. Nộp bài thì những câu đó tính là sai.`:'Em đã làm hết các câu. Nộp bài để xem điểm và đáp án.')+(A.meta?.tl?.length?' Phần tự luận không chấm điểm.':''),[['Làm tiếp',''],['Nộp bài','red',submitA]])}
function timeUp(){modal('Hết giờ!','Thời gian em đặt đã hết. Em nộp bài luôn hay làm thêm?',[['Làm thêm',''],['Nộp bài','red',submitA]])}
function submitA(){let pts=0,max=0;const c={tn:[0,0],ds:[0,0],tln:[0,0]};
  A.items.forEach((it,i)=>{const q=Q[it.id],r=scoreItem(q.type,keyOf(it),A.answers[i]);pts+=r.pts;max+=r.max;c[q.type][1]++;if(r.state==='ok')c[q.type][0]++});
  A.submitted=true;A.result={pts,max,score:max?pts/max*10:0,c};A.timer.running=false;saveA();
  const dur=A.timer.mode==='down'?A.timer.total-Math.max(0,A.timer.left):A.timer.el;A.result.dur=dur;saveA();postScore();const h=LS.get('history',[]);h.unshift({title:A.title,exam:A.meta?.exam||null,grade:A.meta?.grade||null,dur,score:A.result.score,pts:pts,max:max,right:['tn','ds','tln'].filter(t=>c[t][1]).map(t=>c[t][0]+'/'+c[t][1]).join(' · '),at:Date.now()});LS.set('history',h.slice(0,30));
  location.hash==='#lam-bai'?render():location.hash='lam-bai'}
function vResult(){const R=A.result;let filter='all';
  const used=A.timer.mode==='down'?A.timer.total-Math.max(0,A.timer.left):A.timer.el;
  V.innerHTML=`<section class="band"><div class="wrap"><div class="ph"><div><h1 style="font-size:clamp(24px,3vw,34px)">Kết quả: ${esc(A.title)}</h1></div><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" id="ragain">Làm lại đề này</button><button class="btn pr" id="rnew">Chọn đề khác</button></div></div>
   ${R.max?`<div class="box score"><svg class="ring" viewBox="0 0 190 190" role="img" aria-label="Điểm ${fmt(R.pts)} trên ${fmt(R.max)}"><circle class="bg" cx="95" cy="95" r="80"/><circle class="fg2" id="rg" cx="95" cy="95" r="80" stroke-dasharray="502.65" stroke-dashoffset="502.65"/><text x="95" y="102" text-anchor="middle" id="rs">0</text><text class="sub" x="95" y="128" text-anchor="middle">trên ${fmt(R.max)} điểm</text></svg>
    <div><div class="bk">${['tn','ds','tln'].filter(t=>R.c[t][1]).map(t=>`<div><b>${R.c[t][0]}/${R.c[t][1]}</b><span>${TYPES[t]} đúng hoàn toàn</span></div>`).join('')}<div><b>${fmt(R.pts)}/${fmt(R.max)}</b><span>điểm phần chấm tự động</span></div><div><b>${Math.floor(used/60)}′${String(used%60).padStart(2,'0')}″</b><span>thời gian làm</span></div></div>
     <p class="cnt" style="margin:10px 0 0">Cách tính: trắc nghiệm ${fmt(GC.tn)} điểm/câu; đúng sai 1 ý ${fmt(GC.ds[1])}, 2 ý ${fmt(GC.ds[2])}, 3 ý ${fmt(GC.ds[3])}, 4 ý ${fmt(GC.ds[4])} điểm; trả lời ngắn ${fmt(GC.tln)} điểm/câu. Điểm tính trên thang tối đa của các phần này (${fmt(R.max)} điểm).${A.meta?.tl?.length?` Phần tự luận (${A.meta.tl.length} câu) không chấm trên web.`:''}</p></div></div>`:`<div class="box"><p style="margin:0">Đề này chỉ có phần tự luận nên không chấm điểm trên web. Em đối chiếu bài làm với lời giải tham khảo bên dưới (nếu có).</p></div>`}
   ${A.items.length?`<div class="tools" style="margin-top:22px"><h2 style="font-size:24px;margin-right:10px">Xem lại bài làm</h2><div class="chips" id="rf"><button class="chip on" data-f="all">Tất cả</button><button class="chip" data-f="bad">Câu sai</button><button class="chip" data-f="empty">Bỏ trống</button><button class="chip" data-f="ok">Câu đúng</button></div></div>
   <div id="rl"></div>`:''}<div style="margin-top:22px">${tlBlock(A.meta?.tl,true)}</div></div></section>`;
  if($('#tlsol'))$('#tlsol').onclick=()=>{const b=$('#tlbox');b.classList.toggle('show');$('#tlsol').textContent=b.classList.contains('show')?'Ẩn lời giải':'Xem lời giải tham khảo'};if($('#tlbox'))typeset($('#tlbox'));
  if(R.max){const sc=R.pts,mx=R.max;requestAnimationFrame(()=>{$('#rg').style.strokeDashoffset=502.65*(1-sc/mx)});const t0=performance.now();const st=t=>{const k=Math.min(1,(t-t0)/1300);if(!$('#rs'))return;$('#rs').textContent=fmt(sc*(1-Math.pow(1-k,3)));if(k<1)requestAnimationFrame(st)};requestAnimationFrame(st)}
  const list=()=>{if(!$('#rl'))return;$('#rl').innerHTML=A.items.map((it,i)=>{const q=prep(Q[it.id]),key=keyOf(it),v=A.answers[i],r=scoreItem(q.type,key,v);const s=r.state==='part'?'bad':r.state;if(filter!=='all'&&s!==filter)return'';
    let body='',yo='';const opts=it.perm?it.perm.map(k=>q.opts[k]):q.opts;
    if(q.type==='tn'){body=`<ol class="op c${q.cols||4}">${opts.map((o,k)=>`<li class="${k===key?'ok2':''} ${k===v?'mine':''}"><b>${'ABCD'[k]}</b><span>${o}</span></li>`).join('')}</ol>`;yo=`<span>Em chọn: <b>${v!=null?'ABCD'[v]:'bỏ trống'}</b></span><span>Đáp án: <b style="color:#2f8a63">${'ABCD'[key]}</b></span>`}
    else if(q.type==='ds'){body=`<ol class="dsl">${q.opts.map((o,k)=>{const m=v&&v[k];return `<li><b>${'abcd'[k]})</b><span>${o}</span><span class="me ${m===key[k]?'g':'r'}">${m?(m==='Đ'?'Đúng':'Sai'):'—'} → ${key[k]==='Đ'?'Đúng':'Sai'}</span></li>`}).join('')}</ol>`;yo=`<span>Đúng <b>${r.k}/${r.n}</b> ý · được <b>${fmt(r.pts)}</b> điểm</span>`}
    else yo=`<span>Em trả lời: <b>${esc(v||'bỏ trống')}</b></span><span>Đáp án: <b style="color:#2f8a63">${esc(key)}</b></span>`;
    return `<div class="rv ${r.state}"><div class="qh"><span class="qn">${PART[q.type]} · Câu ${it.num}</span><span class="tag">${r.state==='ok'?'Đúng':r.state==='empty'?'Bỏ trống':r.state==='part'?'Đúng một phần':'Sai'}</span></div><div class="qs">${stemFor(it)}</div>${body}<div class="yo">${yo}</div></div>`}).join('')||'<div class="empty">Không có câu nào trong mục này.</div>';typeset($('#rl'))};
  list();$$('#rf .chip').forEach(b=>b.onclick=()=>{filter=b.dataset.f;$$('#rf .chip').forEach(x=>x.classList.toggle('on',x===b));list()});
  $('#ragain').onclick=()=>startAttempt(A.title,A.items,A.meta);$('#rnew').onclick=()=>{const pr=A?.meta?.practice;A=null;saveA();location.hash=pr?'thi-phan-dang':'thi-on-tap'};
}

/* ---------- GRADER ---------- */
let G=Object.assign({keys:[],results:[],cur:null,tab:'key',cmp:true},LS.get('grader',{}));
let SS={name:'',ans:null};
const saveG=()=>{G.at=Date.now();LS.set('grader',G);LS.set('gcfg',GC);clearTimeout(window._gs);window._gs=setTimeout(()=>{if(db&&uid)db.collection('data/users/'+uid).doc('grader').set({keys:G.keys,results:G.results,cfg:GC,at:Date.now()}).catch(()=>{})},800)};
const blank=k=>({tn:Array(k.ntn).fill(null),ds:Array.from({length:k.nds},()=>Array(4).fill(null)),tln:Array(k.ntln).fill('')});
const curKey=()=>G.keys.find(k=>k.id===G.cur);
function gradeSheet(k,a){let pts=0;const p={tn:0,ds:0,tln:0},c={tn:0,ds:0,tln:0};
  k.tn.forEach((x,i)=>{const r=scoreItem('tn',x,a.tn[i]);p.tn+=r.pts;if(r.state==='ok')c.tn++});
  k.ds.forEach((x,i)=>{const r=scoreItem('ds',x,a.ds[i]);p.ds+=r.pts});
  k.tln.forEach((x,i)=>{const r=scoreItem('tln',x,a.tln[i]);p.tln+=r.pts;if(r.state==='ok')c.tln++});
  pts=p.tn+p.ds+p.tln;const max=k.ntn*GC.tn+k.nds*GC.ds[4]+k.ntln*GC.tln;return{p,c,pts,max}}
function sheetHTML(k,val,key){
  const cmpCls=key?' cmp':'';let h=`<div class="sheet2${cmpCls}">`;
  if(k.ntn)h+=`<div class="sh-sec"><h4>Phần I · Trắc nghiệm (${k.ntn} câu)</h4><div class="tng">${val.tn.map((v,i)=>{const kk=key?key.tn[i]:null;const st=key&&v!=null?(v===kk?'ok':'bad'):'';return `<div class="tnr ${st}"><span class="rn">${i+1}</span>${[0,1,2,3].map(j=>`<button class="bb ${v===j?'on':''} ${key&&kk===j?'key':''}" data-s="tn" data-i="${i}" data-j="${j}" aria-label="Câu ${i+1} ${'ABCD'[j]}">${'ABCD'[j]}</button>`).join('')}</div>`}).join('')}</div></div>`;
  if(k.nds)h+=`<div class="sh-sec" style="margin-top:14px"><h4>Phần II · Đúng sai (${k.nds} câu)</h4><div class="dsg">${val.ds.map((v,i)=>`<div class="dsb"><b>Câu ${i+1}</b>${[0,1,2,3].map(j=>{const kk=key?key.ds[i][j]:null,m=v[j];const st=key&&m?(m===kk?'ok':'bad'):'';return `<div class="r ${st}"><span>${'abcd'[j]})</span>${['Đ','S'].map(x=>`<button class="bb ${m===x?'on':''} ${key&&kk===x?'key':''}" data-s="ds" data-i="${i}" data-j="${j}" data-x="${x}" aria-label="Câu ${i+1} ý ${'abcd'[j]} ${x==='Đ'?'Đúng':'Sai'}">${x}</button>`).join('')}</div>`}).join('')}</div>`).join('')}</div></div>`;
  if(k.ntln)h+=`<div class="sh-sec" style="margin-top:14px"><h4>Phần III · Trả lời ngắn (${k.ntln} câu)</h4><div class="tlg">${val.tln.map((v,i)=>{const kk=key?key.tln[i]:null;const st=key&&normA(v)?(eqTLN(v,kk)?'ok':'bad'):'';const ch=[...String(v||'').padEnd(4,' ').slice(0,4)];
    return `<div class="tlb ${st}"><b>Câu ${i+1}</b>${key?`<span class="cnt" style="font-size:13px"> · đáp án ${esc(kk)}</span>`:''}<div class="v"><input data-s="tlt" data-i="${i}" value="${esc(v||'')}" maxlength="6" aria-label="Câu ${i+1} trả lời ngắn" autocomplete="off"></div><div class="cols">${[0,1,2,3].map(c=>`<div class="c">${['-',',','0','1','2','3','4','5','6','7','8','9'].map(x=>`<button class="bb ${ch[c]===x?'on':''}" data-s="tln" data-i="${i}" data-c="${c}" data-x="${x}" aria-label="Câu ${i+1} cột ${c+1} ${x}">${x==='-'?'−':x}</button>`).join('')}</div>`).join('')}</div></div>`}).join('')}</div></div>`;
  return h+'</div>'}
function bindSheet(box,val,onChange){box.onclick=e=>{const b=e.target.closest('.bb');if(!b)return;const s=b.dataset.s,i=+b.dataset.i;
   if(s==='tn'){const j=+b.dataset.j;val.tn[i]=val.tn[i]===j?null:j}
   else if(s==='ds'){const j=+b.dataset.j,x=b.dataset.x;val.ds[i][j]=val.ds[i][j]===x?null:x}
   else if(s==='tln'){const c=+b.dataset.c,x=b.dataset.x;const a=[...String(val.tln[i]||'').padEnd(4,' ').slice(0,4)];a[c]=a[c]===x?' ':x;val.tln[i]=a.join('').replace(/\s+$/,'').replace(/ /g,'')}
   onChange(true)};
  box.oninput=e=>{const t=e.target;if(t.dataset.s==='tlt'){val.tln[+t.dataset.i]=t.value.trim();onChange(false)}}}
function quickFill(val,kind,str){
  if(kind==='tn'){const s=str.toUpperCase().replace(/[^ABCD\-_.]/g,'');[...s].slice(0,val.tn.length).forEach((c,i)=>val.tn[i]='ABCD'.indexOf(c)>=0?'ABCD'.indexOf(c):null)}
  if(kind==='ds'){str.toUpperCase().replace(/D/g,'Đ').split(/[\s,;|]+/).filter(Boolean).slice(0,val.ds.length).forEach((g,i)=>{[...g].slice(0,4).forEach((c,j)=>val.ds[i][j]=c==='Đ'||c==='S'?c:null)})}
  if(kind==='tln'){str.split(/[;|\s]+/).filter(Boolean).slice(0,val.tln.length).forEach((x,i)=>val.tln[i]=x)}}
function keyFromItems(name,its){const tn=its.filter(i=>i.q.type==='tn'),ds=its.filter(i=>i.q.type==='ds'),tl=its.filter(i=>i.q.type==='tln');
  return{id:'k'+Date.now()+Math.random().toString(36).slice(2,6),name,ntn:tn.length,nds:ds.length,ntln:tl.length,tn:tn.map(i=>i.ans),ds:ds.map(i=>(i.q.ans||[]).slice(0,4).concat(Array(4).fill(null)).slice(0,4)),tln:tl.map(i=>String(i.q.ans??''))}}
function vGrade(){
  if(!G.keys.find(k=>k.id===G.cur))G.cur=G.keys[0]?.id||null;
  V.innerHTML=`<section class="band"><div class="wrap"><div class="ph"><div><h1>Chấm thi trắc nghiệm</h1><p>Tạo đáp án cho từng mã đề, rồi chấm bằng cách chụp ảnh phiếu trả lời (tab 4) hoặc tô phiếu của từng học sinh bằng cách bấm vào ô. Điểm tính ngay khi tô, ô đúng và sai được đánh dấu để đối chiếu. Chấm được trắc nghiệm, đúng sai và trả lời ngắn theo cấu trúc mới.</p></div></div>
   <div class="gr"><aside class="box"><h3>Mã đề</h3><div class="keys" id="gk"></div>
     <div class="acts" style="margin-top:12px"><button class="btn sm pr" id="gnew">Tạo mã đề mới</button><button class="btn sm" id="gfe">Lấy đáp án từ kho đề</button>${C.ids.length?'<button class="btn sm" id="gfc">Lấy từ đề đang soạn</button>':''}</div>
     <h3 style="margin-top:18px">Cách tính điểm</h3><div class="row2"><div class="fld"><label class="lbl" for="gctn">TN / câu</label><input class="inp" id="gctn" type="number" step="0.05" value="${GC.tn}"></div><div class="fld"><label class="lbl" for="gctl">TLN / câu</label><input class="inp" id="gctl" type="number" step="0.05" value="${GC.tln}"></div></div>
     <p class="cnt" style="margin:0">Đúng sai: 1 ý ${fmt(GC.ds[1])} · 2 ý ${fmt(GC.ds[2])} · 3 ý ${fmt(GC.ds[3])} · 4 ý ${fmt(GC.ds[4])} điểm.</p></aside>
    <div><div class="tabs"><button data-t="key" class="${G.tab==='key'?'on':''}">1. Đáp án mã đề</button><button data-t="mark" class="${G.tab==='mark'?'on':''}">2. Chấm bài học sinh</button><button data-t="res" class="${G.tab==='res'?'on':''}">3. Bảng điểm (${G.results.length})</button><button data-t="scan" class="${G.tab==='scan'?'on':''}">4. Chấm bằng ảnh</button></div><div id="gb"></div></div></div></div></section>`;
  const keysList=()=>{$('#gk').innerHTML=G.keys.length?G.keys.map(k=>`<div class="kc ${k.id===G.cur?'on':''}" data-k="${esc(k.id)}" tabindex="0" role="button"><div><b>${esc(k.name)}</b><small>${k.ntn} TN · ${k.nds} Đ–S · ${k.ntln} TLN · ${G.results.filter(r=>r.key===k.id).length} bài</small></div><button class="btn sm" data-kdel="${esc(k.id)}" aria-label="Xóa mã đề">×</button></div>`).join(''):'<p class="cnt" style="margin:0">Chưa có mã đề nào.</p>';
    $$('[data-k]',$('#gk')).forEach(d=>d.onclick=e=>{if(e.target.closest('[data-kdel]'))return;G.cur=d.dataset.k;SS.ans=null;saveG();keysList();body()});
    $$('[data-kdel]').forEach(b=>b.onclick=()=>{if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Xóa?';return}G.keys=G.keys.filter(k=>k.id!==b.dataset.kdel);G.results=G.results.filter(r=>r.key!==b.dataset.kdel);saveG();vGrade()})};
  const body=()=>{const k=curKey(),gb=$('#gb');
    if(G.tab==='res')return results();
    if(G.tab==='scan')return scanTab(gb,()=>{keysList();$$('.tabs button')[2].textContent=`3. Bảng điểm (${G.results.length})`});
    if(!k){gb.innerHTML='<div class="empty">Tạo một mã đề mới, hoặc lấy đáp án từ một đề trong kho để bắt đầu chấm.</div>';return}
    if(G.tab==='key'){gb.innerHTML=`<div class="box" style="margin-bottom:12px"><div class="row2" style="grid-template-columns:repeat(4,minmax(0,1fr))"><div class="fld"><label class="lbl" for="kn">Tên mã đề</label><input class="inp" id="kn" value="${esc(k.name)}"></div><div class="fld"><label class="lbl" for="k1">Số câu TN</label><input class="inp" id="k1" type="number" min="0" max="60" value="${k.ntn}"></div><div class="fld"><label class="lbl" for="k2">Số câu Đ–S</label><input class="inp" id="k2" type="number" min="0" max="20" value="${k.nds}"></div><div class="fld"><label class="lbl" for="k3">Số câu TLN</label><input class="inp" id="k3" type="number" min="0" max="20" value="${k.ntln}"></div></div>
       <div class="quick"><input class="inp" id="qk1" placeholder="Nhập nhanh TN: ABCDA BCDAB …"><input class="inp" id="qk2" placeholder="Nhập nhanh Đ–S: ĐSĐĐ SSĐĐ … (gõ D thay cho Đ)"><input class="inp" id="qk3" placeholder="Nhập nhanh TLN: 13; 2,5; -4 …"></div><p class="cnt" style="margin:0">Tô trực tiếp trên phiếu bên dưới hoặc gõ nhanh. Đáp án được lưu tự động.</p></div><div id="ks"></div>`;
      const draw=()=>{$('#ks').innerHTML=sheetHTML(k,k,null)};draw();bindSheet($('#ks'),k,re=>{saveG();if(re)draw();keysList()});
      $('#kn').oninput=e=>{k.name=e.target.value;saveG();keysList()};
      [['k1','ntn','tn',null],['k2','nds','ds',[null,null,null,null]],['k3','ntln','tln','']].forEach(([id,f,a,b])=>$('#'+id).onchange=e=>{const n=Math.max(0,Math.min(60,+e.target.value||0));k[f]=n;const arr=k[a];while(arr.length<n)arr.push(Array.isArray(b)?b.slice():b);arr.length=n;saveG();draw();keysList()});
      [['qk1','tn'],['qk2','ds'],['qk3','tln']].forEach(([id,t])=>$('#'+id).oninput=e=>{quickFill(k,t,e.target.value);saveG();draw()});return}
    if(!SS.ans||SS.ans._k!==k.id||SS.ans.tn.length!==k.ntn||SS.ans.ds.length!==k.nds||SS.ans.tln.length!==k.ntln){SS.ans=blank(k);SS.ans._k=k.id}
    gb.innerHTML=`<div class="live" id="lv"></div><div class="box" style="margin-bottom:12px"><div class="row2"><div class="fld"><label class="lbl" for="sn">Họ tên / số báo danh</label><input class="inp" id="sn" value="${esc(SS.name)}" placeholder="Ví dụ: 10A1 – Nguyễn Văn An"></div><div class="fld" style="display:flex;align-items:flex-end"><label class="sw"><input type="checkbox" id="scmp" ${G.cmp?'checked':''}> Hiện đối chiếu đáp án</label></div></div>
      <div class="quick"><input class="inp" id="qs1" placeholder="Nhập nhanh TN của học sinh: ABCDA …"><input class="inp" id="qs2" placeholder="Nhập nhanh Đ–S: ĐSĐĐ SSĐĐ …"><input class="inp" id="qs3" placeholder="Nhập nhanh TLN: 13; 2,5 …"></div></div><div id="ss"></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px"><button class="btn red" id="ssave">Lưu điểm và chấm bài tiếp</button><button class="btn" id="sclr">Xóa phiếu này</button></div>`;
    const draw=()=>{$('#ss').innerHTML=sheetHTML(k,SS.ans,G.cmp?k:null);live()};
    const live=()=>{const g=gradeSheet(k,SS.ans);$('#lv').innerHTML=`<span>${esc(k.name)}</span><b>${fmt(g.pts)}</b><span>/ ${fmt(g.max)} điểm</span><span>TN đúng ${g.c.tn}/${k.ntn} · Đ–S ${fmt(g.p.ds)} điểm · TLN đúng ${g.c.tln}/${k.ntln}</span>`};
    draw();bindSheet($('#ss'),SS.ans,re=>{if(re)draw();else live()});
    $('#sn').oninput=e=>SS.name=e.target.value;
    $('#scmp').onchange=e=>{G.cmp=e.target.checked;saveG();draw()};
    [['qs1','tn'],['qs2','ds'],['qs3','tln']].forEach(([id,t])=>$('#'+id).oninput=e=>{quickFill(SS.ans,t,e.target.value);draw()});
    $('#sclr').onclick=()=>{SS.ans=null;SS.name='';body()};
    $('#ssave').onclick=()=>{const g=gradeSheet(k,SS.ans);const nm=SS.name.trim()||('Học sinh '+(G.results.length+1));G.results.push({id:'r'+Date.now(),name:nm,key:k.id,keyName:k.name,ans:JSON.parse(JSON.stringify(SS.ans)),p:g.p,pts:g.pts,max:g.max,at:Date.now()});saveG();keysList();
      $$('.tabs button')[2].textContent=`3. Bảng điểm (${G.results.length})`;toast(`${nm}: ${fmt(g.pts)} điểm. Đã lưu.`);SS.ans=null;SS.name='';body();$('#sn').focus()}};
  let sortBy='at';
  const results=()=>{const rs=G.results.slice().sort((a,b)=>sortBy==='pts'?b.pts-a.pts:sortBy==='name'?a.name.localeCompare(b.name,'vi'):a.at-b.at);const gb=$('#gb');
    if(!rs.length){gb.innerHTML='<div class="empty">Chưa có bài nào được chấm.</div>';return}
    const sc=rs.map(r=>r.max?r.pts/r.max*10:0),avg=sc.reduce((a,b)=>a+b,0)/sc.length;
    gb.innerHTML=`<div class="bk" style="margin-bottom:14px"><div><b>${rs.length}</b><span>bài đã chấm</span></div><div><b>${fmt(avg)}</b><span>điểm trung bình (thang 10)</span></div><div><b>${fmt(Math.max(...sc))}</b><span>cao nhất</span></div><div><b>${fmt(Math.min(...sc))}</b><span>thấp nhất</span></div></div>
     <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px"><button class="btn sm" id="rcsv">Sao chép bảng điểm (CSV)</button>${dl?'<button class="btn sm" id="rdl">Tải file CSV</button>':''}<button class="btn sm" id="rclr" style="color:var(--pen)">Xóa toàn bộ bảng điểm</button></div>
     <div class="scroll"><table class="rtab"><tr><th data-sort="at">STT</th><th data-sort="name">Họ tên</th><th>Mã đề</th><th>TN</th><th>Đ–S</th><th>TLN</th><th data-sort="pts">Tổng</th><th>Thang 10</th><th></th></tr>
     ${rs.map((r,i)=>`<tr><td>${i+1}</td><td>${esc(r.name)}</td><td>${esc(r.keyName)}</td><td>${fmt(r.p.tn)}</td><td>${fmt(r.p.ds)}</td><td>${fmt(r.p.tln)}</td><td><b>${fmt(r.pts)}</b></td><td>${fmt(r.max?r.pts/r.max*10:0)}</td><td><button class="btn sm" data-rdel="${esc(r.id)}" aria-label="Xóa">×</button></td></tr>`).join('')}</table></div>`;
    $$('[data-sort]',gb).forEach(th=>th.onclick=()=>{sortBy=th.dataset.sort;results()});
    $$('[data-rdel]',gb).forEach(b=>b.onclick=()=>{G.results=G.results.filter(r=>r.id!==b.dataset.rdel);saveG();keysList();results()});
    const csv=()=>'﻿STT,Họ tên,Mã đề,Điểm TN,Điểm Đ-S,Điểm TLN,Tổng,Thang 10\n'+rs.map((r,i)=>[i+1,'"'+r.name.replace(/"/g,'""')+'"','"'+r.keyName+'"',r2(r.p.tn),r2(r.p.ds),r2(r.p.tln),r2(r.pts),r2(r.max?r.pts/r.max*10:0)].join(',')).join('\n');
    $('#rcsv').onclick=()=>copy(csv());if($('#rdl'))$('#rdl').onclick=()=>save('bang_diem.csv',csv());
    $('#rclr').onclick=()=>{if(!$('#rclr').dataset.sure){$('#rclr').dataset.sure=1;$('#rclr').textContent='Bấm lần nữa để xóa hết';return}G.results=[];saveG();keysList();results()}};
  keysList();body();
  $$('.tabs button').forEach(b=>b.onclick=()=>{G.tab=b.dataset.t;saveG();$$('.tabs button').forEach(x=>x.classList.toggle('on',x===b));body()});
  $('#gnew').onclick=()=>{const k={id:'k'+Date.now(),name:'Mã '+(101+G.keys.length),ntn:12,nds:4,ntln:6};Object.assign(k,blank(k));G.keys.push(k);G.cur=k.id;G.tab='key';saveG();vGrade()};
  $('#gctn').onchange=e=>{GC.tn=+e.target.value||0;saveG();body()};$('#gctl').onchange=e=>{GC.tln=+e.target.value||0;saveG();body()};
  $('#gfe').onclick=()=>{const es=allE().filter(e=>examItems(e).length);const m=document.createElement('div');m.className='modal';m.innerHTML=`<div class="box" style="max-width:560px"><h3>Chọn đề trong kho</h3><div class="keys" style="max-height:60vh;overflow:auto">${es.map(e=>`<div class="kc" data-e="${esc(e.id)}" tabindex="0" role="button"><div><b>${esc(e.title)}</b><small>Lớp ${e.grade} · ${examItems(e).length} câu</small></div></div>`).join('')}</div><button class="btn" style="margin-top:12px">Đóng</button></div>`;document.body.appendChild(m);
    m.onclick=ev=>{const d=ev.target.closest('[data-e]');if(d){const e=es.find(x=>x.id===d.dataset.e);const its=examItems(e).map(it=>({q:Q[it.id],ans:Q[it.id].ans}));const k=keyFromItems(e.title,its);G.keys.push(k);G.cur=k.id;G.tab='mark';saveG();m.remove();vGrade();toast('Đã tạo đáp án từ đề '+e.title)}else if(ev.target===m||ev.target.tagName==='BUTTON')m.remove()}};
  if($('#gfc'))$('#gfc').onclick=()=>{const n=C.versions;for(let v=0;v<n;v++){const its=version(C.ids,n>1?v+1:0,C.shuffle).filter(i=>i.q.type!=='tl');G.keys.push(keyFromItems(n>1?'Mã '+(101+v):C.title,its))}G.cur=G.keys[G.keys.length-n].id;G.tab='mark';saveG();vGrade();toast(`Đã tạo ${n} mã đề từ đề đang soạn`)};
}

/* ================= PHIẾU TRẢ LỜI + CHẤM BẰNG ẢNH ================= */
async function saveBlob(name,blob){if(dl){try{await dl.save({filename:name,data:blob});toast('Đã gửi file '+name)}catch(e){toast(e&&e.code==='declined'?'Bạn đã hủy tải file':'Chưa tải được file, thử lại sau')}return}
  const u=URL.createObjectURL(blob);const a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000)}
const OMR=(()=>{
  const R=1.75,MK=[[12,10],[198,10],[12,280],[198,280]],MS=7,BITS=[[24,10],[30,10],[36,10]],BS=3.4;
  const TPL=[
    {id:0,name:'Phiếu chuẩn · SBD 6 ô · mã đề 3 số',sbd:6,ma:3,tn:40,ds:8,tln:6},
    {id:1,name:'SBD 6 ô · mã đề 4 số',sbd:6,ma:4,tn:40,ds:8,tln:6},
    {id:2,name:'SBD 8 ô · mã đề 3 số',sbd:8,ma:3,tn:40,ds:8,tln:6},
    {id:3,name:'SBD 8 ô · mã đề 4 số',sbd:8,ma:4,tn:40,ds:8,tln:6},
    {id:4,name:'Mẫu theo phiếu thi tốt nghiệp THPT (SBD 6 ô, mã đề 3 số)',sbd:6,ma:3,tn:40,ds:8,tln:6,qg:true},
    {id:5,name:'Môn Toán: 12 trắc nghiệm · 4 đúng sai · 6 trả lời ngắn (ô to, thoáng)',sbd:6,ma:3,tn:12,ds:4,tln:6},
    {id:6,name:'Chỉ trắc nghiệm ABCD · 50 câu · SBD 6, mã 3',sbd:6,ma:3,tn:50,ds:0,tln:0},
    {id:7,name:'Chỉ trắc nghiệm ABCD · 50 câu · SBD 8, mã 4',sbd:8,ma:4,tn:50,ds:0,tln:0}];
  const TS=['-',',','0','1','2','3','4','5','6','7','8','9'];
  const CACHE={};
  function layout(id){id=+id||0;if(CACHE[id])return CACHE[id];const T=TPL.find(t=>t.id===id)||TPL[0];const B=[],L={T,B};
    L.sbdW=T.sbd*5+4;L.sbdL=158-L.sbdW;L.sbdX=L.sbdL+4;L.maW=T.ma*5+3;L.maL=169;
    for(let c=0;c<T.sbd;c++)for(let d=0;d<10;d++)B.push({g:'sbd',c,v:d,x:L.sbdX+c*5,y:31+d*4.6,t:String(d)});
    for(let c=0;c<T.ma;c++)for(let d=0;d<10;d++)B.push({g:'ma',c,v:d,x:173+c*5,y:31+d*4.6,t:String(d)});
    let y=77;
    if(T.tn){const big=T.tn<=12,rows=big?4:10,cols=Math.ceil(T.tn/rows),cw=cols>=5?34.4:cols===4?46:58,rh=big?6.5:4.8,bx=cols>=5?10:cols===4?12:14,bs=cols>=5?6.2:cols===4?6.6:8;
      L.tn={title:y,y0:y+8,rows,cols,cw,rh,bx,bs};
      for(let q=0;q<T.tn;q++){const b=Math.floor(q/rows),r=q%rows;for(let j=0;j<4;j++)B.push({g:'tn',q,v:j,x:20+b*cw+bx+j*bs,y:y+8+r*rh,t:'ABCD'[j]})}
      y=y+8+rows*rh}
    if(T.ds){const nr=Math.ceil(T.ds/4);L.ds={title:y,tops:[]};for(let r=0;r<nr;r++)L.ds.tops.push(y+5.5+r*25.5);
      for(let q=0;q<T.ds;q++){const b=q%4,top=L.ds.tops[Math.floor(q/4)];for(let j=0;j<4;j++)for(let k=0;k<2;k++)B.push({g:'ds',q,c:j,v:k,x:20+b*46+17+k*9,y:top+8+j*4.8,t:k?'S':'Đ'})}
      y=L.ds.tops[nr-1]+28}
    if(T.tln){L.tln={title:y};for(let q=0;q<T.tln;q++)for(let c=0;c<4;c++)TS.forEach((s,k)=>{if(s==='-'&&c>0)return;if(s===','&&(c===0||c===3))return;B.push({g:'tln',q,c,v:s,x:20+q*30.5+6+c*5,y:y+17+k*4.6,t:s==='-'?'−':s})})}
    return CACHE[id]=L}
  // ---- vẽ phiếu lên canvas ----
  function draw(g,s,o={}){const L=layout(o.tpl),T=L.T,W=210*s,H=297*s;g.fillStyle='#fff';g.fillRect(0,0,W,H);const F=(px,b)=>`${b?'700 ':''}${px*s}px "Be Vietnam Pro",Arial,sans-serif`;
    g.fillStyle='#000';MK.forEach(([x,y])=>g.fillRect((x-MS/2)*s,(y-MS/2)*s,MS*s,MS*s));
    BITS.forEach(([x,y],i)=>{if(T.id>>i&1)g.fillRect((x-BS/2)*s,(y-BS/2)*s,BS*s,BS*s)});
    g.textAlign='center';g.textBaseline='middle';
    if(T.qg){g.font=F(2.7,1);g.fillText(o.sup||'KỲ THI THỬ TỐT NGHIỆP TRUNG HỌC PHỔ THÔNG',105*s,7.2*s,110*s)}
    g.font=F(4.2,1);g.fillText(o.title||'PHIẾU TRẢ LỜI TRẮC NGHIỆM',105*s,(T.qg?12.4:12)*s,110*s);
    g.font=F(2.6);g.fillStyle='#333';g.fillText(o.sub||'Tô kín ô tròn bằng bút chì đậm hoặc bút bi đen. Không tô, viết vào các ô vuông đen ở góc phiếu.',105*s,17.5*s,150*s);
    g.textAlign='left';g.font=F(3.2);g.fillStyle='#000';const xe=L.sbdL-3;
    const lines=T.qg?[['Hội đồng thi'],['Điểm thi','Phòng thi'],['Họ và tên thí sinh'],['Ngày sinh','Lớp'],['Chữ kí CBCT 1','CBCT 2']]:[['Họ và tên'],['Lớp','Phòng thi'],['Môn thi'],['Chữ kí giám thị']];
    lines.forEach((ln,i)=>{const yy=(T.qg?28:30)+i*(T.qg?8.6:9),seg=(xe-20)/ln.length;ln.forEach((lb,j)=>{const x0=20+j*seg,t=lb+': ';g.fillText(t,x0*s,yy*s);let x=x0*s+g.measureText(t).width;const dw=g.measureText('.').width;let d='';while(x+dw*(d.length+1)<(x0+seg-2)*s)d+='.';g.fillText(d,x,yy*s)})});
    g.font=F(2.8,1);g.textAlign='center';g.fillText('Số báo danh',(L.sbdL+L.sbdW/2)*s,22*s);g.fillText('Mã đề',(L.maL+L.maW/2)*s,22*s);
    g.strokeStyle='#444';g.lineWidth=0.25*s;for(let c=0;c<T.sbd;c++)g.strokeRect((L.sbdX+c*5-2.3)*s,24.5*s,4.6*s,4.6*s);for(let c=0;c<T.ma;c++)g.strokeRect((173+c*5-2.3)*s,24.5*s,4.6*s,4.6*s);
    g.strokeRect(L.sbdL*s,20*s,L.sbdW*s,55.5*s);g.strokeRect(L.maL*s,20*s,L.maW*s,55.5*s);
    const sec=(t,y)=>{g.fillStyle='#000';g.font=F(3.2,1);g.textAlign='left';g.fillText(t,20*s,y*s);g.fillRect(20*s,(y+2)*s,170*s,0.3*s)};
    if(L.tn){const P=L.tn;sec('PHẦN I. Trắc nghiệm nhiều phương án lựa chọn',P.title);g.font=F(2.9,1);g.textAlign='right';g.fillStyle='#000';for(let q=0;q<T.tn;q++){const b=Math.floor(q/P.rows),r=q%P.rows;g.fillText(String(q+1),(20+b*P.cw+P.bx-5)*s,(P.y0+r*P.rh)*s)}}
    if(L.ds){sec('PHẦN II. Trắc nghiệm đúng sai',L.ds.title);g.textAlign='center';for(let q=0;q<T.ds;q++){const b=q%4,top=L.ds.tops[Math.floor(q/4)];g.font=F(2.9,1);g.fillText('Câu '+(q+1),(20+b*46+6)*s,(top+3)*s);g.font=F(2.5);g.fillText('Đúng',(20+b*46+17)*s,(top+3)*s);g.fillText('Sai',(20+b*46+26)*s,(top+3)*s);g.font=F(2.8,1);for(let j=0;j<4;j++)g.fillText('abcd'[j]+')',(20+b*46+7)*s,(top+8+j*4.8)*s)}}
    if(L.tln){const y=L.tln.title;sec('PHẦN III. Trắc nghiệm trả lời ngắn',y);g.textAlign='center';for(let q=0;q<T.tln;q++){const x0=20+q*30.5;g.font=F(2.9,1);g.fillStyle='#000';g.fillText('Câu '+(q+1),(x0+13.5)*s,(y+5.5)*s);g.strokeStyle='#444';for(let c=0;c<4;c++)g.strokeRect((x0+6+c*5-2.3)*s,(y+8.2)*s,4.6*s,4.6*s);g.strokeRect((x0+2)*s,(y+2.5)*s,24*s,72*s)}}
    g.font=F(2.4);g.textAlign='right';g.fillStyle='#555';for(let d=0;d<10;d++){g.fillText(String(d),(L.sbdX-2.4)*s,(31+d*4.6)*s)}
    B_draw(g,s,L.B,F);
    g.fillStyle='#666';g.font=F(2.4);g.textAlign='center';g.fillText(`Tiệp Math · Mẫu ${T.id}: `+[T.tn&&T.tn+' câu trắc nghiệm',T.ds&&T.ds+' câu đúng sai',T.tln&&T.tln+' câu trả lời ngắn'].filter(Boolean).join(', ')+` · SBD ${T.sbd} ô · mã đề ${T.ma} số`,105*s,287*s,170*s)}
  function B_draw(g,s,B,F){B.forEach(b=>{g.beginPath();g.arc(b.x*s,b.y*s,R*s,0,7);g.strokeStyle='#555';g.lineWidth=0.25*s;g.stroke();g.fillStyle='#9a9a9a';g.font=F(2.1);g.textAlign='center';g.fillText(b.t,b.x*s,(b.y+0.1)*s)})}
  async function pdf(o){await loadLib('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');try{await document.fonts.ready}catch(e){}
    const n=Math.max(1,Math.min(10,o.pages||1)),s=8,cv=document.createElement('canvas');cv.width=210*s;cv.height=297*s;draw(cv.getContext('2d'),s,o);const u=cv.toDataURL('image/jpeg',0.92);
    const doc=new window.jspdf.jsPDF({unit:'mm',format:'a4'});for(let i=0;i<n;i++){if(i)doc.addPage();doc.addImage(u,'JPEG',0,0,210,297)}return doc.output('blob')}
  // ---- đọc ảnh ----
  function solve(A,b){const n=b.length;for(let i=0;i<n;i++){let p=i;for(let r=i+1;r<n;r++)if(Math.abs(A[r][i])>Math.abs(A[p][i]))p=r;[A[i],A[p]]=[A[p],A[i]];[b[i],b[p]]=[b[p],b[i]];for(let r=i+1;r<n;r++){const f=A[r][i]/A[i][i];for(let c=i;c<n;c++)A[r][c]-=f*A[i][c];b[r]-=f*b[i]}}const x=Array(n).fill(0);for(let i=n-1;i>=0;i--){let t=b[i];for(let c=i+1;c<n;c++)t-=A[i][c]*x[c];x[i]=t/A[i][i]}return x}
  function homog(src,dst){const A=[],b=[];for(let i=0;i<4;i++){const[x,y]=src[i],[u,v]=dst[i];A.push([x,y,1,0,0,0,-u*x,-u*y]);b.push(u);A.push([0,0,0,x,y,1,-v*x,-v*y]);b.push(v)}const h=solve(A,b);return(x,y)=>{const w=h[6]*x+h[7]*y+1;return[(h[0]*x+h[1]*y+h[2])/w,(h[3]*x+h[4]*y+h[5])/w]}}
  function loadImg(file){return new Promise((ok,no)=>{const u=URL.createObjectURL(file),im=new Image();im.onload=()=>{ok(im);setTimeout(()=>URL.revokeObjectURL(u),1000)};im.onerror=no;im.src=u})}
  function otsu(v){const s=v.slice().sort((a,b)=>a-b);let best=0.45,bv=-1;for(let t=0.2;t<=0.7;t+=0.01){const a=s.filter(x=>x<t),b=s.filter(x=>x>=t);if(!a.length||!b.length)continue;const ma=a.reduce((p,c)=>p+c,0)/a.length,mb=b.reduce((p,c)=>p+c,0)/b.length,w=a.length*b.length*(mb-ma)**2;if(w>bv){bv=w;best=t}}return best}
  async function read(file,force){
    const im=await loadImg(file);const sc=Math.min(1,1600/Math.max(im.naturalWidth,im.naturalHeight));const w=Math.round(im.naturalWidth*sc),h=Math.round(im.naturalHeight*sc);
    const cv=document.createElement('canvas');cv.width=w;cv.height=h;const cx=cv.getContext('2d',{willReadFrequently:true});cx.drawImage(im,0,0,w,h);const D=cx.getImageData(0,0,w,h).data;
    const G=new Float32Array(w*h);for(let i=0;i<w*h;i++)G[i]=0.299*D[i*4]+0.587*D[i*4+1]+0.114*D[i*4+2];
    // ngưỡng thích nghi bằng ảnh tích phân
    const I=new Float64Array((w+1)*(h+1));for(let y=0;y<h;y++){let rs=0;for(let x=0;x<w;x++){rs+=G[y*w+x];I[(y+1)*(w+1)+x+1]=I[y*(w+1)+x+1]+rs}}
    const rad=Math.max(8,Math.round(Math.max(w,h)/22)),M=new Uint8Array(w*h);
    for(let y=0;y<h;y++){const y0=Math.max(0,y-rad),y1=Math.min(h,y+rad+1);for(let x=0;x<w;x++){const x0=Math.max(0,x-rad),x1=Math.min(w,x+rad+1);const m=(I[y1*(w+1)+x1]-I[y0*(w+1)+x1]-I[y1*(w+1)+x0]+I[y0*(w+1)+x0])/((y1-y0)*(x1-x0));M[y*w+x]=G[y*w+x]<m*0.7&&G[y*w+x]<150?1:0}}
    // thành phần liên thông → ứng viên ô vuông đánh dấu
    const L=new Int32Array(w*h),st=new Int32Array(w*h),cand=[];let lab=0;const md=Math.max(w,h);
    for(let p=0;p<w*h;p++){if(!M[p]||L[p])continue;lab++;let sp=0,n=0,sx=0,sy=0,x0=1e9,y0=1e9,x1=-1,y1=-1;st[sp++]=p;L[p]=lab;
      while(sp){const q=st[--sp],x=q%w,y=(q-x)/w;n++;sx+=x;sy+=y;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;
        if(x>0&&M[q-1]&&!L[q-1]){L[q-1]=lab;st[sp++]=q-1}if(x<w-1&&M[q+1]&&!L[q+1]){L[q+1]=lab;st[sp++]=q+1}if(y>0&&M[q-w]&&!L[q-w]){L[q-w]=lab;st[sp++]=q-w}if(y<h-1&&M[q+w]&&!L[q+w]){L[q+w]=lab;st[sp++]=q+w}}
      const bw=x1-x0+1,bh=y1-y0+1;if(bw>md/110&&bw<md/9&&bh>md/110&&bh<md/9&&bw/bh>0.6&&bw/bh<1.65&&n/(bw*bh)>0.6)cand.push({x:sx/n,y:sy/n,n,bw,bh})}
    {const ns=cand.map(c=>c.n).sort((a,b)=>b-a),ref=ns[3]||0;for(let i=cand.length-1;i>=0;i--)if(cand[i].n<ref*0.45)cand.splice(i,1)}
    if(cand.length<4)throw new Error('Không tìm thấy đủ 4 ô vuông đen ở góc phiếu');
    const corners=[[0,0],[w,0],[0,h],[w,h]],used=new Set(),pts=[];
    for(const[cxn,cyn]of corners){let best=null,bd=1e18;cand.forEach((c,i)=>{if(used.has(i))return;const d=(c.x-cxn)**2+(c.y-cyn)**2-c.n*4;if(d<bd){bd=d;best=i}});used.add(best);pts.push([cand[best].x,cand[best].y,cand[best].n])}
    const ns=pts.map(p=>p[2]);if(Math.max(...ns)/Math.min(...ns)>4)throw new Error('Các ô vuông góc phiếu không đồng đều — hãy chụp thẳng, đủ cả 4 góc');
    const H=homog(MK,pts.map(p=>[p[0],p[1]]));
    const S=(x,y)=>{const xi=Math.max(0,Math.min(w-2,x)),yi=Math.max(0,Math.min(h-2,y)),x0=Math.floor(xi),y0=Math.floor(yi),fx=xi-x0,fy=yi-y0,i=y0*w+x0;return G[i]*(1-fx)*(1-fy)+G[i+1]*fx*(1-fy)+G[i+w]*(1-fx)*fy+G[i+w+1]*fx*fy};
    let tid=(force===''||force==null||force==='auto')?null:+force;
    if(tid==null){tid=0;BITS.forEach(([bx,by],i)=>{let sm=0,n=0;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const[x,y]=H(bx+dx*0.45,by+dy*0.45);sm+=S(x,y);n++}
      const ring=[];for(let a=0;a<16;a++){const t=a*Math.PI/8;const[x,y]=H(bx+Math.cos(t)*3.4,by+Math.sin(t)*3.4);ring.push(S(x,y))}ring.sort((a,b)=>a-b);const ref=Math.max(60,ring[Math.floor(ring.length*0.75)]);
      if(1-(sm/n)/ref>0.45)tid|=1<<i})}
    const LY=layout(tid),TP=LY.T,B=LY.B.map(b=>({...b}));
    // điểm tô của từng ô
    B.forEach(b=>{let s=0,n=0;for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++){const r2=dx*dx+dy*dy;if(r2>9)continue;const[x,y]=H(b.x+dx*R*0.2,b.y+dy*R*0.2);s+=S(x,y);n++}
      const ring=[];for(let a=0;a<16;a++){const t=a*Math.PI/8;for(const rr of[1.3,1.45]){const[x,y]=H(b.x+Math.cos(t)*R*rr,b.y+Math.sin(t)*R*rr);ring.push(S(x,y))}}ring.sort((a,b)=>a-b);const ref=Math.max(60,ring[Math.floor(ring.length*0.8)]);
      b.s=Math.max(0,Math.min(1,1-(s/n)/ref))});
    const T=Math.max(0.3,Math.min(0.6,otsu(B.map(b=>b.s))));
    const pick=arr=>{const on=arr.filter(b=>b.s>=T).sort((a,b)=>b.s-a.s);if(!on.length)return{v:null};if(on.length>1&&on[0].s-on[1].s<0.22)return{v:null,amb:true,on};return{v:on[0].v,b:on[0]}};
    const grp=(g,q,c)=>B.filter(b=>b.g===g&&(q==null||b.q===q)&&(c==null||b.c===c));
    const warn=[];const digits=(g,n)=>{let s='';for(let c=0;c<n;c++){const r=pick(grp(g,null,c));s+=r.v==null?(r.amb?'?':'_'):r.v}return s};
    const sbd=digits('sbd',TP.sbd),ma=digits('ma',TP.ma);
    const tn=[],ds=[],tln=[],flags=new Set();
    for(let q=0;q<TP.tn;q++){const r=pick(grp('tn',q));tn.push(r.v);if(r.amb){flags.add('tn'+q);warn.push(`TN câu ${q+1}: tô nhiều ô`)}}
    for(let q=0;q<TP.ds;q++){const row=[];for(let j=0;j<4;j++){const r=pick(grp('ds',q,j));row.push(r.v==null?null:(r.v?'S':'Đ'));if(r.amb){flags.add('ds'+q+'_'+j);warn.push(`ĐS câu ${q+1} ý ${'abcd'[j]}: tô cả Đ và S`)}}ds.push(row)}
    for(let q=0;q<TP.tln;q++){let s='';for(let c=0;c<4;c++){const r=pick(grp('tln',q,c));if(r.amb){flags.add('tln'+q);warn.push(`TLN câu ${q+1}: cột ${c+1} tô nhiều ô`)}s+=r.v==null?' ':r.v}tln.push(s.trim().replace(/\s+/g,''))}
    // ảnh đã nắn thẳng để kiểm tra
    const ps=3,out=document.createElement('canvas');out.width=210*ps;out.height=290*ps;const oc=out.getContext('2d'),od=oc.createImageData(out.width,out.height);
    for(let y=0;y<out.height;y++)for(let x=0;x<out.width;x++){const[sx,sy]=H(x/ps,y/ps),v=S(sx,sy),i=(y*out.width+x)*4;od.data[i]=od.data[i+1]=od.data[i+2]=v;od.data[i+3]=255}oc.putImageData(od,0,0);
    B.forEach(b=>{const on=b.s>=T;if(!on)return;oc.beginPath();oc.arc(b.x*ps,b.y*ps,R*ps*1.35,0,7);oc.lineWidth=2;oc.strokeStyle='#16a34a';oc.stroke()});
    return{sbd,ma,tn,ds,tln,warn,flags:[...flags],img:out.toDataURL('image/jpeg',0.8),T,tpl:TP.id}}
  return{draw,pdf,read,B:layout(0).B,layout,TPL}})();
window.TiepOMR=OMR;

let SCAN=[];
function keyCode(k){return k.code||((k.name||'').match(/\d{3,4}/)||[''])[0]}
function scanToAns(k,r){const a=blank(k);a.tn=a.tn.map((_,i)=>r.tn[i]??null);a.ds=a.ds.map((_,i)=>(r.ds[i]||[null,null,null,null]).slice());a.tln=a.tln.map((_,i)=>r.tln[i]||'');return a}
function scanTab(gb,refresh){
  const T=Object.assign({title:'PHIẾU TRẢ LỜI TRẮC NGHIỆM',tpl:0,rd:'auto'},LS.get('sheetcfg',{}));
  gb.innerHTML=`<div class="box" style="margin-bottom:12px"><h3 style="margin-top:0">Bước 1 · In phiếu trả lời</h3><p class="cnt" style="margin:0 0 10px">Chọn mẫu phiếu phù hợp với đề. Mỗi phiếu A4 có 4 ô vuông đen ở góc để máy nhận dạng; các ô vuông nhỏ cạnh góc trái trên cho biết đây là mẫu nào, nên khi chấm máy tự nhận ra mẫu phiếu.</p>
     <div class="shtp" id="shTp">${OMR.TPL.map(t=>`<label class="shtc ${t.id==T.tpl?'on':''}"><input type="radio" name="shtp" value="${t.id}" ${t.id==T.tpl?'checked':''}><canvas width="168" height="238" data-tp="${t.id}"></canvas><b>Mẫu ${t.id}</b><span>${esc(t.name)}</span></label>`).join('')}</div>
     <div class="row2" style="margin-top:12px"><div class="fld"><label class="lbl" for="shT">Tiêu đề phiếu</label><input class="inp" id="shT" value="${esc(T.title)}"></div><div class="fld"><label class="lbl" for="shN">Số bản trong file</label><input class="inp" id="shN" type="number" min="1" max="10" value="${T.n||1}"></div></div>
     <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn pr" id="shP">Tải phiếu trả lời (PDF)</button><button class="btn" id="shV">Xem mẫu lớn</button></div></div>
   <div class="box" style="margin-bottom:12px"><h3 style="margin-top:0">Bước 2 · Tải ảnh bài làm lên</h3><p class="cnt" style="margin:0 0 10px">Chụp thẳng, đủ sáng, thấy rõ cả 4 ô vuông đen. Có thể chọn nhiều ảnh cùng lúc. Máy tự đọc số báo danh, mã đề và đáp án rồi chấm theo đáp án của mã đề tương ứng (tên mã đề cần chứa số mã, ví dụ “Mã 101”).</p>
     <div class="fld" style="max-width:520px"><label class="lbl" for="shR">Mẫu phiếu của ảnh</label><select class="inp" id="shR"><option value="auto">Tự nhận dạng mẫu phiếu (khuyên dùng)</option>${OMR.TPL.map(t=>`<option value="${t.id}" ${String(T.rd)===String(t.id)?'selected':''}>Mẫu ${t.id} · ${esc(t.name)}</option>`).join('')}</select></div><label class="upz" id="upz"><input type="file" id="shF" accept="image/*" multiple hidden><b>Chọn ảnh hoặc kéo thả vào đây</b><span>JPG, PNG · ảnh chụp bằng điện thoại</span></label><div id="shProg" class="cnt"></div></div>
   <div id="shRes"></div>`;
  const cfg=()=>({title:$('#shT').value.trim()||undefined,tpl:+(($('input[name=shtp]:checked')||{}).value||0),pages:+$('#shN').value||1});
  const sv=()=>{const c=cfg();T.title=c.title||'';T.tpl=c.tpl;T.n=c.pages;LS.set('sheetcfg',T)};
  $$('canvas[data-tp]',gb).forEach(cv=>OMR.draw(cv.getContext('2d'),0.8,{tpl:+cv.dataset.tp}));
  $$('input[name=shtp]',gb).forEach(r=>r.onchange=()=>{$$('.shtc',gb).forEach(l=>l.classList.toggle('on',l.contains(r)&&r.checked));sv()});
  $('#shT').onchange=sv;$('#shN').onchange=sv;
  $('#shP').onclick=async()=>{try{toast('Đang tạo phiếu…');const c=cfg();const b=await OMR.pdf(c);saveBlob(`phieu_tra_loi_mau${c.tpl}.pdf`,b)}catch(e){toast('Chưa tạo được PDF, kiểm tra kết nối mạng')}};
  $('#shV').onclick=()=>{const cv=document.createElement('canvas');cv.width=840;cv.height=1188;OMR.draw(cv.getContext('2d'),4,cfg());const m=document.createElement('div');m.className='modal';m.innerHTML=`<div class="box" style="max-width:640px;max-height:92vh;overflow:auto"><img src="${cv.toDataURL()}" style="width:100%;border:1px solid var(--line)"><button class="btn" style="margin-top:10px">Đóng</button></div>`;document.body.appendChild(m);m.onclick=e=>{if(e.target===m||e.target.tagName==='BUTTON')m.remove()}};
  const handle=async files=>{files=[...files].filter(f=>/^image\//.test(f.type));if(!files.length)return;
    for(let i=0;i<files.length;i++){$('#shProg').textContent=`Đang đọc ảnh ${i+1}/${files.length}: ${files[i].name}…`;await new Promise(r=>setTimeout(r,30));
      try{const r=await OMR.read(files[i],$('#shR').value);r.file=files[i].name;r.id='s'+Date.now()+i;const k=G.keys.find(x=>keyCode(x)&&keyCode(x)===r.ma)||null;r.key=k?k.id:null;SCAN.push(r)}catch(e){SCAN.push({id:'s'+Date.now()+i,file:files[i].name,err:e.message||'Không đọc được ảnh'})}}
    $('#shProg').textContent='';list()};
  $('#shR').onchange=e=>{T.rd=e.target.value;LS.set('sheetcfg',T)};
  $('#shF').onchange=e=>{handle(e.target.files);e.target.value=''};
  const z=$('#upz');z.ondragover=e=>{e.preventDefault();z.classList.add('on')};z.ondragleave=()=>z.classList.remove('on');z.ondrop=e=>{e.preventDefault();z.classList.remove('on');handle(e.dataTransfer.files)};
  const list=()=>{const box=$('#shRes');if(!SCAN.length){box.innerHTML='';return}
    box.innerHTML=`<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px"><h3 style="margin:0;flex:1">Kết quả đọc ảnh (${SCAN.length})</h3><button class="btn pr" id="shAll">Lưu tất cả vào bảng điểm</button><button class="btn" id="shClr">Xóa danh sách</button></div><div class="scg">${SCAN.map(r=>{
      if(r.err)return `<div class="scc bad"><div class="sci"></div><div class="scb"><b>${esc(r.file)}</b><p style="color:var(--pen)">${esc(r.err)}</p><button class="btn sm" data-sdel="${r.id}">Bỏ</button></div></div>`;
      const k=G.keys.find(x=>x.id===r.key);const g=k?gradeSheet(k,scanToAns(k,r)):null;
      return `<div class="scc ${r.warn.length||!k?'warn':''}"><img class="sci" src="${r.img}" alt="Ảnh phiếu đã nắn thẳng" data-zoom="${r.id}"><div class="scb"><b>SBD ${esc(r.sbd)} · Mã đề ${esc(r.ma)}</b><span class="cnt" style="display:block;font-size:12.5px">Mẫu phiếu ${r.tpl??0}</span>
        <div class="fld" style="margin:6px 0"><select class="inp" data-skey="${r.id}"><option value="">— chọn mã đề để chấm —</option>${G.keys.map(x=>`<option value="${esc(x.id)}" ${x.id===r.key?'selected':''}>${esc(x.name)}</option>`).join('')}</select></div>
        ${g?`<div class="scp"><b>${fmt(g.pts)}</b> / ${fmt(g.max)} điểm · TN đúng ${g.c.tn}/${k.ntn} · TLN đúng ${g.c.tln}/${k.ntln}</div>`:'<p class="cnt" style="margin:4px 0">Chưa khớp mã đề nào — chọn mã đề ở trên.</p>'}
        ${r.warn.length?`<details><summary class="cnt">${r.warn.length} chỗ cần kiểm tra</summary><ul class="cnt">${r.warn.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></details>`:''}
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px"><button class="btn sm" data-sedit="${r.id}" ${k?'':'disabled'}>Xem, sửa trên phiếu</button><button class="btn sm pr" data-ssave="${r.id}" ${k?'':'disabled'}>Lưu điểm</button><button class="btn sm" data-sdel="${r.id}">Bỏ</button></div></div></div>`}).join('')}</div>`;
    $$('[data-skey]',box).forEach(s=>s.onchange=()=>{SCAN.find(r=>r.id===s.dataset.skey).key=s.value||null;list()});
    $$('[data-sdel]',box).forEach(b=>b.onclick=()=>{SCAN=SCAN.filter(r=>r.id!==b.dataset.sdel);list()});
    $$('[data-zoom]',box).forEach(im=>im.onclick=()=>{const m=document.createElement('div');m.className='modal';m.innerHTML=`<div class="box" style="max-width:700px;max-height:94vh;overflow:auto"><img src="${im.src}" style="width:100%"><button class="btn" style="margin-top:10px">Đóng</button></div>`;document.body.appendChild(m);m.onclick=e=>{if(e.target===m||e.target.tagName==='BUTTON')m.remove()}});
    const saveOne=r=>{const k=G.keys.find(x=>x.id===r.key);if(!k)return false;const a=scanToAns(k,r),g=gradeSheet(k,a);G.results.push({id:'r'+Date.now()+Math.random().toString(36).slice(2,5),name:'SBD '+r.sbd,key:k.id,keyName:k.name,ans:a,p:g.p,pts:g.pts,max:g.max,at:Date.now()});return true};
    $$('[data-ssave]',box).forEach(b=>b.onclick=()=>{const r=SCAN.find(x=>x.id===b.dataset.ssave);if(saveOne(r)){SCAN=SCAN.filter(x=>x!==r);saveG();refresh();toast('Đã lưu điểm SBD '+r.sbd)}});
    $$('[data-sedit]',box).forEach(b=>b.onclick=()=>{const r=SCAN.find(x=>x.id===b.dataset.sedit),k=G.keys.find(x=>x.id===r.key);G.cur=k.id;SS.ans=scanToAns(k,r);SS.ans._k=k.id;SS.name='SBD '+r.sbd;SCAN=SCAN.filter(x=>x!==r);G.tab='mark';saveG();vGrade();toast('Kiểm tra phiếu rồi bấm “Lưu điểm”')});
    $('#shAll').onclick=()=>{let n=0;SCAN=SCAN.filter(r=>{if(!r.err&&saveOne(r)){n++;return false}return true});saveG();refresh();toast(`Đã lưu ${n} bài vào bảng điểm`+(SCAN.length?` · còn ${SCAN.length} ảnh chưa chấm được`:''))};
    $('#shClr').onclick=()=>{SCAN=[];list()}};
  list()}

/* ================= TRỘN ĐỀ TỪ FILE LATEX / WORD ================= */
let MX=null;// {kind:'tex'|'docx', name, src(text)|buf(ArrayBuffer), info, key:{tn,ds,tln}}
function rng(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const xs={braced(s,i){let d=0;for(let j=i;j<s.length;j++){if(s[j]==='\\'){j++;continue}if(s[j]==='{')d++;else if(s[j]==='}'){d--;if(!d)return j}}return -1},
  args(s,i,n){const out=[];for(let k=0;k<n;k++){while(i<s.length&&/[\s%]/.test(s[i])){if(s[i]==='%'){while(i<s.length&&s[i]!=='\n')i++}else i++}if(s[i]!=='{')return null;const e=xs.braced(s,i);if(e<0)return null;out.push({a:i,b:e+1,t:s.slice(i+1,e)});i=e+1}return{args:out,end:i}}};
/* ---- LaTeX ---- */
function texUnits(src){// trả về các nhóm câu: {type, units:[{a,b,text}], a,b, head, tail}
  const groups=[];const ex=[...src.matchAll(/\\begin\{ex\}[\s\S]*?\\end\{ex\}/g)];
  if(ex.length){let cur=null;ex.forEach(m=>{const u={a:m.index,b:m.index+m[0].length,text:m[0]};if(cur&&!src.slice(cur.b,u.a).replace(/%.*$/gm,'').trim()){cur.units.push(u);cur.b=u.b}else{cur={units:[u],a:u.a,b:u.b,ex:true};groups.push(cur)}})}
  else{let d=0,st=null;for(const m of src.matchAll(/\\begin\{enumerate\}(\[[^\]]*\])?|\\end\{enumerate\}/g)){if(m[0].startsWith('\\begin')){if(!d)st={a:m.index,hb:m.index+m[0].length};d++}else{d--;if(!d){const body=src.slice(st.hb,m.index),units=[];let dep=0,pos=-1;
      for(const t of body.matchAll(/\\begin\{enumerate\}|\\end\{enumerate\}|\\item\b/g)){if(t[0]==='\\begin{enumerate}')dep++;else if(t[0]==='\\end{enumerate}')dep--;else if(!dep){if(pos>=0)units.push({a:st.hb+pos,b:st.hb+t.index});pos=t.index}}
      if(pos>=0)units.push({a:st.hb+pos,b:m.index});units.forEach(u=>u.text=src.slice(u.a,u.b));if(units.length)groups.push({units,a:units[0].a,b:units[units.length-1].b})}}}}
  groups.forEach(g=>{const c={tn:0,ds:0,tln:0,tl:0};g.units.forEach(u=>{u.type=texType(u.text);c[u.type]++});g.type=Object.entries(c).sort((a,b)=>b[1]-a[1])[0][0]});
  return groups}
function texType(t){const c=t.replace(/(^|[^\\])%.*$/gm,'$1');if(/\\begin\{(tn|tasks)\}|\\choice\b(?!TF)/.test(c))return'tn';if(/\\begin\{dsaibang\}|\\bangdungsai|\\begin\{dsai\}|\\choiceTF/.test(c))return'ds';if(/\\dapan\b|\\odapan|\\shortans/.test(c))return'tln';return'tl'}
function texOpts(t,type){// vị trí các phương án/ý để hoán vị
  if(type==='tn'){let m=t.match(/\\begin\{(tn|tasks)\}(\(\d\))?/);if(m){const s=m.index+m[0].length,e=t.indexOf('\\end{'+m[1]+'}',s);const body=t.slice(s,e),pos=[...body.matchAll(/\\task\b/g)].map(x=>x.index);if(pos.length<2)return null;
      const segs=pos.map((p,i)=>({a:s+p,b:s+(i+1<pos.length?pos[i+1]:body.replace(/\s*$/,'').length)}));return{segs,kind:'task'}}
    m=t.match(/\\choice\b(?!TF)(\[[^\]]*\])?/);if(m){const r=xs.args(t,m.index+m[0].length,4);if(r)return{segs:r.args,kind:'arg'}}}
  if(type==='ds'){let m=t.match(/\\bangdungsai|\\choiceTF(\[[^\]]*\])?/);if(m){const r=xs.args(t,m.index+m[0].length,4);if(r)return{segs:r.args,kind:'arg'}}
    m=t.match(/\\begin\{dsaibang\}/);if(m){const segs=[];let k=m.index;const e=t.indexOf('\\end{dsaibang}',k);while((k=t.indexOf('\\yitem',k))>=0&&k<e){const nl=t.indexOf('\n',k),stop=nl<0||nl>e?e:nl;segs.push({a:k,b:stop});k=stop}if(segs.length===4)return{segs,kind:'line'}}
    m=t.match(/\\begin\{dsai\}(\(\d\))?/);if(m){const s=m.index+m[0].length,e=t.indexOf('\\end{dsai}',s),body=t.slice(s,e),pos=[...body.matchAll(/\\task\b/g)].map(x=>x.index);if(pos.length===4)return{segs:pos.map((p,i)=>({a:s+p,b:s+(i<3?pos[i+1]:body.replace(/\s*$/,'').length)})),kind:'task'}}}
  return null}
function texKeys(src,groups){// đáp án gốc theo thứ tự xuất hiện
  const K={tn:[],ds:[],tln:[]};const tail=src.slice(groups.length?groups[groups.length-1].b:0);
  const tabTN=[...tail.matchAll(/Đáp án\s*&([^\\\n]*)/g)].flatMap(m=>m[1].split('&').map(x=>x.replace(/[^A-D]/g,'')).filter(Boolean));
  const p2=tail.search(/Phần II|PHẦN II/),p3=tail.search(/Phần III|PHẦN III/);
  const tabDS=p2>=0?[...tail.slice(p2,p3>p2?p3:undefined).matchAll(/^\s*\d+\s*&\s*([ĐS])\s*&\s*([ĐS])\s*&\s*([ĐS])\s*&\s*([ĐS])/gm)].map(m=>[m[1],m[2],m[3],m[4]]):[];
  const tabTL=p3>=0?[...tail.slice(p3).matchAll(/^\s*\d+\s*&\s*(.+?)\s*\\\\/gm)].map(m=>m[1].replace(/\$|\{,\}/g,s=>s==='{,}'?',':'').replace(/\(.*?\)/g,'').replace(/\{|\}/g,'').trim()):[];
  const cm=[...src.matchAll(/^\s*%.*$/gm)].map(m=>m[0]).filter(l=>/ĐÁP ÁN/i.test(l)||/^\s*%\s*(\d+\s*[A-D]\s*){3,}/.test(l)).flatMap(l=>[...l.matchAll(/\b\d+\s*([A-D])\b/g)].map(x=>x[1]));
  let ti=0,di=0,li=0;
  groups.forEach(g=>g.units.forEach(u=>{const t=u.text;
    if(u.type==='tn'){const o=texOpts(t,'tn');let a=null;if(o){const i=o.segs.findIndex(s=>/\\True\b/.test(t.slice(s.a,s.b)));if(i>=0)a=i}const m=t.match(/%\s*ĐA\s*:\s*([A-D])/);if(a==null&&m)a='ABCD'.indexOf(m[1]);if(a==null&&tabTN[ti])a='ABCD'.indexOf(tabTN[ti]);if(a==null&&cm[ti])a='ABCD'.indexOf(cm[ti]);K.tn.push(a);ti++}
    else if(u.type==='ds'){const o=texOpts(t,'ds');let a=null;if(o&&o.kind==='line'){const v=o.segs.map(s=>(t.slice(s.a,s.b).match(/%\s*(Đ|S)(?![\wÀ-ỹ])/)||[])[1]||null);if(v.every(Boolean))a=v}
      if(!a&&o&&/\\True/.test(t))a=o.segs.map(s=>/\\True\b/.test(t.slice(s.a,s.b))?'Đ':'S');if(!a&&tabDS[di])a=tabDS[di];K.ds.push(a);di++}
    else if(u.type==='tln'){const m=t.match(/\\(?:dapan|shortans)\{([^{}]*(?:\{[^{}]*\}[^{}]*)*)\}/);let a=m?m[1].replace(/\$|\{,\}/g,s=>s==='{,}'?',':'').trim():null;if(!a&&tabTL[li])a=tabTL[li];K.tln.push(a);li++}}));
  return K}
function texVersion(src,groups,key,code,opt){
  const r=rng(code*7919+13);const outKey={tn:[],ds:[],tln:[]};const rep=[];
  groups.forEach(g=>{let units=g.units.map((u,i)=>({...u,i}));
    // chỉ số trong từng loại để lấy đáp án gốc
    if(opt.q&&g.type!=='tl')units=shuffle(units,r);
    const texts=units.map(u=>{let t=u.text;const o=texOpts(t,u.type);let perm=[0,1,2,3];
      if(o&&((u.type==='tn'&&opt.o)||(u.type==='ds'&&opt.d))){perm=shuffle(o.segs.map((_,i)=>i),r);const parts=o.segs.map(s=>t.slice(s.a,s.b));let res='',pos=0;o.segs.forEach((s,i)=>{res+=t.slice(pos,s.a)+parts[perm[i]];pos=s.b});t=res+t.slice(pos)}
      u.perm=perm;return t});
    units.forEach((u,j)=>{const ki=u.ki;if(u.type==='tn'){const a=key.tn[ki];const na=a==null?null:u.perm.indexOf(a);outKey.tn.push(na);texts[j]=texts[j].replace(/(%\s*ĐA\s*:\s*)[A-D]/,(m,p)=>p+(na==null?'?':'ABCD'[na]))}
      else if(u.type==='ds'){const a=key.ds[ki];outKey.ds.push(a?u.perm.map(p=>a[p]):null)}else if(u.type==='tln')outKey.tln.push(key.tln[ki]??null)});
    let body;if(g.ex)body=texts.join('\n\n');else body=texts.map(t=>t.replace(/\s*$/,'\n\n')).join('').replace(/\n+$/,'\n');rep.push({a:g.a,b:g.b,t:body})});
  let out='',pos=0,endG=0;rep.sort((a,b)=>a.a-b.a).forEach(x=>{out+=src.slice(pos,x.a)+x.t;pos=x.b;endG=out.length});out+=src.slice(pos);
  // mã đề
  let hit=false;out=out.replace(/(Mã đề[^0-9\n]{0,8})(\d{2,4})/g,(m,p)=>{hit=true;return p+code});
  if(!hit){const i=out.indexOf('\\begin{document}');const ins=`\n\\begin{flushright}\\textbf{Mã đề: ${code}}\\end{flushright}\n`;out=i>=0?out.slice(0,i+16)+ins+out.slice(i+16):ins+out}
  // bỏ bảng đáp án gốc ở cuối, thêm bảng mới nếu chọn
  const lastB=endG;const ks=out.slice(lastB).search(/\\subsection\*\{\s*Phần I|\\section\*\{\s*ĐÁP ÁN|\\textbf\{\s*(BẢNG\s+)?ĐÁP ÁN/i);
  if(ks>=0){let cut=lastB+ks;const np=out.lastIndexOf('\\newpage',cut);if(np>lastB-1&&cut-np<200)cut=np;const ed=out.indexOf('\\end{document}',cut);out=out.slice(0,cut)+(ed>=0?out.slice(ed):'')}
  if(opt.k){const tb=keyTex(outKey,code);const ed=out.lastIndexOf('\\end{document}');out=ed>=0?out.slice(0,ed)+tb+'\n'+out.slice(ed):out+'\n'+tb}
  return{text:out,key:outKey}}
function keyTex(k,code){let t=`\\newpage\n\\begin{center}\\textbf{ĐÁP ÁN – MÃ ĐỀ ${code}}\\end{center}\n`;
  if(k.tn.length){for(let s=0;s<k.tn.length;s+=10){const sl=k.tn.slice(s,s+10);t+=`\\begin{center}\\begin{tabular}{|c|${'c|'.repeat(sl.length)}}\\hline\nCâu & ${sl.map((_,i)=>s+i+1).join(' & ')}\\\\\\hline\nĐáp án & ${sl.map(a=>a==null?'?':'ABCD'[a]).join(' & ')}\\\\\\hline\n\\end{tabular}\\end{center}\n`}}
  if(k.ds.length)t+=`\\begin{center}\\begin{tabular}{|c|c|c|c|c|}\\hline\nCâu & a & b & c & d\\\\\\hline\n${k.ds.map((a,i)=>`${i+1} & ${(a||['?','?','?','?']).join(' & ')}\\\\`).join('\n')}\\hline\n\\end{tabular}\\end{center}\n`;
  if(k.tln.length)t+=`\\begin{center}\\begin{tabular}{|c|c|}\\hline\nCâu & Kết quả\\\\\\hline\n${k.tln.map((a,i)=>`${i+1} & $${a??'?'}$\\\\`).join('\n')}\\hline\n\\end{tabular}\\end{center}\n`;return t}
function texPrepare(src){const groups=texUnits(src);const c={tn:0,ds:0,tln:0};groups.forEach(g=>g.units.forEach(u=>{u.ki=c[u.type]??0;if(u.type in c)c[u.type]++}));const key=texKeys(src,groups);return{groups,key}}
/* ---- Word (.docx) ---- */
const WNS='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const dx={kids:(e,n)=>[...e.childNodes].filter(c=>c.nodeType===1&&(!n||c.localName===n)),
  atoms(p){return[...p.childNodes].filter(c=>c.nodeType===1&&c.localName!=='pPr')},
  rtext(r){let s='';for(const c of r.childNodes){if(c.nodeType!==1)continue;if(c.localName==='t')s+=c.textContent;else if(c.localName==='tab')s+='\t';else if(c.localName==='br')s+='\n'}return s},
  atext(a){if(a.localName==='r')return dx.rtext(a);if(/^oMath/.test(a.localName))return'§';if(['hyperlink','ins','smartTag','fldSimple'].includes(a.localName))return dx.kids(a,'r').map(dx.rtext).join('');return''},
  model(p){let o=0;return dx.atoms(p).map(a=>{const t=dx.atext(a),m={n:a,t,s:o,e:o+t.length};o+=t.length;return m})},
  text(p){return dx.model(p).map(m=>m.t).join('')},
  splitRun(r,k){const a=r.cloneNode(true),b=r.cloneNode(true);const cut=(run,keepFirst)=>{let o=0;for(const c of[...run.childNodes]){if(c.nodeType!==1||c.localName==='rPr')continue;const len=c.localName==='t'?c.textContent.length:(c.localName==='tab'||c.localName==='br')?1:0;
      if(keepFirst){if(o>=k)c.remove();else if(o+len>k&&c.localName==='t'){c.textContent=c.textContent.slice(0,k-o);c.setAttributeNS('http://www.w3.org/XML/1998/namespace','xml:space','preserve')}}
      else{if(o+len<=k&&len)c.remove();else if(o<k&&c.localName==='t'){c.textContent=c.textContent.slice(k-o);c.setAttributeNS('http://www.w3.org/XML/1998/namespace','xml:space','preserve')}else if(o<k&&!len&&c.localName!=='t'){}}o+=len}};
    cut(a,true);cut(b,false);r.parentNode.insertBefore(a,r);r.parentNode.insertBefore(b,r);r.remove();return[a,b]},
  cutAt(p,off){const m=dx.model(p).find(x=>x.s<off&&off<x.e);if(m&&m.n.localName==='r')dx.splitRun(m.n,off-m.s)},
  flagged(n){const rp=[...n.getElementsByTagNameNS(WNS,'rPr')];return rp.some(r=>[...r.childNodes].some(c=>c.nodeType===1&&((c.localName==='u'&&c.getAttributeNS(WNS,'val')!=='none')||(c.localName==='highlight'&&c.getAttributeNS(WNS,'val')!=='none')||(c.localName==='color'&&!/^(auto|000000)$/i.test(c.getAttributeNS(WNS,'val')||'auto')))))},
  unflag(n){[...n.getElementsByTagNameNS(WNS,'rPr')].forEach(r=>[...r.childNodes].forEach(c=>{if(c.nodeType===1&&['u','highlight','color'].includes(c.localName))c.remove()}))},
  setText(p,s,e,txt){dx.cutAt(p,s);dx.cutAt(p,e);const ms=dx.model(p).filter(m=>m.s>=s&&m.e<=e&&m.n.localName==='r');ms.forEach((m,i)=>{[...m.n.childNodes].forEach(c=>{if(c.nodeType===1&&['t','tab','br'].includes(c.localName))c.remove()});if(!i){const t=m.n.ownerDocument.createElementNS(WNS,'w:t');t.setAttributeNS('http://www.w3.org/XML/1998/namespace','xml:space','preserve');t.textContent=txt;m.n.appendChild(t)}})}};
function docxStructure(doc){
  const body=doc.getElementsByTagNameNS(WNS,'body')[0];const els=dx.kids(body).filter(e=>e.localName!=='sectPr');
  const txt=e=>e.localName==='p'?dx.text(e):[...e.getElementsByTagNameNS(WNS,'p')].map(dx.text).join(' ');
  const secs=[];let cur=null,stop=els.length;
  for(let i=0;i<els.length;i++){const t=txt(els[i]).trim();if((/^(BẢNG\s+)?ĐÁP ÁN/.test(t)&&!/^ĐÁP ÁN\s*[:.]\s*[-\d]/.test(t)||/^(bảng đáp án|hướng dẫn chấm|hướng dẫn giải|lời giải chi tiết)/i.test(t))&&secs.some(s=>s.qs.length)){stop=i;break}
    const h=t.match(/^PHẦN\s+(IV|III|II|I|[1-4])\b/i);if(h&&els[i].localName==='p'){const n={I:1,II:2,III:3,IV:4}[h[1].toUpperCase()]||+h[1];let ty=['tn','ds','tln','tl'][n-1];if(/tự luận/i.test(t))ty='tl';else if(/đúng\s*sai/i.test(t))ty='ds';else if(/trả lời ngắn/i.test(t))ty='tln';cur={type:ty,qs:[]};secs.push(cur);continue}
    if(els[i].localName==='p'&&/^Câu\s*\d+\s*[.:)]/i.test(t)){if(!cur){cur={type:null,qs:[]};secs.push(cur)}cur.qs.push({els:[els[i]]});continue}
    if(cur&&cur.qs.length){const q=cur.qs[cur.qs.length-1];if(q.end)continue;q.els.push(els[i])}}
  // phần trước "PHẦN" kế tiếp: ngắt khối câu cuối khi gặp đoạn tiêu đề
  secs.forEach(s=>s.qs.forEach(q=>{q.paras=q.els.flatMap(e=>e.localName==='p'?[e]:[...e.getElementsByTagNameNS(WNS,'p')]);const all=q.paras.map(dx.text).join('\n');
    q.type=s.type||(/(^|\s)A\s*[.)][\s\S]*(^|\s)B\s*[.)][\s\S]*(^|\s)C\s*[.)][\s\S]*(^|\s)D\s*[.)]/m.test(all)?'tn':/(^|\n)\s*a\s*\)[\s\S]*\n\s*b\s*\)/.test(all)?'ds':/Đáp án|KQ|Kết quả/i.test(all)?'tln':'tl'); if(!s.type)s.type=q.type}));
  return{body,secs,keyEls:els.slice(stop)}}
function docxOpts(q){// tìm nhãn A–D hoặc a–d, tách run tại ranh giới, trả về các ô
  if(q.type==='tn'){const c=[];q.paras.forEach((p,pi)=>{const t=dx.text(p);for(const m of t.matchAll(/(^|[\s\t])([A-D])\s*([.)])/g)){const s=m.index+m[1].length;let e=m.index+m[0].length;while(e<t.length&&t[e]===' ')e++;c.push({pi,s,e,L:m[2]})}});
    const seq=[];let idx=c.length;for(const L of['D','C','B','A']){let f=-1;for(let i=idx-1;i>=0;i--)if(c[i].L===L){f=i;break}if(f<0)return null;seq.unshift(c[f]);idx=f}return mkSlots(q,seq)}
  if(q.type==='ds'){const seq=[];let from=0;for(const L of['a','b','c','d']){let f=null;for(let pi=from;pi<q.paras.length;pi++){const t=dx.text(q.paras[pi]),m=t.match(new RegExp('^(\\s*)'+L+'\\s*\\)'));if(m){let e=m[0].length;while(e<t.length&&t[e]===' ')e++;f={pi,s:m[1].length,e,L};from=pi+1;break}}if(!f)return null;seq.push(f)}return mkSlots(q,seq)}
  return null}
function mkSlots(q,seq){// tính khoảng nội dung, tách run
  seq.forEach((x,i)=>{const nx=seq[i+1];const t=dx.text(q.paras[x.pi]);let ce=nx&&nx.pi===x.pi?nx.s:t.length;while(ce>x.e&&/\s/.test(t[ce-1]))ce--;x.ce=ce});
  // tách từ phải sang trái để offset không lệch
  [...seq].sort((a,b)=>a.pi-b.pi||b.s-a.s).forEach(x=>{const p=q.paras[x.pi];dx.cutAt(p,x.ce);dx.cutAt(p,x.e);dx.cutAt(p,x.s)});
  return seq.map(x=>{const p=q.paras[x.pi],md=dx.model(p);return{p,label:md.filter(m=>m.s>=x.s&&m.e<=x.e&&m.e>m.s).map(m=>m.n),content:md.filter(m=>m.s>=x.e&&m.s<x.ce).map(m=>m.n)}})}
function docxPerm(slots,perm){const anchors=slots.map(s=>{const last=s.content.length?s.content[s.content.length-1]:s.label[s.label.length-1];return{p:s.p,a:last?last.nextSibling:null}});
  const cs=slots.map(s=>s.content);cs.flat().forEach(n=>n.remove());slots.forEach((s,i)=>cs[perm[i]].forEach(n=>anchors[i].p.insertBefore(n,anchors[i].a)))}
function docxKeys(st){const K={tn:[],ds:[],tln:[]};const keyTxt=st.keyEls.map(e=>e.localName==='p'?dx.text(e):'').join(' ');
  // bảng đáp án cuối file: cặp "1A", "1.A", "1-A" hoặc bảng hàng số / hàng chữ
  const tab={};[...keyTxt.matchAll(/\b(\d{1,2})\s*[.\-:]?\s*([A-D])\b/g)].forEach(m=>tab[+m[1]]=m[2]);
  st.keyEls.filter(e=>e.localName==='tbl').forEach(tb=>{const rows=dx.kids(tb,'tr').map(tr=>dx.kids(tr,'tc').map(tc=>[...tc.getElementsByTagNameNS(WNS,'p')].map(dx.text).join(' ').trim()));for(let i=0;i+1<rows.length;i++){rows[i].forEach((c,j)=>{const n=+c,l=(rows[i+1][j]||'').trim();if(n&&/^[A-D]$/.test(l))tab[n]=l})}});
  let tnI=0;st.secs.forEach(s=>s.qs.forEach(q=>{const sl=docxOpts(q);q.slots=sl;
    if(q.type==='tn'){let a=null;if(sl){const f=sl.map(x=>x.label.some(dx.flagged)||x.content.some(dx.flagged));if(f.filter(Boolean).length===1)a=f.indexOf(true)}tnI++;if(a==null&&tab[tnI])a='ABCD'.indexOf(tab[tnI]);K.tn.push(a)}
    else if(q.type==='ds'){let a=null;if(sl){const f=sl.map(x=>x.label.some(dx.flagged)||x.content.some(dx.flagged));if(f.some(Boolean)&&!f.every(Boolean))a=f.map(b=>b?'Đ':'S')}K.ds.push(a)}
    else if(q.type==='tln'){let a=null;q.paras.forEach(p=>{const m=dx.text(p).match(/^\s*(Đáp án|ĐA|ĐS|KQ|Kết quả)\s*[:.]\s*(.+)$/i);if(m){a=m[2].trim();q.ansP=p}});K.tln.push(a)}}));
  return K}
function docxPrepare(xml){const doc=new DOMParser().parseFromString(xml,'application/xml');const st=docxStructure(doc);const key=docxKeys(st);return{st,key}}
function docxVersion(xml,code,key,opt){
  const doc=new DOMParser().parseFromString(xml,'application/xml');const st=docxStructure(doc);docxKeys(st);const r=rng(code*7919+13);
  const out={tn:[],ds:[],tln:[]};const cnt={tn:0,ds:0,tln:0};let num=0;const restart=st.secs.filter(s=>s.qs.length).slice(1).some(s=>(dx.text(s.qs[0].paras[0]).match(/Câu\s*(\d+)/i)||[])[1]==='1');
  st.secs.forEach(s=>{s.qs.forEach(q=>{q.ki=cnt[q.type]??0;if(q.type in cnt)cnt[q.type]++});
    let order=s.qs.map((_,i)=>i);if(opt.q&&s.type!=='tl')order=shuffle(order,r);
    // sắp xếp lại khối câu
    if(s.qs.length){const last=s.qs[s.qs.length-1].els,anchor=last[last.length-1].nextSibling,par=last[0].parentNode;s.qs.forEach(q=>q.els.forEach(e=>e.remove()));order.forEach(i=>s.qs[i].els.forEach(e=>par.insertBefore(e,anchor)))}
    order.forEach(i=>{const q=s.qs[i];num++;
      // đánh lại số câu
      const p0=q.paras[0],t0=dx.text(p0),mm=t0.match(/Câu\s*(\d+)/i);if(mm){const ds=mm.index+mm[0].length-mm[1].length;dx.setText(p0,ds,ds+mm[1].length,String(restart?order.indexOf(i)+1:num))}
      let perm=[0,1,2,3];
      if(q.slots&&q.slots.length===4){q.slots.forEach(x=>{x.label.forEach(dx.unflag);x.content.forEach(dx.unflag);dx.model(x.p).forEach(m=>{if(m.n.localName==='r'&&!m.t.trim())dx.unflag(m.n)})});if((q.type==='tn'&&opt.o)||(q.type==='ds'&&opt.d)){perm=shuffle([0,1,2,3],r);docxPerm(q.slots,perm)}}
      if(q.type==='tn'){const a=key.tn[q.ki];out.tn.push(a==null?null:perm.indexOf(a))}
      else if(q.type==='ds'){const a=key.ds[q.ki];out.ds.push(a?perm.map(p=>a[p]):null)}
      else if(q.type==='tln'){out.tln.push(key.tln[q.ki]??null);if(q.ansP&&opt.rm)q.ansP.remove()}})});
  st.keyEls.forEach(e=>e.remove());
  // mã đề
  let hit=false;[...doc.getElementsByTagNameNS(WNS,'p')].forEach(p=>{const t=dx.text(p),m=t.match(/Mã đề[^0-9\n]{0,8}(\d{2,4})/i);if(m&&!hit){const s=m.index+m[0].length-m[1].length;dx.setText(p,s,s+m[1].length,String(code));hit=true}});
  if(!hit){const p=doc.createElementNS(WNS,'w:p');const pp=doc.createElementNS(WNS,'w:pPr'),jc=doc.createElementNS(WNS,'w:jc');jc.setAttributeNS(WNS,'w:val','right');pp.appendChild(jc);p.appendChild(pp);const rr=doc.createElementNS(WNS,'w:r'),rp=doc.createElementNS(WNS,'w:rPr');rp.appendChild(doc.createElementNS(WNS,'w:b'));rr.appendChild(rp);const t=doc.createElementNS(WNS,'w:t');t.textContent='Mã đề: '+code;rr.appendChild(t);p.appendChild(rr);st.body.insertBefore(p,st.body.firstChild)}
  return{xml:new XMLSerializer().serializeToString(doc),key:out}}
/* ---- giao diện ---- */
function keyStr(k){return{tn:k.tn.map(a=>a==null?'_':'ABCD'[a]).join(''),ds:k.ds.map(a=>a?a.join(''):'____').join(' '),tln:k.tln.map(a=>a??'?').join('; ')}}
function vShuffle(){
  const O=Object.assign({n:4,start:101,q:true,o:true,d:false,k:false,rm:true},LS.get('mixcfg',{}));
  V.innerHTML=`<section class="band"><div class="wrap"><div class="ph"><div><h1>Trộn đề từ file</h1><p>Tải lên đề gốc dạng LaTeX (.tex) hoặc Word (.docx) đã có đáp án. Hệ thống trộn thứ tự câu trong từng phần, trộn phương án, đổi mã đề, rồi xuất từng mã đề kèm bảng đáp án tương ứng.</p></div></div>
   <div class="gr"><aside class="box"><h3 style="margin-top:0">1. Tải đề gốc</h3><label class="upz" id="mxz"><input type="file" id="mxf" accept=".tex,.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/x-tex,text/plain" hidden><b>Chọn file .tex hoặc .docx</b><span>hoặc kéo thả vào đây</span></label><div id="mxinfo" class="cnt" style="margin-top:8px"></div>
     <h3>2. Tùy chọn</h3><div class="row2"><div class="fld"><label class="lbl" for="mxn">Số mã đề</label><input class="inp" id="mxn" type="number" min="1" max="24" value="${O.n}"></div><div class="fld"><label class="lbl" for="mxs">Mã đề đầu tiên</label><input class="inp" id="mxs" type="number" min="1" max="9999" value="${O.start}"></div></div>
     <label class="sw"><input type="checkbox" id="mxq" ${O.q?'checked':''}> Trộn thứ tự câu trong từng phần</label><label class="sw"><input type="checkbox" id="mxo" ${O.o?'checked':''}> Trộn phương án A, B, C, D</label><label class="sw"><input type="checkbox" id="mxd" ${O.d?'checked':''}> Trộn thứ tự ý a, b, c, d (đúng sai)</label><label class="sw"><input type="checkbox" id="mxk" ${O.k?'checked':''}> Kèm bảng đáp án ở cuối mỗi đề (LaTeX)</label><label class="sw"><input type="checkbox" id="mxrm" ${O.rm?'checked':''}> Xóa dòng “Đáp án: …” của câu trả lời ngắn (Word)</label>
     <p class="cnt">Phần tự luận giữ nguyên thứ tự. Đề Word: đáp án trắc nghiệm đọc từ phương án được gạch chân, tô màu hoặc đánh dấu; câu đúng sai đọc từ ý được gạch chân/tô màu (là Đúng); trả lời ngắn đọc từ dòng “Đáp án: …”; hoặc từ bảng đáp án cuối file.</p></aside>
    <div><div id="mxkey"></div><div id="mxout"></div></div></div></div></section>`;
  const sv=()=>{Object.assign(O,{n:Math.max(1,Math.min(24,+$('#mxn').value||1)),start:Math.max(1,+$('#mxs').value||101),q:$('#mxq').checked,o:$('#mxo').checked,d:$('#mxd').checked,k:$('#mxk').checked,rm:$('#mxrm').checked});LS.set('mixcfg',O)};
  ['mxn','mxs','mxq','mxo','mxd','mxk','mxrm'].forEach(i=>$('#'+i).onchange=sv);
  const load=async f=>{if(!f)return;try{
      if(/\.docx$/i.test(f.name)){await loadLib('https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js');const buf=await f.arrayBuffer();const zip=await JSZip.loadAsync(buf);const xml=await zip.file('word/document.xml').async('string');const P=docxPrepare(xml);
        const info={tn:0,ds:0,tln:0,tl:0};P.st.secs.forEach(s=>s.qs.forEach(q=>info[q.type]++));MX={kind:'docx',name:f.name,buf,xml,info,key:P.key,bad:P.st.secs.flatMap(s=>s.qs).filter(q=>(q.type==='tn'||q.type==='ds')&&!q.slots).length}}
      else{const src=await f.text();const P=texPrepare(src);const info={tn:0,ds:0,tln:0,tl:0};P.groups.forEach(g=>g.units.forEach(u=>info[u.type]++));MX={kind:'tex',name:f.name,src,info,key:P.key,bad:P.groups.flatMap(g=>g.units).filter(u=>(u.type==='tn'||u.type==='ds')&&!texOpts(u.text,u.type)).length}}
      keyBox()}catch(e){console.error(e);toast('Không đọc được file này');$('#mxinfo').textContent='Lỗi: '+(e.message||e)}};
  $('#mxf').onchange=e=>{load(e.target.files[0]);e.target.value=''};
  const z=$('#mxz');z.ondragover=e=>{e.preventDefault();z.classList.add('on')};z.ondragleave=()=>z.classList.remove('on');z.ondrop=e=>{e.preventDefault();z.classList.remove('on');load(e.dataTransfer.files[0])};
  const keyBox=()=>{if(!MX){$('#mxkey').innerHTML='<div class="empty">Chưa có đề gốc. Tải lên file .tex hoặc .docx ở khung bên trái.</div>';return}
    const I=MX.info,K=MX.key,miss=K.tn.filter(a=>a==null).length+K.ds.filter(a=>!a).length+K.tln.filter(a=>a==null||a==='').length,s=keyStr(K);
    $('#mxinfo').innerHTML=`<b>${esc(MX.name)}</b><br>${I.tn} trắc nghiệm · ${I.ds} đúng sai · ${I.tln} trả lời ngắn · ${I.tl} tự luận${MX.bad?`<br><span style="color:var(--pen)">${MX.bad} câu không tìm thấy đủ 4 phương án/ý nên sẽ giữ nguyên thứ tự phương án.</span>`:''}`;
    $('#mxkey').innerHTML=`<div class="box" style="margin-bottom:12px"><h3 style="margin-top:0">3. Đáp án đề gốc ${miss?`<span class="tag" style="background:#fde8eb;color:#c0182f">thiếu ${miss} câu</span>`:'<span class="tag">đã đọc đủ</span>'}</h3><p class="cnt" style="margin:0 0 8px">Kiểm tra và sửa nếu cần (dấu _ hoặc ? là chưa có đáp án).</p>
      <div class="fld"><label class="lbl" for="mk1">Trắc nghiệm (${I.tn} câu, theo thứ tự)</label><input class="inp mono" id="mk1" value="${esc(s.tn)}"></div>
      <div class="fld"><label class="lbl" for="mk2">Đúng sai (${I.ds} câu, mỗi câu 4 kí tự Đ/S)</label><input class="inp mono" id="mk2" value="${esc(s.ds)}"></div>
      <div class="fld"><label class="lbl" for="mk3">Trả lời ngắn (${I.tln} câu, cách nhau bởi dấu ;)</label><input class="inp mono" id="mk3" value="${esc(s.tln)}"></div>
      <button class="btn red" id="mxgo" style="margin-top:6px">Trộn đề</button></div>`;
    $('#mk1').onchange=e=>{const v=e.target.value.toUpperCase().replace(/[^ABCD_?]/g,'');MX.key.tn=MX.key.tn.map((_,i)=>'ABCD'.indexOf(v[i])>=0?'ABCD'.indexOf(v[i]):null)};
    $('#mk2').onchange=e=>{const g=e.target.value.toUpperCase().replace(/D/g,'Đ').split(/[\s,;|]+/).filter(Boolean);MX.key.ds=MX.key.ds.map((_,i)=>g[i]&&/^[ĐS]{4}$/.test(g[i])?[...g[i]]:null)};
    $('#mk3').onchange=e=>{const g=e.target.value.split(';').map(x=>x.trim());MX.key.tln=MX.key.tln.map((_,i)=>g[i]&&g[i]!=='?'?g[i]:null)};
    $('#mxgo').onclick=run};
  const run=async()=>{sv();const out=[];try{
      if(MX.kind==='tex'){const P=texPrepare(MX.src);for(let v=0;v<O.n;v++){const code=O.start+v;const r=texVersion(MX.src,P.groups,MX.key,code,O);out.push({code,key:r.key,name:MX.name.replace(/\.tex$/i,'')+`_ma${code}.tex`,blob:new Blob([r.text],{type:'text/x-tex'})})}}
      else{for(let v=0;v<O.n;v++){const code=O.start+v;const r=docxVersion(MX.xml,code,MX.key,O);const zip=await JSZip.loadAsync(MX.buf);zip.file('word/document.xml',r.xml);out.push({code,key:r.key,name:MX.name.replace(/\.docx$/i,'')+`_ma${code}.docx`,blob:await zip.generateAsync({type:'blob',mimeType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'})})}}}
    catch(e){console.error(e);toast('Trộn đề bị lỗi: '+(e.message||e));return}
    MX.out=out;show()};
  const csv=()=>{let s='\ufeffMã đề,Phần,Câu,Đáp án\n';MX.out.forEach(o=>{o.key.tn.forEach((a,i)=>s+=`${o.code},Trắc nghiệm,${i+1},${a==null?'':'ABCD'[a]}\n`);o.key.ds.forEach((a,i)=>s+=`${o.code},Đúng sai,${i+1},${a?a.join(''):''}\n`);o.key.tln.forEach((a,i)=>s+=`${o.code},Trả lời ngắn,${i+1},"${a??''}"\n`)});return s};
  const show=()=>{const o=MX.out;$('#mxout').innerHTML=`<div class="box"><h3 style="margin-top:0">4. Kết quả: ${o.length} mã đề</h3><div class="acts" style="margin-bottom:10px"><button class="btn pr" id="mxall">Tải tất cả (.zip)</button><button class="btn" id="mxcsv">Tải bảng đáp án (.csv)</button><button class="btn" id="mxg">Chuyển đáp án sang Chấm thi</button></div>
      <div class="scroll"><table class="rtab"><tr><th>Mã đề</th><th>Trắc nghiệm</th><th>Đúng sai</th><th>Trả lời ngắn</th><th></th></tr>${o.map((x,i)=>{const s=keyStr(x.key);return `<tr><td><b>${x.code}</b></td><td class="mono">${esc(s.tn)}</td><td class="mono">${esc(s.ds)}</td><td class="mono">${esc(s.tln)}</td><td><button class="btn sm" data-mxd="${i}">Tải file</button></td></tr>`}).join('')}</table></div></div>`;
    $$('[data-mxd]').forEach(b=>b.onclick=()=>{const x=o[+b.dataset.mxd];saveBlob(x.name,x.blob)});
    $('#mxcsv').onclick=()=>saveBlob('dap_an_cac_ma_de.csv',new Blob([csv()],{type:'text/csv'}));
    $('#mxall').onclick=async()=>{await loadLib('https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js');const z=new JSZip();o.forEach(x=>z.file(x.name,x.blob));z.file('dap_an_cac_ma_de.csv',csv());if(MX.kind==='tex')z.file('dap_an_cac_ma_de.tex',o.map(x=>keyTex(x.key,x.code)).join('\n'));saveBlob(MX.name.replace(/\.(tex|docx)$/i,'')+'_tron_de.zip',await z.generateAsync({type:'blob'}))};
    $('#mxg').onclick=()=>{o.forEach(x=>{const k={id:'k'+Date.now()+x.code,name:'Mã '+x.code,code:String(x.code),ntn:x.key.tn.length,nds:x.key.ds.length,ntln:x.key.tln.length,tn:x.key.tn.slice(),ds:x.key.ds.map(a=>a?a.slice():[null,null,null,null]),tln:x.key.tln.map(a=>a??'')};G.keys=G.keys.filter(y=>y.name!==k.name);G.keys.push(k)});G.cur=G.keys[G.keys.length-o.length].id;G.tab='scan';saveG();location.hash='cham-thi';toast(`Đã chuyển ${o.length} mã đề sang Chấm thi`)}};
  keyBox();if(MX&&MX.out)show()}
window.TiepMix={get MX(){return MX},texPrepare,texOpts,texUnits};

/* ---------- PDF EXPORT ---------- */
const LIBS={};
function loadLib(src){if(!LIBS[src])LIBS[src]=new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>{delete LIBS[src];no(new Error('lib'))};document.head.appendChild(s)});return LIBS[src]}
const PDFICON='<svg class="pdfi" viewBox="0 0 40 48" aria-hidden="true"><path d="M4 2h22l10 10v32a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z" fill="#fff" stroke="#c0182f" stroke-width="2.4"/><path d="M26 2v10h10" fill="#fde8eb" stroke="#c0182f" stroke-width="2.4" stroke-linejoin="round"/><rect x="0" y="24" width="30" height="14" rx="3" fill="#c0182f"/><text x="15" y="34.5" text-anchor="middle" font-family="Be Vietnam Pro,Arial,sans-serif" font-weight="800" font-size="10" fill="#fff">PDF</text></svg>';
let lastPDF=null;
function gradeGuess(){const c={};C.ids.forEach(id=>{const g=Q[id]?.grade;if(g)c[g]=(c[g]||0)+1});const g=Object.entries(c).sort((a,b)=>b[1]-a[1])[0];return g?g[0]:''}
function pdfBox(){const T=LS.get('teacher',{});return `<div class="box pdfbox"><h3 style="display:flex;align-items:center;gap:10px">${PDFICON}Xuất file PDF</h3>
  <div class="fld"><label class="lbl" for="ph1">Đầu trang bên trái (tên bài học)</label><input class="inp" id="ph1" value="${esc(C.pdfL||C.title)}"></div>
  <div class="fld"><label class="lbl" for="ph2">Đầu trang bên phải</label><input class="inp" id="ph2" value="${esc(C.pdfR||('Toán '+gradeGuess()).trim())}"></div>
  <div class="row2"><div class="fld"><label class="lbl" for="pgv">Họ tên giáo viên</label><input class="inp" id="pgv" value="${esc(T.name??'Nguyễn Đức Tiệp')}" placeholder="Nguyễn Văn A"></div><div class="fld"><label class="lbl" for="psd">Số điện thoại</label><input class="inp" id="psd" value="${esc(T.phone??'0928 968 909')}" inputmode="tel" placeholder="09xx xxx xxx"></div></div>
  <label class="sw"><input type="checkbox" id="pkey" ${C.pdfKey!==false?'checked':''}> Kèm bảng đáp án ở trang cuối</label>
  <button class="btn red" id="pmk" style="width:100%;margin-top:8px">Tạo file PDF</button><div id="pres"></div></div>`}
function bindPdfBox(){const sv=()=>{C.pdfL=$('#ph1').value;C.pdfR=$('#ph2').value;C.pdfKey=$('#pkey').checked;saveC();LS.set('teacher',{name:$('#pgv').value.trim(),phone:$('#psd').value.trim()})};
  ['ph1','ph2','pgv','psd','pkey'].forEach(i=>$('#'+i).onchange=sv);
  $('#pmk').onclick=async()=>{sv();try{await makePDF()}catch(e){hideProg();toast('Chưa tạo được PDF. Kiểm tra kết nối mạng rồi thử lại.')}};
  if(lastPDF)showPdfResult()}
function prog(msg,pct){let w=$('#pdfprog');if(!w){w=document.createElement('div');w.id='pdfprog';w.className='modal';w.style.background='var(--bg)';w.innerHTML=`<div class="box" style="text-align:center">${PDFICON.replace('class="pdfi"','class="pdfi big"')}<h3 id="ppm" style="margin-top:12px"></h3><div class="bar" style="max-width:none"><i id="ppb"></i></div></div>`;document.body.appendChild(w)}$('#ppm').textContent=msg;$('#ppb').style.width=pct+'%'}
function hideProg(){$('#pdfprog')?.remove()}
function pdfQ(i){const q=prep(i.q),opts=i.opts||q.opts,st=i.stem||q.stem;let b='';
  if(q.type==='tn')b=`<ol class="po c${q.cols||4}">${opts.map((t,k)=>`<li><b>${'ABCD'[k]}.</b><span>${t}</span></li>`).join('')}</ol>`;
  else if(q.type==='ds')b=`<table class="dst"><colgroup><col style="width:44px"><col><col style="width:50px"><col style="width:50px"></colgroup><tr><th>STT</th><th>Phát biểu</th><th>Đúng</th><th>Sai</th></tr>${q.opts.map((t,k)=>`<tr><td>${'abcd'[k]})</td><td>${t}</td><td></td><td></td></tr>`).join('')}</table>`;
  else if(q.type==='tln')b=`<div class="kq"><b>KQ:</b><span><i></i><i></i><i></i><i></i></span></div>`;
  return `<article class="q"><span class="pn">Câu ${i.num}.</span><div class="qs">${st}</div>${b}</article>`}
const PDFHEAD={tn:['PHẦN I. Câu trắc nghiệm nhiều phương án lựa chọn.',' Mỗi câu hỏi thí sinh chỉ chọn một phương án.'],ds:['PHẦN II. Câu trắc nghiệm đúng sai.',' Trong mỗi ý a), b), c), d) ở mỗi câu, thí sinh chọn đúng hoặc sai.'],tln:['PHẦN III. Câu trắc nghiệm trả lời ngắn.',''],tl:['PHẦN IV. Tự luận.','']};
/* canvas icons in the preamble's style (book, cap, user, phone) */
function icoBook(g,x,y,s){g.save();g.translate(x,y);g.scale(s/24,s/24);g.lineWidth=2;g.lineJoin='round';g.beginPath();g.moveTo(12,6);g.bezierCurveTo(9,4,5,4,2,5);g.lineTo(2,19);g.bezierCurveTo(5,18,9,18,12,20);g.bezierCurveTo(15,18,19,18,22,19);g.lineTo(22,5);g.bezierCurveTo(19,4,15,4,12,6);g.closePath();g.fill();g.strokeStyle='#fff';g.beginPath();g.moveTo(12,7);g.lineTo(12,19);g.stroke();g.restore()}
function icoCap(g,x,y,s){g.save();g.translate(x,y);g.scale(s/24,s/24);g.beginPath();g.moveTo(12,3);g.lineTo(23,8.5);g.lineTo(12,14);g.lineTo(1,8.5);g.closePath();g.fill();g.beginPath();g.moveTo(5.5,11);g.lineTo(5.5,16);g.bezierCurveTo(8,19,16,19,18.5,16);g.lineTo(18.5,11);g.lineTo(12,14.4);g.closePath();g.fill();g.fillRect(21,8.5,1.4,7.5);g.beginPath();g.arc(21.7,17,1.5,0,7);g.fill();g.restore()}
function icoUser(g,x,y,s){g.save();g.translate(x,y);g.scale(s/24,s/24);g.beginPath();g.arc(12,7,4.6,0,7);g.fill();g.beginPath();g.moveTo(3,23);g.bezierCurveTo(3,15.5,7,13.5,12,13.5);g.bezierCurveTo(17,13.5,21,15.5,21,23);g.closePath();g.fill();g.fillStyle='#fff';g.beginPath();g.moveTo(11,14);g.lineTo(13,14);g.lineTo(13.6,20);g.lineTo(12,22);g.lineTo(10.4,20);g.closePath();g.fill();g.restore()}
function icoPhone(g,x,y,s){g.save();g.translate(x,y);g.scale(s/24,s/24);g.beginPath();g.moveTo(6.6,2);g.lineTo(9.6,8.4);g.lineTo(7.6,10.2);g.bezierCurveTo(9,13.2,10.8,15,13.8,16.4);g.lineTo(15.6,14.4);g.lineTo(22,17.4);g.lineTo(21,21);g.bezierCurveTo(11,22,2,13,3,3);g.closePath();g.fill();g.restore()}
function rrect(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}
async function makePDF(){
  const T=LS.get('teacher',{});const n=C.versions,v=n>1?C.ver+1:0;const its=version(C.ids,v,C.shuffle);
  prog('Đang tải công cụ tạo PDF…',5);
  await Promise.all([loadLib('https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js'),loadLib('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js')]);
  prog('Đang dàn trang đề…',15);
  const W=688,PX=170/688,H=Math.floor(253/PX);
  const box=document.createElement('div');box.className='pdfdoc';box.style.cssText=`position:absolute;left:0;top:0;z-index:-1;width:${W}px;`;const sy=scrollY;scrollTo(0,0);
  box.innerHTML=`<div class="pt">${C.school?`<div class="sc">${esc(C.school)}</div>`:''}<h2>${esc(C.title)}</h2><i>Môn ${esc(C.subject||'Toán')}${C.time?' — Thời gian làm bài: '+esc(C.time):''}</i>${n>1?`<br><span class="md">Mã đề ${100+v}</span>`:''}<p class="hs">Họ và tên: ................................................................. Lớp: ............. Số báo danh: .............</p></div>`+
    ORDER.filter(t=>its.some(i=>i.q.type===t)).map(t=>`<div class="sec">${PDFHEAD[t][0]}<small>${PDFHEAD[t][1]}</small></div>`+its.filter(i=>i.q.type===t).map(pdfQ).join('')).join('')+
    ($('#pkey').checked?`<div class="pg-break"></div><div class="keyblk"><div class="sec">Bảng đáp án</div>${keyTable(its)}</div>`:'')+`<div class="endmark">— HẾT —</div>`;
  document.body.appendChild(box);
  try{
    if(window.MathJax?.typesetPromise)await MathJax.typesetPromise([box]);
    await Promise.all([...box.querySelectorAll('img')].map(im=>im.decode?im.decode().catch(()=>{}):0));
    try{await document.fonts.ready;await Promise.all(['400 24px "LM Roman"','700 24px "LM Roman"','italic 400 24px "LM Roman"','400 24px "LM Sans"','700 24px "LM Sans"'].map(f=>document.fonts.load(f)))}catch(e){}
    const top0=box.getBoundingClientRect().top;const total=box.scrollHeight;
    const cand=[];$$('.q',box).forEach(q=>{const p=q.previousElementSibling;const el=p&&p.classList.contains('sec')?p:q;cand.push(el.getBoundingClientRect().top-top0)});
    const forced=$$('.pg-break',box).map(x=>x.getBoundingClientRect().top-top0);
    const breaks=[0];let s0=0;
    while(s0<total-4){let lim=s0+H;const f=forced.find(y=>y>s0+20&&y<lim);if(f){breaks.push(f);s0=f;continue}if(lim>=total){breaks.push(total);break}
      const ok=cand.filter(y=>y>s0+H*0.35&&y<=lim);const cut=ok.length?Math.max(...ok):lim;breaks.push(cut);s0=cut}
    prog('Đang chụp các trang…',35);
    const svgs=$$('svg',box).map(x=>x.getBoundingClientRect());
    const cv=await html2canvas(box,{scale:2,backgroundColor:'#ffffff',logging:false,windowWidth:1200,onclone:doc=>{const b2=doc.querySelector('.pdfdoc');if(!b2)return;b2.style.zIndex='0';[...b2.querySelectorAll('svg')].forEach((x,i)=>{const r=svgs[i];if(r&&r.width){x.setAttribute('width',r.width+'px');x.setAttribute('height',r.height+'px')}})}});
    prog('Đang ghép file PDF…',75);
    const S=2,PW=Math.round(210/PX*S),PH=Math.round(297/PX*S),mm=x=>x/PX*S;
    const {jsPDF}=window.jspdf;const pdf=new jsPDF({orientation:'p',unit:'mm',format:'a4',compress:true});const pages=[];
    const np=breaks.length-1;
    for(let k=0;k<np;k++){const a=breaks[k],b=breaks[k+1];const c=document.createElement('canvas');c.width=PW;c.height=PH;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,PW,PH);
      g.drawImage(cv,0,a*S,cv.width,(b-a)*S,mm(20),mm(23),mm(170),(b-a)*S);
      const fit=(t,w)=>{t=String(t||'');if(g.measureText(t).width<=w)return t;while(t.length>1&&g.measureText(t+'…').width>w)t=t.slice(0,-1);return t+'…'};
      const VI='#800080',SANS='"LM Sans", sans-serif';g.textBaseline='alphabetic';
      /* header: book + lesson (light) | cap + Toán N, violet rule */
      const R=$('#ph2').value.trim()||'Toán',Ly=mm(16.4);g.fillStyle=VI;g.font=`400 ${mm(4.5)}px ${SANS}`;
      const rw=g.measureText(R).width;g.textAlign='right';g.fillText(R,mm(190),Ly);g.textAlign='left';icoCap(g,mm(190)-rw-mm(6.3),Ly-mm(4.2),mm(5));
      icoBook(g,mm(20),Ly-mm(4),mm(5));g.fillText(fit($('#ph1').value.trim(),mm(170)-rw-mm(22)),mm(26.6),Ly);
      g.fillRect(mm(20),mm(18.6),mm(170),mm(.3));
      /* footer: rule, page badge, teacher box */
      g.fillStyle='rgba(195,35,45,.25)';g.fillRect(mm(20),mm(281.2),mm(170),mm(.15));
      const fy=mm(288);g.fillStyle=VI;rrect(g,mm(20),fy-mm(3),mm(8.6),mm(5.8),mm(1.1));g.fill();
      g.fillStyle='#fff';g.font=`700 ${mm(3.1)}px ${SANS}`;g.textAlign='center';g.fillText(String(k+1),mm(24.3),fy+mm(1.1));g.textAlign='left';
      const nm=T.name||'Nguyễn Đức Tiệp',ph=T.phone||'0928 968 909';
      const fR=`400 ${mm(3.15)}px ${SANS}`,fB=`700 ${mm(3.15)}px ${SANS}`;const ic=mm(3.6),gp=mm(1.4),sep=mm(4.2);
      g.font=fR;const wG=g.measureText('GV: ').width;g.font=fB;const wN=g.measureText(nm).width,wP=g.measureText(ph).width;g.font=fR;const wS=g.measureText('|').width;
      const inner=ic+gp+wG+wN+sep*2+wS+ic+gp+wP,bw=inner+mm(5.6),bx=mm(190)-bw,bh=mm(6.4),by=fy-mm(3.3);
      g.fillStyle='#fdf2f2';rrect(g,bx,by,bw,bh,mm(1.4));g.fill();g.strokeStyle='rgba(195,35,45,.4)';g.lineWidth=mm(.18);g.stroke();
      let x=bx+mm(2.8),ty=fy+mm(1.05);g.fillStyle=VI;icoUser(g,x,fy-mm(2.1),ic);x+=ic+gp;g.font=fR;g.fillText('GV: ',x,ty);x+=wG;g.font=fB;g.fillText(nm,x,ty);x+=wN+sep;
      g.fillStyle='rgba(128,0,128,.3)';g.font=fR;g.fillText('|',x,ty);x+=wS+sep;g.fillStyle=VI;icoPhone(g,x,fy-mm(2.05),ic);x+=ic+gp;g.font=fB;g.fillText(ph,x,ty);
      const url=c.toDataURL('image/jpeg',0.9);pages.push(url);if(k)pdf.addPage();pdf.addImage(url,'JPEG',0,0,210,297,undefined,'FAST');prog(`Đang ghép trang ${k+1}/${np}…`,75+Math.round(22*(k+1)/np))}
    const blob=pdf.output('blob');lastPDF={blob,pages,name:slug(C.title)+(n>1?'_ma'+(100+v):'')+'.pdf'};
  } finally{box.remove();scrollTo(0,sy)}
  hideProg();showPdfResult();toast('Đã tạo xong file PDF');}
function showPdfResult(){const r=$('#pres');if(!r||!lastPDF)return;const kb=lastPDF.blob.size/1024;
  r.innerHTML=`<div class="pdfres">${PDFICON}<div><b>${esc(lastPDF.name)}</b><span>${lastPDF.pages.length} trang · ${kb>1024?(kb/1024).toFixed(1)+' MB':Math.round(kb)+' KB'}</span></div></div><div class="row2" style="margin-top:8px"><button class="btn pr" id="pdl">Tải về máy</button><button class="btn" id="pvw">Xem trực tiếp</button></div>`;
  $('#pdl').onclick=downloadPDF;$('#pvw').onclick=viewPDF}
async function downloadPDF(){if(!lastPDF)return;if(dl){try{await dl.save({filename:lastPDF.name,data:lastPDF.blob});toast('Đã gửi file '+lastPDF.name)}catch(e){toast(e&&e.code==='declined'?'Bạn đã hủy tải file':'Chưa tải được file, thử lại sau')}return}
  const u=URL.createObjectURL(lastPDF.blob);const a=document.createElement('a');a.href=u;a.download=lastPDF.name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000)}
function viewPDF(){if(!lastPDF)return;let k=0,z=1;const m=document.createElement('div');m.className='pv-modal';
  m.innerHTML=`<div class="pv-bar">${PDFICON}<b>${esc(lastPDF.name)}</b><span style="flex:1"></span><button class="ib" id="vzo" aria-label="Thu nhỏ">−</button><button class="ib" id="vzi" aria-label="Phóng to">+</button><span id="vpg" class="cnt" style="color:#fff;min-width:84px;text-align:center"></span><button class="ib" id="vpv" aria-label="Trang trước">‹</button><button class="ib" id="vnx" aria-label="Trang sau">›</button><button class="btn sm red" id="vdl">Tải về</button>${!dl?'<button class="btn sm" id="vtab">Mở tab mới</button>':''}<button class="ib" id="vcl" aria-label="Đóng">×</button></div><div class="pv-pages" id="vpp">${lastPDF.pages.map((u,i)=>`<img src="${u}" alt="Trang ${i+1}" data-i="${i}">`).join('')}</div>`;
  document.body.appendChild(m);const pp=$('#vpp',m);
  const upd=()=>{$('#vpg',m).textContent=`Trang ${k+1}/${lastPDF.pages.length}`;pp.style.setProperty('--z',z)};upd();
  const go=i=>{k=Math.max(0,Math.min(lastPDF.pages.length-1,i));pp.children[k].scrollIntoView({behavior:'smooth',block:'start'});upd()};
  pp.onscroll=()=>{const imgs=[...pp.children];const t=pp.scrollTop+pp.clientHeight*0.3;let i=0;imgs.forEach((im,j)=>{if(im.offsetTop<=t)i=j});if(i!==k){k=i;upd()}};
  $('#vpv',m).onclick=()=>go(k-1);$('#vnx',m).onclick=()=>go(k+1);$('#vzi',m).onclick=()=>{z=Math.min(2,z+.15);upd()};$('#vzo',m).onclick=()=>{z=Math.max(.5,z-.15);upd()};
  $('#vdl',m).onclick=downloadPDF;if($('#vtab',m))$('#vtab',m).onclick=()=>window.open(URL.createObjectURL(lastPDF.blob),'_blank');
  const close=()=>{m.classList.add('out');setTimeout(()=>m.remove(),220);removeEventListener('keydown',kd)};$('#vcl',m).onclick=close;
  const kd=e=>{if(e.key==='Escape')close();if(e.key==='ArrowRight')go(k+1);if(e.key==='ArrowLeft')go(k-1)};addEventListener('keydown',kd)}

/* ---------- boot ---------- */
async function boot(){
  try{const res=await fetch('data.json');const total=+res.headers.get('Content-Length')||0;const rd=res.body.getReader();let got=0,chunks=[];
    for(;;){const {done,value}=await rd.read();if(done)break;chunks.push(value);got+=value.length;$('#bootbar').style.width=(total?got/total*100:Math.min(95,got/13000))+'%';$('#bootmsg').textContent=(got/1024).toFixed(0)+' KB đã tải'}
    const txt=new TextDecoder().decode(await new Blob(chunks).arrayBuffer());D=JSON.parse(txt)}catch(e){V.innerHTML='<div class="wrap band"><div class="empty">Không tải được dữ liệu kho đề. Hãy tải lại trang.</div></div>';return}
  D.questions.forEach(q=>Q[q.id]=q);customQ.forEach(q=>Q[q.id]=q);
  updAcct();updUnsaved();
  nav();
  hookCaps();
}
async function hookCaps(){
  try{dl=await window.claude?.use?.('downloads')}catch(e){dl=null}
  await fbDetect();
  if(FBM){try{await fbInit()}catch(e){console.error(e);db=null;FBERR='Không tải được Firebase: '+(e&&e.message||e);toast('Chưa kết nối được máy chủ tài khoản')}}else{
  try{user=await window.claude?.use?.('user');if(user){canEdit=!!(await user.canEdit().catch(()=>false));uid=await user.id().catch(()=>null)}}catch(e){}
  try{db=await window.claude?.use?.('db')}catch(e){db=null}}
  if(db){const tm=setTimeout(()=>{},10000);
    try{db.collection('questions').onSnapshot(s=>{clearTimeout(tm);const rem=s.docs.map(d=>({...d.data(),id:d.id}));const local=LS.get('customQ',[]);customQ=local.concat(rem.filter(r=>!local.some(l=>l.id===r.id)));customQ.forEach(q=>Q[q.id]=q);if(['cau-hoi','trang-chu','ma-tran'].includes(cur()))render()},()=>clearTimeout(tm))}catch(e){}
    try{db.collection('exams').onSnapshot(s=>{const rem=s.docs.map(d=>({...d.data(),id:d.id}));const local=LS.get('customE',[]);customE=local.concat(rem.filter(r=>!local.some(l=>l.id===r.id)));if(['de-thi','thi-on-tap'].includes(cur().split('/')[0]))render()},()=>{})}catch(e){}}
  if(db&&uid){try{const g=await db.collection('data/users/'+uid).doc('grader').get();if(g.exists){const d=g.data();if((d.at||0)>(LS.get('grader',{}).at||0)||!G.keys.length){G.keys=JSON.parse(JSON.stringify(d.keys||[]));G.results=JSON.parse(JSON.stringify(d.results||[]));if(d.cfg)Object.assign(GC,d.cfg);if(cur()==='cham-thi')render()}}}catch(e){}}
  if(cur()==='nhap-lieu'||cur().startsWith('de-')||cur()==='soan-de')render();
  hookAcct();
}
boot();
}

}
