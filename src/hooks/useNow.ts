import { useSyncExternalStore } from 'react'

/**
 * Relógio compartilhado da página inteira.
 *
 * Todo cronômetro de lote lê daqui: existe **um único** `setInterval` de 1
 * segundo para a aplicação toda, ligado quando o primeiro componente assina e
 * desligado quando o último sai. Um temporizador por card travaria a lista.
 */
let now = Date.now()
let timer: number | null = null
const listeners = new Set<() => void>()

function subscribe(onChange: () => void) {
  listeners.add(onChange)
  if (timer === null) {
    timer = window.setInterval(() => {
      now = Date.now()
      listeners.forEach((fn) => fn())
    }, 1000)
  }
  return () => {
    listeners.delete(onChange)
    if (listeners.size === 0 && timer !== null) {
      window.clearInterval(timer)
      timer = null
    }
  }
}

const getSnapshot = () => now

/** Milissegundos de "agora", atualizado de segundo em segundo. */
export function useNow(): number {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
}
