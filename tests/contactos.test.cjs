const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),ts=require('typescript');
const src=ts.transpileModule(fs.readFileSync('features/contactos/domain/contactos.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;
const sb={exports:{},Date,Math,Set,console};vm.runInNewContext(src,sb);const m=sb.exports;
const s0=m.INITIAL_STATE;const ids=l=>[...l.map(c=>c.id)];let n=0;const ok=()=>{n++;};
// Vista de BASE OPERATIVA: decisores primero; sin dirección aparte (clar. 12).
let v=m.addressView(s0,'529','529-BASE');
assert.deepEqual(ids(v.here),['C1','C2']);ok();
assert.deepEqual(ids(v.withoutAddress).sort(),['C3','C4','C6']);ok();
// Lista del Cliente: principal, decisores, demás (clar. 40).
assert.deepEqual(ids(m.sortClientList(m.customerContacts(s0,'529'))).slice(0,3),['C3','C5','C1']);ok();
// Asociar con buscador: sin mayúsculas ni acentos; vacíos (clar. 40, 45).
let c=m.associateCandidates(s0,'529','529-BASE','nuÑ');assert.deepEqual(ids(c.matches),['C3']);ok();
assert.equal(m.associateCandidates(s0,'529','529-BASE','xyz').matches.length,0);ok();
let all=s0;for(const x of m.customerContacts(s0,'529'))all=m.associate(all,x.id,'529-MTY');
assert.equal(m.associateCandidates(all,'529','529-MTY','').outside.length,0);ok();
// Faltantes del heredado, incluido el teléfono de 8 dígitos (clar. 6, 11).
assert.deepEqual([...m.missing(s0.contacts.find(x=>x.id==='C4'))],['Área de contacto','Correo']);ok();
assert.ok(m.missing(s0.contacts.find(x=>x.id==='C7')).includes('Teléfono de 10 dígitos'));ok();
// Validación: obligatorios, Nombre 50, cada fila con teléfono y correo, fila extra vacía ignorada.
const bad=m.validate({name:' ',area:'',rows:[{number:'',ext:'',email:''}]});assert.ok(bad.name&&bad.area&&bad.rows[0].number&&bad.rows[0].email);ok();
assert.equal(m.validate({name:'x'.repeat(51),area:'Compras',rows:[{number:'3312345678',ext:'',email:'a@b.mx'}]}).name,'Max. 50 caracteres');ok();
assert.ok(m.validate({name:'Luis',area:'Compras',rows:[{number:'3312345678',ext:'',email:'a@b.mx'},{number:'3312345679',ext:'',email:''}]}).rows[1].email);ok();
assert.equal(m.hasErrors(m.validate({name:'Luis',area:'Compras',rows:[{number:'3312345678',ext:'',email:'a@b.mx'},{number:'',ext:'',email:''}]})),false);ok();
// Coincidencias: mismo teléfono o correo en el mismo Cliente (clar. C2-2, C2-3).
assert.deepEqual(ids(m.coincidences(s0,'529',[{number:'3312345678',ext:'',email:''}])),['C1']);ok();
assert.deepEqual(ids(m.coincidences(s0,'529',[{number:'',ext:'',email:'PNUNEZ@transportesdemo.mx'}])),['C3']);ok();
assert.equal(m.coincidences(s0,'418',[{number:'3312345678',ext:'',email:''}]).length,0);ok();
// Alta desde la dirección queda asociada; con motivo queda en auditoría (clar. 10, C2-4).
let s=m.createContact(s0,'529',{name:'Nuevo',area:'Compras',decides:false,group:'Flotilla Norte',rows:[{number:'3312345678',ext:'',email:'n@x.mx'}]},'529-D1','Es la hija');
const nuevo=s.contacts.at(-1);assert.equal(m.activeFor(s,nuevo.id)[0].addressId,'529-D1');ok();
assert.equal(s.audit[0].action,'Crear de todos modos');ok();
// El Grupo no se edita (clar. 43).
s=m.updateContact(s,nuevo.id,{name:'Nuevo',area:'Gerencia',decides:true,rows:nuevo.rows,group:'Otro grupo'});assert.equal(s.contacts.at(-1).group,'Flotilla Norte');ok();
// Asociar no duplica; volver a asociar crea otro periodo (clar. 14, 15).
const before=s.associations.length;s=m.associate(s,'C1','529-BASE');assert.equal(s.associations.length,before);ok();
const a2=s.associations.find(a=>a.contactId==='C1'&&a.addressId==='529-D1');s=m.inactivate(s,a2.id,'Cambió de dirección');s=m.associate(s,'C1','529-D1');
assert.equal(s.associations.filter(a=>a.contactId==='C1'&&a.addressId==='529-D1').length,2);ok();
// Dirección inactiva y eliminación dejan histórico (clar. 8, 27, 28).
s=m.inactivateAddress(s0,'529-BASE');assert.ok(s.associations.filter(a=>a.addressId==='529-BASE').every(a=>a.to&&a.reason==='Dirección inactiva'));ok();
let e=m.deleteContact(s0,'C1');assert.ok(e.associations.filter(a=>a.contactId==='C1').every(a=>a.reason==='Contacto eliminado'));ok();
assert.equal(m.deleteContact(s0,'C3'),s0);ok();
// Crédito: cada consulta queda registrada; con otro rol no (clar. C2-23).
assert.equal(m.auditConsult({...s0,role:'credito'},'Cliente 529').audit.length,1);ok();
assert.equal(m.auditConsult(s0,'Cliente 529').audit.length,0);ok();
console.log(n+' verificaciones de contactos por dirección: OK');
