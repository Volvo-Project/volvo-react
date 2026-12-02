import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import Carrito from '../pages/Carrito'
import DetalleProducto from '../pages/DetalleProducto'
import { CarritoProvider } from '../context/CarritoContext'
import { SesionProvider } from '../context/SesionContext'
import { guardarSesionFalsa } from './sesionFalsa'
import { productosApi } from './apiFalsa'
import * as carritoApi from '../services/carritoApi'

// Carrito con sesión: vive en carrito-service. Aquí carrito-service es el backend falso
// de setupTests (localStorage "carritoServidor" y "stockServidor").
const juego = productosApi.find((p) => p.precio > 0)
const otro = productosApi.find((p) => p.precio > 0 && p.id !== juego.id)

const enServidor = (items) => localStorage.setItem('carritoServidor', JSON.stringify(items))
const stock = (porId) => localStorage.setItem('stockServidor', JSON.stringify(porId))
const itemDe = (producto, cantidad) => ({
  productoId: producto.id,
  nombreProducto: producto.nombre,
  precioUnitario: producto.precio,
  cantidad,
})
const dinero = (valor) => `$${valor.toLocaleString('es-CL')}`
const resumen = () => within(screen.getByRole('complementary', { name: 'Resumen del pedido' }))

const renderizar = (ruta = '/carrito') =>
  render(
    <MemoryRouter initialEntries={[ruta]}>
      <SesionProvider>
        <CarritoProvider>
          <Routes>
            <Route path="/carrito" element={<Carrito />} />
            <Route path="/producto/:id" element={<DetalleProducto />} />
          </Routes>
        </CarritoProvider>
      </SesionProvider>
    </MemoryRouter>,
  )

