/* Sincronización de tareas Idukay → app UENMER. La carga el marcador «⭐ Sincronizar UENMER» dentro de Idukay. */
(async()=>{
const CLAVE=window.__UENMER_CLAVE||'',URL='https://fhncssmagvwouqmhmfai.supabase.co',KEY='sb_publishable_vLbGZ9IVKmK9g8NKu-lWZA_spPR2Qjo';if(window.__UENMER_CORRIENDO)return;window.__UENMER_CORRIENDO=1;
const caja=document.createElement('div');
caja.style.cssText='position:fixed;z-index:2147483647;top:16px;right:16px;background:#00227E;color:#fff;padding:14px 18px;border-radius:14px;font:600 14px/1.4 sans-serif;box-shadow:0 8px 28px rgba(0,0,0,.35);max-width:340px';
document.body.appendChild(caja);
const msg=(t,fin)=>{caja.textContent='UENMER · '+t;if(fin)setTimeout(()=>caja.remove(),15000)};
if(!/idukay\.net/.test(location.host)||!window.angular){msg('Abre Idukay (idukay.net/colegios), inicia sesión y vuelve a tocar el botón.',1);return}
try{
const $http=angular.element(document.body).injector().get('$http');
const get=async u=>{const d=(await $http.get('/colegios/api/'+u)).data;if(d.errors&&d.errors.length)throw new Error(d.errors[0].custom_message||d.errors[0].message);return d.response||[]};
const rpc=async b=>{const r=await fetch(URL+'/rest/v1/rpc/importar_tareas_idukay',{method:'POST',headers:{'Content-Type':'application/json',apikey:KEY,Authorization:'Bearer '+KEY},body:JSON.stringify(Object.assign({p_clave:CLAVE},b))});const t=await r.text();if(!r.ok)throw new Error(t.slice(0,240));return JSON.parse(t||'{}')};
const ms=v=>{if(v===null||v===undefined||v==='')return'';const n=Number(v);if(!isFinite(n))return'';return n<1e11?n*1000:n};const txt=h=>{if(!h)return'';const d=new DOMParser().parseFromString(String(h).replace(/<br\s*\/?>/gi,'\n').replace(/<\/(p|div|li|h[1-6]|tr|ul|ol|blockquote)>/gi,'\n').replace(/<li[^>]*>/gi,'• '),'text/html');return(d.body.textContent||'').replace(/\n{3,}/g,'\n\n').trim().slice(0,3000)};
msg('Leyendo clases de Idukay…');
const pop=encodeURIComponent(JSON.stringify({subject:'name',teacher:'relational_data.name',students:{user:'id_card'}}));
const cs=await get('courses?populate='+pop+'&select=subject+teacher+students');
const ced={};
const clases=cs.map(c=>{const cl=(c.students||[]).map(s=>{const k=s&&s.user&&s.user.id_card;if(k)ced[s._id]=k;return k}).filter(Boolean);const n=c.teacher&&c.teacher.relational_data&&c.teacher.relational_data.name;return{id:c._id,asignatura:(c.subject&&c.subject.name)||'',docente:n?(n.order||n.show||''):'',cedulas:cl}});
await rpc({p_clases:clases});
const tareas=[];let hechas=0;
const cola=cs.slice();
const trabajador=async()=>{while(cola.length){const c=cola.shift();const ts=await get('course_tasks?course='+c._id);for(const t of ts){tareas.push({id:t._id,clase:c._id,nombre:t.name||'Tarea',descripcion:txt(t.description),inicio:ms(t.start_date),entrega:ms(t.due_date),modificado:ms(t.modified_on),adjuntos:(t.attachments||[]).map(a=>({nombre:a.name})),estudiantes:(t.students||[]).map(s=>({cedula:ced[s.student],done:!!s.done||(s.attachments||[]).length>0,progreso:!!s.in_progress})).filter(s=>s.cedula)})}hechas++;if(hechas%10===0)msg('Leyendo tareas… '+hechas+'/'+cs.length+' clases')}};
await Promise.all([1,2,3,4,5].map(trabajador));
let nuevas=0;
for(let i=0;i<tareas.length;i+=50){msg('Enviando a la app… '+Math.min(i+50,tareas.length)+'/'+tareas.length+' tareas');const r=await rpc({p_tareas:tareas.slice(i,i+50)});nuevas+=r.nuevas||0}
const fin=await rpc({p_fin:true,p_ids:tareas.map(t=>t.id)});
let inicial='';
try{msg('Revisando mensajes «TAREA:» de Inicial…');
const est={};cs.forEach(c=>(c.students||[]).forEach(s=>{if(s.user&&s.user.id_card)est[s._id]=s.user.id_card}));
const padre={};
cs.forEach(c=>(c.students||[]).forEach(s=>(s.relatives||[]).forEach(r=>{const k=est[s._id];if(k&&r.parent)(padre[r.parent]=padre[r.parent]||new Set()).add(k)})));
const sp=encodeURIComponent(JSON.stringify({name:'Asunto',property:'subject',selected:true}));
const limite=Date.now()-14*864e5;
const ms0=(await get('notifications_inbox?__page=1&__per_page=50&__search_properties='+sp+'&global_search=TAREA&__sort='+encodeURIComponent('{"date":"desc"}')+'&populate='+encodeURIComponent(JSON.stringify({sender:'name surname second_name second_surname'}))+'&select=subject+content+date+sender+recipients')).filter(m=>/^\s*tarea\s*:/i.test(m.subject||'')&&(ms(m.date)||0)>limite);
const perfiles={};const us=[...new Set(ms0.flatMap(m=>(m.recipients||[]).map(r=>r.user)))];
for(let i=0;i<us.length;i+=100)(await get('users_profiles_data?'+us.slice(i,i+100).map(u=>'users='+u).join('&'))).forEach(u=>perfiles[u._id]=u.profiles||[]);
const mensajes=ms0.map(m=>{const ced=new Set();(m.recipients||[]).forEach(r=>(perfiles[r.user]||[]).forEach(p=>{if(p.collection_name==='parents'&&padre[p._id])padre[p._id].forEach(k=>ced.add(k));if(p.collection_name==='students'&&est[p._id])ced.add(est[p._id])}));const s=m.sender||{};return{id:m._id,asunto:m.subject,cuerpo:txt(m.content),fecha:ms(m.date),remitente:[s.surname,s.second_surname,s.name,s.second_name].filter(Boolean).join(' '),cedulas:[...ced]}}).filter(m=>m.cedulas.length);
if(mensajes.length){const r=await fetch(URL+'/rest/v1/rpc/importar_mensajes_inicial',{method:'POST',headers:{'Content-Type':'application/json',apikey:KEY,Authorization:'Bearer '+KEY},body:JSON.stringify({p_clave:CLAVE,p_mensajes:mensajes})});const t=await r.text();if(!r.ok)throw new Error(t.slice(0,200));const j=JSON.parse(t||'{}');inicial=' Inicial: '+(j.tareas||0)+' por mensajería.'}
}catch(e){inicial=' (Mensajes de Inicial: '+(e&&e.message||e)+')'}
msg('✅ Listo: '+fin.tareas+' tareas de '+cs.length+' clases ('+nuevas+' nuevas).'+inicial+(fin.sin_curso?' '+fin.sin_curso+' sin curso vinculado.':''),1);
}catch(e){msg('❌ No se pudo sincronizar: '+(e&&e.message||e),1)}finally{window.__UENMER_CORRIENDO=0}
})()
