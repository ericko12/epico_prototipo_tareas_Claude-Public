'use client';

import { useEffect, useState } from 'react';
import { Alert, Box, Button, Chip, Collapse, MenuItem, Paper, Snackbar, Stack, TextField, Typography } from '@mui/material';
import { Add, ArrowBack, EditOutlined, ExpandLess, ExpandMore, LinkOff, LocationOn, PlaylistAdd } from '@mui/icons-material';
import { MSG, activeFor, addressView, associate, auditConsult, createContact, inactivate, inactivateAddress, reactivateAddress, updateContact } from '../../domain/contactos';
import type { Contact, SimRole } from '../../domain/contactos';
import { contactsStorageAvailable, fmtDate, fmtDateTime, resetContacts, setContactsState, useContacts } from './contactsStore';
import ContactDialog from './ContactDialog';
import ContactCard from './ContactCard';
import InactivateDialog from './InactivateDialog';
import AssociateDialog from './AssociateDialog';

export type AddressRef = { id: string; label: string; street: string };
const sim = { p: 1.5, mb: 2, bgcolor: '#f6f2ff', borderColor: '#d9ccf5', borderStyle: 'dashed' } as const;

/** Panel de simulación compartido (no es parte del producto). */
export function SimulationPanel({ extra }: { extra?: React.ReactNode }) {
  const state = useContacts();
  return <Paper variant="outlined" sx={sim}>
    <Typography variant="caption" fontWeight={700} color="#5b3fa8">SIMULACIÓN · no es parte del producto</Typography>
    <Stack direction={{ xs: 'column', md: 'row' }} gap={1.5} alignItems={{ md: 'center' }} sx={{ mt: 1 }} flexWrap="wrap">
      <TextField select size="small" label="Permiso simulado" value={state.role} onChange={e => setContactsState(s => ({ ...s, role: e.target.value as SimRole }))} sx={{ minWidth: 260 }}>
        <MenuItem value="edit">Puede editar contactos (clar. 7)</MenuItem>
        <MenuItem value="read">Solo consulta</MenuItem>
        <MenuItem value="credito">Crédito o campañas, sin cartera (cambio 2)</MenuItem>
      </TextField>
      {extra}
      <Button size="small" sx={{ minHeight: 40 }} onClick={() => resetContacts()}>Restaurar ejemplos</Button>
    </Stack>
    {state.audit.length > 0 && <Typography variant="caption" display="block" color="text.secondary" sx={{ mt: 1 }}>
      Auditoría: {state.audit.slice(0, 3).map(a => `${a.action} (${a.by}) · ${a.detail}`).join(' — ')}
    </Typography>}
    {!contactsStorageAvailable() && <Typography variant="caption" color="text.secondary">El navegador no permite guardar: los cambios se pierden al recargar.</Typography>}
  </Paper>;
}

/**
 * UX-VIEW-01 · Contactos de una Dirección: vigentes (decisores primero), contactos del Cliente sin
 * dirección e histórico aparte. Se asocia con «Asociar a esta dirección», que abre un buscador
 * (clar. 3, 8, 12, 14, 15, 40, 45, 46).
 */
