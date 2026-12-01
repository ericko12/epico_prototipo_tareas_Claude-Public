"use client";
// UX-VIEW-07 — Historial del cliente (UX-SPEC-F2-004 0.27, cierre B-43).
// Lista cronológica de eventos del cliente dentro del módulo Agenda: no es el calendario, porque el
// calendario no muestra eventos cancelados. Datos DUMMY (historial.data.ts).
import { useEffect, useMemo, useState } from "react";
import {
  Alert, Box, Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, Divider, FormControlLabel,
  IconButton, MenuItem, Skeleton, Stack, TextField, Typography, useMediaQuery, useTheme,
} from "@mui/material";
import { ArrowBack, Close } from "@mui/icons-material";
import { ColorsEpico } from "@/features/common/domain/enums/ColorsEpico";
import { FontSizesEnum } from "@/features/common/domain/enums/FontSizes";
import { FontWeightEnum } from "@/features/common/domain/enums/FontWeight";
import { useAgenda } from "@/features/agenda/application/AgendaContext";
import { useSetBreadcrumb } from "@/features/layoutMain/infrastructure/ui/BreadcrumbContext";
import type { Role } from "@/features/agenda/domain/agenda.types";
import {
  ClientHistoryEvent, HistoryLabel, OTHER_REGION_LABEL, historyLabel, visibleClientHistory,
} from "@/features/agenda/domain/historial.data";

const PAGE_SIZE = 6;
const base = process.env.NEXT_PUBLIC_BASE_PATH || "";

// Textos aprobados (UX-SPEC-F2-004 0.27)
const UX_MSG_28 = "No hay actividades de este cliente dentro de tu alcance en los últimos 12 meses ni programadas.";
const UX_MSG_29 = "No pudimos cargar el historial. Intenta nuevamente.";
const UX_MSG_30 = "Se muestran los últimos 12 meses y las actividades programadas.";

const LABEL_STYLE: Record<HistoryLabel, { color: string; bg: string }> = {
  "Planeada": { color: ColorsEpico.ColorSecondary, bg: ColorsEpico.ColorInfo },
  "En curso": { color: ColorsEpico.ColorVibrantYellow, bg: ColorsEpico.ColorSoftBeige },
  "Concluida": { color: ColorsEpico.ColorForestGreen, bg: ColorsEpico.ColorMintGreen },
  "Concluida — cierre automático": { color: ColorsEpico.ColorForestGreen, bg: ColorsEpico.ColorMintGreen },
  "Vencida / no ejecutada": { color: ColorsEpico.ColorDeepCrimson, bg: ColorsEpico.ColorPastelPink },
  "Pasada": { color: ColorsEpico.ColorGray, bg: ColorsEpico.ColorSkyBlue },
  "Cancelada": { color: ColorsEpico.ColorSoftRed, bg: "#FFFFFF" },
};

const StatusLabel = ({ label }: { label: HistoryLabel }) => {
  const s = LABEL_STYLE[label];
  return (
    <Box component="span" sx={{ display: "inline-flex", alignItems: "center", gap: 0.6, color: s.color, bgcolor: s.bg, border: `1px solid ${s.color}`, borderRadius: "3px", px: 1, py: 0.1, whiteSpace: "nowrap", flexShrink: 0 }}>
      <Box component="span" aria-hidden sx={{ width: 7, height: 7, borderRadius: "50%", bgcolor: s.color }} />
      <Typography component="span" sx={{ fontSize: FontSizesEnum.Epsilon, fontWeight: FontWeightEnum.Medium }}>{label}</Typography>
    </Box>
  );
};

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const monthKey = (d: Date) => cap(d.toLocaleDateString("es-MX", { month: "long", year: "numeric" }));
const dayTime = (d: Date) => `${cap(d.toLocaleDateString("es-MX", { weekday: "short", day: "numeric", month: "short" }).replace(/\./g, ""))} · ${d.toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit", hour12: false })}`;

