/**
 * Contactos por dirección (SPEC-F2-006), prototipo.
 * Reglas de los cambios SDD `2026-11-19-contactos-por-direccion` (cambio 1) y
 * `2026-11-20-contactos-persona-y-migracion` (cambio 2) del repo epico-movil, rama
 * `spec-f1/1.0.0-contactos-por-direccion`. «clar. N» = fila N de clarifications.md del cambio 1;
 * «clar. C2-N», del cambio 2. Si el prototipo y la spec no coinciden, manda la spec.
 */

export type Phone = { number: string; ext: string; email: string };
export type Contact = {
  id: string;
  customerId: string;
  name: string;
  /** Vacío en contactos registrados antes del cambio (heredados). */
  area: string;
  /** «Decide la compra»: del Contacto, no de cada Asociación (clar. 5). */
  decides: boolean;
  rows: Phone[];
  createdAt: string;
  /** Contacto principal del cliente: como hoy, no se elimina (clar. 28). */
  principal?: boolean;
  /** Fecha de eliminación; el registro se conserva para el histórico (clar. 27). */
  deleted?: string;
  /** Grupo elegido al dar de alta, del catálogo del vendedor; después solo se ve (clar. 43). */
  group?: string;
};
export type Association = {
  id: string;
  contactId: string;
  addressId: string;
  from: string;
  /** Vacío mientras está vigente. */
  to: string;
  reason: string;
  by: string;
  /** Asociación creada por la asociación inicial (clar. 9). */
  bulk: boolean;
};
export type AuditEntry = { at: string; by: string; action: string; detail: string };
/** Permiso simulado: no es parte del producto. */
export type SimRole = 'edit' | 'read' | 'credito';
export type ContactsState = { contacts: Contact[]; associations: Association[]; inactiveAddresses: string[]; audit: AuditEntry[]; role: SimRole };

/** Opciones vigentes; las mantiene Datos Maestros (clar. 22). */
export const AREAS = ['Administración', 'Compras', 'Contabilidad', 'Gerencia', 'Recepción'];
/** Catálogo de Grupos del vendedor en sesión (dato de ejemplo; hoy se pide por cliente–vendedor). */
export const GROUPS = ['Flotilla Norte', 'Compras corporativas', 'Talleres aliados'];
/** Vendedor de la fila cliente–vendedor por la que se entró al Cliente: decide el catálogo de Grupos (clar. 52 y 53). Simulado. */
export const ROW_SELLER = 'LUIS GALVÁN';
export const REASONS = ['Ya no trabaja ahí', 'Cambió de dirección', 'Dato capturado por error', 'Otro'];
export const SYSTEM_REASON = 'Dirección inactiva';
export const DELETED_REASON = 'Contacto eliminado';
export const OTHER_REASON_MAX = 200;
export const CREATE_REASON_MAX = 200;
export const NAME_MAX = 50;
export const USER = 'Luis Galván';
export const CREDIT_USER = 'Rosa (Crédito)';

export const MSG = {
  added: 'Contacto agregado a la dirección.',
  associated: 'Contacto asociado a esta dirección.',
  emptyAddress: 'Esta dirección no tiene contactos vigentes.',
  pendingClient: 'Este cliente tiene contactos que aún no están asociados a ninguna dirección. Revísalos para asociarlos.',
  noAddress: 'Este contacto todavía no está asociado a una dirección.',
  required: 'Este dato es obligatorio. Complétalo para guardar los cambios.',
  nameMax: 'Max. 50 caracteres',
  areaMissing: 'Selecciona una opción de la lista. Si falta alguna, solicítala al equipo responsable.',
  invalidAddress: 'No podemos agregar contactos porque la dirección no tiene un cliente válido. Repórtalo a Datos Maestros para corregirla.',
  saveError: 'No pudimos guardar el vínculo. Conservamos tus datos; revisa el elemento señalado.',
  nothingToAssociate: 'Todos los contactos del cliente ya están en esta dirección.',
  noResults: (q: string) => `No encontramos contactos con «${q}».`,
  inactiveAddress: 'Esta dirección está inactiva: no se pueden agregar ni asociar contactos.',
  emptyHistory: 'Esta dirección no tiene contactos en su histórico.',
  noActiveAddresses: 'Este cliente no tiene direcciones activas.',
  coincidence: 'Ya existe un contacto con este teléfono o correo.',
  createReason: 'Escribe por qué es un contacto distinto.',
  noAccess: 'No tienes acceso a este cliente.',
};
export const DECIDES_LABEL = 'Decide la compra';

