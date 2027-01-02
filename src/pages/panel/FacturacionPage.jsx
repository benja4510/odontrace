// =========================================================
// BLOQUE 1: IMPORTS (todo lo que el archivo trae de afuera)
// =========================================================

import { useCallback, useEffect, useMemo, useState } from "react"; // Hooks para carga inicial, filtros, recargas y estado de UI
import {
  Ban, // Ícono del botón Anular pago
  Calculator, // Ícono de cierre de caja
  CheckCircle2, // Ícono de confirmación
  Clock, // Ícono de la tarjeta Pendiente de cobro
  FileDown, // Ícono para descargar recibo PDF
  Loader2, // Indicador giratorio mientras se consultan datos
  Pencil, // Ícono del botón Editar
  Percent, // Ícono de honorarios
  Plus, // Ícono del botón Registrar pago
  Receipt, // Ícono de estado vacío, movimientos y recibos
  RefreshCw, // Ícono del botón Actualizar
  Save, // Ícono para guardar cierre de caja
  Search, // Ícono del buscador
  ShieldCheck, // Ícono de obras sociales
  Wallet, // Ícono de la tarjeta Total cobrado
} from "lucide-react";
import { supabase } from "../../supabaseClient"; // Cliente de Supabase conectado al proyecto
import { useSede } from "../../context/SedeContext"; // Contexto global para leer la sede activa
import PagoFormModal, {
  ESTADOS_PAGO,
  METODOS_PAGO,
} from "../../components/facturacion/PagoFormModal"; // Modal y catálogos de estados/métodos de pago
import CatalogoConfirmModal from "../../components/catalogos/CatalogoConfirmModal"; // Modal de confirmación de anulación
import ErrorAlert from "../../components/catalogos/ErrorAlert"; // Banner de errores de Supabase
import {
  formatARS,
  formatSupabaseError,
} from "../../components/catalogos/utils"; // Helpers compartidos de formato
import { generarReciboPdf } from "../../utils/generarReciboPdf"; // Generador de recibo PDF numerado sin validez fiscal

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

// Obtiene el nombre de la práctica asociada a un pago desde su turno vinculado.
function getPagoPracticaNombre(pago) {
  return pago?.turnos?.tratamientos?.nombre || "Atención odontológica";
}

function getDemoTodayKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getDemoMonthKey() {
  return getDemoTodayKey().slice(0, 7);
}

// =========================================================
// BLOQUE 3: COMPONENTE INTERNO (cierre, recibos, honorarios, OS)
// =========================================================