export default function ContactosDireccionPage({ customerId, customerName, address, addresses, onBack }: {
  customerId: string; customerName: string; address: AddressRef; addresses: AddressRef[]; onBack: () => void;
}) {
  const state = useContacts();
  const [dialog, setDialog] = useState<{ contact?: Contact } | null>(null);
  const [associating, setAssociating] = useState(false);
  const [toInactivate, setToInactivate] = useState<{ contact: Contact; associationId: string } | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [notice, setNotice] = useState('');
  const { here, withoutAddress, history } = addressView(state, customerId, address.id);
  const inactive = state.inactiveAddresses.includes(address.id);
  const credit = state.role === 'credito';
  const canEdit = state.role === 'edit' && !inactive;
  const label = (id: string) => addresses.find(a => a.id === id)?.label ?? id;
  const labels = Object.fromEntries(addresses.map(a => [a.id, a.label]));
  const nameOf = (id: string) => state.contacts.find(c => c.id === id)?.name ?? id;
  const others = (c: Contact) => activeFor(state, c.id).filter(a => a.addressId !== address.id).map(a => label(a.addressId));
  // Crédito y campañas: abrir los contactos de una Dirección deja registro (clar. C2-23).
  useEffect(() => { setContactsState(s => auditConsult(s, `Contactos de ${address.label}`)); }, [address.id, state.role]); // eslint-disable-line react-hooks/exhaustive-deps

  return <Box sx={{ mt: 3 }}>
    <Button startIcon={<ArrowBack />} onClick={onBack} sx={{ mb: 2, minHeight: 44 }}>Direcciones</Button>
    <SimulationPanel extra={<Button variant="outlined" size="small" sx={{ minHeight: 40 }} onClick={() => { setContactsState(s => inactive ? reactivateAddress(s, address.id) : inactivateAddress(s, address.id)); setNotice(inactive ? 'Dirección reactivada (simulación).' : 'Logística inactivó la dirección: sus asociaciones pasaron al histórico.'); }}>{inactive ? 'Reactivar dirección' : 'Logística inactiva esta dirección'}</Button>} />

    <Typography variant="body2" color="text.secondary" sx={{ overflowWrap: 'anywhere' }}>{customerName} › {address.label} › Contactos</Typography>
    <Paper variant="outlined" sx={{ p: 1.5, mt: 1, mb: 2, borderRadius: 2 }}>
      <Stack direction={{ xs: 'column', sm: 'row' }} gap={1} justifyContent="space-between" alignItems={{ sm: 'center' }}>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="body2" color="text.secondary">{customerName}</Typography>
          <Stack direction="row" spacing={1} alignItems="center"><LocationOn fontSize="small" /><Typography fontWeight={700}>{address.label}</Typography>
            <Chip size="small" label={inactive ? 'Inactiva' : 'Activa'} color={inactive ? 'default' : 'success'} variant="outlined" /></Stack>
          <Typography variant="body2" sx={{ mt: .5, overflowWrap: 'anywhere' }}>{address.street}</Typography>
        </Box>
        {canEdit && <Stack direction={{ xs: 'column', sm: 'row' }} gap={1} sx={{ flexShrink: 0 }}>
          <Button variant="outlined" startIcon={<PlaylistAdd />} onClick={() => setAssociating(true)} sx={{ minHeight: 44 }}>Asociar a esta dirección</Button>
          <Button variant="contained" startIcon={<Add />} onClick={() => setDialog({})} sx={{ minHeight: 44 }}>Agregar contacto</Button>
        </Stack>}
      </Stack>
    </Paper>

    {inactive && <Alert severity="warning" sx={{ mb: 2 }}>{MSG.inactiveAddress}</Alert>}

    <Typography component="h2" variant="subtitle1" fontWeight={700} sx={{ mb: 1 }}>CONTACTOS DE ESTA DIRECCIÓN ({here.length})</Typography>
    {here.length ? <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0,1fr))' }, gap: 1.5, mb: 3 }}>
      {here.map(c => <ContactCard key={c.id} c={c} otherAddresses={others(c)} showGroup={!credit}>
        {canEdit && <><Button size="small" variant="outlined" startIcon={<EditOutlined />} sx={{ minHeight: 40 }} onClick={() => setDialog({ contact: c })}>Editar</Button>
          <Button size="small" color="error" startIcon={<LinkOff />} sx={{ minHeight: 40 }} onClick={() => setToInactivate({ contact: c, associationId: activeFor(state, c.id).find(a => a.addressId === address.id)!.id })}>Inactivar asociación</Button></>}
      </ContactCard>)}
    </Box> : <Alert severity="info" sx={{ mb: 3 }}>{!inactive && withoutAddress.length ? MSG.pendingClient : MSG.emptyAddress}</Alert>}

    {!inactive && withoutAddress.length > 0 && <>
      <Typography component="h2" variant="subtitle1" fontWeight={700} sx={{ mb: .5 }}>SIN DIRECCIÓN ASOCIADA ({withoutAddress.length})</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>Contactos del cliente que todavía no se asocian a ninguna dirección. Son del cliente, no de esta dirección; se asocian con «Asociar a esta dirección».</Typography>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0,1fr))' }, gap: 1.5, mb: 3 }}>
        {withoutAddress.map(c => <ContactCard key={c.id} c={c} showGroup={!credit}><Chip size="small" variant="outlined" label="Sin dirección asociada" /></ContactCard>)}
      </Box>
    </>}

    <Button onClick={() => setShowHistory(v => !v)} endIcon={showHistory ? <ExpandLess /> : <ExpandMore />} sx={{ minHeight: 44 }} aria-expanded={showHistory}>Histórico ({history.length})</Button>
    <Collapse in={showHistory}>
      {history.length ? <Stack spacing={1} sx={{ mt: 1 }}>{history.map(h => <Paper key={h.id} variant="outlined" sx={{ p: 1.5, bgcolor: '#fafafa' }}>
        <Typography fontWeight={600} sx={{ overflowWrap: 'anywhere' }}>{nameOf(h.contactId)}</Typography>
        <Typography variant="body2" color="text.secondary">Del {fmtDate(h.from)} al {fmtDateTime(h.to)} · Motivo: {h.reason} · {h.by}</Typography>
      </Paper>)}</Stack> : <Typography variant="body2" sx={{ mt: 1 }}>{MSG.emptyHistory}</Typography>}
    </Collapse>

    {dialog && <ContactDialog key={dialog.contact?.id ?? 'new'} open customerId={customerId} customerName={customerName} addressLabel={dialog.contact ? undefined : address.label} addressLabels={labels} contact={dialog.contact}
      onClose={() => setDialog(null)}
      onUseExisting={c => { setContactsState(s => associate(s, c.id, address.id, true)); setNotice(activeFor(state, c.id).some(a => a.addressId === address.id) ? 'Ese contacto ya está en esta dirección.' : MSG.associated); setDialog(null); }}
      onSave={(form, reason) => { setContactsState(s => dialog.contact ? updateContact(s, dialog.contact.id, form) : createContact(s, customerId, form, address.id, reason)); setNotice(dialog.contact ? 'Contacto actualizado.' : MSG.added); setDialog(null); }} />}
    {associating && <AssociateDialog open customerId={customerId} address={address} addresses={addresses} onClose={() => setAssociating(false)}
      onPick={c => { setContactsState(s => associate(s, c.id, address.id)); setNotice(MSG.associated); setAssociating(false); }} />}
    {toInactivate && <InactivateDialog key={toInactivate.associationId} open contactName={toInactivate.contact.name} addressLabel={address.label}
      otherAddresses={others(toInactivate.contact)}
      onClose={() => setToInactivate(null)}
      onConfirm={reason => { setContactsState(s => inactivate(s, toInactivate.associationId, reason)); setNotice('Asociación inactivada. Quedó en el histórico.'); setToInactivate(null); }} />}
    <Snackbar open={!!notice} autoHideDuration={4000} onClose={() => setNotice('')} message={notice} />
  </Box>;
}
