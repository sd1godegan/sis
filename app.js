/* ==========================================================================
   SD Negeri 1 Godegan — Public Website Application Script
   Version : v139 (Fase 4 — Extracted inline JS from Blogger XML)
   Repo      : https://github.com/sd1godegan/web
   Live URL  : https://sd1godegan.github.io/web/app.js?v=139
   Site      : https://sd1godegan.sch.id
   Updated   : 2026-12-25
   --------------------------------------------------------------------------
   Loaded with defer right before </body> so HTML parses without blocking.
   Uses early parallel fetch window.__gdHomeEarlyFetch initiated in <head>.
   Data cache keys (gd_home_v1, gd_banners_v1) stay decoupled from version.
   ========================================================================== */


/* --- Module 1 (from XML L714) --- */
/* v120: Beranda cepat — stale-while-revalidate 24 jam + snapshot home.json GitHub Pages + preload foto slide 1 + fallback JSONP */
(function(){
  if(!document.querySelector||location.pathname.indexOf('/p/')===0)return;
  var API='https://script.google.com/macros/s/AKfycbykLU92VwPj4hzSHx1M9pyarGMqMraD5vmTljvRWy1Q70PsQ6iF0rF_MHkh4ghOjfw/exec';
  var SNAPSHOT='https://sd1godegan.github.io/web/home.json';
  var KEY='gd_home_v1',TTL=300000,STALE_MAX=86400000,listeners=[],latest=null,done=false,failed=false,preloadedSlide='';
  function preloadSlide(d){
    try{
      var s=d&&d.slider&&d.slider[0];
      var u=s&&(s.gambar_url||s.thumbnail_url||s.url||'');
      if(!u||u===preloadedSlide)return;
      preloadedSlide=u;
      var l=document.createElement('link');
      l.rel='preload';l.as='image';l.href=u;
      try{l.fetchPriority='high';}catch(e){}
      document.head.appendChild(l);
    }catch(e){}
  }
  var needRevalidate=true;
  try{
    var raw=localStorage.getItem(KEY);
    if(raw){
      var obj=JSON.parse(raw);
      var age=obj&&obj.t?Date.now()-obj.t:Infinity;
      if(obj&&obj.d&&obj.d.ok&&obj.d.stats&&age<STALE_MAX){
        latest=obj.d;
        preloadSlide(latest);
        if(age<TTL)needRevalidate=false;
      }
    }
  }catch(e){}
  function emit(d,fromCache){
    listeners.forEach(function(fn){try{fn(d,fromCache);}catch(e){}});
  }
  function onFail(){
    failed=true;
    listeners.forEach(function(fn){try{fn(null,false,true);}catch(e){}});
  }
  function accept(d,save){
    if(!d||!d.ok||!d.stats){if(!latest)onFail();return;}
    latest=d;preloadSlide(d);
    if(save!==false){done=true;try{localStorage.setItem(KEY,JSON.stringify({t:Date.now(),d:d}));}catch(e){}}
    emit(d,save===false);
  }
  function jsonp(){
    var cb='gdHomeCb_'+Date.now(),s=document.createElement('script'),settled=false;
    var tm=setTimeout(function(){if(settled)return;settled=true;s.remove();if(!latest)onFail();},9000);
    window[cb]=function(d){if(settled)return;settled=true;clearTimeout(tm);s.remove();try{delete window[cb];}catch(e){}accept(d,true);};
    s.onerror=function(){if(settled)return;settled=true;clearTimeout(tm);s.remove();if(!latest)onFail();};
    s.src=API+'?action=publicHome&callback='+cb;document.head.appendChild(s);
  }
  window.__gdHomeListen=function(fn){
    listeners.push(fn);
    if(latest){try{fn(latest,!done);}catch(e){}}
    else if(failed){try{fn(null,false,true);}catch(e){}}
  };
  if(!needRevalidate&&!window.__gdHomeEarlyFetch)return;
  if(window.fetch){
    if(!latest){
      fetch(SNAPSHOT,{method:'GET',mode:'cors',credentials:'omit',cache:'default'})
        .then(function(r){if(!r.ok)throw 0;return r.json();})
        .then(function(d){if(!done&&d&&d.ok&&d.stats)accept(d,false);})
        .catch(function(){});
    }
    var p=window.__gdHomeEarlyFetch||fetch(API+'?action=publicHome',{method:'GET',mode:'cors',credentials:'omit',cache:'default'});
    window.__gdHomeEarlyFetch=null;
    p.then(function(r){if(!r.ok)throw new Error('HTTP '+r.status);return r.json();})
      .then(function(d){if(d&&d.ok&&d.stats)accept(d,true);else if(!latest)jsonp();})
      .catch(function(){if(!latest)jsonp();});
  }else jsonp();
})();

