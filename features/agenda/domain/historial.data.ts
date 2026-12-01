// Historial del cliente en Agenda (SPEC-F2-004 0.27, cierre B-43). Datos DUMMY.
// Simula lo que devuelve el servicio por evento: fecha/hora, tipo, estado (PLANEADO/CANCELADO),
// estado de ejecución, responsable y Dirección. Las fechas se calculan respecto de hoy para que
// los estados (Planeada, Vencida, Pasada…) se vean siempre coherentes.
import type { OwnerId, Role, Scope } from "./agenda.types";

export type HistoryOwner = OwnerId | "otraRegion";
export type ServiceStatus = "PLANEADO" | "CANCELADO";
export type Execution = "sin-iniciar" | "en-curso" | "check-out";

export interface ClientHistoryEvent {
  id: string;
  start: Date;
  duration: number; // minutos (pendiente ARQ: el servicio debe entregar duración u hora de fin)
  type: string;
  isVisit: boolean; // solo el tipo "Agenda" es visita
  status: ServiceStatus;
  execution: Execution;
  automaticClose?: boolean; // pendiente ARQ: origen del cierre
  owner: HistoryOwner;
  address: string;
  cancelReason?: string;
}

export type HistoryLabel =
  | "Planeada" | "Vencida / no ejecutada" | "Pasada" | "En curso"
  | "Concluida" | "Concluida — cierre automático" | "Cancelada";

/** Regla de etiquetas (SPEC-F2-004 0.27, B-43): mismas etiquetas que el calendario de Agenda. */
export const historyLabel = (e: ClientHistoryEvent, now = new Date()): HistoryLabel => {
  if (e.status === "CANCELADO") return "Cancelada";
  if (e.execution === "check-out") return e.automaticClose ? "Concluida — cierre automático" : "Concluida";
  if (e.execution === "en-curso") return "En curso";
  const end = e.start.getTime() + e.duration * 60000;
  if (end > now.getTime()) return "Planeada";
  return e.isVisit ? "Vencida / no ejecutada" : "Pasada";
};

export const OTHER_REGION_LABEL = "Mario Ibarra (otra región)";

/** Agendas que el rol puede consultar. Un evento fuera de alcance no se incluye ni se insinúa (B-45). */
export const visibleOwners = (role: Role, scope: Scope): HistoryOwner[] => {
  if (role === "advisor") return ["luis"];
  const team: HistoryOwner[] = ["luis", "alicia", "arturo", "yuridia"];
  return scope === "global" || role === "support" ? [...team, "otraRegion"] : team;
};

const at = (daysFromToday: number, time: string) => {
  const [h, m] = time.split(":").map(Number);
  const d = new Date();
  d.setHours(h, m, 0, 0);
  d.setDate(d.getDate() + daysFromToday);
  return d;
};

type Seed = [days: number, time: string, duration: number, type: string, status: ServiceStatus, execution: Execution, owner: HistoryOwner, address: string, extra?: Partial<ClientHistoryEvent>];

const A = "Base operativa · Dirección A";
const B = "Base administrativa · Dirección B";

const SEEDS: Record<string, Seed[]> = {
  // 529 · TRANSPORTES DEMO OCCIDENTE (Empresas, dos Direcciones)
  "529": [
    [8, "10:00", 30, "Agenda", "PLANEADO", "sin-iniciar", "luis", A],
    [2, "12:30", 30, "Agenda", "PLANEADO", "sin-iniciar", "alicia", B],
    [0, "09:30", 45, "Agenda", "PLANEADO", "en-curso", "alicia", B],
    [-5, "12:00", 40, "Agenda", "PLANEADO", "check-out", "luis", B],
    [-12, "16:00", 30, "Agenda", "PLANEADO", "sin-iniciar", "luis", A],
    [-19, "11:00", 60, "Levantamiento parque vehicular", "PLANEADO", "sin-iniciar", "alicia", A],
    [-26, "10:30", 30, "Agenda", "CANCELADO", "sin-iniciar", "luis", B, { cancelReason: "El cliente pidió cambiar la fecha." }],
    [-34, "18:00", 30, "Agenda", "PLANEADO", "check-out", "luis", A, { automaticClose: true }],
    [-41, "09:00", 30, "Agenda", "PLANEADO", "check-out", "arturo", A],
    [-55, "13:00", 30, "Agenda", "PLANEADO", "check-out", "otraRegion", B],
    [-70, "10:00", 30, "Agenda", "PLANEADO", "check-out", "luis", A],
    [-96, "17:00", 30, "Agenda", "CANCELADO", "sin-iniciar", "alicia", A, { cancelReason: "Cambio de cartera." }],
    [-130, "11:30", 30, "Agenda", "PLANEADO", "check-out", "luis", B],
    [-180, "12:00", 30, "Agenda", "PLANEADO", "sin-iniciar", "luis", A],
    [-240, "09:30", 30, "Agenda", "PLANEADO", "check-out", "yuridia", A],
    [-300, "16:30", 30, "Agenda", "PLANEADO", "check-out", "luis", B],
    [-420, "10:00", 30, "Agenda", "PLANEADO", "check-out", "luis", A], // fuera de la ventana de 12 meses
  ],
  // 315 · Taller: sin eventos visibles (estado vacío)
  "315": [],
};

const genericSeeds = (address: string): Seed[] => [
  [3, "11:00", 30, "Agenda", "PLANEADO", "sin-iniciar", "luis", address],
  [-7, "10:00", 30, "Agenda", "PLANEADO", "check-out", "luis", address],
  [-15, "12:30", 30, "Agenda", "CANCELADO", "sin-iniciar", "alicia", address, { cancelReason: "Reprogramada por el gestor." }],
  [-40, "09:30", 30, "Agenda", "PLANEADO", "check-out", "alicia", address],
];

export const clientHistory = (clientId: string, address = "Dirección principal"): ClientHistoryEvent[] =>
  (SEEDS[clientId] ?? genericSeeds(address)).map(([days, time, duration, type, status, execution, owner, addr, extra], i) => ({
    id: `${clientId}-${i}`, start: at(days, time), duration, type, isVisit: type === "Agenda", status, execution, owner, address: addr, ...extra,
  }));

/** Ventana del servicio sin rango: últimos 12 meses y eventos futuros. */
export const inWindow = (e: ClientHistoryEvent, now = new Date()) => {
  const from = new Date(now);
  from.setFullYear(from.getFullYear() - 1);
  return e.start >= from;
};

/** Eventos que el usuario puede consultar, del más reciente al más antiguo. */
export const visibleClientHistory = (clientId: string, role: Role, scope: Scope, address?: string) => {
  const owners = visibleOwners(role, scope);
  return clientHistory(clientId, address)
    .filter((e) => owners.includes(e.owner) && inWindow(e))
    .sort((a, b) => b.start.getTime() - a.start.getTime());
};

/** Última actividad (RN-C03): solo visitas realizadas; futuras, canceladas y no realizadas no cuentan. */
export const latestRealizedVisit = (clientId: string, role: Role, scope: Scope) =>
  visibleClientHistory(clientId, role, scope).find((e) => e.isVisit && e.execution === "check-out" && e.start.getTime() <= Date.now());
