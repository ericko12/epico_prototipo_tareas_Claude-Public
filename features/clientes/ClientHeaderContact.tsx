'use client';

import { useState } from 'react';
import { Box, MenuItem, Select, Stack, Typography } from '@mui/material';
import { Email, Person, Phone } from '@mui/icons-material';
import { customerContacts, sortClientList } from '@/features/contactos/domain/contactos';
import type { Contact } from '@/features/contactos/domain/contactos';
import { useContacts } from '@/features/contactos/infrastructure/ui/contactsStore';

/** Teléfono a 10 dígitos como en Epico: «33 1777 7421». */
const fmtPhone = (n: string) => n.length === 10 ? `${n.slice(0, 2)} ${n.slice(2, 6)} ${n.slice(6)}` : n;

/** Control de Epico: cuadro azul con el ícono y, a la derecha, el dato con su flecha para elegir otro. */
function IconSelect({ icon, label, values, width }: { icon: React.ReactNode; label: string; values: string[]; width: number }) {
  const [value, setValue] = useState(0);
  const current = Math.min(value, Math.max(values.length - 1, 0));
  return <Stack direction="row" aria-label={label} sx={{ height: 40, width: { xs: '100%', sm: width }, maxWidth: '100%', border: '1px solid #c9cfd8', borderRadius: 1, overflow: 'hidden', bgcolor: '#fff' }}>
    <Box sx={{ width: 46, flexShrink: 0, bgcolor: 'primary.main', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{icon}</Box>
    <Select variant="standard" disableUnderline value={values.length ? current : ''} onChange={e => setValue(Number(e.target.value))} displayEmpty
      inputProps={{ 'aria-label': label }}
      sx={{ flex: 1, minWidth: 0, px: 1.5, fontSize: 15, '& .MuiSelect-select': { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', py: 0 } }}>
      {values.length ? values.map((v, i) => <MenuItem key={i} value={i}>{v}</MenuItem>) : <MenuItem value="" disabled>Sin dato</MenuItem>}
    </Select>
  </Stack>;
}

/**
 * Cabecera de contacto del Cliente, igual que en Epico: «CONTACTO:» elige el contacto, y su
 * teléfono y su correo se muestran al lado. «Editar» abre los contactos del Cliente. En el 529 la
 * lista sale de los contactos simulados; en los demás, del dato del cliente.
 */
export function useHeaderContacts(client: { id: string; name: string; phone: string; email: string }) {
  const state = useContacts();
  const list: Contact[] = client.id === '529'
    ? sortClientList(customerContacts(state, client.id))
    : [{ id: 'h', customerId: client.id, name: client.name, area: '', decides: false, principal: true, rows: [{ number: client.phone, ext: '', email: client.email }], createdAt: '' } as Contact];
  return list;
}

export function ContactSelector({ contacts, index, onChange }: { contacts: Contact[]; index: number; onChange: (i: number) => void }) {
  return <Stack direction="row" alignItems="center" spacing={1} sx={{ minWidth: 0 }}>
    <Person sx={{ color: '#3d4350' }} />
    <Typography fontSize={20} sx={{ whiteSpace: 'nowrap' }}>CONTACTO:</Typography>
    <Select size="small" value={contacts.length ? Math.min(index, contacts.length - 1) : ''} onChange={e => onChange(Number(e.target.value))}
      inputProps={{ 'aria-label': 'Contacto' }}
      sx={{ minWidth: 0, width: { xs: '100%', sm: 360 }, fontSize: 16, '& .MuiSelect-select': { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }}>
      {contacts.map((c, i) => <MenuItem key={c.id} value={i} sx={{ fontSize: 18, maxWidth: 440 }}><Box component="span" sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{i + 1} - {c.name.toUpperCase()}{c.principal ? ' · PRINCIPAL' : ''}</Box></MenuItem>)}
    </Select>
  </Stack>;
}

export function ContactChannels({ contact }: { contact?: Contact }) {
  const phones = (contact?.rows ?? []).filter(r => r.number).map(r => `${fmtPhone(r.number)}${r.ext ? ` Ext ${r.ext}` : ''}`);
  const emails = (contact?.rows ?? []).filter(r => r.email).map(r => r.email);
  return <>
    <IconSelect key={`p-${contact?.id}`} icon={<Phone />} label="Teléfono del contacto" values={phones} width={240} />
    <IconSelect key={`e-${contact?.id}`} icon={<Email />} label="Correo del contacto" values={emails} width={360} />
  </>;
}
