// Pruebas del dominio de Parque vehicular (spec SDD 2026-11-06-parque-vehicular). Uso: node scripts/test-fleet.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const Module = require('node:module');
const ts = require('typescript');
const path = require('node:path');
const filename = path.resolve(__dirname, '../features/parqueVehicular/domain/fleet.ts');
const compiled = ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true, resolveJsonModule: true } });
const mod = new Module(filename, module);
mod.filename = filename;
mod.paths = Module._nodeModulePaths(path.dirname(filename));
mod._compile(compiled.outputText, filename);
const f = mod.exports;
const today = new Date('2026-11-12T12:00:00Z');
const F = (x) => ({ ...f.EMPTY_FORM, ...x });

// Catálogo de las listas de Salesforce, 24-nov-2026 (clar. 23, 26, 27)
assert.equal(f.TYPES.length, 27, '27 tipos de Salesforce');
assert.ok(f.TYPES.includes('MC V - Combustión interna, llanta neumática'));
assert.equal(f.MOTORS.length, 110, '111 motores de la matriz menos OTRO');
assert.equal(f.brandsFor('REMOLQUE - JAULA').length, 0, 'Tipo sin catálogo verificado');
// Carrocería solo en autobús y por tipo; modelo de carrocería por carrocería (clar. 21, 25)
assert.equal(f.bodiesFor('Servicio pesado').length, 0);
assert.equal(f.bodiesFor('Autobús- Transporte foráneo o de turismo').length, 14);
assert.ok(f.bodyModelsFor('Autobús- Transporte foráneo o de turismo', 'MARCOPOLO').includes('PARADISO G8 1200'));
// Modelo: en Salesforce depende solo de la marca; la separación por tipo (clar. 24) espera la clasificación de Empresas
assert.ok(f.modelsFor('Autobús- Transporte foráneo o de turismo', 'VOLVO').includes('B11R'));
assert.deepEqual(f.modelsFor('Autobús- Transporte foráneo o de turismo', 'VOLVO'), f.modelsFor('Servicio pesado', 'VOLVO'), 'Misma lista de la marca en cualquier tipo');
assert.equal(f.modelsFor('Servicio pesado', 'VOLVO').length, 34);
assert.ok(f.modelsFor('Autobús BTR/Articulado transporte público', 'DINA').length > 0, 'DINA ya trae modelos');
// Servicio ligero y mediano ya traen marcas; solo 7 remolques quedan sin catálogo
assert.equal(f.brandsFor('Servicio ligero – Utilitario operativo').length, 19);
assert.equal(f.brandsFor('Servicio mediano').length, 6);
assert.equal(f.TYPES_WITHOUT_CATALOG.length, 7);
// Modelos de carrocería de las 14 carrocerías
assert.ok(f.bodyModelsFor('Autobús- Transporte foráneo o de turismo', 'AYCO').length > 0);

// Universo por rol: la cartera es por Cliente y alcanza todas sus Direcciones (clar. 9, 34, 43, 49)
assert.deepEqual(f.universe('asesor', '529').map(a => a.id), ['529-BASE', '529-D1', '529-MTY'], 'Cliente en la cartera: todas sus Direcciones');
assert.equal(f.universe('gerente', '529').length, 3, 'Gerente: los Clientes de la cartera de sus asesores');
assert.equal(f.inUniverse('asesor', '999'), false, 'Cliente fuera de la cartera');
assert.equal(f.ADDRESSES.some(a => 'sellerId' in a), false, 'La Dirección no tiene vendedor');
assert.equal(f.universe('kam', '529').length, 3);
assert.equal(f.universe('soporte', '529').length, 3);
const mty = f.ADDRESSES.find(a => a.id === '529-MTY'), base = f.ADDRESSES.find(a => a.id === '529-BASE');
assert.equal(f.canRegister('asesor', base), true);
assert.equal(f.canRegister('admin', base), false, 'Solo el asesor registra');
assert.equal(f.canRegister('asesor', mty), true, 'Cliente con dos asesores: Pedro registra también en BASE MONTERREY');
assert.equal(f.canEdit('admin', mty), true);
assert.equal(f.canEdit('kam', base), false);

// Validación (clar. 3, 7, 44)
const bus = F({ type: 'Autobús- Transporte foráneo o de turismo', brand: 'VOLVO', model: 'B11R', body: 'MARCOPOLO', bodyModel: 'PARADISO G8 1200', units: '8' });
assert.deepEqual(f.validateFleet(bus, today), {});
assert.deepEqual(f.validateFleet({ ...bus, body: '', bodyModel: '' }, today), {}, 'Carrocería opcional');
for (const units of ['', '0', '-3', '2.5', 'abc']) assert.ok(f.validateFleet({ ...bus, units }, today).units, `unidades ${units}`);
assert.ok(f.validateFleet({ ...bus, from: '218' }, today).from, 'Año de tres dígitos');
assert.ok(f.validateFleet({ ...bus, to: '2027' }, today).to, 'Año futuro');
assert.deepEqual(f.validateFleet({ ...bus, from: '1018' }, today), {}, 'Sin año mínimo');
assert.ok(f.validateFleet({ ...bus, from: '2020', to: '2015' }, today).from, 'Inicial posterior al final');
assert.ok(f.validateFleet({ ...bus, brand: f.OTRO, brandText: '  ', model: f.OTRO, modelText: 'X' }, today).brandText, '«Otro» sin texto');
assert.deepEqual(f.validateFleet({ ...bus, brand: f.OTRO, brandText: 'Fruehauf', model: f.OTRO, modelText: 'X' }, today), {});
assert.ok(f.validateFleet({ ...bus, brand: 'KENWORTH' }, today).brand, 'Marca de otro tipo');