const d = (s: string) => new Date(s).toISOString();
export const INITIAL_STATE: ContactsState = {
  contacts: [
    { id: 'C1', customerId: '529', name: 'Laura Méndez Ortiz', area: 'Compras', decides: true, group: 'Flotilla Norte', rows: [{ number: '3312345678', ext: '', email: 'compras@transportesdemo.mx' }, { number: '3336001234', ext: '105', email: 'lmendez@transportesdemo.mx' }], createdAt: d('2025-03-10T10:00') },
    { id: 'C2', customerId: '529', name: 'Ricardo Salas', area: 'Recepción', decides: false, rows: [{ number: '3336001200', ext: '101', email: 'recepcion@transportesdemo.mx' }], createdAt: d('2025-06-02T12:00') },
    { id: 'C3', customerId: '529', name: 'Patricia Núñez', principal: true, area: '', decides: false, rows: [{ number: '3398765432', ext: '', email: 'pnunez@transportesdemo.mx' }], createdAt: d('2022-08-15T09:00') },
    { id: 'C4', customerId: '529', name: 'COMPRAS', area: '', decides: false, rows: [{ number: '3336001000', ext: '', email: '' }], createdAt: d('2021-01-20T09:00') },
    { id: 'C5', customerId: '529', name: 'Jorge Treviño Garza', area: 'Gerencia', decides: true, rows: [{ number: '8187654321', ext: '', email: 'jtrevino@transportesdemo.mx' }], createdAt: d('2024-11-05T16:00') },
    { id: 'C6', customerId: '529', name: 'Ana Ruiz', area: 'Administración', decides: false, rows: [{ number: '3311112222', ext: '', email: 'aruiz@transportesdemo.mx' }], createdAt: d('2024-02-01T11:00') },
    { id: 'C7', customerId: '529', name: 'Mario Esquivel', area: 'Compras', decides: false, rows: [{ number: '36001234', ext: '', email: 'mesquivel@transportesdemo.mx' }], createdAt: d('2020-05-11T10:00') },
  ],
  associations: [
    { id: 'A1', contactId: 'C1', addressId: '529-BASE', from: d('2026-11-16T09:00'), to: '', reason: '', by: USER, bulk: false },
    { id: 'A2', contactId: 'C1', addressId: '529-D1', from: d('2026-11-16T09:05'), to: '', reason: '', by: USER, bulk: false },
    { id: 'A3', contactId: 'C2', addressId: '529-BASE', from: d('2026-11-16T09:10'), to: '', reason: '', by: USER, bulk: false },
    { id: 'A4', contactId: 'C5', addressId: '529-MTY', from: d('2026-11-16T09:15'), to: '', reason: '', by: 'Yuridia Torres', bulk: false },
    { id: 'A5', contactId: 'C6', addressId: '529-D1', from: d('2026-11-16T09:20'), to: d('2026-11-18T13:00'), reason: 'Ya no trabaja ahí', by: USER, bulk: false },
    { id: 'A6', contactId: 'C7', addressId: '529-D1', from: d('2026-11-16T09:25'), to: '', reason: '', by: USER, bulk: true },
  ],
  inactiveAddresses: [],
  audit: [],
  role: 'edit',
};

export const isActive = (a: Association) => !a.to;
export const activeFor = (s: ContactsState, contactId: string) => s.associations.filter(a => a.contactId === contactId && isActive(a));
export const customerContacts = (s: ContactsState, customerId: string) => s.contacts.filter(c => c.customerId === customerId && !c.deleted);
const norm = (v: string) => v.normalize('NFD').replace(/[̀-ͯ]/g, '').toLocaleLowerCase('es').trim();

/** Lista de una Dirección: primero quien decide la compra y después por nombre (clar. 12). */
export const sortContacts = (list: Contact[]) => [...list].sort((a, b) => Number(b.decides) - Number(a.decides) || a.name.localeCompare(b.name, 'es'));
/** Lista del Cliente: principal, luego quienes deciden la compra, luego los demás, cada grupo por nombre (clar. 40). */
export const sortClientList = (list: Contact[]) => [...list].sort((a, b) => Number(!!b.principal) - Number(!!a.principal) || Number(b.decides) - Number(a.decides) || a.name.localeCompare(b.name, 'es'));

export function addressView(s: ContactsState, customerId: string, addressId: string) {
  const all = customerContacts(s, customerId);
  const here = sortContacts(all.filter(c => activeFor(s, c.id).some(a => a.addressId === addressId)));
  const withoutAddress = sortContacts(all.filter(c => activeFor(s, c.id).length === 0));
  const history = s.associations.filter(a => a.addressId === addressId && !isActive(a)).sort((a, b) => b.to.localeCompare(a.to));
  return { here, withoutAddress, history };
}

