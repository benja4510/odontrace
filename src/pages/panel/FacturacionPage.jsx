// =========================================================
// BLOQUE 1: IMPORTS (todo lo que el archivo trae de afuera)
// =========================================================

import { useEffect, useMemo, useState } from "react"; // Hooks para carga inicial, filtros y estado de UI
import {
  Clock, // Ícono de la tarjeta Pendiente de cobro
  Loader2, // Indicador giratorio mientras se consultan datos
  Pencil, // Ícono del botón Editar
  Plus, // Ícono del botón Registrar pago
  Receipt, // Ícono de estado vacío y movimientos
  RefreshCw, // Ícono del botón Actualizar
  Search, // Ícono del buscador
  Trash2, // Ícono del botón Eliminar
  Wallet, // Ícono de la tarjeta Total cobrado
} from "lucide-react";
import { supabase } from "../../supabaseClient"; // Cliente de Supabase conectado al proyecto
import { useSede } from "../../context/SedeContext"; // Contexto global para leer la sede activa
import PagoFormModal, {
  ESTADOS_PAGO,
  METODOS_PAGO,
} from "../../components/facturacion/PagoFormModal"; // Modal y catálogos de estados/métodos de pago
import CatalogoConfirmModal from "../../components/catalogos/CatalogoConfirmModal"; // Modal de confirmación de borrado
import ErrorAlert from "../../components/catalogos/ErrorAlert"; // Banner de errores de Supabase
import {
  formatARS,
  formatSupabaseError,
} from "../../components/catalogos/utils"; // Helpers compartidos de formato

// =========================================================
// BLOQUE 2: CONSTANTES Y FUNCIONES AUXILIARES (no usan estado)
// =========================================================

const PAGOS_SELECT = `
  id,
  paciente_id,
  turno_id,
  sucursal_id,
  monto,
  metodo_pago,
  estado,
  fecha_pago,
  notas,
  pacientes(id, nombre, apellido, dni),
  sucursales(id, nombre),
  turnos(id, fecha_hora, estado, tratamientos(nombre))
`; // Campos y relaciones traídas desde Supabase para cada pago

const ESTADO_BADGE_CLASS = {
  pagado:
    "bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30",
  pendiente:
    "bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30",
  anulado:
    "bg-red-50 text-red-700 ring-red-600/20 dark:bg-red-500/15 dark:text-red-300 dark:ring-red-500/30",
}; // Clases visuales por estado normalizado en modo claro y oscuro

const ESTADO_LABELS = Object.fromEntries(
  ESTADOS_PAGO.map((item) => [item.value, item.label]),
); // Etiquetas legibles de estado
const METODO_LABELS = Object.fromEntries(
  METODOS_PAGO.map((item) => [item.value, item.label]),
); // Etiquetas legibles de método de pago

// Normaliza un método de pago (minúsculas, sin tildes y guion bajo) para comparar filtros y mostrar etiquetas.
function normalizeMetodo(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, "_");
}