// Textos y límites C-1 a C-6 (clar. 50 a 55)
assert.equal(f.validateFleet({ ...bus, units: '' }, today).units, 'Este dato es obligatorio.');
assert.equal(f.validateFleet({ ...bus, type: '' }, today).type, 'Este dato es obligatorio.');
assert.equal(f.validateFleet({ ...bus, from: '218' }, today).from, 'Captura el año con cuatro dígitos.');
assert.equal(f.validateFleet({ ...bus, to: '2027' }, today).to, 'El año no puede ser posterior a 2026.');
assert.equal(f.validateFleet({ ...bus, model: 'T680' }, today).model, 'Modelo «T680» ya no está disponible en el catálogo.');
assert.equal(f.yearsLabel({ from: '2019', to: '' }), '2019', 'Solo uno de los dos años');
assert.equal(f.yearsLabel({ from: '', to: '2019' }), '2019');
assert.equal(f.yearsLabel({ from: '2019', to: '2019' }), '2019');
assert.equal(f.yearsLabel({ from: '2018', to: '2020' }), '2018–2020');
assert.equal(f.yearsLabel({ from: '', to: '' }), '—');
assert.equal(f.JUSTIFICATION_MAX, 300);
assert.equal(f.SESSION_MAX, 100);
const gone = f.saveDrafts([{ ...bus, model: 'T680', tempId: 'S1', justification: '' }], [], '529-D1', 'Pedro', today).results[0];
assert.equal(gone.ok, false); assert.equal(gone.reason, 'Modelo «T680» ya no está disponible en el catálogo.');

// Limpieza por rama (clar. 25, 39)
const changed = f.applyChange(bus, 'brand', 'SCANIA');
assert.equal(changed.model, '');
assert.equal(changed.body, 'MARCOPOLO', 'Cambiar la marca conserva la carrocería');
assert.equal(f.applyChange(bus, 'body', 'IRIZAR').bodyModel, '');
assert.equal(f.applyChange(bus, 'brand', f.OTRO).model, '', 'Marca «Otro»: el modelo queda vacío y es opcional (clar. 108)');
// Modelo opcional cuando la marca no tiene modelos o es «Otro» (clar. 108)
const remolque = F({ type: 'REMOLQUE - CAJA SECA', brand: 'Great Dane', units: '2' });
assert.equal(f.modelRequired(remolque), false); assert.deepEqual(f.validateFleet(remolque, today), {}, 'Marca sin modelos: sin modelo es válido');
assert.deepEqual(f.validateFleet(F({ type: 'REMOLQUE - JAULA', brand: f.OTRO, brandText: 'Fruehauf', units: '1' }), today), {}, 'Marca «Otro»: sin modelo es válido');
assert.equal(f.validateFleet({ ...bus, model: '' }, today).model, 'Este dato es obligatorio.', 'Con modelos en el catálogo sigue obligatorio');
assert.equal(f.coincide(remolque, { ...remolque, model: f.OTRO, modelText: '53 pies' }), true, 'Modelo vacío cuenta como posible coincidencia');
// Orden alfabético (clar. 73) y folios desde 10000
const vb = f.brandsFor('Servicio pesado'); assert.deepEqual(vb, [...vb].sort((x, y) => x.localeCompare(y, 'es', { sensitivity: 'base', numeric: true })));
assert.equal(f.nextFolio(f.INITIAL_FLEETS), '10006'); assert.equal(f.typeFamily('MC V - Combustión interna, llanta neumática'), 'Montacargas');
assert.equal(f.applyChange(bus, 'type', 'Servicio pesado').body, '');

// Coincidencias (clar. 2, 16, 35)
const k = F({ type: 'Servicio pesado', brand: 'VOLVO', model: 'FH460', from: '2018', to: '2021', units: '12' });
assert.equal(f.coincide(k, { ...k, from: '2020', to: '2023' }), true, 'Años que se cruzan');
assert.equal(f.coincide(k, { ...k, from: '2022', to: '2024' }), false, 'Rangos seguidos o separados');
assert.equal(f.coincide(k, { ...k, from: '', to: '' }), true, 'Sin años cuenta como posible coincidencia');
assert.equal(f.coincide({ ...k, motor: 'D13' }, k), true, 'Motor vacío en uno');
assert.equal(f.coincide({ ...k, motor: 'D13' }, { ...k, motor: 'D11' }), false);
const o1 = F({ type: 'REMOLQUE - JAULA', brand: f.OTRO, brandText: 'Fruehauf', model: f.OTRO, modelText: 'Jaula', units: '1' });
assert.equal(f.coincide(o1, { ...o1, brandText: ' fruehauf ' }), true, '«Otro» sin mayúsculas ni espacios');
const drafts = [{ ...k, tempId: 'S1', justification: '' }, { ...k, tempId: 'S2', justification: '' }];
const conflicts = f.reviewConflicts(drafts, []);
assert.equal(f.needsResolution(conflicts[0]), false);
assert.equal(f.needsResolution(conflicts[1]), true, 'Coincidencia dentro de la sesión');
assert.equal(f.needsResolution(f.reviewConflicts([{ ...drafts[1], justification: 'son nuevas' }], [])[0]), false);

