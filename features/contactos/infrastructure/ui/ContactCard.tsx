'use client';

import { Box, Chip, Paper, Stack, Typography } from '@mui/material';
import { CheckCircle, MailOutline, PersonOutline, PhoneOutlined } from '@mui/icons-material';
import { DECIDES_LABEL, missing } from '../../domain/contactos';
import type { Contact } from '../../domain/contactos';

/** Tarjeta de un Contacto: nombre, área, decisor, Grupo (salvo para Crédito y campañas), canales y faltantes del heredado. */
export default function ContactCard({ c, otherAddresses = [], showGroup = true, children }: {
  c: Contact; otherAddresses?: string[]; showGroup?: boolean; children?: React.ReactNode;
}) {
  const gaps = missing(c);
  return <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 2, minWidth: 0 }}>
    <Stack direction="row" spacing={1} alignItems="flex-start">
      <PersonOutline fontSize="small" sx={{ mt: .3, color: 'text.secondary' }} />
      <Box sx={{ minWidth: 0, flex: 1 }}>
        <Typography fontWeight={700} sx={{ overflowWrap: 'anywhere' }}>{c.name}</Typography>
        <Stack direction="row" gap={.75} flexWrap="wrap" sx={{ mt: .75 }}>
          {c.principal && <Chip size="small" variant="outlined" label="Principal" />}
          {c.area ? <Chip size="small" label={c.area} /> : <Chip size="small" variant="outlined" color="warning" label="Área: falta" />}
          {c.decides && <Chip size="small" color="primary" icon={<CheckCircle />} label={DECIDES_LABEL} />}
        </Stack>
      </Box>
    </Stack>
    <Stack spacing={.5} sx={{ mt: 1.25, pl: { sm: 3.5 } }}>
      {showGroup && c.group && <Typography variant="body2" color="text.secondary">GRUPO: {c.group}</Typography>}
      {c.rows.map((r, i) => <Stack key={i} direction={{ xs: 'column', sm: 'row' }} columnGap={2} rowGap={.25} sx={{ minWidth: 0 }}>
        {r.number && <Typography variant="body2" component="a" href={`tel:${r.number}`} sx={{ color: 'inherit', display: 'inline-flex', alignItems: 'center', gap: .5, minHeight: 32 }}><PhoneOutlined sx={{ fontSize: 16 }} />{r.number}{r.ext && ` ext. ${r.ext}`}</Typography>}
        {r.email && <Typography variant="body2" component="a" href={`mailto:${r.email}`} sx={{ color: 'inherit', display: 'inline-flex', alignItems: 'center', gap: .5, minHeight: 32, overflowWrap: 'anywhere', minWidth: 0 }}><MailOutline sx={{ fontSize: 16, flexShrink: 0 }} />{r.email}</Typography>}
      </Stack>)}
      {gaps.filter(g => g !== 'Área de contacto').map(g => <Typography key={g} variant="body2" color="warning.dark">{g}: falta</Typography>)}
      {otherAddresses.length > 0 && <Typography variant="body2" color="text.secondary">También en: {otherAddresses.join(', ')}</Typography>}
    </Stack>
    {children && <Stack direction="row" gap={1} flexWrap="wrap" sx={{ mt: 1.25, pl: { sm: 3.5 } }}>{children}</Stack>}
  </Paper>;
}
