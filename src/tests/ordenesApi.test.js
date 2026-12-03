import { describe, it, expect, vi, beforeEach } from 'vitest'
import { dinero, fechaHora } from '../utils/formato'

// setupTests reemplaza ordenesApi por uno falso; aquí se prueba el archivo REAL
// simulando solo el cliente axios de carrito-service.
vi.unmock('../services/ordenesApi')
vi.mock('../services/http', () => ({
  apiCarrito: { get: vi.fn(async () => ({ data: [] })) },
}))

const { apiCarrito } = await import('../services/http')
const api = await import('../services/ordenesApi')

describe('ordenesApi (endpoints de órdenes en carrito-service)', () => {
  beforeEach(() => vi.clearAllMocks())

  it('listar todas: GET /ordenes', async () => {
    await api.listarOrdenesApi()
    expect(apiCarrito.get).toHaveBeenCalledWith('/ordenes')
  })

  it('mis compras: GET /ordenes/mias (el usuario va en el token)', async () => {
    await api.misComprasApi()
    expect(apiCarrito.get).toHaveBeenCalledWith('/ordenes/mias')
  })

  it('detalle: GET /ordenes/{id}', async () => {
    apiCarrito.get.mockResolvedValueOnce({ data: { id: 4 } })
    await expect(api.obtenerOrdenApi(4)).resolves.toEqual({ id: 4 })
    expect(apiCarrito.get).toHaveBeenCalledWith('/ordenes/4')
  })
})

describe('formato', () => {
  it('dinero usa separador de miles chileno', () => {
    expect(dinero(25000)).toBe('$25.000')
    expect(dinero(undefined)).toBe('$0')
  })

  it('fechaHora muestra día/mes/año y hora', () => {
    expect(fechaHora('2026-12-03T15:30:00')).toMatch(/03-12-(20)?26.*15:30/)
  })
})
