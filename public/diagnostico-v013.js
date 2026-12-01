/* Shared desktop/mobile interaction layer for SPEC-F2-004 0.25.
 * Diagnosis drafts and revisions live only in memory. No sensitive draft storage.
 * All role, connection and service controls below are explicitly demo scenarios.
 */
(() => {
  'use strict';
  const params = new URLSearchParams(location.search);
  let profileStart = {}, commercialStart = {};
  let historyOpen=false, suggestions=[];
  const mergeFields = (latest, baseline, submitted) => { const result=clone(latest); for(const k of Object.keys(submitted)) if(JSON.stringify(submitted[k]??'')!==JSON.stringify(baseline[k]??'')) result[k]=clone(submitted[k]); return result; };
  const mobile = !!document.getElementById('questions');
  const el = id => document.getElementById(id);
  const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const clone = value => JSON.parse(JSON.stringify(value));
  const segment = () => mobile ? el('segment').value : clientSegment;
  const client = () => mobile ? activeCustomer.id : integrationParams.get('clientId') || '207';
  const role = () => el('role').value;
  const advisorChannel = () => el('advisorChannel')?.value ?? params.get('advisorSegment') ?? segment();
  const masterSegment = () => el('masterSegment')?.value ?? (params.get('segment')==='Moto part'?'Refa':params.get('segment')) ?? segment();
  const isCompany = () => masterSegment() === 'empresas';
  const accountProfile = () => advisorChannel() === 'Moto part' ? 'Moto part' : masterSegment();
  const setSegment = value => { if(mobile) el('segment').value=value; else clientSegment=value; };
  const segmentLabels = {Refa:'Refaccionarias','Moto part':'Moto Partes',Talleres:'Talleres',empresas:'Empresas'};
  const profileAvailable = () => segment() !== 'empresas' || directionView;
  const channelAllowed = () => role()!=='Asesor' || (!!advisorChannel() && (advisorChannel()==='Moto part' || (!!masterSegment() && advisorChannel()===masterSegment())));
  const hasScope = () => role()==='Administrador'
    ? !!el('supportPermission')?.checked
    : el('scopeScenario')?.value==='assigned';
  const canView = () => hasScope();
  const canCommercial = () => canView() && !['Consulta','KAM'].includes(role()) && channelAllowed() && scenario==='active';
  const profileData = () => mobile ? current() : values();
  const context = () => client() + (directionView ? ':Dirección:' + el('direction').value : ':Cuenta');
  const profileContext = () => `${client()}:${segment()}:${segment() === 'empresas' ? el('direction').value : 'Perfil'}`;
  const fieldHost = () => el(mobile ? 'questions' : 'fields');
  const profileButton = () => el(mobile ? 'editBtn' : 'edit');
  const buttonClass = mobile ? 'btn' : 'button';
  let directionView = false, scenario = 'active', commercialDraft = null, commercialBaseline = 0;
  let profileBaseline = 0, sessionExpired = false;
  let networkDemo = true, pendingDirection = false, conflictReview = false;
  const accessed = new Set();
  const demoDirections=[...el('direction').options].map(o=>({value:o.value,label:o.textContent}));
  function showClientDirections(){
    // Current Epico scope is client-seller. Direction-seller assignments are future scope.
    const current=el('direction').value;
    el('direction').replaceChildren(...demoDirections.map(o=>new Option(o.label,o.value)));
    if(demoDirections.some(o=>o.value===current))el('direction').value=current;
  }

  const records = new Map(), revisions = new Map(), audit = [];
  const canEdit = () => canCommercial() && role()!=='Telemarketing';
  const canStatus = () => ['Asesor','Gerente','Telemarketing','Administrador'].includes(role());
  const canStrategy = () => role() === 'Administrador';
  const defaults = () => ({status:params.get('recent')==='1'?'Nuevo':'',situation:'',root:'',plan:'',service:'',reason:''});
  const saved = () => records.get(context()) || defaults();
  const revision = key => revisions.get(key) || 0;
  const dirty = () => editing || commercialDraft !== null;
  // B-35 · Etiquetas y orden de Salesforce para los cuatro segmentos.
  const approvedSituations = [
    'Cambio de razon social',
    'Cerró/Cambio de giro',
    'Competitividad de precios',
    'Credito y cobranza',
    'Disciplina comercial',
    'Disponibilidad de inventario',
    'Problema con flujo de efectivo',
    'Problemas con el servicio',
  ];
  const services = ['Servicio ligero','Servicio pesado HD','Servicio mixto'];
  const now = () => new Date().toLocaleString('es-MX');
  function announce(message, error = false) {
    el('closureNotice').textContent = message;
    el('closureNotice').className = error ? 'notice warn closure-notice' : 'notice closure-notice';
    el('closureNotice').focus();
  }

  // B-44 / UX-INT-11 (UX-SPEC-F2-004 0.27): sesión vencida al guardar. Diálogo de reautenticación sobre la
  // misma pantalla; la captura se conserva en memoria y, al entrar el mismo usuario, el guardado se repite.
  // Demo: usuario «luis.galvan»; contraseña «error» simula credenciales inválidas.
  const SESSION_USER = 'luis.galvan';
  const SESSION_MSG = {
    title: 'Tu sesión venció',
    body: 'Vuelve a iniciar sesión para guardar. Conservamos lo que capturaste.',
    badCredentials: 'No pudimos iniciar sesión. Revisa tu usuario y contraseña.',
    otherUser: 'Debes iniciar sesión con el mismo usuario que estaba capturando.',
    profile: 'No pudimos volver a entrar con el perfil que estabas usando. Inténtalo de nuevo.',
    cancelled: 'No se guardaron tus cambios porque tu sesión venció. Conservamos lo que capturaste: inicia sesión y vuelve a guardar.',
  };
  let pendingRetry = null;
  function sessionDialog() {
    let d = el('sessionDialog');
    if (d) return d;
    d = document.createElement('dialog');
    d.id = 'sessionDialog';
    d.setAttribute('aria-labelledby', 'sessionDialogTitle');
    d.innerHTML = `<style>
      #sessionDialog{border:0;border-radius:8px;padding:0;width:min(420px,calc(100vw - 32px));max-height:calc(100dvh - 32px);overflow:auto;box-shadow:0 10px 30px rgba(0,0,0,.3);font-family:inherit;color:#1A202C}
      #sessionDialog::backdrop{background:rgba(17,24,39,.45)}
      #sessionDialog form{padding:20px 22px;display:grid;gap:10px}
      #sessionDialog h2{margin:0;font-size:18px;font-weight:600;text-transform:uppercase;letter-spacing:.4px}
      #sessionDialog p{margin:0;font-size:14px;line-height:1.4}
      #sessionDialog label{display:grid;gap:4px;font-size:12px;color:#4A5568}
      #sessionDialog input{font:inherit;font-size:16px;min-height:44px;padding:8px 10px;border:1px solid #A0AEC0;border-radius:4px}
      #sessionDialog input:focus{outline:2px solid #1B3892;border-color:#1B3892}
      #sessionDialog .session-error{color:#D32F2F;font-size:13px}
      #sessionDialog .session-actions{display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;margin-top:6px}
      #sessionDialog .session-actions button{min-height:44px;padding:8px 16px;border-radius:4px;font:inherit;font-weight:600;cursor:pointer}
      #sessionDialog .session-cancel{background:#fff;color:#1A202C;border:1px solid #CBD5E0}
      #sessionDialog .session-login{background:#1B3892;color:#fff;border:1px solid #1B3892}
      #sessionDialog .session-hint{font-size:11px;color:#718096;font-style:italic}
    </style>
    <form method="dialog" novalidate>
      <h2 id="sessionDialogTitle">${SESSION_MSG.title}</h2>
      <p>${SESSION_MSG.body}</p>
      <label>Usuario<input id="sessionUser" name="username" autocomplete="username" required></label>
      <label>Contraseña<input id="sessionPassword" name="password" type="password" autocomplete="current-password" required></label>
      <p id="sessionError" class="session-error" role="alert" hidden></p>
      <div class="session-actions"><button type="button" class="session-cancel" id="sessionCancel">Cancelar</button><button type="submit" class="session-login" id="sessionLogin">Iniciar sesión</button></div>
      <p class="session-hint">Demo: usuario ${SESSION_USER}; contraseña «error» simula credenciales inválidas.</p>
    </form>`;
    document.body.appendChild(d);
    const showError = (msg) => { const e = el('sessionError'); e.textContent = msg; e.hidden = false; };
    const cancel = () => {
      d.close();
      announce(SESSION_MSG.cancelled, true);
      const again = document.createElement('button');
      again.type = 'button'; again.className = buttonClass + ' alt'; again.textContent = 'Reintentar';
      again.style.marginLeft = '10px'; again.onclick = () => openSessionDialog(pendingRetry);
      el('closureNotice').append(again);
    };
    el('sessionCancel').onclick = cancel;
    d.addEventListener('cancel', (ev) => { ev.preventDefault(); cancel(); });
    d.querySelector('form').addEventListener('submit', (ev) => {
      ev.preventDefault();
      const user = el('sessionUser').value.trim().toLowerCase(), pass = el('sessionPassword').value;
      if (!user || !pass || pass === 'error') { showError(SESSION_MSG.badCredentials); return; }
      if (user !== SESSION_USER) { el('sessionPassword').value = ''; showError(SESSION_MSG.otherUser); return; }
      if (el('realAdministrator')?.checked && el('profileRestoreFails')?.checked) { showError(SESSION_MSG.profile); return; }
      sessionExpired = false;
      d.close();
      el('resumeSession').hidden = true;
      const retry = pendingRetry; pendingRetry = null;
      if (retry) retry(); else announce('Sesión recuperada. Vuelve a guardar.');
    });
    return d;
  }
  function openSessionDialog(retry) {
    if (retry) pendingRetry = retry;
    const d = sessionDialog();
    el('sessionError').hidden = true;
    el('sessionPassword').value = '';
    // Embebido en Épico, el iframe mide toda la página: se coloca el diálogo junto al botón que guardó.
    const anchorTop = document.activeElement?.getBoundingClientRect?.().top;
    d.style.margin = document.documentElement.classList.contains('embedded') && Number.isFinite(anchorTop)
      ? `${Math.max(16, anchorTop - 260)}px auto auto` : '';
    if (!d.open) d.showModal();
    el('sessionUser').focus();
  }
  function allowedSave(commercial = false, retry = null) {
    if (!(commercial ? canCommercial() : canEdit())) { announce('Este contexto es de consulta. No se guardaron cambios.', true); return false; }
    if (!navigator.onLine || !networkDemo) { announce('Sin conexión. Los cambios no se guardaron. Conservamos la captura mientras esta pantalla siga abierta. Reintenta al recuperar conexión.', true); return false; }
    if (sessionExpired) { openSessionDialog(retry); return false; }
    return true;
  }
  function confirmLeave() {
    if (!dirty()) return true;
    if (!confirm('Hay cambios sin guardar. ¿Salir y descartarlos? Cancela para seguir editando.')) return false;
    editing = false; commercialDraft = null; pendingDirection = false; return true;
  }
  function changedFields(before, after, names) {
    return [...new Set([...Object.keys(before), ...Object.keys(after)])]
      .filter(k => JSON.stringify(before[k] ?? '') !== JSON.stringify(after[k] ?? ''))
      .map(k => ({name:names[k] || k, before:before[k] ?? '', after:after[k] ?? ''}));
  }
  function recordChange(key, block, before, after, names = {}) {
    const changes = changedFields(before, after, names);
    if (!changes.length) return;
    revisions.set(key, revision(key) + 1);
    audit.unshift({context:context(), key, block, who:(el('realAdministrator')?.checked?'Administrador real → ':'')+role(), when:now(), changes});
  }
  function showValue(value) { return Array.isArray(value) ? value.join(', ') || 'Sin información disponible' : String(value || 'Sin información disponible'); }
  function renderAudit() {
    const host = el(mobile ? 'historyList' : 'history');
    host.hidden=!historyOpen;
    if(mobile&&el('changes'))el('changes').classList.toggle('hidden',!historyOpen);
    el('diagnosisHistoryToggle').textContent=historyOpen?'Ocultar historial':'Ver historial';
    el('diagnosisHistoryToggle').setAttribute('aria-expanded',String(historyOpen));
    if(!historyOpen)return;
    const entries = audit.filter(x => x.context === context());
    host.innerHTML = entries.length ? entries.map(h => `<div class="history-item"><b>${escape(h.block)} · ${escape(h.who)}</b><p>${escape(h.when)}</p>${h.changes.map(c=>`<p><b>${escape(c.name)}</b><br>Anterior: ${escape(showValue(c.before))}<br>Nuevo: ${escape(showValue(c.after))}</p>`).join('')}</div>`).join('') : '<p class="sub">Sin cambios registrados en este contexto durante esta sesión.</p>';
  }
  function completion() {
    if(!profileAvailable()){el('closureCompletion').textContent='Cuestionario por Dirección · abre la Dirección del cliente autorizado para consultar su avance';return;}
    const questions = catalog[segment()];
    const values = profileData();
    let applicable = questions.map((q,i)=>i);
    const branches = questions.findIndex(q=>/otras sucursales/i.test(q.q));
    if (branches >= 0 && values[branches] !== 'Si') applicable = applicable.filter(i=>!/Cantidad de Sucursales/i.test(questions[i].q));
    const decisionIndex=questions.findIndex(q=>/Quién toma la decisión/i.test(q.q));
    applicable=applicable.filter(i=>i!==decisionIndex);
    let missing = applicable.filter(i=>Array.isArray(values[i]) ? !values[i].length : values[i] === '' || values[i] == null).length;
    const fallbackQuestion=!decisionContacts().length;
    if(fallbackQuestion&&!String(values.PERFIL_PUESTO_DECISOR||'').trim())missing++;
    const serviceQuestion=segment()==='empresas'&&directionView;
    if(serviceQuestion&&!saved().service)missing++;
    el('closureCompletion').textContent = `${missing ? 'Incompleto' : 'Completo'} · ${applicable.length+(fallbackQuestion?1:0)+(serviceQuestion?1:0)} preguntas · ${missing} sin responder`;
  }
  function decorateProfile() {
    const container = fieldHost();
    container.hidden = !profileAvailable();
    profileButton().hidden = (!profileAvailable()) || scenario !== 'active';
    profileButton().disabled = !canEdit();
    if(!editing)profileButton().textContent=Object.values(profileData()).some(v=>Array.isArray(v)?v.length:String(v??'').trim())?'Modificar información':'Iniciar levantamiento';
    if(!channelAllowed()){ container.hidden=true; el('closureFields').hidden=true; el('closureNotice').textContent='Canal sin clasificación compatible: solo datos generales autorizados.'; }else el('closureFields').hidden=false;
    container.querySelectorAll('input[type="number"]').forEach(input => {
      const field = mobile ? input.closest('.field') : input.closest('[data-index]');
      const i = mobile ? Number(input.dataset.i) : Number(field.dataset.index);
      const question = catalog[segment()][i];
      input.min = /Cantidad de Sucursales/i.test(question.q) ? '1' : '0';
      input.step = '1';
      if (/Cantidad de Sucursales/i.test(question.q) && editing) {
        const branchIndex=catalog[segment()].findIndex(q=>/otras sucursales/i.test(q.q));
        const branchSelect=mobile?container.querySelector(`[data-i="${branchIndex}"]`):container.querySelector(`[data-index="${branchIndex}"] select`);
        const update=()=>{input.disabled=branchSelect?.value!=='Si';if(input.disabled)input.value='';};
        branchSelect?.addEventListener('change',update);update();
      }
    });
    container.querySelectorAll('select').forEach(input => {
      // Single-select catalogs also retain search without adding free values.
      if (!editing || input.previousElementSibling?.classList.contains('closure-search')) return;
      const search = document.createElement('input');
      search.type = 'search'; search.className = 'closure-search'; search.placeholder = 'Buscar opciones'; search.setAttribute('aria-label', 'Buscar opciones del catálogo');
      search.addEventListener('input',()=>{
        const normalize = x => x.toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
        [...input.options].forEach(option=>option.hidden=!!option.value && !normalize(option.text).includes(normalize(search.value)));
      });
      input.before(search);
    });
    container.querySelectorAll('.field').forEach((field,index)=>{const control=field.querySelector('select,input[type=number],input[type=date]'),label=field.querySelector('label');if(control&&label){control.id='profile-control-'+index;label.htmlFor=control.id;}});
    decorateDecisors(container);
    if (!editing) container.querySelectorAll('input:disabled,select:disabled').forEach(input=>{
      const read = document.createElement('div'); read.className = 'field-read'; read.textContent = input.tagName === 'SELECT' ? input.selectedOptions[0]?.textContent || 'Sin información disponible' : input.value || 'Sin información disponible';
      if (!input.value) read.textContent = 'Sin información disponible'; input.replaceWith(read);
    });
    if (!canEdit()) container.querySelectorAll('button,input,select').forEach(control=>control.disabled=true);
    completion(); renderAudit();
  }
  function decisionContacts() {
    return el('decisionService')?.value==='available' && el('decisorScenario')?.value==='multiple' ? [{name:'Contacto ficticio A',position:'Propietario'},{name:'Contacto ficticio B',position:'Responsable de compras'}] : [];
  }
  function decorateDecisors(container) {
    const contacts=decisionContacts();
    const i=catalog[segment()].findIndex(q=>/Quién toma la decisión/i.test(q.q));
    const field=mobile?container.querySelectorAll('.field')[i]:container.querySelector('[data-index="'+i+'"]');
    if(field)field.hidden=true;
    let panel=el('decisionPositionPanel');
    if(!panel){panel=document.createElement('section');panel.id='decisionPositionPanel';panel.className='field';container.after(panel);}
    panel.hidden=container.hidden||!canView();
    const value=profileData().PERFIL_PUESTO_DECISOR||'';
    panel.innerHTML=contacts.length?'<label>Decisores · origen Contactos</label>'+contacts.map(c=>'<p>'+escape(c.name)+' · '+escape(c.position)+'</p>').join('')+'<small>El puesto se obtiene de los contactos decisores y se actualiza en Contactos.</small>':'<label for="decisionPosition">Puesto del decisor</label>'+(editing&&canEdit()?'<input id="decisionPosition" type="text" value="'+escape(mobile?draft.PERFIL_PUESTO_DECISOR||'':value)+'" placeholder="Por ejemplo: Encargado de compras">':'<div class="field-read">'+escape(value||'Sin información disponible')+'</div>')+'<small>Origen: Capturado · cuenta para completar el diagnóstico.</small>';
  }
  function collectProfile() {
    if (mobile) {
      document.querySelectorAll('#questions [data-i]').forEach(input=>draft[input.dataset.i]=input.value);
      draft.PERFIL_PUESTO_DECISOR=el('decisionPosition')?.value??draft.PERFIL_PUESTO_DECISOR??'';
      return clone(draft);
    }
    const values = {};
    document.querySelectorAll('#fields .field').forEach(field=>{
      const i=field.dataset.index, question=catalog[segment()][i];
      values[i]=question.t==='multi' ? [...(multiSelected[i]||[])] : field.querySelector('input[type="number"],input[type="date"],select')?.value || '';
    });
    values.PERFIL_PUESTO_DECISOR=el('decisionPosition')?.value??profileData().PERFIL_PUESTO_DECISOR??'';
    return values;
  }
  function validateProfile(data) {
    if(fieldHost().querySelector('input[type="number"]:invalid')) return 'Corrige el dato numérico señalado: usa un entero no negativo.';
    const questions=catalog[segment()];
    const branchIndex=questions.findIndex(q=>/otras sucursales/i.test(q.q));
    for (let i=0;i<questions.length;i++) {
      const q=questions[i], value=data[i];
      if (/Cantidad de Sucursales/i.test(q.q) && data[branchIndex] !== 'Si') { data[i]=''; continue; }
      if (value==='' || value==null || (Array.isArray(value)&&!value.length)) continue;
      if (q.t==='number') {
        const money=false;
        const min=/Cantidad de Sucursales/i.test(q.q) ? 1 : 0;
        if (!Number.isFinite(Number(value)) || Number(value)<min || (!money&&!Number.isInteger(Number(value))) || (money&&!/^\d+(\.\d{1,2})?$/.test(String(value)))) return `${q.q}: usa ${money?'un importe no negativo con hasta dos decimales':`un entero mayor o igual a ${min}`}.`;
      }
      if (q.t==='single'&&!q.options.includes(value)) return `${q.q}: selecciona una opción válida.`;
    }
    return '';
  }
  const originalRender = mobile ? render : draw;
  function redraw() {
    showClientDirections(); originalRender(); decorateProfile(); renderCommercial();
    el(mobile?'directionBox':'directionArea').classList.toggle('hidden',!isCompany());
    el('businessProfileHeading').hidden=!profileAvailable();
    el(mobile?'counter':'count').hidden=!profileAvailable();
    if(mobile){
      el('diagnosisClientName').textContent='ID '+client()+' · '+activeCustomer.name+' · '+(segmentLabels[masterSegment()]||'Sin segmento confirmado');
      el('summaryResponsible').textContent=(params.get('clientId')===client()?params.get('responsible'):'')||activeCustomer.seller||'Sin información disponible';
      el('summaryActivity').textContent=(params.get('clientId')===client()?params.get('latestActivity'):'')||'Sin información disponible';
    }else{
      el('diagnosisAccount').textContent='Cuenta · '+(params.get('name')||client())+' · '+(segmentLabels[masterSegment()]||'Sin segmento confirmado');
      el('summaryResponsible').textContent=params.get('responsible')||'Sin información disponible';
      el('summaryActivity').textContent=params.get('latestActivity')||'Sin información disponible';
    }
    // B-43 (SPEC-F2-004 0.27): acceso al historial de gestión en Agenda, solo con acceso a Agenda.
    let historyLink=el('agendaHistoryLink');
    if(!historyLink&&el('summaryActivity')){
      historyLink=document.createElement('a');historyLink.id='agendaHistoryLink';historyLink.target='_top';historyLink.textContent='Ver historial en Agenda';
      historyLink.style.cssText='display:inline-block;margin-top:6px;font-size:13px;font-weight:600;color:#1B3892;text-decoration:underline;min-height:24px';
      el('summaryActivity').after(historyLink);
    }
    if(historyLink){
      const back=mobile?'diagnostico-mobile.html'+location.search:'Modulo/clientes/?'+new URLSearchParams({clientId:client(),view:'diagnostico'});
      historyLink.href='./Agenda/historial/?'+new URLSearchParams({clientId:client(),name:(mobile?activeCustomer.name:params.get('name'))||client(),back});
      historyLink.hidden=!!el('noAgendaAccess')?.checked;
    }

    const visible=canView();
    const accessKey=context()+':'+role()+':'+el('scopeScenario').value;
    if(visible&&role()==='Administrador'&&!accessed.has(accessKey)){accessed.add(accessKey);audit.unshift({context:context(),key:accessKey,block:'Acceso de apoyo auditado · '+el('scopeScenario').selectedOptions[0].text,who:role(),when:now(),changes:[]});renderAudit();}
    for(const child of host.children)if(child!==closure)child.hidden=!visible;
    ['closureFields','closureContext','closureCompletion','directionAddress','openDirection','directionBack','fleetRegistration'].forEach(id=>{if(!visible)el(id).hidden=true;});
    if(visible){el('closureContext').hidden=false;el('closureCompletion').hidden=false;}
    renderSuggestions();
    fieldHost().hidden=!visible||!channelAllowed()||(!profileAvailable());
    if(el('decisionPositionPanel'))el('decisionPositionPanel').hidden=!visible||!channelAllowed()||(!profileAvailable());
    if(mobile)refreshMobileClassification();else refreshClassification();
    el('closureFields').hidden=!visible||!channelAllowed();
    el('commercialEdit').hidden=!visible||!!commercialDraft||!canCommercial();
    if(!visible)announce('Sin clientes autorizados en tu cartera o estructura actual. La función de apoyo permite acceso global solo al Administrador autorizado.',true);
    else if(role()==='KAM')announce('Puedes consultar esta información, pero no modificarla. Alcance: cartera de vendedores de tu estructura actual.');
    else if(role()==='Telemarketing')announce('Telemarketing: solo puedes cambiar Estatus con motivo en tu cartera; el resto es consulta.');
    else if(role()==='Administrador')announce('Edición de apoyo: acceso global con auditoría. Se conservan las restricciones de clientes inactivos y niveles importados.');
  }
  function beginProfile() {
    if (!canEdit()) return;
    profileBaseline=revision(profileContext()); profileStart=clone(profileData());
    editing=true; if(mobile) draft=clone(profileData()); redraw();
  }
  function saveProfile() {
    if (!allowedSave(false, saveProfile)) return;
    const key=profileContext(), submitted=collectProfile(), data=mergeFields(profileData(),profileStart,submitted), error=validateProfile(data);
    if(error){announce(error,true);return;}
    const before=clone(profileData());
    const decisionIndex=catalog[segment()].findIndex(q=>/Quién toma la decisión/i.test(q.q));
    if(decisionContacts().length&&decisionIndex>=0){if(before[decisionIndex]===undefined)delete data[decisionIndex];else data[decisionIndex]=before[decisionIndex];}
    if(decisionContacts().length){if(before.PERFIL_PUESTO_DECISOR===undefined)delete data.PERFIL_PUESTO_DECISOR;else data.PERFIL_PUESTO_DECISOR=before.PERFIL_PUESTO_DECISOR;}
    if(mobile) dataStore[currentKey()]=clone(data); else store[window.key()]=clone(data);
    recordChange(key,'Perfil',before,data,{...Object.fromEntries(catalog[segment()].map((q,i)=>[i,q.q])),PERFIL_PUESTO_DECISOR:'Puesto del decisor'});
    editing=false; el('confirmProfileConflict').hidden=true;
    redraw(); announce('Cambios guardados. '+el('closureCompletion').textContent+'. Puedes completar las respuestas después.');
  }
  function field(name,label,type='text',options=null,editable=canEdit()) {
    const value=(commercialDraft||saved())[name];
    if(!commercialDraft || !editable) return `<div class="field"><label>${label}</label><div class="field-read">${escape(showValue(value))}</div>${!editable?'<small>Solo consulta. '+(name==='status'?'Actualiza un usuario con permiso de Estatus.':'Puedes consultar esta información, pero no modificarla.')+'</small>':''}</div>`;
    const input=options ? `<select id="commercial-${name}" data-commercial="${name}"><option value="">${name==='situation'?'--Ninguno--':'Sin información disponible'}</option>${options.map(o=>`<option ${o===value?'selected':''}>${escape(o)}</option>`).join('')}</select>` : `<textarea id="commercial-${name}" data-commercial="${name}" maxlength="500" rows="3">${escape(value)}</textarea><small data-counter="${name}">${String(value).length}/500</small>`;
    return `<div class="field"><label for="commercial-${name}">${label}</label>${input}</div>`;
  }
  function renderCommercial() {
    completion();
    const isDirection=isCompany()&&directionView;
    el('closureContext').textContent = isDirection ? `Dirección · ${el('direction').selectedOptions[0]?.textContent}` : 'Cuenta · '+client();
    el('directionAddress').hidden=!isDirection;
    el('directionAddress').textContent=el('direction').selectedIndex===0?'Av. Demo Logística 529 · Tonalá, Jalisco · Dirección ficticia':'Av. Demo Administración 20 · Querétaro · Dirección ficticia';
    el('directionBack').hidden = !isDirection;
    el('openDirection').hidden = !isCompany()||isDirection;
    el('closureFields').innerHTML = field('status',isDirection?'Estatus comercial':'Estatus del cliente','text',['Nuevo','Activo','Sin compra','Perdido'],canStatus())+
      field('situation','Situación actual','text',approvedSituations)+field('root','Causa raíz')+field('plan','Plan de acción')+
      (isDirection ? field('service','¿Este cliente es? · cuenta para completar','text',services) : '') + field('reason','Motivo del cambio de estatus','text',null,canStatus());
    el('closureFields').querySelectorAll('[data-commercial]').forEach(input=>input.addEventListener('input',()=>{
      commercialDraft[input.dataset.commercial]=input.value;
      const counter=el('closureFields').querySelector(`[data-counter="${input.dataset.commercial}"]`);if(counter)counter.textContent=input.value.length+'/500';
    }));
    el('commercialEdit').hidden=!!commercialDraft||!canCommercial();
    el('commercialEdit').textContent=records.has(context())?'Modificar información':'Iniciar levantamiento';
    el('commercialSave').hidden=!commercialDraft && !(isDirection && editing);
    el('commercialCancel').hidden=!commercialDraft && !(isDirection && editing);
    if(isDirection&&editing){if(mobile)el('saveRow').style.display='none';else profileButton().hidden=true;}
    el('strategyRequest').hidden=true;
    el('partialDemo').hidden=!isDirection;
    const typeIndex=catalog[segment()].findIndex(q=>q.q==='Tipo de dirección');
    const types=profileData()[typeIndex];
    el('fleetRegistration').hidden=!isDirection;
    el('fleetRegistration').textContent=Array.isArray(types)&&types.length?'Tipo de dirección: '+types.join(', '):'Tipo de dirección sin registrar. Parque vehicular no se interpreta como «No aplica».';
    renderAudit();
  }
  function saveCommercial() {
    if(!allowedSave(true,saveCommercial))return;
    if(segment()==='empresas'&&directionView&&editing){
      saveProfile();
      if(editing)return;
    }
    if(!commercialDraft)return;
    if(!canStatus())commercialDraft.status=saved().status;
    if(role()==='Telemarketing')for(const k of Object.keys(commercialDraft))if(!['status','reason'].includes(k))commercialDraft[k]=saved()[k];
    if(['root','plan','reason'].some(k=>String(commercialDraft[k]||'').length>500)){announce('Máximo 500 caracteres por campo.',true);return;}
    const statusChanged=commercialDraft.status!==commercialStart.status;
    if(statusChanged&&(!commercialDraft.status||!commercialDraft.reason.trim())){announce('Escribe el motivo del cambio de estatus.',true);return;}
    const key=context()+':Información adicional';
    commercialDraft=mergeFields(saved(),commercialStart,commercialDraft);
    if(segment()==='empresas'&&directionView&&el('failCommercial').checked){pendingDirection=true;announce('Información comercial no guardada (falla simulada). Se conserva su captura. Tipo de dirección y Ubicación conservan su resultado independiente. Reintentar procesa solo la parte pendiente.',true);return;}
    const before=clone(saved()); records.set(context(),clone(commercialDraft));
    recordChange(key,'Información adicional',before,commercialDraft,{status:'Estatus',situation:'Situación actual',root:'Causa raíz',plan:'Plan de acción',service:'¿Este cliente es?',reason:'Motivo del cambio de estatus'});
    commercialDraft=null;pendingDirection=false;conflictReview=false;renderCommercial();announce('Información adicional guardada en este contexto.');
  }
  const host=el(mobile?'profile':'diag');
  const closure=document.createElement('section');closure.className='card closure-card';
  closure.innerHTML=`<div class="row"><h2>Diagnóstico de cliente</h2><small>Versión 0.25 · 25 nov 2026 · datos ficticios</small></div>
    <div id="closureNotice" class="notice closure-notice" role="status" tabindex="-1">Guardado manual. Las respuestas opcionales pueden completarse después.</div>
    <p id="diagnosisAccount" class="sub" ${mobile?'hidden':''}></p><p id="closureCompletion" class="pill"></p><h3 id="closureContext"></h3><p id="directionAddress" class="sub"></p>
    <div class="row"><button id="directionBack" class="${buttonClass} alt">Volver a Cuenta</button><button id="openDirection" class="${buttonClass} alt">Abrir Dirección seleccionada</button></div>
    <p id="fleetRegistration" class="sub"></p>
    <details class="closure-demo"><summary>Escenarios de prueba · simulación</summary><div class="row">
    <label>Clasificación única del maestro (demo)<select id="masterSegment"><option value="">Sin segmento confirmado</option>${['Refa','empresas','Talleres'].map(k=>'<option '+(k===(segment()==='Moto part'?'Refa':segment())?'selected':'')+'>'+escape(k)+'</option>').join('')}</select></label>
    <label>Alcance del usuario (demo)<select id="scopeScenario"><option value="assigned">En cartera / estructura actual</option><option value="outside">Fuera de cartera / estructura</option><option value="none">Sin cartera</option></select></label>
    <label><input id="supportPermission" type="checkbox" checked> Función de edición de apoyo (demo)</label>
    <label>CANAL del vendedor asignado (demo)<select id="advisorChannel"><option value="">Sin CANAL confirmado</option>${Object.keys(catalog).map(k=>'<option '+(k===(params.get('advisorSegment')||segment())?'selected':'')+'>'+escape(k)+'</option>').join('')}</select></label>
    <label><input id="realAdministrator" type="checkbox"> Administrador real operando con el rol seleccionado (demo, sin sumar permisos)</label>
    <label><input type="checkbox" id="sameEstablishment"> Mismo establecimiento verificado (demo)</label>
    <label><input type="checkbox" id="sameDecisor"> Mismo decisor verificado (demo)</label>
    <label><input type="checkbox" id="sameScope"> Mismo alcance de compras e inventario (demo)</label>
    <label>ClienteService (demo)<select id="decisionService"><option value="deferred">Consulta diferida · captura manual</option><option value="available">Consulta disponible (simulada)</option></select></label>
    <label>Contactos decisores (demo)<select id="decisorScenario" disabled><option value="none">Sin contactos decisores</option><option value="multiple">Dos contactos decisores ficticios</option></select></label>
    <label>Estado del cliente <select id="clientScenario"><option value="active">Activo</option><option value="inactive">Inactivo</option></select></label>
    <label><input type="checkbox" id="networkDemo" checked> Conexión disponible</label>
    <label><input type="checkbox" id="noAgendaAccess"> Usuario sin acceso a Agenda (demo)</label>
    <label><input type="checkbox" id="profileRestoreFails"> Falla al restablecer «Otro perfil» (demo)</label>
    <button id="expireSession" class="${buttonClass} alt">Simular sesión vencida</button><button id="resumeSession" class="${buttonClass} alt" hidden>Reintentar</button>
    <button id="profileConflict" class="${buttonClass} alt">Simular cambio de otro usuario en Perfil</button><button id="commercialConflict" class="${buttonClass} alt">Simular cambio en Información adicional</button>
    <label id="partialDemo"><input id="failCommercial" type="checkbox"> Simular falla del servicio comercial</label></div></details>
    <p id="clientState" role="status"></p>
    <h3>Información adicional</h3><p class="sub">Los valores de Cuenta y Dirección son independientes. Asesor y Supervisor editan Plan y Estatus con motivo. KAM solo consulta.</p>
    <div id="closureFields" class="fields group"></div>
    <input id="strategyRequest" aria-label="Solicitud de Negocio para estrategia" placeholder="Referencia de solicitud de Negocio (demo)" hidden>
    <div class="row"><button id="commercialEdit" class="${buttonClass}">Modificar información adicional</button><button id="commercialSave" class="${buttonClass}">Guardar</button><button id="commercialCancel" class="${buttonClass} alt">Cancelar</button></div>
    <p class="sub">Si falta una opción, solicita su revisión al equipo de Desarrollo. Negocio valida y Desarrollo aplica.</p>
    <button id="confirmProfileConflict" class="${buttonClass} alt" hidden>Confirmar Perfil después de revisar diferencias</button>`;
  host.prepend(closure);
  const proposal=document.createElement('section');
  proposal.id='profileSuggestions';proposal.className='notice';proposal.hidden=true;
  proposal.innerHTML='<h3>Respuestas sugeridas</h3><p>Selecciona las respuestas que quieras aplicar a la captura del Perfil.</p><div id="suggestionFields"></div><button id="applySuggestions" type="button" class="'+buttonClass+' alt">Aplicar a la captura</button>';
  el('businessProfileHeading').parentElement.after(proposal);
  el('applySuggestions').onclick=applySuggestions;
  const historyHost=el(mobile?'historyList':'history');
  const historyToggle=document.createElement('button');historyToggle.id='diagnosisHistoryToggle';historyToggle.className=buttonClass+' alt';historyToggle.textContent='Ver historial';historyToggle.setAttribute('aria-expanded','false');closure.append(historyToggle);historyHost.hidden=true;
  historyToggle.onclick=()=>{historyOpen=!historyOpen;renderAudit();};
  el('realAdministrator').onchange=()=>{if(confirmLeave())redraw();};

  if(mobile){
    const demo=closure.querySelector('.closure-demo');
    const roleLabel=document.createElement('label');roleLabel.textContent='Rol de prueba ';roleLabel.append(el('role'));demo.append(roleLabel);
    demo.append(el('segmentPicker'));el('segmentPicker').hidden=true;
  }
  const style=document.createElement('style');style.textContent='#fields[hidden],#questions[hidden]{display:none!important}.closure-card{margin-bottom:18px}.closure-card .fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:16px}.closure-card textarea,.closure-card select,.closure-card input:not([type=checkbox]),.closure-search{width:100%;padding:11px;border:1px solid #bccbdd;border-radius:6px;font:inherit;background:white;box-sizing:border-box}.closure-card label{display:block;margin-bottom:6px}.closure-card small{display:block;color:#52617b}.closure-card .row{display:flex;flex-wrap:wrap;gap:10px;align-items:center}.closure-demo{padding:12px;border:1px dashed #c2ccdb;margin:16px 0}.closure-demo summary{cursor:pointer}.closure-notice{padding:12px;border-radius:6px;background:#eaf4fc;margin:12px 0}.closure-notice.warn{background:#fff3d7}.closure-card [hidden]{display:none!important}.closure-card button{min-height:42px}.history-item{border-bottom:1px solid #dce4ef;padding:12px;overflow-wrap:anywhere}@media(max-width:600px){.closure-card .fields{grid-template-columns:1fr}.closure-card{padding:14px}.closure-card h2{font-size:20px}}';document.head.append(style);
  el('commercialEdit').onclick=()=>{if(!canCommercial())return;commercialDraft=clone(saved());commercialStart=clone(commercialDraft);commercialDraft.reason='';commercialBaseline=revision(context()+':Información adicional');conflictReview=false;renderCommercial();};
  for(const id of ['decisionService','decisorScenario']){
    const control=el(id);
    let confirmed=control.value;
    control.onchange=()=>{
      if(!confirmLeave()){control.value=confirmed;return;}
      confirmed=control.value;
      el('decisorScenario').disabled=el('decisionService').value!=='available';
      redraw();
    };
  }
  const equivalents = [
    ['Tipo de vialidad donde esta ubicado', 'establishment'],
    ['¿Cuénta con otras sucursales?'],
    ['Cantidad de Sucursales', 'branches'],
    ['¿El negocio se encuentra rotulado?', 'establishment'],
    ['Cantidad de mostradoristas'],
    ['Espacio mostrador / interior exhibicion', 'establishment'],
    ['Tipo de unidades de reparto'],
    ['Redes sociales que maneja'],
    ['Tipo de atencion preferida'],
    ['Dias de visita o llamada'],
    ['Cumpleaños, tomador decisión de compra', 'decisor'],
    ['Hobbies, tomador de desicion de compra', 'decisor'],
    ['Faturacion mensual compra a proveedores', 'purchases'],
    ['Valor de almacen o Inventario', 'inventory'],
  ];
  const hasValue = value => Array.isArray(value) ? value.length > 0 : value != null && value !== '';
  function collectSuggestions(previous, next, before, destination) {
    const result = [];
    const matchedDecisor = el('sameDecisor').checked;
    const allowedPair = [previous,next].every(value=>['Refa','Moto part'].includes(value));
    if (allowedPair) for (const [name,condition] of equivalents) {
      const from = catalog[previous].findIndex(question=>question.q===name);
      const to = catalog[next].findIndex(question=>question.q===name);
      let value = before[from];
      if (from<0 || to<0 || hasValue(destination[to]) || !hasValue(value)) continue;
      const question = catalog[next][to];
      if (condition==='establishment' && !el('sameEstablishment').checked) continue;
      if (condition==='decisor' && !matchedDecisor) continue;
      if (condition==='branches') {
        const originBranch = catalog[previous].findIndex(q=>/otras sucursales/i.test(q.q));
        const targetBranch = catalog[next].findIndex(q=>/otras sucursales/i.test(q.q));
        if ((destination[targetBranch] || before[originBranch])!=='Si' || before[originBranch]!=='Si' ||
          !Number.isInteger(Number(value)) || Number(value)<1) continue;
      }
      const economic = condition==='purchases' || condition==='inventory';
      if (economic) {
        if(!el('sameScope').checked) continue;
        const higherRanges = ['100 mil a menos de 250 mil','250 mil a menos de 500 mil','500 mil o más'];
        if(condition==='inventory' && !higherRanges.includes(value)) continue;
        if(condition==='purchases' && value!=='50 mil a menos de 100 mil'){
          if(previous!=='Refa' || next!=='Moto part' || !higherRanges.includes(value)) continue;
          value='100 mil o más';
        }
      }
      if (question.t==='single' && !question.options.includes(value)) continue;
      if (question.t==='multi' && (!Array.isArray(value) || value.some(item=>!question.options.includes(item)) || (value.includes('Ninguno') && value.length>1))) continue;
      result.push({to,name,value:clone(value),economic});
    }
    const position='PERFIL_PUESTO_DECISOR';
    if (matchedDecisor && ['Refa','Moto part','Talleres'].includes(previous) && ['Refa','Moto part','Talleres'].includes(next) &&
      !decisionContacts().length && hasValue(before[position]) && !hasValue(destination[position])) {
      result.push({to:position,name:'Puesto del decisor',value:before[position],economic:false});
    }
    return result;
  }
  function renderSuggestions() {
    const panel=el('profileSuggestions');
    panel.hidden=!suggestions.length || !canEdit() || !profileAvailable() || directionView;
    if(panel.hidden)return;
    el('suggestionFields').innerHTML=suggestions.map(({name,value,economic},index)=>
      '<label><input type="checkbox" data-suggestion="'+index+'"> '+escape(name)+': '+escape(Array.isArray(value)?value.join(', '):value)+(economic?' · Antigüedad desconocida':'')+'</label>').join('');
  }
  function applySuggestions() {
    const selected=[...el('suggestionFields').querySelectorAll('input:checked')].map(input=>suggestions[Number(input.dataset.suggestion)]);
    if(!selected.length || !canEdit() || directionView)return;
    const branchIndex=catalog[segment()].findIndex(question=>/otras sucursales/i.test(question.q));
    const branches=selected.find(item=>item.to===branchIndex)?.value ?? profileData()[branchIndex];
    if(branches!=='Si' && selected.some(item=>item.name==='Cantidad de Sucursales')){
      announce('Confirma primero que cuenta con otras sucursales para aplicar la cantidad.',true);
      return;
    }
    if(!editing)beginProfile();
    else if(mobile)collectProfile();
    for (const {to,value} of selected) {
      if(hasValue(profileData()[to]))continue;
      if(mobile){draft[to]=clone(value);continue;}
      if(to==='PERFIL_PUESTO_DECISOR'){el('decisionPosition').value=value;continue;}
      const field=fieldHost().querySelector('[data-index="'+to+'"]');
      if(Array.isArray(value)){multiSelected[to]=clone(value);multiChips(to);continue;}
      const input=field?.querySelector('select,input[type=number],input[type=date]');
      if(input){input.value=value;input.dispatchEvent(new Event('change'));}
    }
    suggestions=[];
    if(mobile)redraw();else renderSuggestions();
    announce('Sugerencias aplicadas a la captura. Pulsa Guardar para confirmarlas.');
  }
  let confirmedChannel=advisorChannel(), confirmedMaster=masterSegment();
  function switchChannel() {
    if(!confirmLeave()){
      el('advisorChannel').value=confirmedChannel;
      el('masterSegment').value=confirmedMaster;
      return;
    }
    confirmedChannel=advisorChannel(); confirmedMaster=masterSegment();
    const previous=segment(), fromDirection=directionView, before=clone(profileData()), next=accountProfile();
    suggestions=[];
    directionView=false;
    if(!catalog[next]){redraw();announce('Contexto comercial sin confirmar: solo datos generales autorizados.',true);return;}
    setSegment(next);
    if(!fromDirection && previous!==next && canEdit()){
      suggestions=collectSuggestions(previous,next,before,profileData());
    }
    redraw();
  }
  el('advisorChannel').onchange=switchChannel;
  el('masterSegment').onchange=switchChannel;
  ['scopeScenario','supportPermission'].forEach(id=>el(id).onchange=()=>{if(confirmLeave())redraw();});
  el('commercialSave').onclick=saveCommercial;
  el('commercialCancel').onclick=()=>{if(confirmLeave())redraw();};
  function showDirection(show){
    directionView=show;
    setSegment(show?'empresas':accountProfile());
    redraw();
  }
  el('directionBack').onclick=()=>{if(confirmLeave())showDirection(false);};
  el('openDirection').onclick=()=>{if(isCompany()&&confirmLeave())showDirection(true);};
  el('networkDemo').onchange=event=>{networkDemo=event.target.checked;announce(networkDemo?'Conexión disponible. Puedes reintentar el guardado.':'Sin conexión. La captura se conserva en esta pantalla, sin guardar.');};
  el('expireSession').onclick=()=>{sessionExpired=true;el('resumeSession').hidden=true;announce('Sesión vencida (simulación). Al guardar se pedirá iniciar sesión de nuevo sobre esta pantalla.');};
  el('resumeSession').onclick=()=>openSessionDialog(pendingRetry);
  el('noAgendaAccess').onchange=()=>redraw();
  el('clientScenario').onchange=event=>{
    const value=event.target.value;if(!confirmLeave()){event.target.value=scenario;return;}scenario=value;
    el('clientState').textContent=value==='inactive'?'Cliente inactivo · solo consulta. No equivale al Estatus comercial Perdido.':'';
    redraw();
  };
  el('profileConflict').onclick=()=>{
    const key=profileContext(),before=clone(profileData()),after=clone(before);const index=catalog[segment()].findIndex(q=>q.t==='single');
    if(index>=0)after[index]=catalog[segment()][index].options.find(x=>x!==before[index])||'';
    if(mobile)dataStore[currentKey()]=after;else store[window.key()]=after;
    recordChange(key,'Perfil · otro usuario (demo)',before,after,{...Object.fromEntries(catalog[segment()].map((q,i)=>[i,q.q])),PERFIL_PUESTO_DECISOR:'Puesto del decisor'});renderAudit();announce('Otro usuario guardó una revisión de Perfil en este contexto (demo). Información adicional no entra en conflicto.');
  };
  el('commercialConflict').onclick=()=>{const before=clone(saved()),after={...before,plan:'Propuesta actualizada por Supervisor (demo)'};records.set(context(),after);recordChange(context()+':Información adicional','Información adicional · otro usuario (demo)',before,after);renderAudit();announce('Otro usuario guardó Información adicional (demo). El Perfil sigue siendo independiente.');};
  el('confirmProfileConflict').onclick=saveProfile;
  let previousDirection=el('direction').value;
  el('direction').onchange=()=>{if(confirmLeave()){previousDirection=el('direction').value;showDirection(true);}else el('direction').value=previousDirection;};
  let previousRole=role();el('role').onchange=()=>{const next=role();if(!confirmLeave()){el('role').value=previousRole;return;}previousRole=next;redraw();};
  ['KAM','Telemarketing'].forEach(value=>{if(![...el('role').options].some(o=>o.value===value))el('role').add(new Option(value,value));});
  if(mobile){
    render=redraw;
    const originalOpenClient=openClient;
    openClient=id=>{
      editing=false;commercialDraft=null;directionView=false;suggestions=[];
      const previousClient=client();
      originalOpenClient(id);
      if(client()!==previousClient)for(const id of ['sameEstablishment','sameDecisor','sameScope'])el(id).checked=false;
      const currentSegment=segment();
      el('masterSegment').value=currentSegment==='Moto part'?'Refa':currentSegment;
      el('advisorChannel').value=(params.get('clientId')===client()?params.get('advisorSegment'):'')||activeCustomer.diagnosisChannel||currentSegment;
      confirmedChannel=advisorChannel();confirmedMaster=masterSegment();
      historyOpen=false;
      setSegment(accountProfile());
      redraw();
    };
    toggleEdit=beginProfile;saveEdit=saveProfile;cancelEdit=()=>{if(confirmLeave())redraw();};
    const oldSegment=segment();let previousSegment=oldSegment;
    changeSegment=()=>{const next=segment();if(!confirmLeave()){el('segment').value=previousSegment;return;}previousSegment=next;directionView=false;redraw();};
  }else{
    draw=()=>{originalRender();decorateProfile();renderCommercial();};
    toggleEdit=()=>editing?saveProfile():beginProfile();cancelEdit=()=>{if(confirmLeave())redraw();};
  }
  window.addEventListener('beforeunload',event=>{if(dirty()){event.preventDefault();event.returnValue='';}});
  // Guard navigation before existing inline handlers, including mobile list/detail routes.
  document.addEventListener('click',event=>{
    const target=event.target.closest('[onclick],a');if(!target)return;
    if(/goSearch|showScreen|openClient|openDiagnosis|show\(|location|href/.test(target.getAttribute('onclick')||target.getAttribute('href')||'')){
      if(!confirmLeave()){event.preventDefault();event.stopImmediatePropagation();}
    }
  },true);
  window.addEventListener('offline',()=>announce('Sin conexión. Los cambios no se guardan; conservamos la captura mientras esta pantalla esté abierta.',true));
  window.addEventListener('online',()=>announce('Conexión recuperada. Puedes reintentar Guardar.'));
  if([...el('role').options].some(o=>o.value===params.get('role')))el('role').value=params.get('role');
  switchChannel();
})();
