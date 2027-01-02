// =========================================================
// BLOQUE 1: IMPORTS
// =========================================================

import { useCallback, useEffect, useId, useState } from 'react' // Hooks de React para sincronizar consultas, IDs y suscripciones
import { supabase } from '../supabaseClient' // Cliente de conexión con Supabase

// =========================================================
// BLOQUE 2: HOOK DE PEDIDOS PENDIENTES POR SEDE
// =========================================================

// Consulta y escucha en tiempo real los estudios radiológicos pendientes destinados a la sede activa.
export function usePedidosRadiologicosPendientes(sedeActiva) {
  const hookInstanceId = useId().replace(/:/g, '') // Evita colisiones de canal Realtime en StrictMode o re-montajes
  const [pedidos, setPedidos] = useState([]) // Lista de pedidos pendientes para la sede actual
  const [loading, setLoading] = useState(false) // Indica si hay una consulta en curso

  const refrescar = useCallback(async () => {
    if (!sedeActiva) {
      setPedidos([])
      return
    }

    setLoading(true)

    try {
      const { data, error } = await supabase
        .from('estudios_radiologicos')
        .select(
          'id, paciente_id, sede_origen, sede_destino, tipo_estudio, nombre_archivo, notas, created_at, pacientes(id, nombre, apellido)',
        )
        .eq('sede_destino', sedeActiva)
        .eq('estado_pedido', 'pendiente')
        .order('created_at', { ascending: false })
        .limit(20)

      if (!error) {
        setPedidos(data || [])
      }
    } catch {
      // Evita que un fallo de red o RLS tumbe el renderizado del layout
    } finally {
      setLoading(false)
    }
  }, [sedeActiva])

  useEffect(() => {
    let cancelled = false
    refrescar()

    if (!sedeActiva || typeof supabase?.channel !== 'function') return undefined

    let channel = null

    try {
      const channelName = `pedidos-sede-${hookInstanceId}-${Date.now()}`
      channel = supabase
        .channel(channelName)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'estudios_radiologicos',
          },
          (payload) => {
            if (cancelled) return
            const row = payload?.new || payload?.old
            if (!row || row.sede_destino === sedeActiva) {
              refrescar()
            }
          },
        )

      channel.subscribe((status) => {
        if (cancelled) return
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          // Si Realtime falla en el entorno, el polling manual / refrescar() sigue operativ
          refrescar()
        }
      })
    } catch {
      // Respaldo silencioso si el cliente Realtime no soporta el canal en este entorno
    }

    return () => {
      cancelled = true
      if (channel) {
        try {
          channel.unsubscribe()
          supabase.removeChannel(channel)
        } catch {
          // Ignora errores al limpiar el canal
        }
      }
    }
  }, [sedeActiva, hookInstanceId, refrescar])

  return {
    pedidos,
    count: pedidos.length,
    loading,
    refrescar,
  }
}