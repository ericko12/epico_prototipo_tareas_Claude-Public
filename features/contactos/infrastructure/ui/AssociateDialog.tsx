'use client';

import { useState } from 'react';
import { Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, InputAdornment, Stack, TextField, Typography, useMediaQuery, useTheme } from '@mui/material';
import { CheckCircle, PlaylistAdd, Search } from '@mui/icons-material';
import { DECIDES_LABEL, MSG, activeFor, associateCandidates } from '../../domain/contactos';
import type { Contact } from '../../domain/contactos';
import { useContacts } from './contactsStore';
import type { AddressRef } from './ContactosDireccionPage';

/**
 * «Asociar a esta dirección» (UX-VIEW-02): busca por nombre entre los Contactos del Cliente que no
 * están en esta Dirección, sin distinguir mayúsculas ni acentos, y asocia sin confirmación (clar. 15, 40, 45).
 */
export default function AssociateDialog({ open, customerId, address, addresses, onClose, onPick }: {
  open: boolean; customerId: string; address: AddressRef; addresses: AddressRef[];
  onClose: () => void; onPick: (c: Contact) => void;
}) {
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down('sm'));
  const state = useContacts();
  const [query, setQuery] = useState('');
  const { outside, matches } = associateCandidates(state, customerId, address.id, query);
  const where = (c: Contact) => activeFor(state, c.id).map(a => addresses.find(x => x.id === a.addressId)?.label ?? a.addressId);

  return <Dialog open={open} onClose={onClose} fullScreen={fullScreen} maxWidth="sm" fullWidth aria-labelledby="associate-title">
    <DialogTitle id="associate-title" sx={{ textTransform: 'uppercase', fontWeight: 700 }}>Asociar a esta dirección</DialogTitle>
    <DialogContent dividers>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>{address.label} · Contactos del cliente que todavía no están en esta dirección.</Typography>
      {outside.length === 0 ? <Typography role="status">{MSG.nothingToAssociate}</Typography> : <>
        <TextField autoFocus fullWidth size="small" placeholder="Buscar por nombre" value={query} onChange={e => setQuery(e.target.value)}
          inputProps={{ 'aria-label': 'Buscar contacto del cliente por nombre' }} InputProps={{ startAdornment: <InputAdornment position="start"><Search /></InputAdornment> }} sx={{ mb: 1.5 }} />
        {matches.length === 0 ? <Typography role="status">{MSG.noResults(query.trim())}</Typography> :
          <Stack spacing={1}>{matches.map(c => {
            const at = where(c);
            return <Box key={c.id} sx={{ p: 1.25, border: '1px solid', borderColor: 'divider', borderRadius: 2, display: 'flex', gap: 1, alignItems: { xs: 'flex-start', sm: 'center' }, flexDirection: { xs: 'column', sm: 'row' } }}>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography fontWeight={600} sx={{ overflowWrap: 'anywhere' }}>{c.name}</Typography>
                <Stack direction="row" gap={.75} flexWrap="wrap" sx={{ mt: .5 }}>
                  {c.principal && <Chip size="small" variant="outlined" label="Principal" />}
                  {c.area ? <Chip size="small" label={c.area} /> : <Chip size="small" variant="outlined" color="warning" label="Área: falta" />}
                  {c.decides && <Chip size="small" color="primary" icon={<CheckCircle />} label={DECIDES_LABEL} />}
                </Stack>
                <Typography variant="body2" color="text.secondary" sx={{ mt: .5 }}>{at.length ? `Ya está en: ${at.join(', ')}` : 'Sin dirección asociada'}</Typography>
              </Box>
              <Button size="small" variant="outlined" startIcon={<PlaylistAdd />} onClick={() => onPick(c)} sx={{ minHeight: 40, flexShrink: 0 }} aria-label={`Asociar a ${c.name} a esta dirección`}>Asociar</Button>
            </Box>;
          })}</Stack>}
      </>}
    </DialogContent>
    <DialogActions sx={{ px: 3, py: 2 }}><Button variant="outlined" onClick={onClose} sx={{ minHeight: 44 }}>Cerrar</Button></DialogActions>
  </Dialog>;
}