/** Solo se acepta regresar a pantallas del propio prototipo. */
const safeBack = (raw: string | null) =>
  raw && /^(Modulo\/clientes\/|diagnostico-mobile\.html)/.test(raw) ? `${base}/${raw}` : `${base}/Modulo/clientes/`;

export function HistorialClientePage() {
  useSetBreadcrumb(["Rutas + Agenda", "Agenda", "Historial del cliente"]);
  const agenda = useAgenda();
  const { profiles } = agenda;
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

  const [params, setParams] = useState<{ clientId: string; name: string; back: string } | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [selected, setSelected] = useState<ClientHistoryEvent | null>(null);
  const [simError, setSimError] = useState(false);
  const [simNoName, setSimNoName] = useState(false);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    setParams({ clientId: q.get("clientId") || "529", name: q.get("name") || "TRANSPORTES DEMO OCCIDENTE", back: safeBack(q.get("back")) });
  }, []);

  const load = () => {
    setState("loading");
    setVisible(PAGE_SIZE);
    window.setTimeout(() => setState(simError ? "error" : "ready"), 600);
  };
  useEffect(() => { if (params) load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [params, simError, agenda.role, agenda.scope]);

  const events = useMemo(() => (params ? visibleClientHistory(params.clientId, agenda.role, agenda.scope) : []), [params, agenda.role, agenda.scope]);
  const page = events.slice(0, visible);
  const groups = useMemo(() => {
    const out: { month: string; items: ClientHistoryEvent[] }[] = [];
    page.forEach((e) => {
      const m = monthKey(e.start);
      const last = out[out.length - 1];
      if (last && last.month === m) last.items.push(e); else out.push({ month: m, items: [e] });
    });
    return out;
  }, [page]);

  const ownerName = (e: ClientHistoryEvent) => (e.owner === "otraRegion" ? OTHER_REGION_LABEL : profiles[e.owner].label);

  if (!params) return null;
  return (
    <Box sx={{ p: { xs: 2, md: 3 }, pb: { xs: 12, md: 10 } }}>
      <Box sx={{ maxWidth: 760 }}>
        <Button startIcon={<ArrowBack />} href={params.back} sx={{ textTransform: "none", fontWeight: FontWeightEnum.Medium, px: 0.5, mb: 1 }}>Volver al Diagnóstico</Button>
        <Typography component="h1" sx={{ fontSize: { xs: FontSizesEnum.Alpha, md: FontSizesEnum.Lambda }, fontWeight: FontWeightEnum.Bold, color: ColorsEpico.ColorDarkCharcoal }}>Historial del cliente</Typography>
        <Typography sx={{ fontSize: FontSizesEnum.Delta, color: ColorsEpico.ColorBlack60, mb: 1.5 }}>{params.name} · ID {params.clientId}</Typography>
        <Box sx={{ bgcolor: ColorsEpico.ColorSkyBlue, borderRadius: "6px", px: 1.5, py: 1, mb: 2 }}>
          <Typography sx={{ fontSize: FontSizesEnum.Theta, color: ColorsEpico.ColorGray }}>{UX_MSG_30}</Typography>
        </Box>

        {state === "loading" && (
          <Stack spacing={1} aria-busy="true" aria-label="Cargando historial">
            {[0, 1, 2].map((i) => <Skeleton key={i} variant="rounded" height={isMobile ? 104 : 84} />)}
          </Stack>
        )}

        {state === "error" && (
          <Alert severity="error" variant="outlined" action={<Button color="inherit" size="small" onClick={load}>Reintentar</Button>}>{UX_MSG_29}</Alert>
        )}

        {state === "ready" && events.length === 0 && (
          <Box sx={{ border: `1px dashed ${ColorsEpico.ColorGrayNeutral}`, borderRadius: "8px", p: 3, textAlign: "center" }}>
            <Typography sx={{ fontSize: FontSizesEnum.Delta, color: ColorsEpico.ColorGray }}>{UX_MSG_28}</Typography>
          </Box>
        )}

        {state === "ready" && events.length > 0 && (
          <Box component="section" aria-label="Eventos del cliente">
            {groups.map((g) => (
              <Box key={g.month}>
                <Typography component="h2" sx={{ fontSize: FontSizesEnum.Epsilon, fontWeight: FontWeightEnum.Bold, color: ColorsEpico.ColorNeutralGray, textTransform: "uppercase", letterSpacing: ".6px", mt: 2, mb: 1 }}>{g.month}</Typography>
                <Stack spacing={1} component="ul" sx={{ listStyle: "none", p: 0, m: 0 }}>
                  {g.items.map((e) => {
                    const label = historyLabel(e);
                    return (
                      <Box component="li" key={e.id}>
                        <Box component="button" type="button" onClick={() => setSelected(e)}
                          sx={{ width: "100%", textAlign: "left", font: "inherit", cursor: "pointer", bgcolor: ColorsEpico.ColorWhite, border: `1px solid ${ColorsEpico.ColorLightBlueishGray}`, borderRadius: "8px", px: 1.75, py: 1.25, "&:hover": { boxShadow: "0 2px 6px rgba(0,0,0,.10)" }, "&:focus-visible": { outline: `2px solid ${ColorsEpico.ColorPrimary}`, outlineOffset: 2 } }}>
                          <Stack direction="row" justifyContent="space-between" alignItems="center" gap={1}>
                            <Typography sx={{ fontSize: FontSizesEnum.Delta, fontWeight: FontWeightEnum.Bold, color: ColorsEpico.ColorDarkCharcoal }}>{dayTime(e.start)}</Typography>
                            <StatusLabel label={label} />
                          </Stack>
                          <Typography sx={{ fontSize: FontSizesEnum.Theta, color: ColorsEpico.ColorDarkCharcoal, mt: 0.3 }}>{e.type}</Typography>
                          <Stack direction={{ xs: "column", sm: "row" }} sx={{ minWidth: 0 }}>
                            <Typography noWrap sx={{ fontSize: FontSizesEnum.Epsilon, color: ColorsEpico.ColorBlack60, minWidth: 0 }}>{e.address}</Typography>
                            {!simNoName && (
                              <Typography noWrap sx={{ fontSize: FontSizesEnum.Epsilon, color: ColorsEpico.ColorBlack60 }}>
                                <Box component="span" sx={{ display: { xs: "none", sm: "inline" }, whiteSpace: "pre" }}>{" · "}</Box>Responsable: {ownerName(e)}
                              </Typography>
                            )}
                          </Stack>
                        </Box>
                      </Box>
                    );
                  })}
                </Stack>
              </Box>
            ))}
            {visible < events.length && (
              <Box sx={{ textAlign: "center", mt: 2 }}>
                <Button variant="outlined" onClick={() => setVisible((v) => v + PAGE_SIZE)} sx={{ textTransform: "none", borderRadius: "4px" }}>Ver más</Button>
              </Box>
            )}
          </Box>
        )}
      </Box>

      <SimulationBox role={agenda.role} setRole={agenda.setRole} simError={simError} setSimError={setSimError} simNoName={simNoName} setSimNoName={setSimNoName} />

      <EventHistoryDetail event={selected} onClose={() => setSelected(null)} owner={selected && !simNoName ? ownerName(selected) : null} fullScreen={isMobile} />
    </Box>
  );
}

