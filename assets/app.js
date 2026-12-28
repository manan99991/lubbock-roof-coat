(function(){
  var btn=document.querySelector('.menu-btn'),mob=document.getElementById('nav-mobile');
  if(btn&&mob){btn.addEventListener('click',function(){var o=mob.classList.toggle('open');btn.setAttribute('aria-expanded',o?'true':'false');});}

  // Quote forms -> FormSubmit (AJAX), with normal form POST fallback
  
  document.querySelectorAll('form.quote-form').forEach(function(form){
    var THANKS=form.getAttribute('data-thanks')||'./thanks/';
    form.addEventListener('submit',function(e){
      if(!window.fetch||!window.FormData){return;} // native fallback
      e.preventDefault();
      var status=form.querySelector('.form-status');
      var submit=form.querySelector('[type=submit]');
      var honey=form.querySelector('[name=_honey]');
      if(honey&&honey.value){window.location.href=THANKS;return;}
      var missing=null;
      form.querySelectorAll('[required]').forEach(function(f){if(!missing&&!String(f.value||'').trim())missing=f;});
      if(missing){if(status){status.className='form-status';status.textContent='Please fill in the required fields.';}missing.focus();return;}
      var data={};
      new FormData(form).forEach(function(v,k){data[k]=v;});
      data._next=new URL(THANKS,window.location.href).href;
      if(submit){submit.disabled=true;submit.dataset.label=submit.textContent;submit.textContent='Sending\u2026';}
      if(status){status.className='form-status';status.textContent='';}
      fetch(form.dataset.ajax,{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify(data)})
        .then(function(r){return r.json().catch(function(){return {};}).then(function(j){return {ok:r.ok,j:j};});})
        .then(function(res){
          var s=res.j&&res.j.success;
          if(res.ok&&(s===true||s==='true')){window.location.href=THANKS;return;}
          var msg=(res.j&&res.j.message)||'';
          if(/activat/i.test(msg)){
            if(status){status.textContent='Thanks \u2014 your request was received and is pending a one-time form confirmation. You can also use the email address shown on this page.';}
            if(submit){submit.disabled=false;submit.textContent=submit.dataset.label||'Request Quote';}
          } else { throw new Error(msg||'submit failed'); }
        })
        .catch(function(){
          // Fall back to a standard POST so the request still reaches the inbox
          form.submit();
        });
    });
  });

  // Project cost estimator (planning estimates only)
  var est=document.getElementById('estimator');
  if(est){
    var kind=est.getAttribute('data-kind');
    var el=function(id){return document.getElementById(id);};
    var money=function(n){return String.fromCharCode(36)+(Math.round(n/50)*50).toLocaleString('en-US');};
    var summary='';
    function calc(){
      var low=0,high=0,opt='',size='';
      if(kind==='roof'){
        var R={flat:['Commercial flat roof coating',2.0,4.5],silicone:['Silicone restoration',3.0,6.5],acrylic:['Acrylic elastomeric restoration',2.0,4.5],metal:['Metal roof coating',2.5,5.5],spf:['Spray polyurethane foam (SPF)',4.0,8.0]};
        var C={good:0.9,fair:1.0,poor:1.25};
        var a=parseFloat(el('est-area').value)||0, t=R[el('est-type').value], c=C[el('est-cond').value]||1;
        el('est-area-out').textContent=a.toLocaleString('en-US')+' sq ft';
        low=a*t[1]*c; high=a*t[2]*c; opt=t[0]; size=a.toLocaleString('en-US')+' sq ft roof';
        el('est-days-wrap').style.display='none';
        summary='Estimator inputs: '+size+', '+opt+', '+el('est-cond').options[el('est-cond').selectedIndex].text+'.';
      } else if(kind==='concrete'){
        var K={foam:['Polyurethane foam concrete lifting',1.0],warehouse:['Warehouse & industrial floor leveling',1.1],driveway:['Driveway & sidewalk lifting',0.95],void:['Void filling & slab stabilization',0.9]};
        var A={easy:0.95,moderate:1.0,tight:1.15};
        var ar=parseFloat(el('est-area').value)||0, dr=parseFloat(el('est-drop').value)||0, k=K[el('est-type').value], ac=A[el('est-access').value]||1;
        el('est-area-out').textContent=ar.toLocaleString('en-US')+' sq ft';
        el('est-drop-out').textContent=dr+' in';
        var vol=ar*dr;
        low=Math.max(500,vol*1.6*k[1]*ac); high=Math.max(900,vol*3.6*k[1]*ac);
        opt=k[0]; size=ar.toLocaleString('en-US')+' sq ft, ~'+dr+' in settlement';
        el('est-days-wrap').style.display='none';
        summary='Estimator inputs: '+size+', '+opt+'.';
      } else {
        var G={commercial:1.0,emergency:1.1,construction:0.95,event:1.0};
        var kw=parseFloat(el('est-kw').value)||25, days=Math.max(1,parseInt(el('est-days').value,10)||1), g=G[el('est-type').value]||1;
        el('est-kw-out').textContent=kw.toLocaleString('en-US')+' kW';
        var daily=(120+kw*1.6)*g;
        var weeks=days/7, factor=days<=1?1:(days<7?1+(days-1)*0.55:(days<28?weeks*2.6:weeks*2.2));
        low=daily*factor*0.85; high=daily*factor*1.3;
        if(el('est-dist').checked){low+=150;high+=900;}
        if(el('est-delivery').checked){low+=150;high+=700;}
        opt=el('est-type').options[el('est-type').selectedIndex].text; size='Typically '+kw.toLocaleString('en-US')+' kW class';
        el('est-days-wrap').style.display='';
        el('est-days-out').textContent=days+(days===1?' day':' days');
        summary='Estimator inputs: '+kw+' kW, '+days+' days, '+opt+'.';
      }
      el('est-crane').textContent=opt;
      el('est-capacity').textContent=size;
      el('est-range').textContent=money(low)+' \u2013 '+money(high);
      summary+=' Planning estimate: '+money(low)+' \u2013 '+money(high)+'.';
    }
    est.addEventListener('input',calc);est.addEventListener('change',calc);calc();
    var useBtn=el('est-use');
    if(useBtn){useBtn.addEventListener('click',function(){try{sessionStorage.setItem('lg_estimate',summary);}catch(e){}});}
  }
  var details=document.getElementById('details');
  if(details&&!details.value){try{var sv=sessionStorage.getItem('lg_estimate');if(sv){details.value=sv+'\n\n';sessionStorage.removeItem('lg_estimate');}}catch(e){}}
})();

