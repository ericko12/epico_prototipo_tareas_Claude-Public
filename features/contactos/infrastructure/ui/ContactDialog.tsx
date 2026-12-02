'use client';

import { useState } from 'react';
import { Alert, Box, Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, FormHelperText, IconButton, MenuItem, Stack, TextField, Typography, useMediaQuery, useTheme } from '@mui/material';
import { AddOutlined, DeleteOutline } from '@mui/icons-material';
import { AREAS, CREATE_REASON_MAX, DECIDES_LABEL, GROUPS, MSG, NAME_MAX, activeFor, coincidences, hasErrors, missing, validate } from '../../domain/contactos';
import type { Contact, FormErrors, Phone } from '../../domain/contactos';
import { useContacts } from './contactsStore';

type Form = Pick<Contact, 'name' | 'area' | 'decides' | 'rows'> & { group?: string };
const EMPTY: Form = { name: '', area: '', decides: false, group: '', rows: [{ number: '', ext: '', email: '' }] };
const label = { fontSize: 13, fontWeight: 500, mb: .75, display: 'flex', alignItems: 'center', gap: .5 } as const;
const Req = () => <Box component="span" sx={{ color: 'error.main' }}>*</Box>;

/**
 * Captura y edición del contacto. Parte del formulario vigente de Épico (CLIENTE fijo, NOMBRE, Grupo
 * al dar de alta, filas TELÉFONO / EXT. / CORREO con «+», Cerrar y Guardar) y suma lo decidido: la
 * Dirección como contexto, «Área de contacto», «Decide la compra» y, en el alta, el aviso de
 * coincidencias con «Usar este contacto» o «Crear de todos modos» con motivo (cambio 2).
 */