const Fact = ({ label, value }: { label: string; value: React.ReactNode }) => (
  <Box sx={{ my: 1 }}>
    <Typography fontSize={FontSizesEnum.Epsilon} fontWeight={FontWeightEnum.Bold} color={ColorsEpico.ColorDarkCharcoal}>{label}</Typography>
    <Typography fontSize={FontSizesEnum.Delta} color={ColorsEpico.ColorBlack60}>{value}</Typography>
  </Box>
);

/** Detalle de evento en consulta (mismo patrón de diálogo que Agenda: título en mayúsculas, cerrar outlined). */
function EventHistoryDetail({ event, onClose, owner, fullScreen }: { event: ClientHistoryEvent | null; onClose: () => void; owner: string | null; fullScreen: boolean }) {
  if (!event) return null;
  const label = historyLabel(event);
  return (
    <Dialog open fullWidth maxWidth="sm" fullScreen={fullScreen} onClose={onClose} transitionDuration={{ exit: 0 }}>
      <DialogTitle sx={{ mr: 4 }}>
        <Typography sx={{ fontSize: { xs: "1rem", sm: FontSizesEnum.Beta }, fontWeight: FontWeightEnum.Medium }}>{event.type.toUpperCase()}</Typography>
      </DialogTitle>
      <IconButton size="small" aria-label="Cerrar" onClick={onClose} sx={{ top: 12, right: 10, position: "absolute", color: ColorsEpico.ColorDarkCharcoal }}><Close /></IconButton>
      <DialogContent>
        <StatusLabel label={label} />
        <Divider sx={{ my: 2 }} />
        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, columnGap: 2 }}>
          <Fact label="Fecha y hora" value={dayTime(event.start)} />
          <Fact label="Duración planeada" value={`${event.duration} min`} />
          <Fact label="Dirección" value={event.address} />
          {owner && <Fact label="Responsable" value={owner} />}
          {event.cancelReason && <Fact label="Motivo de cancelación" value={event.cancelReason} />}
        </Box>
        <Typography sx={{ mt: 1, fontSize: FontSizesEnum.Omega, fontStyle: "italic", color: ColorsEpico.ColorBlack60 }}>
          Prototipo: el detalle se muestra en consulta. En Épico se reutiliza el detalle de evento de Agenda con sus reglas de permisos vigentes.
        </Typography>
      </DialogContent>
      <DialogActions>
        <Button variant="outlined" onClick={onClose} sx={{ borderRadius: "4px", color: ColorsEpico.ColorDarkCharcoal, borderColor: ColorsEpico.ColorGrayNeutral }}>Cerrar</Button>
      </DialogActions>
    </Dialog>
  );
}

