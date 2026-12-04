'use client';

import { useEffect, useState } from 'react';
import { Alert, Box, Button, Collapse, Dialog, DialogActions, DialogContent, DialogTitle, Paper, Snackbar, Stack, Typography, useMediaQuery, useTheme } from '@mui/material';
import { AddOutlined, Delete, Edit, ExpandLess, ExpandMore, Visibility } from '@mui/icons-material';
import { CloseX, actionIconSx, actionSx, closeBtnSx, deleteCancelSx, deleteOkSx, dialogTitleSx, EPICO } from './epicoUi';
import { MSG, activeFor, auditConsult, canDelete, createContact, customerContacts, deleteContact, isActive, sortClientList, updateContact } from '../../domain/contactos';
import type { Contact } from '../../domain/contactos';
import { fmtDate, fmtDateTime, setContactsState, useContacts } from './contactsStore';
import ContactDialog from './ContactDialog';
import ContactCard from './ContactCard';
import type { AddressRef } from './ContactosDireccionPage';

/**
 * Contactos del Cliente desde la ficha (CONTACTO ▾): principal, decisores y demás (clar. 40). El
 * alta de aquí queda sin dirección (clar. 10); solo aquí se elimina (clar. 30). Crédito y campañas
 * consultan sin editar y sin el Grupo, y cada consulta queda registrada (clar. C2-16, C2-23).
 */
