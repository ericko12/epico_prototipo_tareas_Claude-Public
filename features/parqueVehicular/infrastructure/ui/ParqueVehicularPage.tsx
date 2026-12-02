'use client';

import { useEffect, useRef, useState } from 'react';
import { Alert, Box, Button, Card, CardContent, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, Paper, Snackbar, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography } from '@mui/material';
import { Add, ArrowBack, CheckCircle, EditOutlined, ErrorOutline, InfoOutlined, LocalShippingOutlined, VisibilityOutlined } from '@mui/icons-material';
import { useSetBreadcrumb } from '@/features/layoutMain/infrastructure/ui/BreadcrumbContext';
import { ADDRESSES, CUSTOMERS, EMPTY_FORM, FIELD_LABEL, JUSTIFICATION_MAX, REASON_MAX, ROLES, SESSION_FULL, SESSION_MAX, yearsLabel, canAccessAddress, canEdit, canRegister, coincide, editGroup, formOf, needsEditJustification, hasBody, isOtro, needsResolution, reviewConflicts, saveDrafts, shown, sortGroups, userOf, validateFleet } from '../../domain/fleet';
import type { Draft, Errors, Fleet, FleetForm, OtroField, Role, SaveResult } from '../../domain/fleet';
import FleetFields from './FleetFields';
import { fmtDate, fmtDateTime, useFleetStore } from './fleetStore';

type Screen = 'list' | 'capture' | 'review' | 'result' | 'detail' | 'edit';
const NO_CAT = <Chip component="span" size="small" label="No catalogado" color="warning" variant="outlined" sx={{ ml: .75, height: 20 }} />;
const COINCIDENCE = 'Encontramos un grupo con una configuración o rango relacionado. Revísalo antes de continuar.';
let tempSeq = 0;

/** Valor de un campo de catálogo con su distintivo «No catalogado». */
function Val({ g, f }: { g: FleetForm; f: OtroField }) {
  const v = shown(g, f);
  return <>{v || '—'}{isOtro(g, f) && NO_CAT}</>;
}
const years = yearsLabel;
const summary = (g: FleetForm) => <><Val g={g} f="brand" /> / <Val g={g} f="model" /></>;