function SimulationBox({ role, setRole, simError, setSimError, simNoName, setSimNoName }: {
  role: Role; setRole: (r: Role) => void; simError: boolean; setSimError: (v: boolean) => void; simNoName: boolean; setSimNoName: (v: boolean) => void;
}) {
  return (
    <Box sx={{ mt: 5, maxWidth: 760, border: `2px dashed ${ColorsEpico.ColorPurple}`, borderRadius: "8px", p: 2 }}>
      <Typography sx={{ fontSize: FontSizesEnum.Delta, fontWeight: FontWeightEnum.Bold, color: ColorsEpico.ColorPurple, mb: 1 }}>Control de simulación · no es parte del producto</Typography>
      <Stack direction={{ xs: "column", sm: "row" }} gap={1.5} alignItems={{ sm: "center" }} flexWrap="wrap">
        <TextField select size="small" label="Rol simulado" value={role} onChange={(e) => setRole(e.target.value as Role)} sx={{ minWidth: 220 }}>
          <MenuItem value="advisor">Asesor · solo su agenda</MenuItem>
          <MenuItem value="manager">Gestor · su equipo</MenuItem>
          <MenuItem value="consult">Consulta ampliada · su alcance</MenuItem>
          <MenuItem value="support">Administrador de Agenda · global</MenuItem>
        </TextField>
        <FormControlLabel control={<Checkbox size="small" checked={simError} onChange={(e) => setSimError(e.target.checked)} />} label={<Typography fontSize={FontSizesEnum.Theta}>Falla al cargar</Typography>} />
        <FormControlLabel control={<Checkbox size="small" checked={simNoName} onChange={(e) => setSimNoName(e.target.checked)} />} label={<Typography fontSize={FontSizesEnum.Theta}>Nombre del responsable no disponible</Typography>} />
      </Stack>
      <Typography sx={{ mt: 1, fontSize: FontSizesEnum.Omega, fontStyle: "italic", color: ColorsEpico.ColorBlack60 }}>
        El Asesor ve solo su agenda; el Gestor, su equipo; el Administrador de Agenda (y el alcance global) incluye otras regiones. Los eventos fuera de alcance no aparecen (sin nivel «Ocupado»). Cliente 315 muestra el estado vacío.
      </Typography>
    </Box>
  );
}