/** «Asociar a esta dirección»: Contactos del Cliente que no están en ella, filtrados por nombre sin mayúsculas ni acentos (clar. 40, 45). */
export function associateCandidates(s: ContactsState, customerId: string, addressId: string, query: string) {
  const outside = sortClientList(customerContacts(s, customerId).filter(c => !activeFor(s, c.id).some(a => a.addressId === addressId)));
  const q = norm(query);
  return { outside, matches: q ? outside.filter(c => norm(c.name).includes(q)) : outside };
}

/** Faltantes de un contacto heredado: se señalan al consultar y se exigen al editar (clar. 6, 11). */
export function missing(c: Contact): string[] {
  const m: string[] = [];
  if (!c.area) m.push('Área de contacto');
  if (!c.rows.some(r => r.email.trim())) m.push('Correo');
  if (c.rows.some(r => r.number && r.number.replace(/\D/g, '').length !== 10)) m.push('Teléfono de 10 dígitos');
  return m;
}

export type FormErrors = { name?: string; area?: string; rows?: { number?: string; ext?: string; email?: string }[] };
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const blankRow = (r: Phone) => !r.number && !r.ext && !r.email.trim();
/**
 * Como hoy: Nombre de hasta 50; cada fila con teléfono de 10 dígitos y correo; extensión opcional de
 * hasta 5. Más el área de la lista (clar. 6, 11, 16, 38, 45). Una fila extra vacía se ignora.
 */
export function validate(form: Pick<Contact, 'name' | 'area' | 'rows'>): FormErrors {
  const e: FormErrors = {};
  if (!form.name.trim()) e.name = MSG.required;
  else if (form.name.trim().length > NAME_MAX) e.name = MSG.nameMax;
  if (!form.area) e.area = MSG.areaMissing;
  const rows = form.rows.map((r, i) => {
    const re: { number?: string; ext?: string; email?: string } = {};
    if (i > 0 && blankRow(r)) return re;
    const digits = r.number.replace(/\D/g, '');
    if (!digits) re.number = MSG.required;
    else if (digits.length !== 10) re.number = 'El teléfono debe tener 10 dígitos.';
    if (r.ext && !/^\d{1,5}$/.test(r.ext)) re.ext = 'Máx. 5 dígitos.';
    if (!r.email.trim()) re.email = MSG.required;
    else if (!EMAIL.test(r.email.trim())) re.email = 'Revisa el formato del correo.';
    return re;
  });
  if (rows.some(r => Object.keys(r).length)) e.rows = rows;
  return e;
}
export const hasErrors = (e: FormErrors) => !!(e.name || e.area || e.rows);

/** Coincidencia: Contacto del mismo Cliente con el mismo teléfono de 10 dígitos o el mismo correo, sin distinguir mayúsculas (clar. C2-2, C2-3). */
export function coincidences(s: ContactsState, customerId: string, rows: Phone[], excludeId?: string) {
  const phones = new Set(rows.map(r => r.number.replace(/\D/g, '')).filter(p => p.length === 10));
  const emails = new Set(rows.map(r => r.email.trim().toLocaleLowerCase('es')).filter(Boolean));
  if (!phones.size && !emails.size) return [];
  return sortClientList(customerContacts(s, customerId).filter(c => c.id !== excludeId && c.rows.some(r =>
    phones.has(r.number.replace(/\D/g, '')) || (r.email.trim() && emails.has(r.email.trim().toLocaleLowerCase('es'))))));
}

let seq = 0;
const id = (p: string) => `${p}-${Date.now().toString(36)}-${(seq++).toString(36)}`;
const audit = (s: ContactsState, action: string, detail: string, by = USER): AuditEntry[] => [{ at: new Date().toISOString(), by, action, detail }, ...s.audit].slice(0, 50);
const cleanRows = (rows: Phone[]) => rows.filter((r, i) => i === 0 || !blankRow(r));
type Form = Pick<Contact, 'name' | 'area' | 'decides' | 'rows'> & { group?: string };

