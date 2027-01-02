// =========================================================
// BLOQUE 1: IMPORTS
// =========================================================

import { useCallback, useEffect, useState } from 'react' // Hooks de React para sincronizar consultas y suscripciones
import { supabase } from '../supabaseClient' // Cliente de conexión con Supabase

// =========================================================
// BLOQUE 2: HOOK DE PEDIDOS PENDIENTES POR SEDE
// =========================================================

// Consulta y escucha en tiempo real los estudios radiológicos pendientes destinados a la sede activa.
export function usePedidosRadiologicosPendientes(sedeActiva) {
  const [pedidos, setPedidos] = useState([]) // Lista de pedidos pendientes para la sede actual
  const [loading, setLoading] = useState(false) // Indica si hay una consulta en curso

  const refrescar = useCallback(async () => {
    if (!sedeActiva) {
      setPedidos([])
      return
    }

    setLoading(true)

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

    setLoading(false)
  }, [sedeActiva])

  useEffect(() => {
    refrescar()
    if (!sedeActiva) return

    const channel = supabase
      .channel(`pedidos-sede-${sedeActiva}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'estudios_radiologicos',
          filter: `sede_destino=eq.${sedeActiva}`,
        },
        () => {
          refrescar()
        },
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [sedeActiva, refrescar])

  return {
    pedidos,
    count: pedidos.length,
    loading,
    refrescar,
  }
}