export default function ParqueVehicularPage({ customerId, addressId, role, onBack }: { customerId: string; addressId: string; role: Role; onBack: () => void }) {
  const { groups, setGroups, loaded, storageAvailable, restored, reset } = useFleetStore();
  const [screen, setScreen] = useState<Screen>('list');
  const [form, setForm] = useState<FleetForm>({ ...EMPTY_FORM });
  const [errors, setErrors] = useState<Errors>({});
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [editingDraft, setEditingDraft] = useState('');
  const [results, setResults] = useState<SaveResult[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [reason, setReason] = useState('');
  const [editJustification, setEditJustification] = useState('');
  const [reasonError, setReasonError] = useState('');
  /** A dónde vuelve la edición: al detalle, o a «Revisar y guardar» si se abrió con «Editar el existente» (clar. 88). */
  const [editReturn, setEditReturn] = useState<'detail' | 'review'>('detail');
  const [justifyFor, setJustifyFor] = useState('');
  const [justifyText, setJustifyText] = useState('');
  const [peek, setPeek] = useState<Fleet | Draft | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [notes, setNotes] = useState(false);
  const [notice, setNotice] = useState('');
  const headingRef = useRef<HTMLHeadingElement>(null);

  const customer = CUSTOMERS.find(c => c.id === customerId);
  const address = ADDRESSES.find(a => a.id === addressId && a.customerId === customerId && canAccessAddress(a.id, role, customerId));
  const mayRegister = !!address && canRegister(role, address);
  const mayEdit = !!address && canEdit(role, address);
  const addressGroups = sortGroups(groups.filter(g => g.addressId === addressId));
  const selected = addressGroups.find(g => g.id === selectedId);
  const conflicts = reviewConflicts(drafts, addressGroups);
  const unresolved = conflicts.filter(needsResolution).length;
  useSetBreadcrumb(['Clientes', 'Listado de clientes', 'Detalle', address?.label || 'Dirección', 'Parque vehicular',
    ...({ capture: ['Registrar'], review: ['Revisar y guardar'], result: ['Resultado'], detail: [selectedId], edit: [selectedId, 'Modificar'], list: [] } as Record<Screen, string[]>)[screen]]);
  useEffect(() => { headingRef.current?.focus({ preventScroll: true }); headingRef.current?.scrollIntoView({ block: 'center' }); }, [screen]);
  useEffect(() => {
    if (!drafts.length && screen !== 'capture' && screen !== 'edit') return;
    const leave = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', leave);
    return () => window.removeEventListener('beforeunload', leave);
  }, [drafts.length, screen]);

  if (!loaded) return <Box sx={{ p: 4 }}><CircularProgress aria-label="Cargando parque vehicular" /></Box>;
  if (!address || !customer) return <Alert severity="warning" sx={{ mt: 2 }}>Este grupo no existe o no está disponible para ti. <Button onClick={onBack}>Volver a Direcciones</Button></Alert>;

  const focusError = () => setTimeout(() => document.querySelector<HTMLInputElement>('[aria-invalid="true"]')?.focus(), 0);
  function startCapture() { setForm({ ...EMPTY_FORM }); setErrors({}); setEditingDraft(''); setScreen('capture'); }
  /** Agrega (o actualiza) el grupo de la sesión. Devuelve false si hay errores. */
  function addToSession(): boolean {
    const e = validateFleet(form); setErrors(e);
    if (Object.keys(e).length) { focusError(); return false; }
    if (!editingDraft && drafts.length >= SESSION_MAX) { setNotice(SESSION_FULL); return false; }
    const clean = formOf({ ...form, ...(hasBody(form.type) ? {} : { body: '', bodyText: '', bodyModel: '', bodyModelText: '' }) });
    if (editingDraft) setDrafts(ds => ds.map(d => d.tempId === editingDraft ? { ...d, ...clean } : d));
    else setDrafts(ds => [...ds, { ...clean, tempId: `S${++tempSeq}`, justification: '' }]);
    setEditingDraft(''); setForm({ ...EMPTY_FORM }); setErrors({});
    return true;
  }
  function addAndContinue() { if (addToSession()) setNotice('Grupo agregado a la sesión. Captura el siguiente.'); }
  function addAndReview() {
    const formIsEmpty = JSON.stringify(form) === JSON.stringify(EMPTY_FORM);
    if (formIsEmpty && drafts.length && !editingDraft) { setScreen('review'); return; }
    if (addToSession()) setScreen('review');
  }
  function save() {
    const { results: r, groups: next } = saveDrafts(drafts, groups, address!.id, userOf(role));
    setGroups(next); setResults(r);
    setDrafts(r.filter(x => !x.ok).map(x => x.draft));
    setScreen('result');
  }
  function openEdit(g: Fleet, back: 'detail' | 'review' = 'detail') { setSelectedId(g.id); setForm(formOf(g)); setReason(''); setEditJustification(''); setReasonError(''); setErrors({}); setEditReturn(back); setScreen('edit'); }
  function saveEdit() {
    const e = validateFleet(form); setErrors(e);
    const others = addressGroups.filter(g => g.id !== selected!.id && coincide(form, g));
    const missingReason = !reason.trim(); setReasonError(missingReason ? 'Escribe el motivo del cambio.' : '');
    if (Object.keys(e).length) { focusError(); return; }
    if (missingReason || (needsEditJustification(selected!, form, others) && !editJustification.trim())) return;
    setGroups(groups.map(g => g.id === selected!.id ? editGroup(g, form, reason, role, new Date(), { others, justification: editJustification }) : g));
    setNotice(editReturn === 'review' ? 'Grupo actualizado. Revisamos de nuevo las coincidencias de la sesión.' : 'Grupo actualizado.');
    setScreen(editReturn);
  }
  const cancelSession = () => { if (drafts.length || JSON.stringify(form) !== JSON.stringify(EMPTY_FORM)) setConfirmCancel(true); else setScreen('list'); };

  const context = <Paper variant="outlined" sx={{ p: 2, mb: 3, bgcolor: '#fafcff', borderColor: '#dce4ef' }}><Stack direction="row" spacing={1.5} alignItems="flex-start"><LocalShippingOutlined color="primary" /><Box sx={{ minWidth: 0 }}><Typography fontWeight={700}>{address.label}</Typography><Typography variant="body2" sx={{ overflowWrap: 'anywhere' }}>{address.street}</Typography><Typography variant="body2" sx={{ mt: .5 }}><strong>Razón social:</strong> {customer.name} <Box component="span" sx={{ ml: 2 }}>Cliente {customer.id}</Box></Typography></Box></Stack></Paper>;
  const title = ({ list: 'Parque vehicular', capture: editingDraft ? 'Corregir grupo de la sesión' : 'Registrar parque vehicular', review: 'Revisar y guardar', result: 'Resultado del guardado', detail: 'Parque vehicular', edit: `Modificar grupo ${selectedId}` } as Record<Screen, string>)[screen];
  const back = () => ({ list: onBack, capture: cancelSession, review: () => setScreen('capture'), result: () => setScreen('list'), detail: onBack, edit: () => setScreen(editReturn) } as Record<Screen, () => void>)[screen]();
  const sessionList = drafts.length > 0 && <Paper variant="outlined" sx={{ p: 2, mb: 3, borderStyle: 'dashed' }}>
    <Typography fontWeight={700} sx={{ mb: 1 }}>Sesión de captura · {drafts.length} grupo(s) sin guardar</Typography>
    <Stack spacing={.75}>{drafts.map(d => <Stack key={d.tempId} direction="row" spacing={1} alignItems="center" flexWrap="wrap"><Chip size="small" label="Sin guardar" /><Typography variant="body2">{d.type} · {summary(d)} · {years(d)} · {d.units} u.</Typography></Stack>)}</Stack>
  </Paper>;

  return <Box sx={{ pt: 2, pb: 3 }}>
    <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', sm: 'center' }} spacing={1} sx={{ mb: 2 }}>
      <Typography variant="caption" color="text.secondary">Prototipo de revisión · Datos de ejemplo · {ROLES.find(r => r.id === role)!.label}: {userOf(role)}</Typography>
      <Button size="small" startIcon={<InfoOutlined />} onClick={() => setNotes(true)}>Notas para revisión</Button>
    </Stack>
    {!storageAvailable && <Alert severity="info" sx={{ mb: 2 }}>Los cambios se conservarán mientras esta pantalla siga abierta. El navegador no permite guardarlos para otra sesión.</Alert>}
    {restored && <Alert severity="info" sx={{ mb: 2 }}>Se cargaron los ejemplos nuevos porque los datos guardados eran de una versión anterior del prototipo.</Alert>}
    <Button startIcon={<ArrowBack />} onClick={back} sx={{ mb: 1 }}>{screen === 'list' || screen === 'detail' ? 'Volver a Direcciones' : screen === 'review' ? 'Volver a la captura' : screen === 'edit' ? (editReturn === 'review' ? 'Volver a la revisión' : 'Volver al grupo') : 'Volver al parque vehicular'}</Button>
    <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', sm: 'center' }} spacing={2} sx={{ mb: 3 }}>
      <Typography component="h1" variant="h5" fontWeight={700} tabIndex={-1} ref={headingRef} sx={{ outline: 'none' }}>{title}</Typography>
      {(screen === 'list' || screen === 'detail') && mayRegister && <Button variant="contained" startIcon={<Add />} onClick={startCapture}>Registrar parque vehicular</Button>}
    </Stack>
    {context}

    {(screen === 'list' || screen === 'detail') && <>
      {drafts.length > 0 && <Alert severity="warning" sx={{ mb: 2 }} action={<Stack direction="row" spacing={1}><Button color="inherit" size="small" onClick={() => setScreen('capture')}>Continuar captura</Button><Button color="inherit" size="small" onClick={() => setScreen('review')}>Revisar y guardar</Button></Stack>}>Tienes {drafts.length} grupo(s) sin guardar en esta sesión.</Alert>}
      {sessionList}
      {!addressGroups.length ? <Paper variant="outlined" sx={{ p: 5, textAlign: 'center' }}><LocalShippingOutlined sx={{ fontSize: 44, color: 'primary.main' }} /><Typography variant="h6" sx={{ mt: 1 }}>Esta dirección aún no tiene parque vehicular registrado.</Typography>{mayRegister && <Button variant="contained" startIcon={<Add />} onClick={startCapture} sx={{ mt: 2 }}>Registrar parque vehicular</Button>}</Paper> : <>
        <TableContainer component={Paper} variant="outlined" sx={{ display: { xs: 'none', md: 'block' } }}><Table><TableHead><TableRow>{['Folio', 'Tipo', 'Marca/Armadora', 'Modelo', 'Rango de años', 'Unidades', 'Último levantamiento', ''].map(h => <TableCell key={h}>{h}</TableCell>)}</TableRow></TableHead><TableBody>{addressGroups.map(g => <TableRow key={g.id} hover><TableCell><Button onClick={() => { setSelectedId(g.id); setScreen('detail'); }}>{g.id}</Button></TableCell><TableCell>{g.type}</TableCell><TableCell><Val g={g} f="brand" /></TableCell><TableCell><Val g={g} f="model" /></TableCell><TableCell>{years(g)}</TableCell><TableCell>{g.units}</TableCell><TableCell>{fmtDate(g.lastSurvey)}</TableCell><TableCell><Button startIcon={<VisibilityOutlined />} onClick={() => { setSelectedId(g.id); setScreen('detail'); }}>Ver detalle</Button></TableCell></TableRow>)}</TableBody></Table></TableContainer>
        <Stack spacing={2} sx={{ display: { xs: 'flex', md: 'none' } }}>{addressGroups.map(g => <Card key={g.id} variant="outlined"><CardContent><Typography fontWeight={700}>{summary(g)}</Typography><Typography variant="body2">{g.type}</Typography><Typography sx={{ my: 1 }}>{years(g)} · {g.units} unidades · Último levantamiento: {fmtDate(g.lastSurvey)}</Typography><Button onClick={() => { setSelectedId(g.id); setScreen('detail'); }}>Ver detalle · {g.id}</Button></CardContent></Card>)}</Stack>
      </>}
      {!mayRegister && <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>Solo el asesor que tiene a este Cliente en su cartera registra parque vehicular.</Typography>}
    </>}

    {screen === 'capture' && <Box component="form" noValidate onSubmit={e => { e.preventDefault(); addAndReview(); }}>
      {sessionList}
      <Paper variant="outlined" sx={{ p: { xs: 2, md: 3 }, borderRadius: 2 }}><FleetFields form={form} errors={errors} onChange={setForm} /><Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 2 }}>* Campos obligatorios. Nada se guarda hasta elegir «Guardar» en la revisión.</Typography></Paper>
      <Stack direction={{ xs: 'column-reverse', sm: 'row' }} justifyContent="space-between" spacing={1.5} sx={{ mt: 3, pb: 2 }}>
        <Button variant="outlined" onClick={cancelSession}>Cancelar</Button>
        <Stack direction={{ xs: 'column-reverse', sm: 'row' }} spacing={1.5}>
          {!editingDraft && <Button variant="outlined" onClick={addAndContinue}>Agregar otro</Button>}
          <Button type="submit" variant="contained">{editingDraft ? 'Actualizar y volver a revisar' : 'Revisar y guardar'}</Button>
        </Stack>
      </Stack>
    </Box>}

    {screen === 'review' && <>
      {!drafts.length ? <Alert severity="info" sx={{ mb: 2 }}>No hay grupos en la sesión. Agrega uno o cancela.</Alert> :
        <Stack spacing={2}>{conflicts.map(c => { const d = c.draft; const pending = needsResolution(c); const related = [...c.saved, ...c.session];
          return <Paper key={d.tempId} variant="outlined" sx={{ p: 2, borderColor: pending ? 'warning.main' : undefined }}>
            <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" spacing={1}>
              <Box><Typography fontWeight={700}>{summary(d)}</Typography><Typography variant="body2">{d.type}{hasBody(d.type) && d.body ? <> · Carrocería <Val g={d} f="body" /> {d.bodyModel && <Val g={d} f="bodyModel" />}</> : null}{d.motor ? <> · Motor <Val g={d} f="motor" /></> : null}</Typography><Typography variant="body2">{years(d)} · {d.units} unidades</Typography></Box>
              <Stack direction="row" spacing={1} alignItems="flex-start"><Button size="small" onClick={() => { setForm(formOf(d)); setEditingDraft(d.tempId); setErrors({}); setScreen('capture'); }}>Editar</Button><Button size="small" color="error" onClick={() => setDrafts(ds => ds.filter(x => x.tempId !== d.tempId))}>Quitar</Button></Stack>
            </Stack>
            {related.length > 0 && <Alert severity={pending ? 'warning' : 'success'} sx={{ mt: 1.5 }} action={<Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
              <Button color="inherit" size="small" onClick={() => setPeek(related[0])}>Ver {('id' in related[0]) ? `grupo ${related[0].id}` : 'el de la sesión'}</Button>
              <Button color="inherit" size="small" onClick={() => { setJustifyFor(d.tempId); setJustifyText(d.justification); }}>{d.justification ? 'Cambiar justificación' : 'Justificar'}</Button>
              {c.saved.length > 0 && mayEdit && <Button color="inherit" size="small" onClick={() => openEdit(c.saved[0], 'review')}>Editar el existente</Button>}
              <Button color="inherit" size="small" onClick={() => setDrafts(ds => ds.filter(x => x.tempId !== d.tempId))}>Quitar de la sesión</Button>
            </Stack>}>{pending ? COINCIDENCE : <>Justificación: {d.justification}</>}</Alert>}
          </Paper>; })}</Stack>}
      <Stack direction={{ xs: 'column-reverse', sm: 'row' }} justifyContent="flex-end" alignItems={{ sm: 'center' }} spacing={1.5} sx={{ mt: 3, pb: 2 }}>
        {unresolved > 0 && <Typography variant="body2" color="warning.main" sx={{ mr: 'auto' }}>Resuelve {unresolved} coincidencia(s) para habilitar «Guardar».</Typography>}
        <Button variant="outlined" onClick={cancelSession}>Cancelar</Button>
        <Button variant="outlined" onClick={() => { setForm({ ...EMPTY_FORM }); setEditingDraft(''); setScreen('capture'); }}>Agregar otro</Button>
        <Button variant="contained" disabled={!drafts.length || unresolved > 0} onClick={save}>Guardar {drafts.length} grupo(s)</Button>
      </Stack>
    </>}

    {screen === 'result' && <>
      {results.every(r => r.ok) ? <Alert severity="success" sx={{ mb: 2 }}>El parque vehicular quedó actualizado.</Alert> : <Alert severity="warning" sx={{ mb: 2 }}>No pudimos guardar todos los grupos. Corrige los que no se guardaron; siguen en tu sesión.</Alert>}
      <Stack spacing={1}>{results.map(r => <Paper key={r.draft.tempId} variant="outlined" sx={{ p: 1.5 }}><Stack direction="row" spacing={1} alignItems="center">{r.ok ? <CheckCircle color="success" /> : <ErrorOutline color="warning" />}<Typography>{summary(r.draft)} · {r.draft.units} u. — {r.ok ? <strong>Guardado · folio {r.group.id}</strong> : <strong>No guardado: {r.reason}</strong>}</Typography></Stack></Paper>)}</Stack>
      <Stack direction="row" justifyContent="flex-end" spacing={1.5} sx={{ mt: 3 }}>{drafts.length > 0 && <Button variant="outlined" onClick={() => setScreen('review')}>Corregir los no guardados</Button>}<Button variant="contained" onClick={() => setScreen('list')}>Ver parque vehicular</Button></Stack>
    </>}

    <Dialog open={screen === 'detail' && !!selected} onClose={() => setScreen('list')} fullWidth maxWidth="sm" aria-labelledby="detalle-grupo">
      <DialogTitle id="detalle-grupo" sx={{ fontSize: 15, fontWeight: 700, textTransform: 'uppercase' }}>Detalle del grupo</DialogTitle>
      {selected && <DialogContent dividers>
        {/* Como en Test: una fila por dato, etiqueta a la izquierda y valor a la derecha. */}
        {([['Folio', selected.id], ['Razón social', customer.name], ['Dirección', <Typography key="d" component="span" color="primary" sx={{ fontSize: 'inherit' }}>{address.street}</Typography>], ['Tipo', selected.type],
          ...(['brand', 'model', ...(hasBody(selected.type) ? ['body', 'bodyModel'] : []), 'motor'] as OtroField[]).map(f => [FIELD_LABEL[f], shown(selected, f) ? <Val key={f} g={selected} f={f} /> : 'Sin registrar']),
          ['Rango de años', years(selected)], ['Unidades', selected.units], ['Último levantamiento', fmtDate(selected.lastSurvey)], ['Creado por', selected.createdBy], ['Fecha de creación', fmtDate(selected.createdAt)],
          ...(selected.editReason ? [['Última modificación', 'Modificado el ' + fmtDate(selected.updatedAt) + (selected.editedBy ? ' por ' + selected.editedBy : '') + ' · Motivo: ' + selected.editReason]] : []),
        ] as [string, React.ReactNode][]).map(([l, v]) => <Stack key={l} direction="row" justifyContent="space-between" spacing={2} sx={{ py: .75, borderBottom: '1px solid', borderColor: 'divider' }}><Typography variant="body2" color="text.secondary">{l}</Typography><Typography variant="body2" fontWeight={600} sx={{ textAlign: 'right', overflowWrap: 'anywhere' }}>{v}</Typography></Stack>)}
        {(selected.edits?.length || 0) > 1 && <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>{selected.edits!.length} ediciones guardadas con autor, fecha, valores anteriores y motivo; se verán en el historial (cambio de mantenimiento).</Typography>}
        {selected.justification && <Alert severity="info" sx={{ mt: 2 }}>Justificación de coincidencia: {selected.justification}</Alert>}
        {selected.originals.map((o, i) => <Alert key={i} severity="info" variant="outlined" sx={{ mt: 1.5 }}>{FIELD_LABEL[o.field]} · Valor original: {o.value} · reasignado por {o.by} el {fmtDate(o.at)}</Alert>)}
      </DialogContent>}
      <DialogActions>{selected && mayEdit && <Button startIcon={<EditOutlined />} onClick={() => openEdit(selected)}>Modificar</Button>}<Button variant="outlined" onClick={() => setScreen('list')}>Cerrar</Button></DialogActions>
    </Dialog>

    {screen === 'edit' && selected && <Box component="form" noValidate onSubmit={e => { e.preventDefault(); saveEdit(); }}>
      <Paper variant="outlined" sx={{ p: { xs: 2, md: 3 }, borderRadius: 2 }}>
        <FleetFields form={form} errors={errors} onChange={setForm} />
        {(() => { const others = addressGroups.filter(g => g.id !== selected.id && coincide(form, g)); if (!others.length) return null;
          return needsEditJustification(selected, form, others)
            ? <Alert severity="warning" sx={{ mt: 2 }}>{COINCIDENCE} Coincide con el grupo {others.map(g => g.id).join(', ')}.<TextField fullWidth size="small" label="Justificación" required value={editJustification} onChange={e => setEditJustification(e.target.value)} inputProps={{ maxLength: JUSTIFICATION_MAX }} helperText={`${editJustification.length}/${JUSTIFICATION_MAX}${selected.justification ? ' · Reemplaza a la justificación anterior.' : ''}`} sx={{ mt: 1.5, bgcolor: 'background.paper' }} /></Alert>
            : <Alert severity="info" sx={{ mt: 2 }}>Coincide con el grupo {others.map(g => g.id).join(', ')}. Como solo cambian las unidades, no se pide justificación{selected.justification ? ' y se conserva la anterior' : ''}.</Alert>; })()}
        <TextField fullWidth size="small" label="Motivo del cambio" required value={reason} onChange={e => setReason(e.target.value)} error={!!reasonError} inputProps={{ maxLength: REASON_MAX }} helperText={reasonError || `Obligatorio en toda modificación · ${reason.length}/${REASON_MAX}`} sx={{ mt: 3 }} />
      </Paper>
      <Stack direction={{ xs: 'column-reverse', sm: 'row' }} justifyContent="flex-end" spacing={1.5} sx={{ mt: 3, pb: 2 }}><Button variant="outlined" onClick={() => setScreen(editReturn)}>Cancelar</Button><Button type="submit" variant="contained">Guardar cambios</Button></Stack>
    </Box>}

    <Dialog open={!!justifyFor} onClose={() => setJustifyFor('')} fullWidth maxWidth="sm"><DialogTitle>Justificar el grupo</DialogTitle><DialogContent><Typography variant="body2" sx={{ mb: 2 }}>Explica por qué este grupo es distinto del que ya existe. La justificación se verá en el detalle del grupo.</Typography><TextField autoFocus fullWidth multiline minRows={2} label="Justificación" value={justifyText} onChange={e => setJustifyText(e.target.value)} inputProps={{ maxLength: JUSTIFICATION_MAX }} helperText={`${justifyText.length}/${JUSTIFICATION_MAX}`} /></DialogContent><DialogActions><Button onClick={() => setJustifyFor('')}>Cancelar</Button><Button variant="contained" disabled={!justifyText.trim()} onClick={() => { setDrafts(ds => ds.map(d => d.tempId === justifyFor ? { ...d, justification: justifyText.trim() } : d)); setJustifyFor(''); }}>Guardar justificación</Button></DialogActions></Dialog>
    <Dialog open={!!peek} onClose={() => setPeek(null)} fullWidth maxWidth="xs"><DialogTitle>{peek && 'id' in peek ? `Grupo ${peek.id}` : 'Grupo de la sesión'}</DialogTitle><DialogContent>{peek && <Stack spacing={.5}><Typography>{peek.type}</Typography><Typography>{summary(peek)}</Typography>{peek.motor && <Typography>Motor: <Val g={peek} f="motor" /></Typography>}<Typography>Años: {years(peek)} · {peek.units} unidades</Typography></Stack>}</DialogContent><DialogActions><Button variant="contained" onClick={() => setPeek(null)}>Cerrar</Button></DialogActions></Dialog>
    <Dialog open={confirmCancel} onClose={() => setConfirmCancel(false)}><DialogTitle>¿Cancelar la captura?</DialogTitle><DialogContent>Los grupos que aún no guardas se descartarán.</DialogContent><DialogActions><Button onClick={() => setConfirmCancel(false)}>Seguir capturando</Button><Button variant="contained" onClick={() => { setDrafts([]); setForm({ ...EMPTY_FORM }); setEditingDraft(''); setConfirmCancel(false); setScreen('list'); }}>Descartar</Button></DialogActions></Dialog>
    <Dialog open={notes} onClose={() => setNotes(false)} fullWidth maxWidth="md"><DialogTitle>Notas para revisión · Parque vehicular</DialogTitle><DialogContent>
      <Alert severity="info" sx={{ mb: 2 }}>Prototipo navegable con datos de ejemplo. Los cambios quedan solo en este navegador. Reglas tomadas de la spec SDD aprobada por el BA (SPEC-F2-005, cambio «alta y consulta») el 12-nov-2026.</Alert>
      <Typography fontWeight={700}>Qué muestra esta versión</Typography>
      <Box component="ul" sx={{ pl: 3, mt: .5, '& li': { mb: .75 } }}>
        <li>Catálogo tomado de las listas de Salesforce el 24-nov-2026: 27 tipos, marcas por tipo, 771 modelos de 85 marcas, modelos de carrocería de las 14 carrocerías y 110 motores. Siete remolques no tienen marcas en Salesforce: solo admiten «Otro».</li>
        <li>Como en Salesforce, el modelo depende solo de la marca: VOLVO ofrece sus 34 modelos (autobuses y tractocamiones) en cualquier tipo. La spec pide filtrar por tipo y marca (clar. 24); se aplicará cuando Empresas clasifique los modelos por tipo.</li>
        <li>Dos ramas: Tipo → Marca → Modelo, y en autobuses Tipo → Carrocería → Modelo de carrocería. El motor no se filtra. Cambiar la marca no borra la carrocería.</li>
        <li>«Otro (no está en la lista)» con texto obligatorio (máx. 60) en marca, modelo, carrocería, modelo de carrocería y motor. Se marca «No catalogado».</li>
        <li>Obligatorios: tipo, marca y unidades, y el modelo solo si la marca tiene modelos en el catálogo; con una marca sin modelos (p. ej. remolques) o «Otro», el modelo es opcional (clar. 108). Texto: «Este dato es obligatorio.».</li>
        <li>Como en Test: listas en orden alfabético con «Otro» al final (clar. 73), Tipo agrupado por familia, folios desde 10000, fechas como «27 Noviembre 2026», detalle en la ventana «Detalle del grupo» y «Cliente» en lugar de «Cuenta».</li>
        <li> Años de cuatro dígitos, no futuros; con un solo año el grupo se muestra con ese año (2019, no 2019–2019).</li>
        <li>Límites: justificación de hasta 300 caracteres; hasta 100 grupos por sesión («Guarda estos grupos antes de capturar más.»). Si un valor sale del catálogo antes de guardar, ese grupo queda «No guardado» con el campo y el valor.</li>
        <li>Sesión de captura: los grupos quedan «Sin guardar» hasta «Revisar y guardar». Una coincidencia (misma configuración con años que se cruzan, o con años, motor o carrocería vacíos) bloquea «Guardar» hasta justificarla o quitar el grupo.</li>
        <li>Roles («Ver el prototipo como»): la cartera es por Cliente: el asesor que tiene al Cliente en su cartera registra y modifica en todas sus Direcciones (la 529 está en la cartera de Pedro y de Ana, así que Pedro también ve BASE MONTERREY); el gerente ve los Clientes de los asesores que supervisa; gerente, KAM y soporte solo consultan; el administrador funcional modifica, ve todas las Direcciones y el reporte de valores «Otro», donde los reasigna al catálogo.</li>
        <li>«Modificar» (en la primera entrega desde la clar. 82) pide motivo de hasta 300 caracteres. Solo la modificación del asesor renueva el último levantamiento. El detalle muestra quién hizo la última modificación, y cada edición queda guardada para el historial. Si el grupo ya coincidía con otro y solo cambian las unidades, no se pide justificación. En «Revisar y guardar», «Editar el existente» abre el grupo guardado y, al volver, la coincidencia se revisa de nuevo.</li>
      </Box>
      <Typography fontWeight={700} sx={{ mt: 1 }}>Segunda entrega (no está en esta versión)</Typography>
      <Typography variant="body2" sx={{ mb: 1 }}>Mover de Dirección, desactivar, reactivar, eliminar, vigencia de 12 meses («Desactualizado»), historial y migración desde Salesforce.</Typography>
      <Typography fontWeight={700}>Abierto para comentar</Typography>
      <Typography variant="body2">Clasificación de los modelos por tipo (Empresas) y qué hacer con Año, Tamaño de caja y Tipo de Eje, que Salesforce captura y la spec no tiene.</Typography>
    </DialogContent><DialogActions><Button onClick={() => { reset(); setDrafts([]); setScreen('list'); setNotes(false); setNotice('Se restauraron los datos de ejemplo.'); }}>Restaurar ejemplos</Button><Button onClick={() => setNotes(false)} variant="contained">Entendido</Button></DialogActions></Dialog>
    <Snackbar open={!!notice} autoHideDuration={5000} onClose={() => setNotice('')} message={notice} action={<Button color="inherit" size="small" onClick={() => setNotice('')}>Cerrar</Button>} />
  </Box>;
}