export default function ContactDialog({ open, customerId, customerName, addressLabel, addressLabels, contact, onClose, onSave, onUseExisting }: {
  open: boolean; customerId: string; customerName: string; addressLabel?: string; addressLabels: Record<string, string>; contact?: Contact;
  onClose: () => void; onSave: (form: Form, createReason?: string) => void; onUseExisting: (c: Contact) => void;
}) {
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down('sm'));
  const state = useContacts();
  const [form, setForm] = useState<Form>(contact ? { name: contact.name, area: contact.area, decides: contact.decides, group: contact.group ?? '', rows: contact.rows.map(r => ({ ...r })) } : EMPTY);
  const [errors, setErrors] = useState<FormErrors>({});
  const [confirmClose, setConfirmClose] = useState(false);
  const [forceCreate, setForceCreate] = useState(false);
  const [createReason, setCreateReason] = useState('');
  const [reasonError, setReasonError] = useState('');
  const initial = JSON.stringify(contact ? { name: contact.name, area: contact.area, decides: contact.decides, group: contact.group ?? '', rows: contact.rows } : EMPTY);
  const requestClose = () => JSON.stringify(form) === initial ? onClose() : setConfirmClose(true);
  const legacy = contact ? missing(contact) : [];
  const matches = contact ? [] : coincidences(state, customerId, form.rows);
  const setRow = (i: number, patch: Partial<Phone>) => {
    setForm(f => ({ ...f, rows: f.rows.map((r, j) => j === i ? { ...r, ...patch } : r) }));
    setErrors(x => x.rows ? { ...x, rows: x.rows.map((r, j) => j === i ? Object.fromEntries(Object.entries(r).filter(([k]) => !(k in patch))) : r) } : x);
  };
  const rowError = (i: number) => errors.rows?.[i] ?? {};
  const save = () => {
    const e = validate(form);
    setErrors(e);
    if (hasErrors(e)) {
      requestAnimationFrame(() => document.querySelector<HTMLElement>('[data-contact-dialog] [aria-invalid="true"]')?.focus());
      return;
    }
    if (matches.length) {
      if (!forceCreate) { setReasonError('Elige «Usar este contacto» o «Crear de todos modos».'); return; }
      if (!createReason.trim()) { setReasonError(MSG.createReason); return; }
    }
    onSave(form, matches.length ? createReason.trim() : undefined);
  };

  return <><Dialog open={open} onClose={(_, reason) => { if (reason !== 'backdropClick') requestClose(); }} fullScreen={fullScreen} maxWidth="md" fullWidth PaperProps={{ 'data-contact-dialog': true } as object} aria-labelledby="contact-dialog-title">
    <DialogTitle id="contact-dialog-title" sx={{ textTransform: 'uppercase', fontWeight: 700 }}>{contact ? 'Editar contacto' : 'Nuevo contacto'}</DialogTitle>
    <DialogContent dividers>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={{ xs: 1.5, sm: 4 }} sx={{ mb: 2 }}>
        <Box sx={{ minWidth: 0 }}><Typography variant="body2" color="text.secondary" fontWeight={600}>CLIENTE</Typography><Typography fontWeight={700} sx={{ overflowWrap: 'anywhere' }}>{customerName}</Typography></Box>
        {addressLabel && <Box sx={{ minWidth: 0 }}><Typography variant="body2" color="text.secondary" fontWeight={600}>DIRECCIÓN</Typography><Typography fontWeight={700} sx={{ overflowWrap: 'anywhere' }}>{addressLabel}</Typography><Typography variant="caption" color="text.secondary">Este contacto quedará asociado a esta dirección y seguirá disponible para el cliente.</Typography></Box>}
        {contact?.group && <Box sx={{ minWidth: 0 }}><Typography variant="body2" color="text.secondary" fontWeight={600}>GRUPO</Typography><Typography fontWeight={700}>{contact.group}</Typography></Box>}
      </Stack>
      {!addressLabel && !contact && <Alert severity="info" sx={{ mb: 2 }}>Desde el cliente, el contacto queda «Sin dirección asociada». Asócialo después desde la dirección que corresponda.</Alert>}
      {legacy.length > 0 && <Alert severity="warning" sx={{ mb: 2 }}>Este contacto se registró antes de esta versión y le falta: {legacy.join(', ')}. Complétalo para guardar los cambios.</Alert>}

      <Box sx={{ p: { xs: 1.5, sm: 2 }, border: '1px solid #e2e8f0', borderRadius: 1, bgcolor: '#fbfcfe' }}>
        <Typography component="label" htmlFor="contact-name" sx={label}><Req />NOMBRE</Typography>
        <TextField id="contact-name" size="small" fullWidth value={form.name} onChange={e => { setForm(f => ({ ...f, name: e.target.value.slice(0, NAME_MAX + 10) })); setErrors(x => ({ ...x, name: undefined })); }} error={!!errors.name} helperText={errors.name} />

        {!contact && <Box sx={{ mt: 2, maxWidth: { md: '50%' } }}>
          <Typography component="label" htmlFor="contact-group" sx={label}>GRUPO</Typography>
          <TextField id="contact-group" select size="small" fullWidth value={form.group ?? ''} onChange={e => setForm(f => ({ ...f, group: e.target.value }))} SelectProps={{ displayEmpty: true }}>
            <MenuItem value="">SELECCIONE UN GRUPO</MenuItem>
            {GROUPS.map(g => <MenuItem key={g} value={g}>{g}</MenuItem>)}
          </TextField>
          <FormHelperText>Del catálogo de grupos del vendedor, como hoy. Después del alta solo se consulta.</FormHelperText>
        </Box>}

        <Stack spacing={2} sx={{ mt: 2 }}>
          {form.rows.map((r, i) => {
            const re = rowError(i);
            const extEnabled = r.number.replace(/\D/g, '').length === 10;
            return <Box key={i} role="group" aria-label={`Teléfono y correo ${i + 1} de ${form.rows.length}`} sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 96px', md: 'minmax(0,4fr) minmax(0,2fr) minmax(0,7fr) 44px' }, gap: 1.5, alignItems: 'start', pt: i ? 2 : 0, borderTop: i ? '1px dashed #d6deea' : 0 }}>
              <Box sx={{ minWidth: 0 }}>
                <Typography component="label" htmlFor={`phone-${i}`} sx={label}><Req />TELÉFONO</Typography>
                <TextField id={`phone-${i}`} size="small" fullWidth value={r.number} inputMode="tel" onChange={e => { const v = e.target.value.replace(/\D/g, '').slice(0, 10); setRow(i, { number: v, ...(v.length < 10 ? { ext: '' } : {}) }); }} error={!!re.number} helperText={re.number} />
              </Box>
              <Box sx={{ minWidth: 0 }}>
                <Typography component="label" htmlFor={`ext-${i}`} sx={label}>EXT.</Typography>
                <TextField id={`ext-${i}`} size="small" fullWidth value={r.ext} disabled={!extEnabled} onChange={e => setRow(i, { ext: e.target.value.replace(/\D/g, '').slice(0, 5) })} error={!!re.ext} helperText={re.ext} />
              </Box>
              <Box sx={{ minWidth: 0, gridColumn: { xs: '1 / -1', md: 'auto' } }}>
                <Typography component="label" htmlFor={`email-${i}`} sx={label}><Req />CORREO</Typography>
                <TextField id={`email-${i}`} size="small" fullWidth type="email" value={r.email} onChange={e => setRow(i, { email: e.target.value })} error={!!re.email} helperText={re.email} />
              </Box>
              {i > 0 ? <IconButton aria-label={`Quitar teléfono y correo ${i + 1}`} onClick={() => setForm(f => ({ ...f, rows: f.rows.filter((_, j) => j !== i) }))} sx={{ mt: { md: 3.25 }, width: 44, height: 44, gridColumn: { xs: '1 / -1', md: 'auto' }, justifySelf: { xs: 'end', md: 'auto' } }}><DeleteOutline /></IconButton> : <Box sx={{ display: { xs: 'none', md: 'block' } }} />}
            </Box>;
          })}
        </Stack>
        <Button variant="contained" startIcon={<AddOutlined />} sx={{ mt: 2, minHeight: 44 }} onClick={() => { setForm(f => ({ ...f, rows: [...f.rows, { number: '', ext: '', email: '' }] })); requestAnimationFrame(() => document.getElementById(`phone-${form.rows.length}`)?.focus()); }}>Agregar teléfono o correo</Button>
        <Typography variant="caption" display="block" color="text.secondary" sx={{ mt: .5 }}>Cada fila lleva teléfono de 10 dígitos y correo, como hoy. La extensión se habilita con los 10 dígitos.</Typography>

        {matches.length > 0 && <Alert severity="info" sx={{ mt: 2 }} role="status">
          <Typography fontWeight={600}>{MSG.coincidence}</Typography>
          <Stack spacing={1} sx={{ mt: 1 }}>{matches.map(c => {
            const at = activeFor(state, c.id).map(a => addressLabels[a.addressId] ?? a.addressId);
            return <Stack key={c.id} direction={{ xs: 'column', sm: 'row' }} gap={1} alignItems={{ sm: 'center' }} justifyContent="space-between">
              <Box sx={{ minWidth: 0 }}><Typography sx={{ overflowWrap: 'anywhere' }}>{c.name}{c.area ? ` · ${c.area}` : ''}</Typography><Typography variant="body2" color="text.secondary">{at.length ? at.join(', ') : 'Sin dirección asociada'}</Typography></Box>
              <Button size="small" variant="outlined" onClick={() => onUseExisting(c)} sx={{ minHeight: 40, flexShrink: 0 }}>Usar este contacto</Button>
            </Stack>;
          })}</Stack>
          {!forceCreate ? <Button size="small" sx={{ mt: 1, minHeight: 40 }} onClick={() => { setForceCreate(true); setReasonError(''); }}>Crear de todos modos</Button>
            : <TextField fullWidth size="small" multiline minRows={2} label="¿Por qué es un contacto distinto?" required sx={{ mt: 1.5, bgcolor: 'background.paper' }} value={createReason}
              onChange={e => { setCreateReason(e.target.value.slice(0, CREATE_REASON_MAX)); setReasonError(''); }} helperText={`${createReason.length}/${CREATE_REASON_MAX}`} />}
          {reasonError && <Typography role="alert" color="error" variant="body2" sx={{ mt: 1 }}>{reasonError}</Typography>}
        </Alert>}

        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'minmax(0,1fr) minmax(0,1fr)' }, gap: 2, mt: 3, alignItems: 'start' }}>
          <Box>
            <Typography component="label" htmlFor="contact-area" sx={label}><Req />ÁREA DE CONTACTO</Typography>
            <TextField id="contact-area" select size="small" fullWidth value={form.area} onChange={e => { setForm(f => ({ ...f, area: e.target.value })); setErrors(x => ({ ...x, area: undefined })); }} error={!!errors.area} SelectProps={{ displayEmpty: true }}>
              <MenuItem value="" disabled>Selecciona una opción</MenuItem>
              {AREAS.map(a => <MenuItem key={a} value={a}>{a}</MenuItem>)}
            </TextField>
            <FormHelperText error={!!errors.area}>{errors.area ?? 'Sirve para que otras áreas, como Crédito, sepan a quién dirigirse.'}</FormHelperText>
          </Box>
          <Box sx={{ pt: { md: 3 } }}>
            <FormControlLabel control={<Checkbox checked={form.decides} onChange={e => setForm(f => ({ ...f, decides: e.target.checked }))} />} label={DECIDES_LABEL} />
            <FormHelperText sx={{ mt: 0 }}>Márcalo solo si esta persona decide qué se compra. No se deduce del área.</FormHelperText>
          </Box>
        </Box>
      </Box>
      {hasErrors(errors) && <Alert severity="error" sx={{ mt: 2 }}>{MSG.saveError}</Alert>}
    </DialogContent>
    <DialogActions sx={{ px: 3, py: 2, gap: 1, flexWrap: 'wrap' }}>
      <Button variant="outlined" onClick={requestClose} sx={{ minHeight: 44, minWidth: 110 }}>Cerrar</Button>
      <Button variant="contained" onClick={save} sx={{ minHeight: 44, minWidth: 110 }}>Guardar</Button>
    </DialogActions>
  </Dialog>
  <Dialog open={confirmClose} onClose={() => setConfirmClose(false)} maxWidth="xs" fullWidth aria-labelledby="confirm-close-title">
    <DialogTitle id="confirm-close-title" sx={{ textTransform: 'uppercase', fontWeight: 700 }}>{contact ? 'Cerrar edición' : 'Cerrar creación'}</DialogTitle>
    <DialogContent><Typography>Si cierras ahora, se pierde lo que capturaste.</Typography></DialogContent>
    <DialogActions sx={{ px: 3, pb: 2, gap: 1 }}>
      <Button variant="outlined" onClick={() => setConfirmClose(false)} sx={{ minHeight: 44 }}>Seguir capturando</Button>
      <Button variant="contained" onClick={() => { setConfirmClose(false); onClose(); }} sx={{ minHeight: 44 }}>Cerrar sin guardar</Button>
    </DialogActions>
  </Dialog></>;
}