// Guardado parcial y folio (clar. 1)
const saved = f.saveDrafts([{ ...k, tempId: 'S1', justification: '' }, { ...k, units: '0', tempId: 'S2', justification: '' }], f.INITIAL_FLEETS, '529-BASE', 'Pedro', today);
assert.equal(saved.results[0].ok, true);
assert.equal(saved.results[1].ok, false);
assert.equal(saved.results[0].group.id, '10006');
assert.equal(saved.groups.length, f.INITIAL_FLEETS.length + 1);

// Reporte de «Otro» y reasignación (clar. 31, 42, 44)
const report = f.otroReport(f.INITIAL_FLEETS);
const fr = report.find(r => r.field === 'brand' && r.type === 'REMOLQUE - CAJA SECA');
assert.equal(fr.count, 2, '«Hyundai» y «hyundai » en una fila');
assert.ok(f.reassignOptions(fr).includes('Hyndai'), 'Se reasigna a la etiqueta de Salesforce');
const reassigned = f.reassign(f.INITIAL_FLEETS, fr, 'Hyndai', 'Carla', today);
const g = reassigned.find(x => x.id === '10002');
assert.equal(g.brand, 'Hyndai');
assert.equal(g.originals[0].value, 'Otro · Hyundai');
assert.equal(g.lastSurvey, f.INITIAL_FLEETS.find(x => x.id === '10002').lastSurvey, 'Reasignar no renueva el levantamiento');

// Modificar: solo el asesor renueva el levantamiento (clar. 37)
const g0 = f.INITIAL_FLEETS[1];
assert.notEqual(f.editGroup(g0, { ...g0, units: '8' }, 'vendió 2', 'asesor', today).lastSurvey, g0.lastSurvey);
assert.equal(f.editGroup(g0, { ...g0, units: '8' }, 'corrección', 'admin', today).lastSurvey, g0.lastSurvey);
// Rastro de cada edición y autor de la última (clar. 83 y 84)
const e1 = f.editGroup(g0, { ...g0, units: '14' }, 'conteo corregido', 'asesor', today, { by: 'Pedro Ramírez' });
const e2 = f.editGroup(e1, { ...e1, units: '12' }, 'dato duplicado', 'admin', today, { by: 'Carla' });
assert.equal(e2.edits.length, 2, 'Se guardan las dos ediciones');
assert.equal(e2.edits[0].before.units, '10'); assert.equal(e2.edits[1].before.units, '14');
assert.equal(e2.editedBy, 'Carla'); assert.equal(e2.editReason, 'dato duplicado');
// Justificación al editar un grupo que ya coincidía (clar. 87)
const twin = { ...g0, id: '00199', justification: 'son unidades nuevas de 2023' };
assert.equal(f.needsEditJustification(twin, { ...twin, units: '3' }, [g0]), false, 'Solo unidades: no pide justificación');
assert.equal(f.editGroup(twin, { ...twin, units: '3' }, 'conteo', 'asesor', today, { others: [g0] }).justification, 'son unidades nuevas de 2023');
assert.equal(f.needsEditJustification(twin, { ...twin, from: '2020' }, [g0]), true, 'Cambian los años y sigue coincidiendo');
assert.equal(f.editGroup(twin, { ...twin, from: '2020' }, 'años', 'asesor', today, { others: [g0], justification: 'otra flota' }).justification, 'otra flota');
assert.equal(f.editGroup(twin, { ...twin, model: 'FH460' }, 'modelo', 'asesor', today, { others: [] }).justification, '', 'Deja de coincidir: se quita');
assert.equal(f.REASON_MAX, 300);

assert.equal(f.validStoredFleets(f.INITIAL_FLEETS), true);
assert.equal(f.validStoredFleets([{ id: 'incompleto' }]), false);
console.log('Pruebas de Parque vehicular aprobadas: catálogo, roles, validación, limpieza, coincidencias, guardado, reporte y modificación.');

// Orden de los 27 tipos por familia, con MC VI antes que MC VII (clar. 47)
const i6 = f.TYPES.findIndex(t => t.startsWith('MC VI ')), i7 = f.TYPES.findIndex(t => t.startsWith('MC VII'));
assert.ok(i6 >= 0 && i6 + 1 === i7, 'MC VI va justo antes que MC VII');
assert.equal(JSON.stringify(require('../public/parque-vehicular-catalog.json').tipos), JSON.stringify(f.TYPES), 'Escritorio y móvil con el mismo orden');
console.log('Orden de tipos verificado.');