/** Alta: desde la Dirección queda asociada; desde el Cliente, «Sin dirección asociada» (clar. 10). Con coincidencias exige motivo (clar. C2-4). */
export function createContact(s: ContactsState, customerId: string, form: Form, addressId?: string, createReason?: string): ContactsState {
  const now = new Date().toISOString();
  const contact: Contact = { id: id('C'), customerId, ...form, name: form.name.trim(), rows: cleanRows(form.rows), createdAt: now, principal: customerContacts(s, customerId).length === 0 };
  const associations = addressId ? [...s.associations, { id: id('A'), contactId: contact.id, addressId, from: now, to: '', reason: '', by: USER, bulk: false }] : s.associations;
  const log = createReason ? audit(s, 'Crear de todos modos', `${contact.name} · motivo: ${createReason}`) : audit(s, 'Alta', contact.name);
  return { ...s, contacts: [...s.contacts, contact], associations, audit: log };
}

/** El Grupo no se edita: se conserva el que tenía (clar. 43). */
export function updateContact(s: ContactsState, contactId: string, form: Form): ContactsState {
  const name = form.name.trim();
  return {
    ...s,
    contacts: s.contacts.map(c => c.id === contactId ? { ...c, name, area: form.area, decides: form.decides, rows: cleanRows(form.rows) } : c),
    audit: audit(s, 'Edición', name),
  };
}

/** Asociar sin confirmación; si ya está vigente en esa Dirección no se duplica (clar. 15, 40). */
export function associate(s: ContactsState, contactId: string, addressId: string, fromCoincidence = false): ContactsState {
  if (s.associations.some(a => a.contactId === contactId && a.addressId === addressId && isActive(a))) return s;
  const name = s.contacts.find(c => c.id === contactId)?.name ?? contactId;
  return {
    ...s,
    associations: [...s.associations, { id: id('A'), contactId, addressId, from: new Date().toISOString(), to: '', reason: '', by: USER, bulk: false }],
    audit: audit(s, fromCoincidence ? 'Usar este contacto' : 'Asociación', name),
  };
}

/** Inactivar con motivo de la lista; «Otro» exige texto de hasta 200. Nunca se reactiva: se vuelve a asociar (clar. 13, 14, 40). */
export function inactivate(s: ContactsState, associationId: string, reason: string, by = USER): ContactsState {
  const now = new Date().toISOString();
  return { ...s, associations: s.associations.map(a => a.id === associationId && isActive(a) ? { ...a, to: now, reason, by } : a), audit: audit(s, 'Inactivar asociación', reason) };
}

/** Eliminar desde el Cliente, con confirmación y sin motivo, como hoy; el principal no se elimina (clar. 27 a 30). */
export const canDelete = (c: Contact) => !c.principal && !c.deleted;
export function deleteContact(s: ContactsState, contactId: string, by = USER): ContactsState {
  const c = s.contacts.find(x => x.id === contactId);
  if (!c || !canDelete(c)) return s;
  const now = new Date().toISOString();
  return {
    ...s,
    contacts: s.contacts.map(x => x.id === contactId ? { ...x, deleted: now } : x),
    associations: s.associations.map(a => a.contactId === contactId && isActive(a) ? { ...a, to: now, reason: DELETED_REASON, by } : a),
    audit: audit(s, 'Eliminación', c.name),
  };
}

/** Logística inactiva la Dirección: sus Asociaciones pasan al histórico con motivo del sistema (clar. 8). */
export function inactivateAddress(s: ContactsState, addressId: string): ContactsState {
  const now = new Date().toISOString();
  return {
    ...s,
    inactiveAddresses: [...new Set([...s.inactiveAddresses, addressId])],
    associations: s.associations.map(a => a.addressId === addressId && isActive(a) ? { ...a, to: now, reason: SYSTEM_REASON, by: 'Sistema' } : a),
  };
}
export const reactivateAddress = (s: ContactsState, addressId: string): ContactsState => ({ ...s, inactiveAddresses: s.inactiveAddresses.filter(a => a !== addressId) });

/** Crédito y campañas: cada consulta deja registro (clar. C2-18, C2-23). */
export function auditConsult(s: ContactsState, what: string): ContactsState {
  if (s.role !== 'credito') return s;
  return { ...s, audit: audit(s, 'Consulta', what, CREDIT_USER) };
}

export function validState(v: unknown): v is ContactsState {
  const s = v as ContactsState;
  return !!s && Array.isArray(s.contacts) && Array.isArray(s.associations) && Array.isArray(s.inactiveAddresses) && Array.isArray(s.audit)
    && ['edit', 'read', 'credito'].includes(s.role)
    && s.contacts.every(c => typeof c.id === 'string' && typeof c.name === 'string' && Array.isArray(c.rows))
    && s.associations.every(a => typeof a.id === 'string' && typeof a.addressId === 'string');
}
