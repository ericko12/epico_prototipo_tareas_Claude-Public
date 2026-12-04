'use client';

import { Box, Paper, Stack, Typography } from '@mui/material';
import { CheckCircle, Email, Person, Phone, Verified } from '@mui/icons-material';
import { EPICO, EpicoChip } from './epicoUi';
import { DECIDES_LABEL, missing } from '../../domain/contactos';
import type { Contact } from '../../domain/contactos';

/**
 * Tarjeta de un Contacto: nombre, área, decisor, Grupo (salvo para Crédito y campañas), canales y
 * faltantes del heredado. Tarjeta con borde y 8 px de esquina como las de AddressesCards; chips de
 * 4 px como los de Epico. El principal lleva el morado de la paleta (ColorPurple), que no choca con
 * el azul de «Decide la compra».
 */
export default function ContactCard({ c, otherAddresses = [], showGroup = true, children }: {
  c: Contact; otherAddresses?: string[]; showGroup?: boolean; children?: React.ReactNode;
}) {
  const gaps = missing(c);
  const link = { color: EPICO.black, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: .75, minHeight: 32 };
  return <Paper variant="outlined" sx={{ p: 1.5, borderRadius: '8px', minWidth: 0, ...(c.principal ? { borderLeft: `4px solid ${EPICO.purple}` } : {}) }}>
    <Stack direction="row" spacing={1} alignItems="flex-start">
      <Person fontSize="small" sx={{ mt: .3, color: EPICO.darkBlue }} />
      <Box sx={{ minWidth: 0, flex: 1 }}>
        <Typography fontWeight={700} sx={{ overflowWrap: 'anywhere', color: EPICO.black }}>{c.name}</Typography>
        <Stack direction="row" gap={.75} flexWrap="wrap" sx={{ mt: .75 }}>
          {c.principal && <EpicoChip tone="purple" icon={<Verified />} label="Contacto principal" sx={{ fontWeight: 600 }} />}
          {c.area ? <EpicoChip label={c.area} /> : <EpicoChip tone="warning" label="Área: falta" />}
          {c.decides && <EpicoChip tone="primary" icon={<CheckCircle />} label={DECIDES_LABEL} />}
        </Stack>
      </Box>
    </Stack>
    <Stack spacing={.5} sx={{ mt: 1.25, pl: { sm: 3.5 } }}>
      {c.principal && <Typography variant="body2" sx={{ color: EPICO.gray }}>Epico lo usa para llenar el correo en cotizaciones, estado de cuenta y ligas de pago.</Typography>}
      {showGroup && c.group && <Typography variant="body2" sx={{ color: EPICO.gray }}>GRUPO: {c.group}</Typography>}
      {c.rows.map((r, i) => <Stack key={i} direction={{ xs: 'column', sm: 'row' }} columnGap={2} rowGap={.25} sx={{ minWidth: 0 }}>
        {r.number && <Typography variant="body2" component="a" href={`tel:${r.number}`} sx={link}><Phone sx={{ fontSize: 16, color: EPICO.gray }} />{r.number}{r.ext && ` ext. ${r.ext}`}</Typography>}
        {r.email && <Typography variant="body2" component="a" href={`mailto:${r.email}`} sx={{ ...link, overflowWrap: 'anywhere', minWidth: 0 }}><Email sx={{ fontSize: 16, flexShrink: 0, color: EPICO.gray }} />{r.email}</Typography>}
      </Stack>)}
      {gaps.some(g => g !== 'Área de contacto') && <Stack direction="row" gap={.75} flexWrap="wrap">
        {gaps.filter(g => g !== 'Área de contacto').map(g => <EpicoChip key={g} tone="warning" label={`${g}: falta`} />)}
      </Stack>}
      {otherAddresses.length > 0 && <Typography variant="body2" sx={{ color: EPICO.gray }}>También en: {otherAddresses.join(', ')}</Typography>}
    </Stack>
    {children && <Stack direction="row" columnGap={1} rowGap={.5} flexWrap="wrap" alignItems="center" sx={{ mt: 1, pl: { sm: 3.5 } }}>{children}</Stack>}
  </Paper>;
}