// Formatea fecha_pago (date o timestamptz) en DD/MM/YYYY evitando desfases horarios.
function formatFechaPago(value) {
  if (!value) return "—";
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split("-");
    return `${day}/${month}/${year}`;
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "—";
  return parsed.toLocaleDateString("es-AR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

// Normaliza texto para comparar nombres de sede y realizar búsquedas sin distinguir mayúsculas.
function normalizeText(value) {
  return String(value || "")
    .trim()
    .toLowerCase();
}

// Devuelve el nombre completo del paciente vinculado a un pago.
function getPacienteNombre(pago) {
  if (!pago?.pacientes) return "Paciente sin identificar";
  return `${pago.pacientes.apellido}, ${pago.pacientes.nombre}`;
}

// Pantalla principal del módulo de Facturación y Caja conectada a Supabase.
export default function FacturacionPage() {
  // =========================================================
  // BLOQUE 3: ESTADOS Y HOOKS (la memoria de la pantalla)
  // =========================================================

  const { sede } = useSede(); // Nombre de la sede seleccionada en la barra superior
  const [pagos, setPagos] = useState([]); // Listado completo de pagos traídos desde Supabase
  const [pacientes, setPacientes] = useState([]); // Catálogo de pacientes para el selector del modal
  const [turnos, setTurnos] = useState([]); // Catálogo de turnos para vincular opcionalmente
  const [sucursales, setSucursales] = useState([]); // Catálogo de sucursales para filtrar por sede activa
  const [loading, setLoading] = useState(true); // Indica si se están cargando los datos iniciales
  const [error, setError] = useState(""); // Mensaje exacto de error si falla una consulta
  const [reloadTick, setReloadTick] = useState(0); // Contador para disparar recargas manuales

  const [search, setSearch] = useState(""); // Texto de búsqueda por paciente o notas
  const [filtroEstado, setFiltroEstado] = useState("Todos"); // Filtro rápido por estado del pago
  const [filtroMetodo, setFiltroMetodo] = useState("Todos"); // Filtro rápido por método de pago

  const [modalOpen, setModalOpen] = useState(false); // Controla la apertura de PagoFormModal
  const [editingPago, setEditingPago] = useState(null); // Pago seleccionado para editar (null si es nuevo)
  const [modalKey, setModalKey] = useState(0); // Fuerza reinicio limpio del formulario al abrir el modal

  const [deletingPago, setDeletingPago] = useState(null); // Pago seleccionado para confirmar eliminación
  const [deleting, setDeleting] = useState(false); // Bloquea botones mientras se elimina en Supabase
  const [deleteError, setDeleteError] = useState(""); // Error específico dentro del modal de confirmación

  // Carga pagos, pacientes, turnos y sucursales al montar o al presionar Actualizar.
  useEffect(() => {
    let active = true;

    // Consulta en paralelo todas las tablas necesarias para el módulo de Facturación.
    async function loadData() {
      setLoading(true);
      setError("");

      const [pagosRes, pacientesRes, turnosRes, sucursalesRes] =
        await Promise.all([
          supabase
            .from("pagos")
            .select(PAGOS_SELECT)
            .order("fecha_pago", { ascending: false })
            .order("id", { ascending: false }),
          supabase
            .from("pacientes")
            .select("id, nombre, apellido, dni")
            .order("apellido", { ascending: true })
            .order("nombre", { ascending: true }),
          supabase
            .from("turnos")
            .select("id, paciente_id, fecha_hora, estado, tratamientos(nombre)")
            .order("fecha_hora", { ascending: false }),
          supabase
            .from("sucursales")
            .select("id, nombre, activa")
            .order("nombre", { ascending: true }),
        ]);

      if (!active) return;

      const firstError =
        pagosRes.error ||
        pacientesRes.error ||
        turnosRes.error ||
        sucursalesRes.error;

      if (firstError) {
        setError(formatSupabaseError(firstError));
      }

      if (!pagosRes.error) setPagos(pagosRes.data || []);
      if (!pacientesRes.error) setPacientes(pacientesRes.data || []);
      if (!turnosRes.error) setTurnos(turnosRes.data || []);
      if (!sucursalesRes.error) setSucursales(sucursalesRes.data || []);

      setLoading(false);
    }

    loadData();
    return () => {
      active = false;
    };
  }, [reloadTick]);

  // Identifica el registro de sucursal en Supabase correspondiente a la sede activa del contexto.
  const sucursalActiva = useMemo(() => {
    const sedeNorm = normalizeText(sede);
    if (!sedeNorm || sucursales.length === 0) return null;

    const exacta = sucursales.find(
      (item) => normalizeText(item.nombre) === sedeNorm,
    );
    if (exacta) return exacta;

    return (
      sucursales.find((item) => {
        const nombreNorm = normalizeText(item.nombre);
        return nombreNorm.includes(sedeNorm) || sedeNorm.includes(nombreNorm);
      }) || null
    );
  }, [sucursales, sede]);

  // Filtra pagos por sede activa, texto de búsqueda, estado y método de pago.
  const pagosVisibles = useMemo(() => {
    const term = normalizeText(search);

    return pagos.filter((pago) => {
      if (
        sucursalActiva &&
        Number(pago.sucursal_id) !== Number(sucursalActiva.id)
      ) {
        return false;
      }

      if (
        filtroEstado !== "Todos" &&
        normalizeText(pago.estado) !== filtroEstado
      ) {
        return false;
      }

      if (
        filtroMetodo !== "Todos" &&
        normalizeMetodo(pago.metodo_pago) !== filtroMetodo
      ) {
        return false;
      }

      if (term) {
        const pacienteNombre = normalizeText(getPacienteNombre(pago));
        const pacienteDni = normalizeText(pago.pacientes?.dni);
        const notas = normalizeText(pago.notas);
        if (
          !pacienteNombre.includes(term) &&
          !pacienteDni.includes(term) &&
          !notas.includes(term)
        ) {
          return false;
        }
      }

      return true;
    });
  }, [pagos, sucursalActiva, filtroEstado, filtroMetodo, search]);

  // Calcula los totales de las 3 tarjetas resumen sobre los registros visibles.
  const resumen = useMemo(() => {
    let totalCobrado = 0;
    let pendienteCobro = 0;

    for (const pago of pagosVisibles) {
      const monto = Number(pago.monto) || 0;
      const estadoNorm = normalizeText(pago.estado);
      if (estadoNorm === "pagado") totalCobrado += monto;
      else if (estadoNorm === "pendiente") pendienteCobro += monto;
    }

    return {
      totalCobrado,
      pendienteCobro,
      cantidad: pagosVisibles.length,
    };
  }, [pagosVisibles]);

  const hayFiltrosActivos =
    Boolean(search.trim()) ||
    filtroEstado !== "Todos" ||
    filtroMetodo !== "Todos"; // Permite mostrar botón de limpiar filtros

  // =========================================================
  // BLOQUE 4: FUNCIONES MANEJADORAS (qué pasa en cada clic)
  // =========================================================

  // Fuerza una nueva consulta de pagos y catálogos en Supabase.
  function handleRefresh() {
    setReloadTick((prev) => prev + 1);
  }

  // Abre el modal vacío para registrar un nuevo pago preseleccionando la sede activa.
  function handleOpenCreate() {
    setEditingPago(null);
    setModalKey((prev) => prev + 1);
    setModalOpen(true);
  }

  // Abre el modal precargado para editar un pago existente.
  function handleOpenEdit(pago) {
    setEditingPago(pago);
    setModalKey((prev) => prev + 1);
    setModalOpen(true);
  }

  // Cierra el modal de alta/edición.
  function handleCloseModal() {
    setModalOpen(false);
    setEditingPago(null);
  }

  // Actualiza la lista local inmediatamente después de insertar o editar un pago.
  function handleSaved(savedPago, wasEditing) {
    setPagos((prev) => {
      const next = wasEditing
        ? prev.map((item) => (item.id === savedPago.id ? savedPago : item))
        : [savedPago, ...prev];

      return [...next].sort((a, b) => {
        const fechaCmp = String(b.fecha_pago || "").localeCompare(
          String(a.fecha_pago || ""),
        );
        if (fechaCmp !== 0) return fechaCmp;
        return Number(b.id) - Number(a.id);
      });
    });
    setModalOpen(false);
    setEditingPago(null);
  }

  // Abre la confirmación de borrado para el pago elegido.
  function handleAskDelete(pago) {
    setDeleteError("");
    setDeletingPago(pago);
  }

  // Elimina el pago en Supabase encadenando .select('id') para confirmar el permiso RLS.
  async function handleConfirmDelete() {
    if (!deletingPago) return;

    setDeleting(true);
    setDeleteError("");

    const { data, error: supabaseError } = await supabase
      .from("pagos")
      .delete()
      .eq("id", deletingPago.id)
      .select("id");

    setDeleting(false);

    if (supabaseError) {
      setDeleteError(formatSupabaseError(supabaseError));
      return;
    }

    if (!data || data.length === 0) {
      setDeleteError(
        "No se pudo eliminar el pago. Verificá los permisos de Supabase (RLS).",
      );
      return;
    }

    setPagos((prev) => prev.filter((item) => item.id !== deletingPago.id));
    setDeletingPago(null);
  }

  // Restablece los filtros de búsqueda, estado y método de pago.
  function handleClearFilters() {
    setSearch("");
    setFiltroEstado("Todos");
    setFiltroMetodo("Todos");
  }

  // =========================================================
  // BLOQUE 5: RETURN / JSX (todo lo que se dibuja en pantalla)
  // =========================================================

  return (
    <div className="space-y-6">
      {/* Encabezado principal y acciones */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Facturación y Caja
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Mostrando movimientos de{" "}
            <span className="font-medium text-slate-700 dark:text-slate-200">
              {sede}
            </span>
            .
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={loading}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            <span>Actualizar</span>
          </button>
          <button
            type="button"
            onClick={handleOpenCreate}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#1E3A5F] px-4 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#162C47]"
          >
            <Plus className="h-4 w-4" />
            <span>Registrar pago</span>
          </button>
        </div>
      </div>

      {/* Alerta de error general si falla Supabase */}
      {error && <ErrorAlert message={error} onClose={() => setError("")} />}

      {/* Aviso discreto si la sede activa no coincide con un registro de sucursales */}
      {!loading && sucursales.length > 0 && !sucursalActiva && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-200">
          No se encontró una sucursal con el nombre &ldquo;{sede}&rdquo; en
          Catálogos; se muestran los movimientos disponibles.
        </div>
      )}

      {/* 3 tarjetas resumen calculadas en cliente sobre los registros visibles */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
              Total cobrado
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#eef3f8] text-[#1E3A5F] dark:bg-[#1E3A5F]/35 dark:text-sky-300">
              <Wallet className="h-5 w-5" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            {formatARS(resumen.totalCobrado)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
              Pendiente de cobro
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400">
              <Clock className="h-5 w-5" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            {formatARS(resumen.pendienteCobro)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
              Cantidad de movimientos
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              <Receipt className="h-5 w-5" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            {resumen.cantidad}
          </p>
        </div>
      </div>

      {/* Barra de búsqueda y filtros rápidos */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_minmax(170px,190px)_minmax(180px,200px)_auto]">
          <div className="relative min-w-0">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por paciente, DNI o nota..."
              className="h-10 min-w-0 w-full rounded-lg border border-slate-200 bg-white pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1E3A5F] focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-sky-400 dark:focus:ring-sky-400/20"
            />
          </div>

          <select
            value={filtroEstado}
            onChange={(e) => setFiltroEstado(e.target.value)}
            aria-label="Filtrar por estado"
            className="h-10 min-w-0 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-[#1E3A5F] focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-sky-400 dark:focus:ring-sky-400/20"
          >
            <option value="Todos">Todos los estados</option>
            {ESTADOS_PAGO.map((estado) => (
              <option key={estado.value} value={estado.value}>
                {estado.label}
              </option>
            ))}
          </select>

          <select
            value={filtroMetodo}
            onChange={(e) => setFiltroMetodo(e.target.value)}
            aria-label="Filtrar por método de pago"
            className="h-10 min-w-0 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-[#1E3A5F] focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-sky-400 dark:focus:ring-sky-400/20"
          >
            <option value="Todos">Todos los métodos</option>
            {METODOS_PAGO.map((metodo) => (
              <option key={metodo.value} value={metodo.value}>
                {metodo.label}
              </option>
            ))}
          </select>

          {hayFiltrosActivos && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="inline-flex h-10 items-center justify-center rounded-lg border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-slate-100"
            >
              Limpiar
            </button>
          )}
        </div>
      </div>

      {/* Tabla responsiva de pagos */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        {loading ? (
          <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-slate-500 dark:text-slate-400">
            <Loader2 className="h-6 w-6 animate-spin text-[#1E3A5F] dark:text-sky-400" />
            <p className="text-sm">Cargando movimientos de caja...</p>
          </div>
        ) : pagosVisibles.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
              <Receipt className="h-6 w-6" />
            </span>
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                {hayFiltrosActivos
                  ? "No hay pagos que coincidan con los filtros."
                  : "Todavía no hay pagos registrados en esta sede."}
              </p>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                {hayFiltrosActivos
                  ? "Probá cambiar la búsqueda o limpiar los filtros aplicados."
                  : 'Usá el botón "+ Registrar pago" para cargar el primer movimiento.'}
              </p>
            </div>
            {hayFiltrosActivos && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="mt-1 inline-flex h-9 items-center justify-center rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                Limpiar filtros
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm dark:divide-slate-800">
              <thead className="bg-slate-50 text-xs font-semibold tracking-wider text-slate-500 uppercase dark:bg-slate-950/50 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3.5">Paciente</th>
                  <th className="px-5 py-3.5">Fecha</th>
                  <th className="px-5 py-3.5">Método</th>
                  <th className="px-5 py-3.5">Monto</th>
                  <th className="px-5 py-3.5">Estado</th>
                  <th className="px-5 py-3.5 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {pagosVisibles.map((pago) => {
                  const estadoNorm = normalizeText(pago.estado);
                  const badgeClass =
                    ESTADO_BADGE_CLASS[estadoNorm] ||
                    "bg-slate-100 text-slate-700 ring-slate-500/20 dark:bg-slate-800 dark:text-slate-300";
                  const estadoLabel = ESTADO_LABELS[estadoNorm] || pago.estado;

                  return (
                    <tr
                      key={pago.id}
                      className="transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-slate-900 dark:text-slate-100">
                          {getPacienteNombre(pago)}
                        </p>
                        {(pago.notas || pago.pacientes?.dni) && (
                          <p className="mt-0.5 max-w-xs truncate text-xs text-slate-500 dark:text-slate-400">
                            {pago.notas
                              ? pago.notas
                              : `DNI ${pago.pacientes.dni}`}
                          </p>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-slate-600 dark:text-slate-300">
                        {formatFechaPago(pago.fecha_pago)}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-slate-600 dark:text-slate-300">
                        {(() => {
                          const metodoNorm = normalizeMetodo(pago.metodo_pago);
                          if (!metodoNorm || metodoNorm === "sin_definir")
                            return "Sin definir";
                          return METODO_LABELS[metodoNorm] || pago.metodo_pago;
                        })()}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 font-semibold text-slate-900 dark:text-slate-100">
                        {formatARS(pago.monto)}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${badgeClass}`}
                        >
                          {estadoLabel}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(pago)}
                            title="Editar pago"
                            aria-label={`Editar pago de ${getPacienteNombre(pago)}`}
                            className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-[#eef3f8] hover:text-[#1E3A5F] dark:text-slate-400 dark:hover:bg-[#1E3A5F]/30 dark:hover:text-sky-300"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAskDelete(pago)}
                            title="Eliminar pago"
                            aria-label={`Eliminar pago de ${getPacienteNombre(pago)}`}
                            className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-red-50 hover:text-red-600 dark:text-slate-400 dark:hover:bg-red-500/15 dark:hover:text-red-400"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal de alta y edición de pagos */}
      {modalOpen && (
        <PagoFormModal
          key={modalKey}
          open={modalOpen}
          pago={editingPago}
          defaultSucursalId={sucursalActiva?.id || ""}
          pacientes={pacientes}
          turnos={turnos}
          sucursales={sucursales}
          onClose={handleCloseModal}
          onSaved={handleSaved}
        />
      )}

      {/* Modal de confirmación para eliminar un pago */}
      <CatalogoConfirmModal
        open={Boolean(deletingPago)}
        title="Eliminar pago"
        description={
          deletingPago
            ? `¿Seguro que querés eliminar el pago de ${formatARS(deletingPago.monto)} de ${getPacienteNombre(deletingPago)}? Esta acción no se puede deshacer.`
            : ""
        }
        confirmLabel="Eliminar"
        loading={deleting}
        error={deleteError}
        onClose={() => {
          if (!deleting) {
            setDeletingPago(null);
            setDeleteError("");
          }
        }}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
