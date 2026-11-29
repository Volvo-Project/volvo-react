import '@testing-library/jest-dom/vitest'
import { afterEach, vi } from 'vitest'
import { cleanup } from '@testing-library/react'

vi.mock('../services/productosApi', async () => {
  const { productosApi } = await import('./apiFalsa')
  return {
    obtenerProductos: vi.fn(async () => productosApi),
    obtenerProductoPorId: vi.fn(async (id) => {
      const producto = productosApi.find((p) => p.id === Number(id))
      if (!producto) throw new Error('PRODUCTO NO ENCONTRADO')
      return producto
    }),
  }
})

afterEach(() => {
  cleanup()
  localStorage.clear()
})