/* v2 interactions */
(function(){
  var header=document.querySelector('.site-header');
  function onScroll(){if(header){header.classList.toggle('scrolled',window.scrollY>8);}}
  window.addEventListener('scroll',onScroll,{passive:true});onScroll();

  var mob=document.getElementById('nav-mobile'),btn=document.querySelector('.menu-btn');
  if(mob&&btn){
    mob.querySelectorAll('a').forEach(function(a){a.addEventListener('click',function(){mob.classList.remove('open');btn.setAttribute('aria-expanded','false');});});
    document.addEventListener('keydown',function(e){if(e.key==='Escape'&&mob.classList.contains('open')){mob.classList.remove('open');btn.setAttribute('aria-expanded','false');btn.focus();}});
  }

  // Crane-class quick-select pills <-> select
  document.querySelectorAll('.pills[data-target]').forEach(function(group){
    var sel=document.getElementById(group.getAttribute('data-target'));
    var pills=group.querySelectorAll('.pill');
    function sync(v){pills.forEach(function(p){var on=p.getAttribute('data-value')===v;p.classList.toggle('is-selected',on);p.setAttribute('aria-pressed',on?'true':'false');});}
    pills.forEach(function(p){p.addEventListener('click',function(){
      var v=p.getAttribute('data-value');
      if(sel&&sel.tagName==='INPUT'){sel.value=v;}else if(sel){for(var i=0;i<sel.options.length;i++){if(sel.options[i].text===v||sel.options[i].value===v){sel.selectedIndex=i;break;}}sel.dispatchEvent(new Event('change',{bubbles:true}));}
      sync(v);
    });});
    if(sel&&sel.tagName==='SELECT'){sel.addEventListener('change',function(){sync(sel.options[sel.selectedIndex].text);});
      if(sel.selectedIndex>0){sync(sel.options[sel.selectedIndex].text);}}
  });

  // Range fill
  function fill(r){var min=+r.min||0,max=+r.max||100,pct=((+r.value-min)/(max-min))*100;r.style.setProperty('--pct',pct+'%');}
  document.querySelectorAll('input[type=range]').forEach(function(r){fill(r);r.addEventListener('input',function(){fill(r);});});

  // FAQ: one open at a time within a group
  document.querySelectorAll('.faq, .content, .faq-wrap, section .wrap').forEach(function(scope){
    var ds=scope.querySelectorAll(':scope > details');
    if(ds.length<2)return;
    ds.forEach(function(d){d.addEventListener('toggle',function(){if(d.open){ds.forEach(function(o){if(o!==d)o.open=false;});}});});
  });

  // Reveal on scroll
  if('IntersectionObserver' in window){
    var els=document.querySelectorAll('.fleet-card,.t-step,.ind-tile,.area-card,.estimator,.closing-band,.card');
    var io=new IntersectionObserver(function(entries){entries.forEach(function(en){if(en.isIntersecting){en.target.classList.add('in');io.unobserve(en.target);}});},{rootMargin:'0px 0px -40px 0px',threshold:.08});
    els.forEach(function(el){if(el.getBoundingClientRect().top>window.innerHeight){el.classList.add('reveal');io.observe(el);}});
  }
})();

/* v4: quote links scroll to hero form and focus first field */
(function(){
  var form=document.getElementById('quote');if(!form||form.tagName!=='FORM')return;
  var first=form.querySelector('input:not([type=hidden]):not([name=_honey])');
  document.querySelectorAll('a[href="#quote"]').forEach(function(a){a.addEventListener('click',function(e){
    e.preventDefault();
    form.scrollIntoView({behavior:'smooth',block:'center'});
    if(history.replaceState)history.replaceState(null,'','#quote');
    setTimeout(function(){if(first)first.focus({preventScroll:true});},500);
  });});
})();
