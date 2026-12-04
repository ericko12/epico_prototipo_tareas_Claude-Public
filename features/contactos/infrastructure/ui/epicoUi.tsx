'use client';

import { Chip, IconButton } from '@mui/material';
import type { ChipProps, SxProps, Theme } from '@mui/material';
import { Close } from '@mui/icons-material';

/**
 * Piezas de Epico que el prototipo copia tal cual, con los valores de su código:
 * colores de `ColorsEpico.ts`, la X y el «Cerrar» de `ModalGeneric.tsx`, la confirmación de
 * `ModalDelete.tsx`, las acciones de `AddressesCards.tsx` y los chips de 4 px de
 * `AccordionDetailsTransfer.tsx` / `ChipProcedencia.tsx`.
 */
export const EPICO = {
  black: '#000000E0', primary: '#1B3892', gray: '#4A5568', darkBlue: '#2D3748', darkCharcoal: '#1A202C',
  grayNeutral: '#CBD5E0', lightBlueishGray: '#e2e8f0', purple: '#411B92', purpleLight: '#EDE7F6',
  orange: '#FF8F00', orangeBg: '#FFF8E1', green: '#43A047', greenBg: '#E8F5E9', red: '#E6002B', white: '#FFFFFF',
} as const;

/** Acción de tarjeta: solo texto negro de 14 px con el ícono gris al final («Editar ✎» de AddressesCards). */
export const actionSx: SxProps<Theme> = {
  color: EPICO.black, textTransform: 'none', fontWeight: 400, fontSize: 14, whiteSpace: 'nowrap', minHeight: { xs: 44, md: 'auto' },
};
export const actionIconSx = { color: EPICO.gray };

/** «Cerrar» / «Cancelar» de ModalGeneric: borde gris, texto carbón, 6rem por 32 px en escritorio. */
export const closeBtnSx: SxProps<Theme> = {
  width: { md: '6rem' }, borderRadius: '4px', height: { md: 32 }, minHeight: { xs: 44, md: 32 }, fontSize: 16, fontWeight: 500,
  textTransform: 'none', color: EPICO.darkCharcoal, borderColor: EPICO.grayNeutral, '&:hover': { borderColor: EPICO.grayNeutral },
};

/** Botón principal de ModalGeneric («Guardar»): azul de Epico, 6.35rem por 32 px. */
export const saveBtnSx: SxProps<Theme> = {
  minWidth: { md: '6.35rem' }, borderRadius: '4px', height: { md: 32 }, minHeight: { xs: 44, md: 32 }, fontSize: 16, textTransform: 'none',
  bgcolor: EPICO.primary, color: EPICO.white, '&:hover': { bgcolor: EPICO.primary }, '&.Mui-disabled': { bgcolor: '#9FA8DA', color: EPICO.white },
};

/** Botones de ModalDelete: «Cancelar» con borde y texto negro; la acción en rojo de Epico, 94 px. */
export const deleteCancelSx: SxProps<Theme> = { borderRadius: 2, color: EPICO.black, fontSize: 16, height: 36, minHeight: { xs: 44, md: 36 }, textTransform: 'none' };
export const deleteOkSx: SxProps<Theme> = {
  borderRadius: 2, bgcolor: EPICO.red, color: EPICO.white, fontSize: 16, height: 36, minHeight: { xs: 44, md: 36 }, minWidth: 94, textTransform: 'none',
  '&:hover': { bgcolor: EPICO.red }, '&.Mui-disabled': { bgcolor: EPICO.red, color: EPICO.white, opacity: .5 },
};

/** Título de los diálogos de Epico: mayúsculas, 18 px, con espacio a la derecha para la X. */
export const dialogTitleSx: SxProps<Theme> = { textTransform: 'uppercase', fontSize: { xs: 16, sm: 18 }, fontWeight: 700, pr: 7 };

/** La X de ModalGeneric, arriba a la derecha, de 44 px en móvil. */
export function CloseX({ onClick }: { onClick: () => void }) {
  return <IconButton size="small" aria-label="Cerrar" onClick={onClick}
    sx={{ position: 'absolute', top: { xs: 6, md: 12 }, right: { xs: 4, md: 10 }, minWidth: { xs: 44, md: 'auto' }, minHeight: { xs: 44, md: 'auto' }, color: EPICO.darkCharcoal }}>
    <Close />
  </IconButton>;
}

type Tone = 'neutral' | 'warning' | 'primary' | 'purple' | 'success';
const TONES: Record<Tone, { color: string; bgcolor: string }> = {
  neutral: { color: EPICO.darkBlue, bgcolor: EPICO.lightBlueishGray },
  warning: { color: EPICO.orange, bgcolor: EPICO.orangeBg },
  primary: { color: EPICO.primary, bgcolor: '#E8EAF6' },
  purple: { color: EPICO.purple, bgcolor: EPICO.purpleLight },
  success: { color: EPICO.green, bgcolor: EPICO.greenBg },
};

/** Chip de Epico: esquinas de 4 px, 13 px de letra, color de texto sobre fondo claro. */
export function EpicoChip({ tone = 'neutral', sx, ...props }: Omit<ChipProps, 'color' | 'variant'> & { tone?: Tone }) {
  const t = TONES[tone];
  return <Chip size="small" {...props} sx={{
    borderRadius: '4px', fontSize: 13, fontWeight: 500, color: t.color, bgcolor: t.bgcolor,
    '& .MuiChip-icon': { color: t.color, fontSize: 16 }, ...sx as object,
  }} />;
}
