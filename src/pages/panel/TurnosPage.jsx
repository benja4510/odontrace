// =========================================================
// BLOQUE 1: IMPORTS (todo lo que el archivo trae de afuera)
// =========================================================

import { useCallback, useEffect, useMemo, useState } from "react"; // Hooks de React para estado, efectos y filtros memorizados
import {
  Ban, // Ícono para cancelar un turno conservando el historial
  CalendarDays, // Ícono de agenda y encabezados de fecha
  Clock, // Ícono de hora y duración
  Loader2, // Spinner animado de carga
  Pencil, // Ícono del botón Editar
  Plus, // Ícono del botón Nuevo turno
  RefreshCw, // Ícono del botón Actualizar
  Search, // Lupa del buscador rápido
  X, // Cruz para limpiar la búsqueda
} from "lucide-react";
import { supabase } from "../../supabaseClient"; // Cliente de conexión con Supabase
import { useSede } from "../../context/SedeContext"; // Contexto global para leer la sede activa del header
import CatalogoConfirmModal from "../../components/catalogos/CatalogoConfirmModal"; // Modal de confirmación reutilizado
import ErrorAlert from "../../components/catalogos/ErrorAlert"; // Banner de error reutilizado
import {
  formatARS, // Formatea precios en pesos argentinos
  formatDuration, // Formatea duraciones como "XX min"
  formatSupabaseError, // Muestra el mensaje exacto de error de Supabase
} from "../../components/catalogos/utils";
import TurnoFormModal from "../../components/turnos/TurnoFormModal"; // Modal de alta/edición de turnos
import TurnoEstadoBadge from "../../components/turnos/TurnoEstadoBadge"; // Badge visual de color por estado
import {
  ESTADO_SELECT_CLASSES, // Clases de color del selector rápido de estado por fila
  SELECT_TURNOS, // Consulta relacional de turnos
  TURNOS_ESTADOS, // Lista de estados posibles ({ value, label })
  formatFechaGrupo, // Formatea la fecha de encabezado para cada día
  formatHora, // Formatea la hora local en formato HH:mm
  getLocalDateKey, // Convierte fecha_hora a clave local YYYY-MM-DD
  getTodayDateKey, // Devuelve la fecha local de hoy YYYY-MM-DD
  normalizeEstadoTurno, // Normaliza estados a minúsculas para comparar y seleccionar
  normalizeText, // Normaliza textos para comparar nombres de sucursales
  sortTurnos, // Ordena turnos cronológicamente por fecha_hora ascendente
} from "../../components/turnos/constants";

// =========================================================
// BLOQUE 2: CONSTANTES Y FUNCIONES AUXILIARES (no usan estado)
// =========================================================

const FILTER_SELECT_CLASS =
  "h-10 w-full cursor-pointer rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none transition-colors hover:border-slate-300 focus:border-[#1E3A5F] focus:ring-2 focus:ring-[#1E3A5F]/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-slate-600 dark:focus:border-sky-400 dark:focus:ring-sky-400/20"; // Estilo compartido de los filtros desplegables

const DEFAULT_ESTADO_SELECT_CLASS =
  "border-slate-200 bg-slate-50 text-slate-700 focus:border-[#1E3A5F] focus:ring-[#1E3A5F]/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:focus:border-sky-400 dark:focus:ring-sky-400/20";

// Carga todas las tablas maestras usadas por los filtros y por el modal de turnos.
async function fetchCatalogosTurnos() {
  const [pacientesRes, sucursalesRes, odontologosRes, tratamientosRes] =
    await Promise.all([
      supabase
        .from("pacientes")
        .select("id, dni, nombre, apellido")
        .order("apellido", { ascending: true })
        .order("nombre", { ascending: true }),
      supabase
        .from("sucursales")
        .select("id, nombre, activa")
        .order("activa", { ascending: false })
        .order("nombre", { ascending: true }),
      supabase
        .from("odontologos")
        .select("id, nombre, apellido, especialidad, sucursal_id, activo")
        .order("activo", { ascending: false })
        .order("apellido", { ascending: true })
        .order("nombre", { ascending: true }),
      supabase
        .from("tratamientos")
        .select("id, nombre, precio, duracion_minutos, activo")
        .order("activo", { ascending: false })
        .order("nombre", { ascending: true }),
    ]);

  return { pacientesRes, sucursalesRes, odontologosRes, tratamientosRes };
}