export default function ContactosClienteDialog({ open, customerId, customerName, addresses, onClose }: {
  open: boolean; customerId: string; customerName: string; addresses: AddressRef[]; onClose: () => void;
}) {
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down('sm'));
  const state = useContacts();
  const [dialog, setDialog] = useState<{ contact?: Contact } | null>(null);
  const [toDelete, setToDelete] = useState<Contact | null>(null);
  const [detail, setDetail] = useState<Contact | null>(null);
  const [openHistory, setOpenHistory] = useState('');
  const [notice, setNotice] = useState('');
  const credit = state.role === 'credito';
  const canEdit = state.role === 'edit';
  const list = sortClientList(customerContacts(state, customerId));
  const labels = Object.fromEntries(addresses.map(a => [a.id, a.label]));
  const where = (c: Contact) => activeFor(state, c.id).map(a => labels[a.addressId] ?? a.addressId);
  const noActive = addresses.length > 0 && addresses.every(a => state.inactiveAddresses.includes(a.id));
  const nameOf = (id: string) => state.contacts.find(c => c.id === id)?.name ?? id;
  useEffect(() => { if (open) setContactsState(s => auditConsult(s, `Contactos del cliente ${customerName}`)); }, [open, state.role]); // eslint-disable-line react-hooks/exhaustive-deps

  return <>
    <Dialog open={open} onClose={onClose} fullScreen={fullScreen} maxWidth="md" fullWidth aria-labelledby="client-contacts-title">
      <DialogTitle id="client-contacts-title" sx={dialogTitleSx}>Contactos del cliente</DialogTitle>
      <CloseX onClick={onClose} />
      <DialogContent dividers>
        <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" gap={1} sx={{ mb: 2 }}>
          <Box sx={{ minWidth: 0 }}><Typography variant="body2" color="text.secondary" fontWeight={600}>CLIENTE</Typography><Typography fontWeight={700} sx={{ overflowWrap: 'anywhere' }}>{customerName}</Typography></Box>
          {canEdit && <Button variant="outlined" endIcon={<AddOutlined />} onClick={() => setDialog({})} sx={{ minHeight: 44, alignSelf: { sm: 'center' }, borderRadius: '4px', textTransform: 'none', fontSize: 16, fontWeight: 500, color: EPICO.black, '& .MuiButton-endIcon': { color: EPICO.primary } }}>Crear Contacto</Button>}
        </Stack>
        {credit && <Alert severity="info" sx={{ mb: 2 }}>Consulta para Crédito y campañas: sin edición y sin Grupo. Cada consulta queda registrada.</Alert>}
        {noActive && <Alert severity="warning" sx={{ mb: 2 }}>{MSG.noActiveAddresses}</Alert>}
        <Stack spacing={1.25}>{list.map((c, i) => {
          const at = where(c);
          return <ContactCard key={c.id} c={{ ...c, name: `${i + 1} - ${c.name}` }} showGroup={!credit}>
            <Typography variant="body2" sx={{ width: '100%', color: EPICO.gray, mb: .25 }}>{at.length ? `Direcciones: ${at.join(', ')}` : 'Sin dirección asociada'}</Typography>
            {credit && <Button size="small" endIcon={<Visibility sx={actionIconSx} />} onClick={() => { setDetail(c); setContactsState(s => auditConsult(s, `Detalle de ${c.name}`)); }} sx={actionSx}>Ver detalle</Button>}
            {canEdit && <Button size="small" endIcon={<Edit sx={actionIconSx} />} onClick={() => setDialog({ contact: c })} sx={actionSx}>Editar</Button>}
            {canEdit && canDelete(c) && <Button size="small" endIcon={<Delete sx={{ color: EPICO.darkBlue }} />} onClick={() => setToDelete(c)} sx={actionSx} aria-label={`Eliminar a ${c.name}`}>Eliminar</Button>}
          </ContactCard>;
        })}</Stack>
        {noActive && <Box sx={{ mt: 3 }}>
          <Typography component="h3" variant="subtitle1" fontWeight={700} sx={{ mb: 1 }}>DIRECCIONES INACTIVAS</Typography>
          <Stack spacing={1}>{addresses.map(a => {
            const hist = state.associations.filter(x => x.addressId === a.id && !isActive(x)).sort((x, y) => y.to.localeCompare(x.to));
            return <Paper key={a.id} variant="outlined" sx={{ p: 1.5 }}>
              <Button onClick={() => setOpenHistory(v => v === a.id ? '' : a.id)} endIcon={openHistory === a.id ? <ExpandLess /> : <ExpandMore />} aria-expanded={openHistory === a.id} sx={{ minHeight: 40 }}>{a.label} · Histórico ({hist.length})</Button>
              <Collapse in={openHistory === a.id}>
                {hist.length ? hist.map(h => <Typography key={h.id} variant="body2" color="text.secondary" sx={{ mt: .5 }}>{nameOf(h.contactId)} · del {fmtDate(h.from)} al {fmtDateTime(h.to)} · {h.reason}</Typography>)
                  : <Typography variant="body2" sx={{ mt: .5 }}>{MSG.emptyHistory}</Typography>}
              </Collapse>
            </Paper>;
          })}</Stack>
        </Box>}
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}><Button variant="outlined" onClick={onClose} sx={closeBtnSx}>Cerrar</Button></DialogActions>
    </Dialog>
    {dialog && <ContactDialog key={dialog.contact?.id ?? 'new'} open customerId={customerId} customerName={customerName} addressLabels={labels} contact={dialog.contact}
      onClose={() => setDialog(null)}
      onUseExisting={c => { setDialog({ contact: c }); }}
      onSave={(form, reason) => { setContactsState(s => dialog.contact ? updateContact(s, dialog.contact.id, form) : createContact(s, customerId, form, undefined, reason)); setNotice(dialog.contact ? 'Contacto actualizado.' : 'Contacto agregado al cliente, sin dirección asociada.'); setDialog(null); }} />}
    <Dialog open={!!detail} onClose={() => setDetail(null)} maxWidth="sm" fullWidth aria-labelledby="detail-title">
      <DialogTitle id="detail-title" sx={dialogTitleSx}>Detalle del contacto</DialogTitle>
      <CloseX onClick={() => setDetail(null)} />
      <DialogContent dividers>{detail && <ContactCard c={detail} showGroup={false} otherAddresses={where(detail)} />}</DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}><Button variant="outlined" onClick={() => setDetail(null)} sx={closeBtnSx}>Cerrar</Button></DialogActions>
    </Dialog>
    <Dialog open={!!toDelete} onClose={() => setToDelete(null)} maxWidth="xs" fullWidth aria-labelledby="delete-contact-title">
      <DialogTitle id="delete-contact-title" sx={dialogTitleSx}>Eliminar contacto</DialogTitle>
      <CloseX onClick={() => setToDelete(null)} />
      <DialogContent dividers>
        <Typography><b>{toDelete?.name}</b> dejará de aparecer en el cliente{toDelete && where(toDelete).length ? ` y en ${where(toDelete).join(', ')}` : ''}.</Typography>
        {toDelete && where(toDelete).length > 0 && <Typography color="text.secondary" sx={{ mt: 1 }}>Sus asociaciones quedan en el histórico de cada dirección con el motivo «Contacto eliminado».</Typography>}
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2, gap: 1 }}>
        <Button variant="outlined" onClick={() => setToDelete(null)} sx={deleteCancelSx}>Cancelar</Button>
        <Button variant="contained" onClick={() => { setContactsState(s => deleteContact(s, toDelete!.id)); setNotice('Contacto eliminado.'); setToDelete(null); }} sx={deleteOkSx}>Eliminar</Button>
      </DialogActions>
    </Dialog>
    <Snackbar open={!!notice} autoHideDuration={4000} onClose={() => setNotice('')} message={notice} />
  </>;
}