/* --- Module 2 (from XML L758) --- */
/* v60: sekolah dalam angka — fetch(credentials:'omit') + fallback JSONP */
(function(){
  'use strict';
  var API='https://script.google.com/macros/s/AKfycbykLU92VwPj4hzSHx1M9pyarGMqMraD5vmTljvRWy1Q70PsQ6iF0rF_MHkh4ghOjfw/exec';
  var ITEMS=[
    {key:['murid','jumlah_siswa'],label:'Murid',href:'/p/murid.html',icon:"<circle cx='9' cy='8' r='3.2'/><path d='M3 19.5c0-3.4 2.7-5.5 6-5.5s6 2.1 6 5.5'/><circle cx='17' cy='9' r='2.4'/><path d='M16.5 14.3c2.4.4 4.5 2 4.5 5.2'/>"},
    {key:['guru_staf','staf'],label:'Guru & Tendik',href:'/p/guru-dan-staf.html',icon:"<path d='M2 9.5L12 4.5l10 5-10 5z'/><path d='M6 11.7V16c0 1.8 2.7 3.2 6 3.2s6-1.4 6-3.2v-4.3'/><path d='M22 9.5V15'/>"},
    {key:['rombel','jumlah_rombel'],label:'Kelas',href:'/p/fasilitas-sekolah.html',icon:"<path d='M3 10.5L12 4l9 6.5'/><path d='M5 10v10h14V10'/><path d='M9.5 20v-5.5h5V20'/><path d='M8.5 12h2M13.5 12h2'/>"},
    {key:['ekstrakurikuler'],label:'Ekskul',href:'/p/ekstrakurikuler.html',icon:"<polygon points='12 3.2 14.7 8.7 20.8 9.6 16.4 13.8 17.4 19.9 12 17 6.6 19.9 7.6 13.8 3.2 9.6 9.3 8.7 12 3.2'/>"},
    {key:['prestasi'],label:'Prestasi',href:'/p/prestasi.html',icon:"<path d='M8 4h8v5.5a4 4 0 01-8 0z'/><path d='M8 6H4.5c0 2.8 1.5 4.5 3.5 4.5M16 6h3.5c0 2.8-1.5 4.5-3.5 4.5'/><path d='M12 13.5v4.5M8.5 20.5h7l-.8-2.5H9.3z'/>"}
  ];
  function pick(obj,keys){
    for(var i=0;i<keys.length;i++){if(obj&&obj[keys[i]]!=null&&obj[keys[i]]!=='')return Number(obj[keys[i]]);}
    return 0;
  }
  function jsonp(url,cbName,onOk,onErr){
    var s=document.createElement('script'),done=false;
    function cleanup(){clearTimeout(t);if(s.parentNode)s.parentNode.removeChild(s);try{delete window[cbName];}catch(e){window[cbName]=undefined;}}
    var t=setTimeout(function(){if(!done){done=true;cleanup();onErr();}},12000);
    window[cbName]=function(d){if(done)return;done=true;cleanup();onOk(d);};
    s.onerror=function(){if(done)return;done=true;cleanup();onErr();};
    s.src=url+(url.indexOf('?')>=0?'&':'?')+'callback='+cbName;
    document.head.appendChild(s);
  }
  function getData(query,cbName,onOk,onErr){
    var url=API+'?'+query;
    if(window.fetch){
      fetch(url,{method:'GET',mode:'cors',credentials:'omit',cache:'default'})
        .then(function(r){if(!r.ok)throw new Error('HTTP '+r.status);return r.json();})
        .then(onOk)
        .catch(function(){jsonp(url,cbName,onOk,onErr);});
    }else{
      jsonp(url,cbName,onOk,onErr);
    }
  }
  function card(box,it,idx){
    var a=document.createElement('a');a.href=it.href;a.style.order=idx+1;
    a.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+it.icon+'</svg>';
    var w=document.createElement('div');w.className='gd-stat-txt';
    var b=document.createElement('strong');b.textContent='0';
    var t=document.createElement('span');t.textContent=it.label;
    w.appendChild(b);w.appendChild(t);a.appendChild(w);box.appendChild(a);return a;
  }
  function countUp(b,val){
    var t0=null;
    function step(t){if(t0===null)t0=t;var p=Math.min(1,(t-t0)/1400);b.textContent=Math.round(val*(1-Math.pow(1-p,3)));if(1>p)requestAnimationFrame(step);}
    requestAnimationFrame(step);
  }
  function run(){
    var slider=document.querySelector('.godegan-slider');
    if(!slider)return;
    var box=document.createElement('section'),cards=[],done=false,seen=false,values=null;
    box.className='gd-stats';
    box.setAttribute('aria-label','Sekolah dalam angka');
    slider.parentNode.insertBefore(box,slider.nextSibling);
    ITEMS.forEach(function(it,idx){if(it.key[0]!=='prestasi')cards[idx]=card(box,it,idx);});
    function play(){
      if(done||!seen||!values)return;done=true;
      ITEMS.forEach(function(it,idx){
        var val=Number(pick(values,it.key));
        if(val>0){if(!cards[idx])cards[idx]=card(box,it,idx);countUp(cards[idx].querySelector('strong'),val);}
        else if(cards[idx])cards[idx].remove();
      });
    }
    function fail(){if(values)return;cards.forEach(function(a){if(a)a.querySelector('strong').textContent='\u2013';});}
    if(window.IntersectionObserver){
      var io=new IntersectionObserver(function(e){if(e[0].isIntersecting){seen=true;io.disconnect();play();}},{threshold:0.3});
      io.observe(box);
    }else seen=true;
    var timer=setTimeout(fail,15000);
    if(window.__gdHomeListen){
      var usedHome=false,fbDone=false;
      window.__gdHomeListen(function(d,fromCache,isErr){
        if(d&&d.stats){usedHome=true;clearTimeout(timer);values=d.stats;play();return;}
        if(isErr&&!usedHome&&!fbDone){fbDone=true;getData('action=publicStats','godeganStatsCb',function(r){if(!r||!r.ok||!r.stats){fail();return;}clearTimeout(timer);values=r.stats;play();},fail);}
      });
    }else{
      getData('action=publicStats','godeganStatsCb',function(d){if(!d||!d.ok||!d.stats){fail();return;}clearTimeout(timer);values=d.stats;play();},fail);
    }
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',run);else run();
})();

/* --- Module 3 (from XML L842) --- */
/* v75: Sambutan KS pakai fetch() + fallback JSONP + retry 1x + paralel foto staf + cache localStorage */
(function(){
var API='https://script.google.com/macros/s/AKfycbykLU92VwPj4hzSHx1M9pyarGMqMraD5vmTljvRWy1Q70PsQ6iF0rF_MHkh4ghOjfw/exec',n=0;
var CACHE_KEY='gd_sambutan_v75',CACHE_TTL=600000;
function readCache(){
  try{
    var raw=localStorage.getItem(CACHE_KEY);if(!raw)return null;
    var obj=JSON.parse(raw);if(!obj||!obj.t||Date.now()-obj.t>CACHE_TTL)return null;
    return obj.d||null;
  }catch(e){return null;}
}
function writeCache(d){
  try{localStorage.setItem(CACHE_KEY,JSON.stringify({t:Date.now(),d:d}));}catch(e){}
}
function jsonp(q,cb,onErr){
  var name='gSam'+(n++),s=document.createElement('script'),done=false;
  var tmr=setTimeout(function(){if(done)return;done=true;s.remove();try{delete window[name];}catch(e){}if(onErr)onErr();},9000);
  window[name]=function(d){if(done)return;done=true;clearTimeout(tmr);s.remove();try{delete window[name];}catch(e){}if(d&&d.ok)cb(d);else if(onErr)onErr();};
  s.onerror=function(){if(done)return;done=true;clearTimeout(tmr);s.remove();try{delete window[name];}catch(e){}if(onErr)onErr();};
  s.src=API+'?'+q+'&callback='+name;document.head.appendChild(s);
}
function get(q,cb,retried){
  var fail=function(){if(!retried)setTimeout(function(){get(q,cb,true);},700);};
  if(window.fetch){
    fetch(API+'?'+q,{method:'GET',mode:'cors',credentials:'omit',cache:'default'})
      .then(function(r){if(!r.ok)throw new Error('HTTP '+r.status);return r.json();})
      .then(function(d){if(d&&d.ok)cb(d);else jsonp(q,cb,fail);})
      .catch(function(){jsonp(q,cb,fail);});
  }else{
    jsonp(q,cb,fail);
  }
}
function el(p,t,c,v){var e=document.createElement(t);if(c)e.className=c;if(v)e.textContent=v;p.appendChild(e);return e;}
function openModal(data){
  var prevOv=document.querySelector('.gd-sam-ov');if(prevOv)prevOv.remove();
  var ov=el(document.body,'div','gd-sam-ov');ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-label','Sambutan Kepala Sekolah');
  var dlg=el(ov,'div','gd-sam-dlg');
  var closeBtn=el(dlg,'button','gd-sam-close','×');closeBtn.type='button';closeBtn.setAttribute('aria-label','Tutup sambutan');
  var hd=el(dlg,'div','gd-sam-dlg-hd');
  if(data.foto){var im=el(hd,'img');im.src=data.foto;im.alt=data.nama||'Kepala Sekolah';im.referrerPolicy='no-referrer';im.onerror=function(){im.remove();};}
  var hTxt=el(hd,'div');
  el(hTxt,'span','gd-sambutan-eyebrow','Sambutan Kepala Sekolah');
  el(hTxt,'h3','','Selamat Datang di SD Negeri 1 Godegan');
  el(dlg,'div','gd-sam-dlg-body',data.teks);
  if(data.nama){
    var ttd=el(dlg,'div','gd-sambutan-ttd');
    el(ttd,'strong','',data.nama);
    el(ttd,'small','','Kepala Sekolah SD Negeri 1 Godegan');
  }
  var prevOverflow=document.body.style.overflow;
  document.body.style.overflow='hidden';
  function close(){
    document.body.style.overflow=prevOverflow;
    document.removeEventListener('keydown',onKey);
    ov.remove();
  }
  function onKey(e){if(e.key==='Escape')close();}
  closeBtn.addEventListener('click',close);
  ov.addEventListener('click',function(e){if(e.target===ov)close();});
  document.addEventListener('keydown',onKey);
  closeBtn.focus();
}
function run(){
  var slider=document.querySelector('.godegan-slider');if(!slider)return;
  var activeFoto='',activeWrap=null;
  function setFoto(url,nama){
    activeFoto=url||'';
    if(!activeWrap||!activeFoto)return;
    var foto=activeWrap.querySelector('.gd-sambutan-foto');
    if(!foto)return;
    var oldImg=foto.querySelector('img');
    if(oldImg && oldImg.getAttribute('src')===activeFoto)return;
    foto.textContent='';
    var i=el(foto,'img');i.alt=nama||'Kepala Sekolah';i.referrerPolicy='no-referrer';
    i.onerror=function(){activeFoto='';foto.textContent='';};
    i.src=activeFoto;
  }
  function render(prof,fotoUrl){
    var teks=String((prof&&prof.sambutan_kepsek)||'').trim();
    if(!teks){
      if(activeWrap){activeWrap.remove();activeWrap=null;}
      document.body.classList.remove('gd-has-sambutan-visi');
      return;
    }
    var namaKepsek=String((prof&&prof.kepala_sekolah)||'').trim();
    if(activeWrap){activeWrap.remove();activeWrap=null;}
    var wrap=document.createElement('div');wrap.className='gd-sambutan-visi';
    var srcVisi=document.querySelector('.home-vision-card h3');
    var visiText=String((prof&&prof.visi_sekolah)||(srcVisi?srcVisi.textContent:'')||'').trim();
    if(visiText){
      var vCard=el(wrap,'aside','gd-visi-side');vCard.setAttribute('aria-label','Visi Sekolah');
      el(vCard,'span','gd-visi-mark','Visi Sekolah');
      el(vCard,'h3','',visiText);
      var a=el(vCard,'a','','Baca visi & misi →');a.href='/p/profil-sekolah.html';
      document.body.classList.add('gd-has-sambutan-visi');
    }else{
      wrap.style.gridTemplateColumns='1fr';
    }
    var box=el(wrap,'section','gd-sambutan');box.setAttribute('aria-label','Sambutan Kepala Sekolah');
    var head=el(box,'div','gd-sambutan-head');
    el(head,'div','gd-sambutan-foto');
    var meta=el(head,'div','gd-sambutan-meta');
    el(meta,'span','gd-sambutan-eyebrow','Sambutan Kepala Sekolah');
    if(namaKepsek){
      el(meta,'strong','',namaKepsek);
      el(meta,'small','','Kepala Sekolah');
    }
    var isi=el(box,'div','gd-sambutan-isi');
    var previewTeks=teks.replace(/\n{2,}/g,'\n');
    var pEl=el(isi,'p','gd-sambutan-teks',previewTeks);
    var moreBtn=el(isi,'button','gd-sambutan-more','Baca selengkapnya →');moreBtn.type='button';
    moreBtn.addEventListener('click',function(){openModal({teks:teks,nama:namaKepsek,foto:activeFoto||fotoUrl});});
    var ref=document.querySelector('.gd-stats')||slider;
    ref.parentNode.insertBefore(wrap,ref.nextSibling);
    activeWrap=wrap;
    if(teks.length<=220 && pEl.scrollHeight<=pEl.clientHeight+2){
      moreBtn.style.display='none';
    }
    if(activeFoto||fotoUrl)setFoto(activeFoto||fotoUrl,namaKepsek);
  }
  var cached=readCache();
  if(cached&&cached.prof){render(cached.prof,cached.foto||'');}
  var latestProf=cached?cached.prof:null,latestFoto=cached?(cached.foto||''):'';
  function fallbackIndividual(){
    get('action=publicSchoolProfile',function(d){
      latestProf=(d&&d.profile)||{};
      render(latestProf,latestFoto);
      writeCache({prof:latestProf,foto:latestFoto});
    });
    get('action=publicList&type=staf&limit=100',function(r){
      (r.items||[]).some(function(x){
        if(!/^kepala sekolah/i.test(x.jabatan)||!x.gambar_url)return false;
        latestFoto=x.gambar_url;
        setFoto(latestFoto,x.nama);
        if(latestProf)writeCache({prof:latestProf,foto:latestFoto});
        return true;
      });
    });
  }
  if(window.__gdHomeListen){
    var samGot=false,samFb=false;
    window.__gdHomeListen(function(d,fromCache,isErr){
      if(d&&d.profile){
        samGot=true;
        latestProf=d.profile;
        latestFoto=d.kepsek_foto||latestFoto;
        render(latestProf,latestFoto);
        writeCache({prof:latestProf,foto:latestFoto});
        return;
      }
      if(isErr&&!samGot&&!samFb){samFb=true;fallbackIndividual();}
    });
  }else{
    fallbackIndividual();
  }
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',run);else run();
})();

/* --- Module 4 (from XML L1002) --- */
(function(){
  function bind(){
    var h=document.getElementById('gdHeader');if(!h)return;
    var stripBloggerSticky=function(){
      if(h.classList.contains('sticky')) h.classList.remove('sticky');
      if(document.body.classList.contains('collapsed-header')) document.body.classList.remove('collapsed-header');
    };
    var syncPad=function(){
      stripBloggerSticky();
      var hh=Math.ceil(h.getBoundingClientRect().height||0);
      if(hh>0){
        document.body.style.setProperty('padding-top',hh+'px','important');
        document.documentElement.style.scrollPaddingTop=(hh+12)+'px';
      }
    };
    var onScroll=function(){
      stripBloggerSticky();
      h.classList.toggle('gd-scrolled',(window.pageYOffset||document.documentElement.scrollTop||0)>8);
    };
    if(window.MutationObserver){
      try{
        new MutationObserver(stripBloggerSticky).observe(h,{attributes:true,attributeFilter:['class']});
        new MutationObserver(stripBloggerSticky).observe(document.body,{attributes:true,attributeFilter:['class']});
      }catch(e){}
    }
    window.addEventListener('scroll',onScroll,{passive:true});
    window.addEventListener('resize',syncPad,{passive:true});
    if(window.ResizeObserver){try{new ResizeObserver(syncPad).observe(h);}catch(e){}}
    if(document.fonts&&document.fonts.ready){document.fonts.ready.then(syncPad);}
    syncPad();
    setTimeout(syncPad,150);
    setTimeout(syncPad,600);
    onScroll();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bind);else bind();
})();

/* --- Module 5 (from XML L2261) --- */
(function(){
  'use strict';
  var API='https://script.google.com/macros/s/AKfycbykLU92VwPj4hzSHx1M9pyarGMqMraD5vmTljvRWy1Q70PsQ6iF0rF_MHkh4ghOjfw/exec';
  var seq=0;
  function esc(v){return String(v==null?'':v);}
  function text(v){return esc(v).replace(/[\u0000-\u001f\u007f]/g,' ').trim();}
  function safeUrl(v){
    var u=text(v);
    if(!u)return '';
    if(u.indexOf('//')===0)u='https:'+u;
    return /^https:\/\/[a-z0-9.-]+(?::\d+)?(?:\/|$)/i.test(u)?u:'';
  }
  function dateParts(value){
    var d=value?new Date(value):null;
    if(!d||isNaN(d.getTime()))return {day:'—',month:'',label:''};
    var m=['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
    return {day:String(d.getDate()),month:m[d.getMonth()],label:d.toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric'})};
  }
  function node(tag,cls,content){
    var n=document.createElement(tag);if(cls)n.className=cls;if(content!=null)n.textContent=content;return n;
  }
  function card(item,type){
    var a=node('a','live-card');
    var hrefs={berita:'/p/berita.html?slug='+encodeURIComponent(text(item.slug||item.id)),galeri:'/p/galeri-sekolah.html',prestasi:'/p/prestasi.html',agenda:'/p/agenda.html'};
    a.href=hrefs[type]||'/p/agenda.html';
    var img=safeUrl(item.gambar_url);
    if(img){var im=node('img','live-card-image');im.src=img;im.alt=text(item.judul||'Dokumentasi sekolah');im.loading='lazy';im.referrerPolicy='no-referrer';a.appendChild(im);}
    else {var ph=node('div','live-card-noimage',type==='berita'?'BERITA SEKOLAH':type==='galeri'?'GALERI KEGIATAN':'PRESTASI MURID');a.appendChild(ph);}
    var body=node('div','live-card-body'),meta='',title=text(item.judul||'Informasi sekolah'),desc='';
    if(type==='berita'){meta=dateParts(item.tanggal_terbit).label+(item.kategori?' · '+text(item.kategori):'');desc=text(item.ringkasan||'');}
    if(type==='galeri'){var _cnt=Number(item._foto_count||1);meta=dateParts(item.tanggal_kegiatan).label+' · '+_cnt+' foto';title=text(item.album||item.judul||'Dokumentasi sekolah');var _rawD=text(item.deskripsi||'').trim();if(/^album\s*:/i.test(_rawD))_rawD='';desc=_rawD||('Kumpulan dokumentasi kegiatan sekolah ('+_cnt+' foto).');}
    if(type==='prestasi'){meta=[text(item.tingkat),text(item.kategori),text(item.tahun)].filter(Boolean).join(' · ');desc=text(item.keterangan||item.nama_penerima||'');}
    body.appendChild(node('div','live-card-meta',meta));
    body.appendChild(node('h3','live-card-title',title));
    body.appendChild(node('p','live-card-desc',desc.length>150?desc.slice(0,147)+'…':desc));
    body.appendChild(node('span','live-card-more','Selengkapnya →'));
    a.appendChild(body);return a;
  }
  function mergeHomeAgenda(list){
    if(!list||list.length<2)return list||[];
    var out=[];
    list.forEach(function(x){
      var s=new Date(x.tanggal_mulai),e=new Date(x.tanggal_selesai||x.tanggal_mulai);
      s.setHours(0,0,0,0);e.setHours(0,0,0,0);
      var key=text(x.judul||'').trim().toLowerCase()+'|'+text(x.kategori||x.jenis||'').trim().toLowerCase()+'|'+text(x.lokasi||'').trim().toLowerCase();
      var prev=out.length?out[out.length-1]:null;
      if(prev&&prev._hk===key&&!isNaN(s)&&prev._he){
        var diff=Math.round((s-prev._he)/86400000);
        if(diff>=-1&&diff<=1){
          if(s<prev._hs)prev._hs=s;
          if(e>prev._he)prev._he=e;
          prev.tanggal_mulai=prev._hs.getFullYear()+'-'+String(prev._hs.getMonth()+1).padStart(2,'0')+'-'+String(prev._hs.getDate()).padStart(2,'0');
          prev.tanggal_selesai=prev._he.getFullYear()+'-'+String(prev._he.getMonth()+1).padStart(2,'0')+'-'+String(prev._he.getDate()).padStart(2,'0');
          return;
        }
      }
      var c={};for(var k in x){if(Object.prototype.hasOwnProperty.call(x,k))c[k]=x[k];}
      c._hk=key;c._hs=s;c._he=e;out.push(c);
    });
    return out;
  }
  function agendaCard(item){
    var wrap=node('article','agenda-card'),d=dateParts(item.tanggal_mulai),date=node('div','agenda-date');
    var _isHol=/libur|peringatan|cuti|natal|tahun\s*baru|isra|mi'?raj|nyepi|waisak|idul\s*fitri|idul\s*adha|lebaran|imlek|paskah|wafat|kenaikan|maulid|hijriah|buruh|pancasila|kemerdekaan|17\s*agustus|hari\s*besar|nasional/i.test(text(item.kategori||item.jenis||'')+' '+text(item.judul||''));
    var _sD=new Date(item.tanggal_mulai),_eD=new Date(item.tanggal_selesai||item.tanggal_mulai);
    var _rng=!isNaN(_sD)&&!isNaN(_eD)&&_eD>_sD&&_sD.getMonth()===_eD.getMonth()&&_sD.getFullYear()===_eD.getFullYear();
    var _dayTxt=_rng?(_sD.getDate()+'\u2013'+_eD.getDate()):d.day;
    var _ds=node('strong',_rng?'is-range':'',_dayTxt);
    date.appendChild(_ds);date.appendChild(node('span','',d.month));
    if(_isHol){wrap.classList.add('is-hol');date.style.background='#fef2f2';date.style.color='#b91c1c';wrap.style.borderLeft='3px solid #dc2626';}
    wrap.appendChild(date);
    var copy=node('div','agenda-copy');var st=new Date(item.tanggal_mulai),td=new Date();st.setHours(0,0,0,0);td.setHours(0,0,0,0);
    var h=Math.round((st-td)/86400000),rel=h<0?'Sedang berlangsung':h===0?'Hari ini':h===1?'Besok':h+' hari lagi';
    copy.appendChild(node('div','live-card-meta',d.label+' · '+rel));
    copy.appendChild(node('h3','live-card-title',text(item.judul||'Agenda sekolah')));
    var details=[text(item.lokasi),text(item.deskripsi)].filter(Boolean).join(' · ');
    copy.appendChild(node('p','',details));wrap.appendChild(copy);return wrap;
  }
  function render(type,items){
    var target=document.getElementById('live-'+type);if(!target)return;
    target.textContent='';
    if(type==='galeri'){
      var _gMap={},_gList=[];
      (items||[]).forEach(function(g){
        var _key=text(g.album||'').trim().toLowerCase()||text(g.judul||'').trim().toLowerCase()||text(g.id||Math.random());
        if(!_gMap[_key]){
          var _copy={};
          for(var _k in g){if(Object.prototype.hasOwnProperty.call(g,_k))_copy[_k]=g[_k];}
          _copy._foto_count=1;
          _gMap[_key]=_copy;
          _gList.push(_copy);
        }else{
          _gMap[_key]._foto_count+=1;
          if(!_gMap[_key].gambar_url&&g.gambar_url)_gMap[_key].gambar_url=g.gambar_url;
        }
      });
      items=_gList.slice(0,3);
    }
    if(type==='agenda'){
      var now=new Date();now.setHours(0,0,0,0);
      items=(items||[]).filter(function(x){var e=new Date(x.tanggal_selesai||x.tanggal_mulai);e.setHours(0,0,0,0);return e>=now;})
        .sort(function(p,q){return new Date(p.tanggal_mulai)-new Date(q.tanggal_mulai);});
      items=mergeHomeAgenda(items).slice(0,3);
      if(!items.length){var sec=document.getElementById('section-agenda');sec.style.display='none';sec.parentNode.classList.add('gd-tanpa-agenda');return;}
    }
    if(type==='prestasi'){
      var pSec=document.getElementById('section-prestasi');
      if(!items||!items.length){if(pSec)pSec.style.display='none';return;}
      if(pSec)pSec.style.display='block';
    }
    if(!items||!items.length){
      var empty=node('div','live-empty');empty.appendChild(node('strong','', 'Belum ada '+({berita:'berita',agenda:'agenda',galeri:'dokumentasi galeri',prestasi:'prestasi'}[type])+' yang ditayangkan.'));
      empty.appendChild(node('span','', 'Informasi akan ditampilkan setelah dipublikasikan oleh sekolah.'));
      target.appendChild(empty);return;
    }
    items.forEach(function(item){target.appendChild(type==='agenda'?agendaCard(item):card(item,type));});
  }
  function jsonpLoad(type,onOk,onErr){
    var cb='godeganPublicCallback'+(++seq),script=document.createElement('script'),done=false;
    var timer=setTimeout(function(){if(done)return;done=true;cleanup();onErr('timeout');},12000);
    function cleanup(){clearTimeout(timer);if(script.parentNode)script.parentNode.removeChild(script);try{delete window[cb];}catch(e){window[cb]=undefined;}}
    window[cb]=function(data){if(done)return;done=true;cleanup();onOk(data);};
    script.onerror=function(){if(done)return;done=true;cleanup();onErr('network');};
    script.src=API+'?action=publicList&type='+encodeURIComponent(type)+'&limit='+({agenda:120,berita:4,galeri:30}[type]||3)+'&sort='+(type==='agenda'?'asc':'desc')+'&callback='+cb;
    document.head.appendChild(script);
  }
  function load(type,attempt){
    var target=document.getElementById('live-'+type);if(!target)return;
    var url=API+'?action=publicList&type='+encodeURIComponent(type)+'&limit='+({agenda:120,berita:4,galeri:30}[type]||3)+'&sort='+(type==='agenda'?'asc':'desc');
    var tryNo=attempt||0;
    function handleOk(data){
      if(!data||data.ok!==true){target.textContent='';target.appendChild(node('div','live-error','Data belum tersedia.'));return;}
      render(type,data.items||[]);
    }
    function handleErr(kind){
      if(tryNo<1){setTimeout(function(){load(type,tryNo+1);},1200);return;}
      target.textContent='';
      target.appendChild(node('div','live-error',kind==='timeout'?'Informasi belum dapat dimuat. Silakan coba beberapa saat lagi.':'Koneksi informasi sekolah sedang terganggu.'));
    }
    if(window.fetch){
      fetch(url,{method:'GET',mode:'cors',credentials:'omit',cache:'default'})
        .then(function(r){if(!r.ok)throw new Error('HTTP '+r.status);return r.json();})
        .then(handleOk)
        .catch(function(){jsonpLoad(type,handleOk,handleErr);});
    }else{
      jsonpLoad(type,handleOk,handleErr);
    }
  }
  function start(){
    if(window.__gdHomeListen){
      var liveGot=false,liveFb=false;
      window.__gdHomeListen(function(d,fromCache,isErr){
        if(d&&d.berita){
          liveGot=true;
          render('berita',d.berita||[]);
          render('agenda',d.agenda||[]);
          render('galeri',d.galeri||[]);
          render('prestasi',d.prestasi||[]);
          return;
        }
        if(isErr&&!liveGot&&!liveFb){liveFb=true;['berita','agenda','galeri','prestasi'].forEach(load);}
      });
    }else{
      ['berita','agenda','galeri','prestasi'].forEach(load);
    }
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();

/* --- Module 6 (from XML L2387) --- */
/* v60: slider beranda bersih (fetch credentials:omit + fallback JSONP) (hapus godeganAuto duplikat & CSS nyasar v19) */
(function(){
  'use strict';
  var API='https://script.google.com/macros/s/AKfycbykLU92VwPj4hzSHx1M9pyarGMqMraD5vmTljvRWy1Q70PsQ6iF0rF_MHkh4ghOjfw/exec';
  var _gdSliderTimer=null;
  function initGodeganSlider(forceReinit){
    var root=document.querySelector('[data-slider="godegan"]');
    if(!root)return;
    if(root.dataset.ready==='1' && !forceReinit)return;
    if(_gdSliderTimer){clearInterval(_gdSliderTimer);_gdSliderTimer=null;}
    root.dataset.ready='1';
    var slides=Array.prototype.slice.call(root.querySelectorAll('.godegan-slide'));
    if(!slides.length)return;
    var dots=Array.prototype.slice.call(root.querySelectorAll('[data-slide-to]'));
    var current=root.querySelector('[data-slide-current]');
    var prevBtn=root.querySelector('[data-slider-prev]');
    var nextBtn=root.querySelector('[data-slider-next]');
    var index=0,paused=false;
    function show(n){
      index=(n+slides.length)%slides.length;
      slides.forEach(function(el,i){
        var active=i===index;
        el.classList.toggle('is-active',active);
        el.setAttribute('aria-hidden',active?'false':'true');
      });
      dots.forEach(function(el,i){
        var active=i===index;
        el.classList.toggle('is-active',active);
        el.setAttribute('aria-selected',active?'true':'false');
        el.setAttribute('aria-current',active?'true':'false');
      });
      if(current)current.textContent=String(index+1).padStart(2,'0');
    }
    function stop(){if(_gdSliderTimer){clearInterval(_gdSliderTimer);_gdSliderTimer=null;}}
    function start(){
      stop();
      if(slides.length>1&&!paused&&!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)){
        _gdSliderTimer=setInterval(function(){show(index+1);},6000);
      }
    }
    if(prevBtn)prevBtn.addEventListener('click',function(){show(index-1);start();});
    if(nextBtn)nextBtn.addEventListener('click',function(){show(index+1);start();});
    dots.forEach(function(el){
      el.addEventListener('click',function(){show(Number(el.getAttribute('data-slide-to')));start();});
    });
    root.addEventListener('focusin',function(){paused=true;stop();});
    root.addEventListener('focusout',function(){paused=false;start();});
    document.addEventListener('visibilitychange',function(){if(document.hidden)stop();else start();});
    var touchX=0;
    root.addEventListener('touchstart',function(e){touchX=e.changedTouches[0].clientX;},{passive:true});
    root.addEventListener('touchend',function(e){
      var dx=e.changedTouches[0].clientX-touchX;
      if(Math.abs(dx)>45){show(index+(dx<0?1:-1));start();}
    },{passive:true});
    if('IntersectionObserver' in window){
      var observer=new IntersectionObserver(function(entries){
        if(entries[0].isIntersecting){if(!paused)start();}else stop();
      },{threshold:0.12});
      observer.observe(root);
    }
    show(0);start();
  }
  function loadGodeganSlides(){
    var box=document.querySelector('.godegan-slides');
    if(!box)return;
    var done=false,s=document.createElement('script'),cb='godeganSlides',lastSig='';
    function cleanup(){clearTimeout(timer);if(s.parentNode)s.parentNode.removeChild(s);try{delete window[cb];}catch(e){window[cb]=undefined;}}
    var timer=setTimeout(function(){if(!done)finish(null);},10000);
    function renderSlides(rawItems){
      var items=(rawItems||[]).filter(function(x){return x&&x.gambar_url;});
      var sig=items.map(function(x){return [x.gambar_url||'',x.judul||'',x.deskripsi||''].join('~');}).join('|');
      if(items.length && sig===lastSig)return;
      var dots=document.querySelector('.godegan-slider-dots');
      var replaced=false;
      if(items.length&&dots){
        replaced=true;
        lastSig=sig;
        var rootEl=document.querySelector('[data-slider="godegan"]');
        if(rootEl)rootEl.classList.add('gd-real-slides');
        box.textContent='';dots.textContent='';
        items.forEach(function(x,i){
          var a=document.createElement('article');
          a.className='godegan-slide'+(i===0?' is-active':'');
          a.setAttribute('aria-hidden',i===0?'false':'true');
          var u=String(x.gambar_url).replace(/sz=w[0-9]+/,'sz=w1080').replace(/[/]s[0-9]+[/]/,'/s1080/');
          var SLIDE1_CDN='https://sd1godegan.github.io/web/slide-1.webp?v=139';
          var srcUrl=(i===0)?SLIDE1_CDN:u;
          a.style.backgroundImage='none';
          var im=document.createElement('img');
          im.className='godegan-slide-img';
          im.referrerPolicy='no-referrer';
          im.alt=String(x.judul||'SD Negeri 1 Godegan');
          im.loading=i===0?'eager':'lazy';
          im.decoding=i===0?'sync':'async';
          if(i===0){im.setAttribute('fetchpriority','high');im.onerror=function(){if(im.src!==u){im.onerror=null;im.src=u;}};}
          im.onload=function(){if(i===0&&rootEl)rootEl.classList.add('gd-img-ready');};
          im.src=srcUrl;
          if(i===0&&im.complete&&rootEl)rootEl.classList.add('gd-img-ready');
          a.appendChild(im);
          var judulTxt=String(x.judul||'').trim();
          var deskTxt=String(x.deskripsi||'').trim();
          if(judulTxt||deskTxt){
            var scrim=document.createElement('div');
            scrim.className='godegan-slide-scrim';
            scrim.setAttribute('aria-hidden','true');
            a.appendChild(scrim);
            var cap=document.createElement('div');
            cap.className='godegan-slide-content';
            if(judulTxt){
              var h2=document.createElement('h2');
              h2.textContent=judulTxt;
              cap.appendChild(h2);
            }
            if(deskTxt){
              var p=document.createElement('p');
              p.textContent=deskTxt;
              cap.appendChild(p);
            }
            a.appendChild(cap);
          }
          box.appendChild(a);
          var b=document.createElement('button');b.type='button';
          if(i===0){b.className='is-active';b.setAttribute('aria-selected','true');b.setAttribute('aria-current','true');}
          b.setAttribute('data-slide-to',String(i));
          b.setAttribute('aria-label','Slide '+(i+1));
          b.setAttribute('role','tab');
          dots.appendChild(b);
        });
      }
      initGodeganSlider(replaced);
    }
    function finish(data){
      if(done)return;done=true;cleanup();
      renderSlides(data&&data.items?data.items:[]);
    }
    function fallbackIndividual(){
      function fallbackJsonp(){
        window[cb]=finish;
        s.onerror=function(){finish(null);};
        s.src=API+'?action=publicList&type=slider&sort=asc&limit=10&callback='+cb;
        document.head.appendChild(s);
      }
      if(window.fetch){
        fetch(API+'?action=publicList&type=slider&sort=asc&limit=10',{method:'GET',mode:'cors',credentials:'omit',cache:'default'})
          .then(function(r){if(!r.ok)throw new Error('HTTP '+r.status);return r.json();})
          .then(finish)
          .catch(fallbackJsonp);
      }else fallbackJsonp();
    }
    if(window.__gdHomeListen){
      var sGot=false,sFb=false;
      window.__gdHomeListen(function(d,fromCache,isErr){
        if(d&&Array.isArray(d.slider)){
          sGot=true;clearTimeout(timer);done=true;
          renderSlides(d.slider);
          return;
        }
        if(isErr&&!sGot&&!sFb){sFb=true;fallbackIndividual();}
      });
    }else fallbackIndividual();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',loadGodeganSlides);else loadGodeganSlides();
})();

/* --- Module 7 (v120: bulletproof hamburger toggle via delegation) --- */
(function(){
  function getEls(){
    return {
      hdr: document.getElementById('gdHeader'),
      btn: document.getElementById('gdNavToggle'),
      nav: document.getElementById('gdPrimaryNav')
    };
  }
  function setOpen(open){
    var e = getEls();
    if(!e.hdr || !e.btn) return;
    e.hdr.classList.toggle('gd-nav-open', open);
    e.btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    e.btn.setAttribute('aria-label', open ? 'Tutup menu navigasi' : 'Buka menu navigasi');
  }
  document.addEventListener('click', function(ev){
    var t = ev.target;
    if(!t || !t.closest) return;
    var toggle = t.closest('#gdNavToggle, .gd-nav-toggle');
    if(toggle){
      ev.preventDefault();
      ev.stopPropagation();
      var e = getEls();
      if(e.hdr) setOpen(!e.hdr.classList.contains('gd-nav-open'));
      return;
    }
    var navLink = t.closest('#gdPrimaryNav a');
    if(navLink){ setOpen(false); return; }
    var e2 = getEls();
    if(e2.hdr && e2.hdr.classList.contains('gd-nav-open') && !e2.hdr.contains(t)){
      setOpen(false);
    }
  });
  document.addEventListener('keydown', function(ev){
    if(ev.key === 'Escape'){
      var e = getEls();
      if(e.hdr && e.hdr.classList.contains('gd-nav-open')){
        setOpen(false);
        if(e.btn) e.btn.focus();
      }
    }
  });
  window.addEventListener('resize', function(){
    if(window.innerWidth >= 1024){
      var e = getEls();
      if(e.hdr && e.hdr.classList.contains('gd-nav-open')) setOpen(false);
    }
  });
})();

/* --- Module 8 (from XML L2588) --- */
/* v84: preloader gambar latar belakang (banner sub-halaman) agar pindah menu instan tanpa kedip */
(function(){
  if(location.pathname.indexOf('/p/')===0)return;
  var API='https://script.google.com/macros/s/AKfycbykLU92VwPj4hzSHx1M9pyarGMqMraD5vmTljvRWy1Q70PsQ6iF0rF_MHkh4ghOjfw/exec';
  var CK='gd_banners_v1',TTL=600000;
  function warmImages(photos){
    var cn=navigator.connection;
    if(!photos||window.innerWidth<900||(cn&&(cn.saveData||/2g|3g/.test(cn.effectiveType))))return;
    Object.keys(photos).forEach(function(k){
      var u=String(photos[k]||'').replace(/sz=w[0-9]+/,'sz=w1400').replace(/[/]s[0-9]+[/]/,'/s1400/');
      if(!/^https:/i.test(u))return;
      var im=new Image();im.referrerPolicy='no-referrer';im.decoding='async';im.src=u;
    });
  }
  function runWarm(){
    try{
      var c=JSON.parse(localStorage.getItem(CK)||'null');
      if(c&&c.d&&c.d.ok&&c.d.photos&&Date.now()-c.t<TTL){warmImages(c.d.photos);return;}
    }catch(e){}
    if(!window.fetch)return;
    fetch(API+'?action=publicBanners',{method:'GET',mode:'cors',credentials:'omit',cache:'default'})
      .then(function(r){if(!r.ok)throw new Error('HTTP '+r.status);return r.json();})
      .then(function(d){
        if(!d||!d.ok||!d.photos)return;
        try{localStorage.setItem(CK,JSON.stringify({t:Date.now(),d:d}));}catch(e){}
        warmImages(d.photos);
      }).catch(function(){});
  }
  function schedule(){
    if(window.requestIdleCallback)setTimeout(function(){requestIdleCallback(runWarm);},4000);
    else setTimeout(runWarm,5000);
  }
  if(document.readyState==='complete')schedule();
  else window.addEventListener('load',schedule,{once:true});
})();

/* --- Module 9 (from XML L2625) --- */
/* v83: kirim saran langsung dari footer ke Google Sheet (tab saran_masukan) */
(function(){
  var form=document.getElementById('gdFeedbackForm');
  if(!form)return;
  var API='https://script.google.com/macros/s/AKfycbykLU92VwPj4hzSHx1M9pyarGMqMraD5vmTljvRWy1Q70PsQ6iF0rF_MHkh4ghOjfw/exec';
  var namaEl=document.getElementById('gdFbNama');
  var pesanEl=document.getElementById('gdFbPesan');
  var btn=document.getElementById('gdFbBtn');
  var msg=document.getElementById('gdFbMsg');
  function setMsg(t,cls){msg.textContent=t||'';msg.className='gd-fb-msg'+(cls?' '+cls:'');}
  form.addEventListener('submit',function(ev){
    ev.preventDefault();
    var pesan=(pesanEl.value||'').trim();
    var nama=(namaEl.value||'').trim();
    var hp=(form.website&&form.website.value)||'';
    if(pesan.length<3){setMsg('Mohon tulis saran minimal 3 karakter.','is-err');pesanEl.focus();return;}
    btn.disabled=true;btn.textContent='Mengirim...';setMsg('','');
    var payload={action:'publicFeedback',nama:nama,pesan:pesan,halaman_asal:location.pathname,website:hp};
    fetch(API,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(payload)})
      .then(function(r){return r.json();})
      .then(function(d){
        if(d&&d.ok){
          setMsg(d.message||'Terima kasih! Saran Anda sudah tersimpan.','is-ok');
          form.reset();
        }else{
          setMsg((d&&d.message)||'Saran belum bisa dikirim. Silakan coba lagi.','is-err');
        }
      })
      .catch(function(){
        setMsg('Gagal terhubung. Silakan periksa koneksi atau coba lagi.','is-err');
      })
      .finally(function(){
        btn.disabled=false;btn.textContent='Kirim Saran';
      });
  });
})();

/* --- Module 10 (v120: Floating Social Media FAB Speed-Dial) --- */
(function(){
  function setFab(open){
    var wrap = document.getElementById('gdFab');
    var btn = document.getElementById('gdFabBtn');
    if(!wrap || !btn) return;
    wrap.classList.toggle('is-open', open);
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    btn.setAttribute('aria-label', open ? 'Tutup menu media sosial' : 'Buka menu media sosial');
  }
  document.addEventListener('click', function(ev){
    var t = ev.target;
    if(!t || !t.closest) return;
    var btn = t.closest('#gdFabBtn');
    if(btn){
      ev.preventDefault();
      ev.stopPropagation();
      var wrap = document.getElementById('gdFab');
      if(wrap) setFab(!wrap.classList.contains('is-open'));
      return;
    }
    var item = t.closest('.gd-fab-item');
    if(item){ setFab(false); return; }
    var wrap2 = document.getElementById('gdFab');
    if(wrap2 && wrap2.classList.contains('is-open') && !wrap2.contains(t)){
      setFab(false);
    }
  });
  document.addEventListener('keydown', function(ev){
    if(ev.key === 'Escape'){
      var wrap = document.getElementById('gdFab');
      var btn = document.getElementById('gdFabBtn');
      if(wrap && wrap.classList.contains('is-open')){
        setFab(false);
        if(btn) btn.focus();
      }
    }
  });
})();