function FacturacionDemoPanel() {
  const { sede } = useSede();

  const [subTab, setSubTab] = useState("cierre");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  const [sucursales, setSucursales] = useState([]);
  const [pagos, setPagos] = useState([]);
  const [odontologos, setOdontologos] = useState([]);
  const [obrasSociales, setObrasSociales] = useState([]);

  const [fechaCierre, setFechaCierre] = useState(getDemoTodayKey);
  const [saldoInicial, setSaldoInicial] = useState("0");
  const [totalGastos, setTotalGastos] = useState("0");
  const [detalleGastos, setDetalleGastos] = useState("");
  const [efectivoContado, setEfectivoContado] = useState("0");
  const [estadoCierre, setEstadoCierre] = useState("abierta");
  const [savingCierre, setSavingCierre] = useState(false);

  const [generatingId, setGeneratingId] = useState(null);

  const [mesHonorarios, setMesHonorarios] = useState(getDemoMonthKey);
  const [porcentajesDraft, setPorcentajesDraft] = useState({});
  const [savingHonorarioId, setSavingHonorarioId] = useState(null);

  const [mesObraSocial, setMesObraSocial] = useState(getDemoMonthKey);
  const [obraSocialFiltro, setObraSocialFiltro] = useState("todas");

  const sucursalActiva = useMemo(() => {
    const sedeNorm = normalizeText(sede);
    if (!sedeNorm || sucursales.length === 0) return null;
    return (
      sucursales.find((s) => normalizeText(s.nombre) === sedeNorm) ||
      sucursales.find((s) => normalizeText(s.nombre).includes(sedeNorm)) ||
      null
    );
  }, [sucursales, sede]);

  const cargarDatos = useCallback(async () => {
    setLoading(true);
    setError("");

    const [sucRes, pagosRes, odoRes, osRes] = await Promise.all([
      supabase.from("sucursales").select("id, nombre, activa").order("nombre"),
      supabase
        .from("pagos")
        .select(
          "id, sucursal_id, odontologo_id, turno_id, monto, metodo_pago, estado, fecha_pago, numero_recibo, pacientes(id, nombre, apellido, numero_afiliado, obra_social_id, obras_sociales(id, nombre)), odontologos(id, nombre, apellido, porcentaje_honorarios), turnos(id, odontologo_id, tratamiento_id, tratamientos(nombre))",
        )
        .order("fecha_pago", { ascending: false })
        .order("id", { ascending: false }),
      supabase
        .from("odontologos")
        .select("id, nombre, apellido, matricula, porcentaje_honorarios")
        .order("apellido"),
      supabase
        .from("obras_sociales")
        .select("id, nombre, plan")
        .order("nombre"),
    ]);

    const firstErr =
      sucRes.error || pagosRes.error || odoRes.error || osRes.error;
    if (firstErr) {
      setError(formatSupabaseError(firstErr));
    }

    if (!sucRes.error) setSucursales(sucRes.data || []);
    if (!pagosRes.error) setPagos(pagosRes.data || []);
    if (!odoRes.error) {
      const lista = odoRes.data || [];
      setOdontologos(lista);
      const draft = {};
      for (const o of lista) {
        draft[o.id] = String(o.porcentaje_honorarios ?? 40);
      }
      setPorcentajesDraft(draft);
    }
    if (!osRes.error) setObrasSociales(osRes.data || []);

    setLoading(false);
  }, []);

  useEffect(() => {
    cargarDatos();
  }, [cargarDatos]);

  const pagosSede = useMemo(() => {
    if (!sucursalActiva) return pagos;
    return pagos.filter(
      (p) => Number(p.sucursal_id) === Number(sucursalActiva.id),
    );
  }, [pagos, sucursalActiva]);

  useEffect(() => {
    let active = true;

    async function loadCierre() {
      if (!sucursalActiva?.id || !fechaCierre) return;

      const { data, error: cierreErr } = await supabase
        .from("cierres_caja")
        .select("*")
        .eq("sucursal_id", sucursalActiva.id)
        .eq("fecha", fechaCierre)
        .maybeSingle();

      if (!active || cierreErr) return;

      if (data) {
        setSaldoInicial(String(data.saldo_inicial ?? 0));
        setTotalGastos(String(data.total_gastos ?? 0));
        setDetalleGastos(data.detalle_gastos ?? "");
        setEfectivoContado(String(data.efectivo_contado ?? 0));
        setEstadoCierre(data.estado || "abierta");
      } else {
        setSaldoInicial("0");
        setTotalGastos("0");
        setDetalleGastos("");
        setEfectivoContado("0");
        setEstadoCierre("abierta");
      }
    }

    loadCierre();
    return () => {
      active = false;
    };
  }, [sucursalActiva?.id, fechaCierre]);

  const resumenCierre = useMemo(() => {
    const pagosDia = pagosSede.filter(
      (p) =>
        normalizeText(p.estado) === "pagado" &&
        String(p.fecha_pago || "").slice(0, 10) === fechaCierre,
    );
    const ingresosDia = pagosDia.reduce(
      (acc, p) => acc + (Number(p.monto) || 0),
      0,
    );
    const inicial = Number(saldoInicial) || 0;
    const gastos = Number(totalGastos) || 0;
    const contado = Number(efectivoContado) || 0;
    const esperado = inicial + ingresosDia - gastos;
    const diferencia = contado - esperado;

    return {
      cantidadPagos: pagosDia.length,
      ingresosDia,
      esperado,
      diferencia,
    };
  }, [pagosSede, fechaCierre, saldoInicial, totalGastos, efectivoContado]);

  async function handleGuardarCierre(e) {
    e.preventDefault();
    if (!sucursalActiva?.id) return;

    setSavingCierre(true);
    setError("");
    setFeedback("");

    const payload = {
      sucursal_id: sucursalActiva.id,
      fecha: fechaCierre,
      saldo_inicial: Number(saldoInicial) || 0,
      total_ingresos: resumenCierre.ingresosDia,
      total_gastos: Number(totalGastos) || 0,
      detalle_gastos: detalleGastos.trim(),
      efectivo_contado: Number(efectivoContado) || 0,
      diferencia: resumenCierre.diferencia,
      estado: estadoCierre,
      updated_at: new Date().toISOString(),
    };

    const { error: upsertErr } = await supabase
      .from("cierres_caja")
      .upsert(payload, { onConflict: "sucursal_id,fecha" });

    if (upsertErr) {
      setError(formatSupabaseError(upsertErr));
    } else {
      setFeedback(
        `Cierre de caja guardado para ${sede} (${formatFechaPago(fechaCierre)}).`,
      );
    }
    setSavingCierre(false);
  }

  async function handleDescargarRecibo(pago) {
    setGeneratingId(pago.id);
    setError("");
    setFeedback("");

    let numero = pago.numero_recibo;
    if (!numero) {
      const correlativo = `REC-${String(pago.id).padStart(5, "0")}`;
      const { error: updErr } = await supabase
        .from("pagos")
        .update({ numero_recibo: correlativo })
        .eq("id", pago.id);

      if (!updErr) {
        numero = correlativo;
        setPagos((prev) =>
          prev.map((item) =>
            item.id === pago.id
              ? { ...item, numero_recibo: correlativo }
              : item,
          ),
        );
      } else {
        numero = correlativo;
      }
    }

    const pacienteNombre = pago.pacientes
      ? `${pago.pacientes.apellido || ""}, ${pago.pacientes.nombre || ""}`.trim()
      : "Paciente demo";

    generarReciboPdf({
      numeroRecibo: numero,
      fecha: formatFechaPago(pago.fecha_pago),
      sede,
      paciente: pacienteNombre,
      afiliado: pago.pacientes?.numero_afiliado || "Particular",
      practica: getPagoPracticaNombre(pago),
      metodoPago: pago.metodo_pago || "Efectivo",
      monto: pago.monto,
    });

    setFeedback(`Recibo ${numero} descargado (Sin validez fiscal).`);
    setGeneratingId(null);
  }

  const filasHonorarios = useMemo(() => {
    const pagosMes = pagosSede.filter(
      (p) =>
        normalizeText(p.estado) === "pagado" &&
        String(p.fecha_pago || "").slice(0, 7) === mesHonorarios,
    );

    return odontologos.map((odo) => {
      const cobrado = pagosMes
        .filter((p) => {
          const odoId = p.odontologo_id ?? p.turnos?.odontologo_id;
          return Number(odoId) === Number(odo.id);
        })
        .reduce((acc, p) => acc + (Number(p.monto) || 0), 0);
      const pct =
        Number(porcentajesDraft[odo.id] ?? odo.porcentaje_honorarios ?? 40) ||
        0;
      const honorario = (cobrado * pct) / 100;

      return {
        ...odo,
        cobrado,
        pct,
        honorario,
      };
    });
  }, [pagosSede, mesHonorarios, odontologos, porcentajesDraft]);

  async function handleGuardarPorcentaje(odontologoId) {
    const valor = Number(porcentajesDraft[odontologoId]);
    if (!Number.isFinite(valor) || valor < 0 || valor > 100) {
      setError("Ingresá un porcentaje entre 0 y 100.");
      return;
    }

    setSavingHonorarioId(odontologoId);
    setError("");
    setFeedback("");

    const { error: updErr } = await supabase
      .from("odontologos")
      .update({ porcentaje_honorarios: valor })
      .eq("id", odontologoId);

    if (updErr) {
      setError(formatSupabaseError(updErr));
    } else {
      setOdontologos((prev) =>
        prev.map((o) =>
          o.id === odontologoId ? { ...o, porcentaje_honorarios: valor } : o,
        ),
      );
      setFeedback("Porcentaje de honorarios actualizado.");
    }
    setSavingHonorarioId(null);
  }

  const filasObrasSociales = useMemo(() => {
    return pagosSede.filter((p) => {
      if (normalizeText(p.estado) === "anulado") return false;
      if (String(p.fecha_pago || "").slice(0, 7) !== mesObraSocial)
        return false;
      const osId =
        p.pacientes?.obra_social_id ?? p.pacientes?.obras_sociales?.id;
      if (!osId) return false;
      if (
        obraSocialFiltro !== "todas" &&
        String(osId) !== String(obraSocialFiltro)
      ) {
        return false;
      }
      return true;
    });
  }, [pagosSede, mesObraSocial, obraSocialFiltro]);

  const totalObrasSociales = useMemo(
    () =>
      filasObrasSociales.reduce((acc, p) => acc + (Number(p.monto) || 0), 0),
    [filasObrasSociales],
  );

  return (
    <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Control operativo · {sede}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Cierre diario, comprobantes sin validez fiscal, honorarios (40%
            editable) y obras sociales.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            { id: "cierre", label: "Cierre de caja", icon: Calculator },
            { id: "recibos", label: "Recibos PDF", icon: Receipt },
            { id: "honorarios", label: "Honorarios", icon: Percent },
            { id: "obras_sociales", label: "Obras sociales", icon: ShieldCheck },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setSubTab(id);
                setFeedback("");
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                subTab === id
                  ? "bg-[#1E3A5F] text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      {error && <ErrorAlert message={error} onClose={() => setError("")} />}

      {feedback && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {loading ? (
        <div className="flex items-center gap-2 py-6 text-sm text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin text-[#1E3A5F]" />
          <span>Cargando datos de caja...</span>
        </div>
      ) : subTab === "cierre" ? (
        <form onSubmit={handleGuardarCierre} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Fecha
              </label>
              <input
                type="date"
                value={fechaCierre}
                onChange={(e) => setFechaCierre(e.target.value)}
                className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Saldo inicial
              </label>
              <input
                type="number"
                step="0.01"
                value={saldoInicial}
                onChange={(e) => setSaldoInicial(e.target.value)}
                className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Gastos del día
              </label>
              <input
                type="number"
                step="0.01"
                value={totalGastos}
                onChange={(e) => setTotalGastos(e.target.value)}
                className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Efectivo contado
              </label>
              <input
                type="number"
                step="0.01"
                value={efectivoContado}
                onChange={(e) => setEfectivoContado(e.target.value)}
                className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Estado
              </label>
              <select
                value={estadoCierre}
                onChange={(e) => setEstadoCierre(e.target.value)}
                className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="abierta">Abierta</option>
                <option value="cerrada">Cerrada</option>
              </select>
            </div>
          </div>

          <input
            type="text"
            value={detalleGastos}
            onChange={(e) => setDetalleGastos(e.target.value)}
            placeholder="Detalle de gastos (insumos, mensajería, limpieza...)"
            className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm dark:border-slate-700 dark:bg-slate-800"
          />

          <div className="grid gap-3 rounded-lg bg-slate-50 p-4 text-sm sm:grid-cols-3 dark:bg-slate-800/60">
            <div>
              <p className="text-xs text-slate-500">
                Cobros del día ({resumenCierre.cantidadPagos})
              </p>
              <p className="mt-0.5 font-semibold">
                {formatARS(resumenCierre.ingresosDia)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Saldo esperado</p>
              <p className="mt-0.5 font-semibold">
                {formatARS(resumenCierre.esperado)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Diferencia</p>
              <p
                className={`mt-0.5 font-semibold ${
                  resumenCierre.diferencia === 0
                    ? "text-emerald-700 dark:text-emerald-400"
                    : "text-amber-700 dark:text-amber-400"
                }`}
              >
                {formatARS(resumenCierre.diferencia)}
              </p>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingCierre || !sucursalActiva}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#1E3A5F] px-4 text-sm font-medium text-white hover:bg-[#162C47] disabled:opacity-60"
            >
              {savingCierre ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              <span>Guardar cierre</span>
            </button>
          </div>
        </form>
      ) : subTab === "recibos" ? (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm dark:divide-slate-800">
            <thead className="bg-slate-50 text-xs text-slate-500 uppercase dark:bg-slate-950/50">
              <tr>
                <th className="px-4 py-2.5">Recibo</th>
                <th className="px-4 py-2.5">Fecha</th>
                <th className="px-4 py-2.5">Paciente</th>
                <th className="px-4 py-2.5">Monto</th>
                <th className="px-4 py-2.5 text-right">PDF</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {pagosSede
                .filter((p) => normalizeText(p.estado) === "pagado")
                .map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-2.5 font-mono text-xs">
                      {p.numero_recibo ||
                        `REC-${String(p.id).padStart(5, "0")}`}
                    </td>
                    <td className="px-4 py-2.5">
                      {formatFechaPago(p.fecha_pago)}
                    </td>
                    <td className="px-4 py-2.5">
                      {p.pacientes
                        ? `${p.pacientes.apellido}, ${p.pacientes.nombre}`
                        : "Paciente"}
                    </td>
                    <td className="px-4 py-2.5 font-semibold">
                      {formatARS(p.monto)}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <button
                        type="button"
                        disabled={generatingId === p.id}
                        onClick={() => handleDescargarRecibo(p)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                      >
                        <FileDown className="h-3.5 w-3.5 text-[#1E3A5F] dark:text-sky-400" />
                        <span>Recibo PDF</span>
                      </button>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      ) : subTab === "honorarios" ? (
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Mes:
            </label>
            <input
              type="month"
              value={mesHonorarios}
              onChange={(e) => setMesHonorarios(e.target.value)}
              className="h-9 rounded-lg border border-slate-200 px-3 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm dark:divide-slate-800">
              <thead className="bg-slate-50 text-xs text-slate-500 uppercase dark:bg-slate-950/50">
                <tr>
                  <th className="px-4 py-2.5">Odontólogo</th>
                  <th className="px-4 py-2.5">Cobrado mes</th>
                  <th className="px-4 py-2.5">% Editable</th>
                  <th className="px-4 py-2.5">Honorario</th>
                  <th className="px-4 py-2.5 text-right">Guardar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filasHonorarios.map((fila) => (
                  <tr key={fila.id}>
                    <td className="px-4 py-2.5 font-medium">
                      {fila.apellido}, {fila.nombre}
                    </td>
                    <td className="px-4 py-2.5">{formatARS(fila.cobrado)}</td>
                    <td className="px-4 py-2.5">
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.5"
                        value={porcentajesDraft[fila.id] ?? fila.pct}
                        onChange={(e) =>
                          setPorcentajesDraft((prev) => ({
                            ...prev,
                            [fila.id]: e.target.value,
                          }))
                        }
                        className="h-8 w-20 rounded border border-slate-200 px-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                      />
                    </td>
                    <td className="px-4 py-2.5 font-semibold text-[#1E3A5F] dark:text-sky-300">
                      {formatARS(fila.honorario)}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <button
                        type="button"
                        disabled={savingHonorarioId === fila.id}
                        onClick={() => handleGuardarPorcentaje(fila.id)}
                        className="rounded-lg bg-[#1E3A5F] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#162C47] disabled:opacity-60"
                      >
                        Guardar %
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="month"
              value={mesObraSocial}
              onChange={(e) => setMesObraSocial(e.target.value)}
              className="h-9 rounded-lg border border-slate-200 px-3 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
            <select
              value={obraSocialFiltro}
              onChange={(e) => setObraSocialFiltro(e.target.value)}
              className="h-9 rounded-lg border border-slate-200 px-3 text-sm dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="todas">Todas las obras sociales</option>
              {obrasSociales.map((os) => (
                <option key={os.id} value={String(os.id)}>
                  {os.nombre}
                </option>
              ))}
            </select>
            <span className="ml-auto text-xs font-semibold text-slate-700 dark:text-slate-200">
              Total mensual: {formatARS(totalObrasSociales)}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm dark:divide-slate-800">
              <thead className="bg-slate-50 text-xs text-slate-500 uppercase dark:bg-slate-950/50">
                <tr>
                  <th className="px-4 py-2.5">Paciente</th>
                  <th className="px-4 py-2.5">Afiliado</th>
                  <th className="px-4 py-2.5">Práctica</th>
                  <th className="px-4 py-2.5">Fecha</th>
                  <th className="px-4 py-2.5">Importe</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filasObrasSociales.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-6 text-center text-xs text-slate-500"
                    >
                      Sin movimientos de obra social para el mes seleccionado.
                    </td>
                  </tr>
                ) : (
                  filasObrasSociales.map((p) => (
                    <tr key={p.id}>
                      <td className="px-4 py-2.5 font-medium">
                        {p.pacientes
                          ? `${p.pacientes.apellido}, ${p.pacientes.nombre}`
                          : "Paciente"}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-xs">
                        {p.pacientes?.numero_afiliado || "—"}
                      </td>
                      <td className="px-4 py-2.5">
                        {getPagoPracticaNombre(p)}
                      </td>
                      <td className="px-4 py-2.5">
                        {formatFechaPago(p.fecha_pago)}
                      </td>
                      <td className="px-4 py-2.5 font-semibold">
                        {formatARS(p.monto)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}

// Pantalla principal del módulo de Facturación y Caja conectada a Supabase.
export default function FacturacionPage() {
  // =========================================================
  // BLOQUE 4: ESTADOS Y HOOKS (la memoria de la pantalla)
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

  const [anulandoPago, setAnulandoPago] = useState(null); // Pago seleccionado para confirmar anulación
  const [anulando, setAnulando] = useState(false); // Bloquea botones mientras se anula en Supabase
  const [anularError, setAnularError] = useState(""); // Error específico dentro del modal de confirmación

  // Carga pagos, pacientes, turnos y sucursales al montar o al presionar Actualizar.
  useEffect(() => {
    let active = true;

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
    filtroMetodo !== "Todos";

  // =========================================================
  // BLOQUE 5: FUNCIONES MANEJADORAS (qué pasa en cada clic)
  // =========================================================

  function handleRefresh() {
    setReloadTick((prev) => prev + 1);
  }

  function handleOpenCreate() {
    setEditingPago(null);
    setModalKey((prev) => prev + 1);
    setModalOpen(true);
  }

  function handleOpenEdit(pago) {
    setEditingPago(pago);
    setModalKey((prev) => prev + 1);
    setModalOpen(true);
  }

  function handleCloseModal() {
    setModalOpen(false);
    setEditingPago(null);
  }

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

  function handleAskAnular(pago) {
    setAnularError("");
    setAnulandoPago(pago);
  }

  // Anulación lógica: marca el pago como 'anulado' en Supabase conservando el registro.
  async function handleConfirmAnular() {
    if (!anulandoPago) return;

    setAnulando(true);
    setAnularError("");

    const { data, error: supabaseError } = await supabase
      .from("pagos")
      .update({ estado: "anulado" })
      .eq("id", anulandoPago.id)
      .select(PAGOS_SELECT);

    setAnulando(false);

    if (supabaseError) {
      setAnularError(formatSupabaseError(supabaseError));
      return;
    }

    if (!data || data.length === 0) {
      setAnularError(
        "No se pudo anular el pago. Verificá los permisos de Supabase (RLS).",
      );
      return;
    }

    const updated = data[0];
    setPagos((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item)),
    );
    setAnulandoPago(null);
  }

  function handleClearFilters() {
    setSearch("");
    setFiltroEstado("Todos");
    setFiltroMetodo("Todos");
  }

  // =========================================================
  // BLOQUE 6: RETURN / JSX (todo lo que se dibuja en pantalla)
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
                  const esAnulado = estadoNorm === "anulado";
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
                          {!esAnulado && (
                            <button
                              type="button"
                              onClick={() => handleAskAnular(pago)}
                              title="Anular pago"
                              aria-label={`Anular pago de ${getPacienteNombre(pago)}`}
                              className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-amber-50 hover:text-amber-700 dark:text-slate-400 dark:hover:bg-amber-500/15 dark:hover:text-amber-400"
                            >
                              <Ban className="h-4 w-4" />
                            </button>
                          )}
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

      {/* Panel operativo: cierre de caja, recibos PDF, honorarios y obras sociales */}
      <FacturacionDemoPanel />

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

      {/* Modal de confirmación para anular un pago */}
      <CatalogoConfirmModal
        open={Boolean(anulandoPago)}
        title="Anular pago"
        description={
          anulandoPago
            ? `¿Seguro que querés anular el pago de ${formatARS(anulandoPago.monto)} de ${getPacienteNombre(anulandoPago)}? El movimiento quedará registrado como anulado en caja.`
            : ""
        }
        confirmLabel="Anular pago"
        loading={anulando}
        error={anularError}
        onClose={() => {
          if (!anulando) {
            setAnulandoPago(null);
            setAnularError("");
          }
        }}
        onConfirm={handleConfirmAnular}
      />
    </div>
  );
}