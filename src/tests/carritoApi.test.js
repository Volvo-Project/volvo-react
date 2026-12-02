import { describe, it, expect, vi, beforeEach } from 'vitest'

// setupTests reemplaza carritoApi por un backend falso; aquí se prueba el archivo REAL,
// simulando solo el cliente axios (apiCarrito) para revisar método, URL y body de cada endpoint.
vi.unmock('../services/carritoApi')
vi.mock('../services/http', () => ({
  apiCarrito: {
    get: vi.fn(async () => ({ data: { items: [] } })),
    post: vi.fn(async () => ({ data: { items: [] } })),
    put: vi.fn(async () => ({ data: { items: [] } })),
    delete: vi.fn(async () => ({ data: { items: [] } })),
  },
}))

const { apiCarrito } = await import('../services/http')
const api = await import('../services/carritoApi')

describe('carritoApi (endpoints de carrito-service)', () => {
  beforeEach(() => vi.clearAllMocks())

  it('obtener: GET /carritos (el usuario va en el token, no en la URL)', async () => {
    await expect(api.obtenerCarritoApi()).resolves.toEqual({ items: [] })
    expect(apiCarrito.get).toHaveBeenCalledWith('/carritos')
  })

  it('agregar: POST /carritos/items con productoId y cantidad', async () => {
    await api.agregarItemApi(5, 2)
    expect(apiCarrito.post).toHaveBeenCalledWith('/carritos/items', { productoId: 5, cantidad: 2 })
  })

  it('actualizar: PUT /carritos/items/{id} con la cantidad', async () => {
    await api.actualizarCantidadApi(5, 3)
    expect(apiCarrito.put).toHaveBeenCalledWith('/carritos/items/5', { cantidad: 3 })
  })

  it('eliminar: DELETE /carritos/items/{id}', async () => {
    await api.eliminarItemApi(5)
    expect(apiCarrito.delete).toHaveBeenCalledWith('/carritos/items/5')
  })

  it('vaciar: DELETE /carritos', async () => {
    await api.vaciarCarritoApi()
    expect(apiCarrito.delete).toHaveBeenCalledWith('/carritos')
  })

  it('confirmar: POST /carritos/confirmar', async () => {
    await api.confirmarCompraApi()
    expect(apiCarrito.post).toHaveBeenCalledWith('/carritos/confirmar')
  })

  it('si la API responde con error, la promesa se rechaza para que el contexto lo muestre', async () => {
    apiCarrito.post.mockRejectedValueOnce(Object.assign(new Error('409'), { response: { status: 409 } }))
    await expect(api.agregarItemApi(5, 99)).rejects.toMatchObject({ response: { status: 409 } })
  })
})