describe('Carrito conectado a carrito-service (con sesión)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('un CLIENTE ve el carrito que viene de carrito-service, con la imagen del catálogo', async () => {
    guardarSesionFalsa({ rol: 'CLIENTE' })
    enServidor([itemDe(juego, 2)])
    renderizar()

    expect(await screen.findByText(juego.nombre)).toBeInTheDocument()
    expect(resumen().getByText(dinero(juego.precio * 2))).toBeInTheDocument()
    expect(carritoApi.obtenerCarritoApi).toHaveBeenCalled()
    // La miniatura es decorativa (alt=""), por eso se busca con querySelector
    const tarjeta = screen.getByText(juego.nombre).closest('.cart-item')
    await waitFor(() => expect(tarjeta.querySelector('img')).toHaveAttribute('src', juego.imagen))
  })

  it('al iniciar sesión, lo que no se pudo traspasar se informa (producto inexistente)', async () => {
    guardarSesionFalsa({ rol: 'CLIENTE' })
    localStorage.setItem('carrito', JSON.stringify([
      { id: juego.id, nombre: juego.nombre, precio: juego.precio, cantidad: 1 },
      { id: 999, nombre: 'Juego Borrado', precio: 1000, cantidad: 1 },
    ]))
    renderizar()

    expect(await screen.findByText(juego.nombre)).toBeInTheDocument()
    expect(await screen.findByText(/Algunos productos no se pasaron a tu carrito/)).toBeInTheDocument()
    expect(screen.getByText(/Juego Borrado: PRODUCTO CON EL ID 999 NO ENCONTRADO/)).toBeInTheDocument()
    expect(JSON.parse(localStorage.getItem('carrito'))).toEqual([])
  })

  it('el botón + envía la cantidad nueva a carrito-service', async () => {
    const user = userEvent.setup()
    guardarSesionFalsa({ rol: 'CLIENTE' })
    enServidor([itemDe(juego, 2)])
    renderizar()

    await user.click(await screen.findByRole('button', { name: `Sumar uno a ${juego.nombre}` }))

    expect(carritoApi.actualizarCantidadApi).toHaveBeenCalledWith(juego.id, 3)
    expect(await resumen().findByText(dinero(juego.precio * 3))).toBeInTheDocument()
  })

  it('si no alcanza el stock muestra el mensaje de carrito-service y no cambia la cantidad (409)', async () => {
    const user = userEvent.setup()
    guardarSesionFalsa({ rol: 'CLIENTE' })
    enServidor([itemDe(juego, 2)])
    stock({ [juego.id]: 2 })
    renderizar()

    await user.click(await screen.findByRole('button', { name: `Sumar uno a ${juego.nombre}` }))

    expect(await screen.findByText(/STOCK INSUFICIENTE PARA/)).toBeInTheDocument()
    expect(resumen().getByText(dinero(juego.precio * 2))).toBeInTheDocument()
  })

  it('Eliminar y Vaciar carrito llaman a carrito-service', async () => {
    const user = userEvent.setup()
    guardarSesionFalsa({ rol: 'CLIENTE' })
    enServidor([itemDe(juego, 1), itemDe(otro, 1)])
    renderizar()

    const fila = (await screen.findByText(juego.nombre)).closest('.cart-item')
    await user.click(within(fila).getByRole('button', { name: 'Eliminar' }))
    expect(carritoApi.eliminarItemApi).toHaveBeenCalledWith(juego.id)
    expect(await resumen().findByText(dinero(otro.precio))).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Vaciar carrito' }))
    expect(carritoApi.vaciarCarritoApi).toHaveBeenCalled()
    expect(await screen.findByText(/tu carrito está vacío/i)).toBeInTheDocument()
  })

  it('si al confirmar ya no hay stock, muestra el error y no agradece', async () => {
    const user = userEvent.setup()
    guardarSesionFalsa({ rol: 'CLIENTE' })
    enServidor([itemDe(juego, 5)])
    stock({ [juego.id]: 1 })
    renderizar()

    await screen.findByText(juego.nombre)
    await user.click(screen.getByRole('button', { name: 'Finalizar compra' }))

    expect(carritoApi.confirmarCompraApi).toHaveBeenCalled()
    expect(await screen.findByText(/STOCK INSUFICIENTE PARA/)).toBeInTheDocument()
    expect(screen.queryByText('Gracias por tu compra')).not.toBeInTheDocument()
    expect(JSON.parse(localStorage.getItem('carritoServidor'))).toHaveLength(1)
  })

  it('si carrito-service no responde, avisa que no se pudo conectar', async () => {
    guardarSesionFalsa({ rol: 'CLIENTE' })
    carritoApi.obtenerCarritoApi.mockRejectedValueOnce(Object.assign(new Error('Network Error'), { request: {} }))
    renderizar()

    expect(await screen.findByText('No se pudo conectar con el servidor')).toBeInTheDocument()
  })

  it('un VENDEDOR usa el carrito local, no llama a carrito-service y no puede comprar', async () => {
    const user = userEvent.setup()
    guardarSesionFalsa({ rol: 'VENDEDOR' })
    localStorage.setItem('carrito', JSON.stringify([{ id: 'a', nombre: 'Juego A', precio: 1000, cantidad: 1 }]))
    renderizar()

    await user.click(screen.getByRole('button', { name: 'Finalizar compra' }))

    expect(screen.getByText('Tu cuenta no puede realizar compras')).toBeInTheDocument()
    expect(carritoApi.obtenerCarritoApi).not.toHaveBeenCalled()
    expect(carritoApi.confirmarCompraApi).not.toHaveBeenCalled()
  })

  it('en el detalle del producto, agregar con sesión llama a carrito-service', async () => {
    const user = userEvent.setup()
    guardarSesionFalsa({ rol: 'CLIENTE' })
    renderizar(`/producto/${juego.id}`)

    await user.click(await screen.findByRole('button', { name: /agregar al carrito/i }))

    expect(await screen.findByText('Producto agregado al carrito')).toBeInTheDocument()
    expect(carritoApi.agregarItemApi).toHaveBeenCalledWith(juego.id, 1)
    expect(JSON.parse(localStorage.getItem('carritoServidor'))).toHaveLength(1)
  })

  it('en el detalle del producto, si no hay stock se muestra el error (409)', async () => {
    const user = userEvent.setup()
    guardarSesionFalsa({ rol: 'CLIENTE' })
    stock({ [juego.id]: 0 })
    renderizar(`/producto/${juego.id}`)

    await user.click(await screen.findByRole('button', { name: /agregar al carrito/i }))

    expect(await screen.findByText(/STOCK INSUFICIENTE PARA/)).toBeInTheDocument()
    expect(screen.queryByText('Producto agregado al carrito')).not.toBeInTheDocument()
  })
})
