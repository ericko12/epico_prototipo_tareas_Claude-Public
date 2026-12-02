'use client';

import { useEffect, useState } from 'react';
import { INITIAL_FLEETS, validStoredFleets } from '../../domain/fleet';
import type { Fleet } from '../../domain/fleet';

/** Clave propia de esta versión (v3: folios desde 10000); las anteriores se ignoran. */
export const STORAGE_KEY = 'epico-tareas-fleet-review-v3';

/** Grupos guardados del prototipo, compartidos entre la pantalla de Dirección y el reporte del administrador. */
export function useFleetStore() {
  const [groups, setGroups] = useState<Fleet[]>(INITIAL_FLEETS);
  const [loaded, setLoaded] = useState(false);
  const [storageAvailable, setStorageAvailable] = useState(true);
  const [restored, setRestored] = useState(false);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) { const parsed = JSON.parse(raw); if (validStoredFleets(parsed)) setGroups(parsed); else setRestored(true); }
    } catch { setStorageAvailable(false); }
    setLoaded(true);
  }, []);
  useEffect(() => { if (loaded) { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(groups)); } catch { setStorageAvailable(false); } } }, [groups, loaded]);
  const reset = () => setGroups(INITIAL_FLEETS);
  return { groups, setGroups, loaded, storageAvailable, restored, reset };
}

const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
/** «27 Noviembre 2026», como en el ambiente de pruebas. */
export const fmtDate = (value: string) => { const d = new Date(value); return `${String(d.getDate()).padStart(2, '0')} ${MESES[d.getMonth()]} ${d.getFullYear()}`; };
export const fmtDateTime = (value: string) => new Date(value).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' });