// Página principal del módulo de Turnos / Agenda conectada a Supabase.
export default function TurnosPage() {
  // =========================================================
  // BLOQUE 3: ESTADOS Y HOOKS (la memoria de la pantalla)
  // =========================================================

  const { sede } = useSede(); // Sede activa elegida en el header superior
  const [todayKey] = useState(() => getTodayDateKey()); // Clave de hoy (YYYY-MM-DD) calculada una sola vez

  const [turnos, setTurnos] = useState([]); // Lista cronológica de turnos traídos desde Supabase
  const [pacientes, setPacientes] = useState([]); // Catálogo de pacientes para el modal
  const [sucursales, setSucursales] = useState([]); // Catálogo de sucursales para filtro y modal
  const [odontologos, setOdontologos] = useState([]); // Catálogo de odontólogos para filtro y modal
  const [tratamientos, setTratamientos] = useState([]); // Catálogo de tratamientos para el modal

  const [loading, setLoading] = useState(true); // Controla el indicador de carga de la tabla
  const [error, setError] = useState(null); // Mensaje de error general mostrado arriba de la tabla

  const [search, setSearch] = useState(""); // Búsqueda por paciente, DNI, odontólogo o tratamiento
  const [dateFilter, setDateFilter] = useState(""); // Filtro por día específico (vacío = todas las fechas)
  const [sucursalFilter, setSucursalFilter] = useState(""); // Filtro por sucursal (vacío = todas las sedes)
  const [odontologoFilter, setOdontologoFilter] = useState(""); // Filtro por odontólogo (vacío = todos)
  const [estadoFilter, setEstadoFilter] = useState(""); // Filtro por estado (vacío = todos)

  const [formOpen, setFormOpen] = useState(false); // Indica si el modal de alta/edición está abierto
  const [editingTurno, setEditingTurno] = useState(null); // Turno en edición (null si es turno nuevo)

  const [updatingEstadoId, setUpdatingEstadoId] = useState(null); // Id del turno cuyo estado se está actualizando

  const [cancelTarget, setCancelTarget] = useState(null); // Turno seleccionado para cancelación lógica
  const [canceling, setCanceling] = useState(false); // Indica si se está ejecutando el UPDATE a cancelado
  const [cancelError, setCancelError] = useState(null); // Error mostrado si falla la cancelación

  // Busca el id de la sucursal que coincide con la sede activa del contexto global.
  const activeSucursalId = useMemo(() => {
    const match = sucursales.find(
      (suc) => normalizeText(suc.nombre) === normalizeText(sede),
    );
    return match ? String(match.id) : "";
  }, [sucursales, sede]);

  // Vuelve a pedir las tablas relacionadas para mantener los desplegables actualizados.
  const refreshCatalogos = useCallback(async () => {
    const { pacientesRes, sucursalesRes, odontologosRes, tratamientosRes } =
      await fetchCatalogosTurnos();

    if (pacientesRes.error) {
      setError((prev) => prev ?? formatSupabaseError(pacientesRes.error));
    } else {
      setPacientes(pacientesRes.data ?? []);
    }

    if (sucursalesRes.error) {
      setError((prev) => prev ?? formatSupabaseError(sucursalesRes.error));
    } else {
      setSucursales(sucursalesRes.data ?? []);
    }

    if (odontologosRes.error) {
      setError((prev) => prev ?? formatSupabaseError(odontologosRes.error));
    } else {
      setOdontologos(odontologosRes.data ?? []);
    }

    if (tratamientosRes.error) {
      setError((prev) => prev ?? formatSupabaseError(tratamientosRes.error));
    } else {
      setTratamientos(tratamientosRes.data ?? []);
    }
  }, []);

  // Vuelve a traer la lista completa de turnos desde Supabase cuando el usuario pulsa Actualizar.
  const refreshTurnos = useCallback(async () => {
    setLoading(true);
    setError(null);

    const { data, error: turnosError } = await supabase
      .from("turnos")
      .select(SELECT_TURNOS)
      .order("fecha_hora", { ascending: true });

    if (turnosError) {
      setError(formatSupabaseError(turnosError));
    } else {
      setTurnos(sortTurnos(data ?? []));
    }
    setLoading(false);
  }, []);

  // Carga turnos y tablas relacionadas automáticamente al montar la pantalla.
  useEffect(() => {
    let active = true;

    supabase
      .from("turnos")
      .select(SELECT_TURNOS)
      .order("fecha_hora", { ascending: true })
      .then(({ data, error: turnosError }) => {
        if (!active) return;
        if (turnosError) {
          setError(formatSupabaseError(turnosError));
        } else {
          setTurnos(sortTurnos(data ?? []));
        }
        setLoading(false);
      });

    fetchCatalogosTurnos().then(
      ({ pacientesRes, sucursalesRes, odontologosRes, tratamientosRes }) => {
        if (!active) return;
        if (pacientesRes.error) {
          setError((prev) => prev ?? formatSupabaseError(pacientesRes.error));
        } else {
          setPacientes(pacientesRes.data ?? []);
        }
        if (sucursalesRes.error) {
          setError((prev) => prev ?? formatSupabaseError(sucursalesRes.error));
        } else {
          setSucursales(sucursalesRes.data ?? []);
        }
        if (odontologosRes.error) {
          setError((prev) => prev ?? formatSupabaseError(odontologosRes.error));
        } else {
          setOdontologos(odontologosRes.data ?? []);
        }
        if (tratamientosRes.error) {
          setError(
            (prev) => prev ?? formatSupabaseError(tratamientosRes.error),
          );
        } else {
          setTratamientos(tratamientosRes.data ?? []);
        }
      },
    );

    return () => {
      active = false;
    };
  }, []);

  // Aplica en memoria los filtros de texto, fecha, sucursal, odontólogo y estado.
  const filteredTurnos = useMemo(() => {
    const query = search.trim().toLowerCase();

    return turnos.filter((turno) => {
      if (dateFilter && getLocalDateKey(turno.fecha_hora) !== dateFilter) {
        return false;
      }
      if (sucursalFilter && String(turno.sucursal_id) !== sucursalFilter) {
        return false;
      }
      if (
        odontologoFilter &&
        String(turno.odontologo_id) !== odontologoFilter
      ) {
        return false;
      }
      if (estadoFilter && normalizeEstadoTurno(turno.estado) !== estadoFilter) {
        return false;
      }

      if (!query) return true;

      return [
        turno.pacientes?.nombre,
        turno.pacientes?.apellido,
        `${turno.pacientes?.apellido ?? ""} ${turno.pacientes?.nombre ?? ""}`,
        `${turno.pacientes?.nombre ?? ""} ${turno.pacientes?.apellido ?? ""}`,
        turno.pacientes?.dni,
        turno.odontologos?.nombre,
        turno.odontologos?.apellido,
        `${turno.odontologos?.apellido ?? ""} ${turno.odontologos?.nombre ?? ""}`,
        `${turno.odontologos?.nombre ?? ""} ${turno.odontologos?.apellido ?? ""}`,
        turno.tratamientos?.nombre,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query));
    });
  }, [
    turnos,
    search,
    dateFilter,
    sucursalFilter,
    odontologoFilter,
    estadoFilter,
  ]);

  // Agrupa los turnos filtrados por día local para dibujarlos ordenados con encabezados diarios.
  const turnosAgrupadosPorDia = useMemo(() => {
    const groups = [];
    const byDay = new Map();

    for (const turno of filteredTurnos) {
      const dayKey = getLocalDateKey(turno.fecha_hora) || "sin-fecha";
      if (!byDay.has(dayKey)) {
        const group = { dayKey, items: [] };
        byDay.set(dayKey, group);
        groups.push(group);
      }
      byDay.get(dayKey).items.push(turno);
    }

    return groups;
  }, [filteredTurnos]);

  // =========================================================
  // BLOQUE 4: FUNCIONES MANEJADORAS (qué pasa en cada clic)
  // =========================================================

  // Abre el modal de alta refrescando las listas relacionadas antes de mostrarlo.
  function handleOpenCreate() {
    setEditingTurno(null);
    refreshCatalogos();
    setFormOpen(true);
  }

  // Abre el modal en modo edición con los datos del turno seleccionado.
  function handleOpenEdit(turno) {
    setEditingTurno(turno);
    refreshCatalogos();
    setFormOpen(true);
  }

  // Inserta o actualiza el turno en la lista local luego de guardarse con éxito en Supabase.
  function handleSaved(savedTurno, isEditing) {
    setTurnos((prev) =>
      sortTurnos(
        isEditing
          ? prev.map((row) => (row.id === savedTurno.id ? savedTurno : row))
          : [...prev, savedTurno],
      ),
    );
    setFormOpen(false);
    setEditingTurno(null);
  }

  // Actualiza rápidamente el estado de un turno desde su fila y verifica respuesta contra RLS.
  async function handleEstadoChange(turno, nuevoEstado) {
    const normalizedCurrent = normalizeEstadoTurno(turno.estado);
    const normalizedNext = normalizeEstadoTurno(nuevoEstado);
    if (normalizedNext === normalizedCurrent) return;
    setUpdatingEstadoId(turno.id);
    setError(null);

    const { data, error: updateError } = await supabase
      .from("turnos")
      .update({ estado: normalizedNext })
      .eq("id", turno.id)
      .select(SELECT_TURNOS);

    if (updateError) {
      setError(formatSupabaseError(updateError));
    } else if (!data || data.length === 0) {
      setError(
        "No se pudo actualizar el estado del turno. Verificá los permisos (RLS) en Supabase.",
      );
    } else {
      const updated = data[0];
      setTurnos((prev) =>
        sortTurnos(prev.map((row) => (row.id === updated.id ? updated : row))),
      );
    }

    setUpdatingEstadoId(null);
  }

  // Guarda el turno elegido y abre el modal de confirmación para cancelarlo.
  function handleOpenCancel(turno) {
    setCancelTarget(turno);
    setCancelError(null);
  }

  // Cancela lógicamente el turno en Supabase (estado = 'cancelado') conservando el registro.
  async function handleConfirmCancel() {
    if (!cancelTarget) return;
    setCanceling(true);
    setCancelError(null);

    const { data, error: updateError } = await supabase
      .from("turnos")
      .update({ estado: "cancelado" })
      .eq("id", cancelTarget.id)
      .select(SELECT_TURNOS);

    if (updateError) {
      setCancelError(formatSupabaseError(updateError));
      setCanceling(false);
      return;
    }

    if (!data || data.length === 0) {
      setCancelError(
        "No se pudo cancelar el turno. Verificá los permisos (RLS) en Supabase o actualizá la lista.",
      );
      setCanceling(false);
      return;
    }

    const updated = data[0];
    setTurnos((prev) =>
      sortTurnos(prev.map((row) => (row.id === updated.id ? updated : row))),
    );
    setCanceling(false);
    setCancelTarget(null);
  }

  // Limpia todos los filtros de búsqueda, fecha, sucursal, odontólogo y estado.
  function handleClearFilters() {
    setSearch("");
    setDateFilter("");
    setSucursalFilter("");
    setOdontologoFilter("");
    setEstadoFilter("");
  }

  const hayFiltrosActivos = Boolean(
    search.trim() ||
    dateFilter ||
    sucursalFilter ||
    odontologoFilter ||
    estadoFilter,
  ); // Indica si existe al menos un filtro aplicado

  // =========================================================
  // BLOQUE 5: RETURN / JSX (todo lo que se dibuja en pantalla)
  // =========================================================

  return (
    <div className="space-y-6">
      {/* Encabezado con título, subtítulo, chip de sede activa, contador y botones principales */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Turnos
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Agenda y programación de citas de Grupo Dental Alba.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
            {sucursalFilter ? sede : "Mostrando ambas sedes"}
          </div>

          <div className="inline-flex items-center rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
            {loading
              ? "Cargando..."
              : `${filteredTurnos.length} de ${turnos.length} ${
                  turnos.length === 1 ? "turno" : "turnos"
                }`}
          </div>

          <button
            type="button"
            onClick={() => {
              refreshTurnos();
              refreshCatalogos();
            }}
            disabled={loading}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            title="Recargar agenda"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            <span className="hidden sm:inline">Actualizar</span>
          </button>

          <button
            type="button"
            onClick={handleOpenCreate}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#1E3A5F] px-4 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#162C47]"
          >
            <Plus className="h-4 w-4" />
            <span>Nuevo turno</span>
          </button>
        </div>
      </div>

      {/* Panel de filtros (búsqueda, fecha con Hoy/Todas, sucursal, odontólogo y estado) */}
      <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          {/* Buscador por texto */}
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por paciente, DNI, odontólogo o tratamiento..."
              className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-9 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition-colors focus:border-[#1E3A5F] focus:ring-2 focus:ring-[#1E3A5F]/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-sky-400 dark:focus:ring-sky-400/20"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-700 dark:hover:text-slate-200"
                aria-label="Limpiar búsqueda"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Filtro por fecha con accesos rápidos Hoy y Todas */}
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              aria-label="Filtrar por fecha"
              className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none transition-colors hover:border-slate-300 focus:border-[#1E3A5F] focus:ring-2 focus:ring-[#1E3A5F]/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-slate-600 dark:focus:border-sky-400 dark:focus:ring-sky-400/20"
            />
            <button
              type="button"
              onClick={() => setDateFilter(todayKey)}
              className={`h-10 rounded-lg border px-3 text-sm font-medium transition-colors ${
                dateFilter === todayKey
                  ? "border-[#1E3A5F] bg-[#eef3f8] text-[#1E3A5F] dark:border-sky-400/60 dark:bg-[#1E3A5F]/35 dark:text-sky-300"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              }`}
            >
              Hoy
            </button>
            <button
              type="button"
              onClick={() => setDateFilter("")}
              className={`h-10 rounded-lg border px-3 text-sm font-medium transition-colors ${
                !dateFilter
                  ? "border-[#1E3A5F] bg-[#eef3f8] text-[#1E3A5F] dark:border-sky-400/60 dark:bg-[#1E3A5F]/35 dark:text-sky-300"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              }`}
            >
              Todas
            </button>
          </div>
        </div>

        {/* Fila inferior de desplegables: Sucursal, Odontólogo y Estado */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <select
            value={sucursalFilter}
            onChange={(e) => setSucursalFilter(e.target.value)}
            aria-label="Filtrar por sucursal"
            className={FILTER_SELECT_CLASS}
          >
            <option value="">Todas las sedes</option>
            {sucursales.map((suc) => (
              <option key={suc.id} value={String(suc.id)}>
                {suc.nombre}
                {String(suc.id) === activeSucursalId ? " (Sede activa)" : ""}
                {!suc.activa ? " (Inactiva)" : ""}
              </option>
            ))}
          </select>

          <select
            value={odontologoFilter}
            onChange={(e) => setOdontologoFilter(e.target.value)}
            aria-label="Filtrar por odontólogo"
            className={FILTER_SELECT_CLASS}
          >
            <option value="">Todos los odontólogos</option>
            {odontologos.map((odo) => (
              <option key={odo.id} value={String(odo.id)}>
                {odo.apellido}, {odo.nombre}
                {!odo.activo ? " (Inactivo)" : ""}
              </option>
            ))}
          </select>

          <select
            value={estadoFilter}
            onChange={(e) => setEstadoFilter(e.target.value)}
            aria-label="Filtrar por estado"
            className={FILTER_SELECT_CLASS}
          >
            <option value="">Todos los estados</option>
            {TURNOS_ESTADOS.map((estado) => (
              <option key={estado.value} value={estado.value}>
                {estado.label}
              </option>
            ))}
          </select>
        </div>

        {hayFiltrosActivos && (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleClearFilters}
              className="text-xs font-medium text-[#1E3A5F] transition-colors hover:text-[#162C47] hover:underline dark:text-sky-400 dark:hover:text-sky-300"
            >
              Limpiar todos los filtros
            </button>
          </div>
        )}
      </div>

      {/* Alerta de error general si falla alguna consulta o cambio de estado */}
      <ErrorAlert message={error} onClose={() => setError(null)} />

      {/* Tabla cronológica de turnos agrupados por día */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm dark:divide-slate-800">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:bg-slate-800/70 dark:text-slate-400">
              <tr>
                <th className="px-5 py-3.5">Hora</th>
                <th className="px-5 py-3.5">Paciente</th>
                <th className="px-5 py-3.5">Tratamiento</th>
                <th className="px-5 py-3.5">Odontólogo</th>
                <th className="px-5 py-3.5">Sucursal</th>
                <th className="px-5 py-3.5">Estado</th>
                <th className="px-5 py-3.5 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white dark:divide-slate-800 dark:bg-slate-900">
              {/* Estado de carga, estado vacío o grupos diarios */}
              {loading ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-12 text-center text-slate-500 dark:text-slate-400"
                  >
                    <div className="inline-flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin text-[#1E3A5F] dark:text-sky-400" />
                      <span>Cargando turnos...</span>
                    </div>
                  </td>
                </tr>
              ) : turnosAgrupadosPorDia.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center">
                    <CalendarDays className="mx-auto mb-2 h-8 w-8 text-slate-300 dark:text-slate-600" />
                    <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                      {hayFiltrosActivos
                        ? "No se encontraron turnos con los filtros aplicados"
                        : "Todavía no hay turnos programados"}
                    </p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {hayFiltrosActivos
                        ? "Probá cambiando la fecha, la sede o limpiando los filtros."
                        : 'Hacé clic en "Nuevo turno" para agendar el primero.'}
                    </p>
                  </td>
                </tr>
              ) : (
                turnosAgrupadosPorDia.map(({ dayKey, items }) => (
                  <DiaTurnosGroup
                    key={dayKey}
                    dayKey={dayKey}
                    isToday={dayKey === todayKey}
                    items={items}
                    updatingEstadoId={updatingEstadoId}
                    onEstadoChange={handleEstadoChange}
                    onEdit={handleOpenEdit}
                    onCancel={handleOpenCancel}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal de alta / edición de turnos */}
      <TurnoFormModal
        open={formOpen}
        turno={editingTurno}
        pacientes={pacientes}
        sucursales={sucursales}
        odontologos={odontologos}
        tratamientos={tratamientos}
        defaultSucursalId={sucursalFilter || activeSucursalId}
        onClose={() => {
          setFormOpen(false);
          setEditingTurno(null);
        }}
        onSaved={handleSaved}
      />

      {/* Confirmación de cancelación lógica */}
      <CatalogoConfirmModal
        open={Boolean(cancelTarget)}
        title="Cancelar turno"
        description={`¿Querés marcar como cancelado el turno de "${
          cancelTarget?.pacientes
            ? `${cancelTarget.pacientes.apellido}, ${cancelTarget.pacientes.nombre}`
            : "este paciente"
        }" del ${
          cancelTarget
            ? `${formatFechaGrupo(getLocalDateKey(cancelTarget.fecha_hora))} a las ${formatHora(cancelTarget.fecha_hora)}`
            : ""
        }? El registro se conservará en el historial con estado Cancelado.`}
        confirmLabel="Confirmar cancelación"
        loading={canceling}
        error={cancelError}
        onClose={() => setCancelTarget(null)}
        onConfirm={handleConfirmCancel}
      />
    </div>
  );
}

// Subcomponente que renderiza el encabezado de un día y todas las filas de turnos de esa fecha.
function DiaTurnosGroup({
  dayKey,
  isToday,
  items,
  updatingEstadoId,
  onEstadoChange,
  onEdit,
  onCancel,
}) {
  return (
    <>
      {/* Encabezado del día con indicador "Hoy" y cantidad de turnos */}
      <tr className="bg-slate-50/90 dark:bg-slate-800/80">
        <td colSpan={7} className="px-5 py-2">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
            <CalendarDays className="h-3.5 w-3.5 text-[#1E3A5F] dark:text-sky-400" />
            <span>{formatFechaGrupo(dayKey)}</span>
            {isToday && (
              <span className="rounded-full bg-[#1E3A5F] px-2 py-0.5 text-[10px] font-medium text-white dark:bg-[#1E3A5F] dark:ring-1 dark:ring-inset dark:ring-sky-300/30">
                Hoy
              </span>
            )}
            <span className="font-normal text-slate-400 dark:text-slate-500">
              · {items.length} {items.length === 1 ? "turno" : "turnos"}
            </span>
          </div>
        </td>
      </tr>

      {/* Filas de cada turno del día */}
      {items.map((turno) => {
        const estadoKey = normalizeEstadoTurno(turno.estado);
        const estadoSelectClass =
          ESTADO_SELECT_CLASSES[estadoKey] ?? DEFAULT_ESTADO_SELECT_CLASS;
        const yaCancelado = estadoKey === "cancelado";

        return (
          <tr
            key={turno.id}
            className="transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/60"
          >
            {/* Hora del turno */}
            <td className="whitespace-nowrap px-5 py-3.5">
              <div className="inline-flex items-center gap-1.5 font-mono text-sm font-medium text-slate-900 dark:text-slate-100">
                <Clock className="h-3.5 w-3.5 text-slate-400" />
                <span>{formatHora(turno.fecha_hora)}</span>
              </div>
            </td>

            {/* Paciente y DNI */}
            <td className="whitespace-nowrap px-5 py-3.5">
              {turno.pacientes ? (
                <div>
                  <p className="font-medium text-slate-900 dark:text-slate-100">
                    {turno.pacientes.apellido}, {turno.pacientes.nombre}
                  </p>
                  <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
                    DNI {turno.pacientes.dni}
                  </p>
                </div>
              ) : (
                <span className="text-slate-400 dark:text-slate-500">
                  Sin paciente
                </span>
              )}
            </td>

            {/* Tratamiento, duración, precio y observaciones opcionales */}
            <td className="max-w-xs px-5 py-3.5">
              {turno.tratamientos ? (
                <div>
                  <p className="font-medium text-slate-900 dark:text-slate-100">
                    {turno.tratamientos.nombre}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {formatDuration(turno.tratamientos.duracion_minutos)} ·{" "}
                    {formatARS(turno.tratamientos.precio)}
                  </p>
                </div>
              ) : (
                <span className="text-slate-400 dark:text-slate-500">
                  Sin tratamiento
                </span>
              )}
              {turno.observaciones && (
                <p
                  className="mt-0.5 truncate text-xs italic text-slate-500 dark:text-slate-400"
                  title={turno.observaciones}
                >
                  {turno.observaciones}
                </p>
              )}
            </td>

            {/* Odontólogo */}
            <td className="whitespace-nowrap px-5 py-3.5 text-slate-700 dark:text-slate-300">
              {turno.odontologos
                ? `${turno.odontologos.apellido}, ${turno.odontologos.nombre}`
                : "—"}
            </td>

            {/* Sucursal */}
            <td className="whitespace-nowrap px-5 py-3.5 text-slate-600 dark:text-slate-300">
              {turno.sucursales?.nombre || "—"}
            </td>

            {/* Cambio rápido de estado con selector compacto y badge visual */}
            <td className="whitespace-nowrap px-5 py-3.5">
              <div className="flex items-center gap-2">
                {updatingEstadoId === turno.id ? (
                  <div className="inline-flex items-center gap-1.5">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#1E3A5F] dark:text-sky-400" />
                    <TurnoEstadoBadge estado={turno.estado} />
                  </div>
                ) : (
                  <select
                    value={estadoKey}
                    onChange={(e) => onEstadoChange(turno, e.target.value)}
                    aria-label={`Cambiar estado del turno de ${turno.pacientes?.apellido ?? "paciente"}`}
                    className={`h-8 cursor-pointer rounded-full border px-2.5 text-xs font-medium outline-none transition-colors focus:ring-2 ${estadoSelectClass}`}
                  >
                    {TURNOS_ESTADOS.map((estado) => (
                      <option
                        key={estado.value}
                        value={estado.value}
                        className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100"
                      >
                        {estado.label}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </td>

            {/* Acciones de edición y cancelación lógica */}
            <td className="whitespace-nowrap px-5 py-3.5 text-right">
              <div className="inline-flex items-center justify-end gap-1">
                <button
                  type="button"
                  onClick={() => onEdit(turno)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-[#eef3f8] hover:text-[#1E3A5F] dark:text-slate-400 dark:hover:bg-[#1E3A5F]/30 dark:hover:text-sky-300"
                  title="Editar turno"
                  aria-label="Editar turno"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onCancel(turno)}
                  disabled={yaCancelado}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-40 dark:text-slate-400 dark:hover:bg-red-500/15 dark:hover:text-red-400"
                  title={yaCancelado ? "Turno ya cancelado" : "Cancelar turno"}
                  aria-label={
                    yaCancelado ? "Turno ya cancelado" : "Cancelar turno"
                  }
                >
                  <Ban className="h-4 w-4" />
                </button>
              </div>
            </td>
          </tr>
        );
      })}
    </>
  );
}
