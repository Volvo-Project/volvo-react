import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import Ordenes from '../pages/Ordenes'
import Perfil from '../pages/Perfil'
import Carrito from '../pages/Carrito'
import Header from '../components/Header'
import RutaProtegida from '../components/RutaProtegida'
import { CarritoProvider } from '../context/CarritoContext'
import { SesionProvider } from '../context/SesionContext'
import { guardarSesionFalsa } from './sesionFalsa'
import * as ordenesApi from '../services/ordenesApi'

// Órdenes (boletas) de carrito-service: vista del vendedor (RF15) y "Mis compras" del cliente.
const orden = (id, usuarioId, nombre, detalles) => ({
  id,
  usuarioId,
  correoUsuario: `${nombre.toLowerCase()}@gmail.com`,
  nombreUsuario: nombre,
  fecha: '2026-12-03T15:30:00',
  totalItems: detalles.reduce((s, d) => s + d.cantidad, 0),
  total: detalles.reduce((s, d) => s + d.subtotal, 0),
  detalles,
})
const linea = (productoId, nombreProducto, precioUnitario, cantidad) => ({
  productoId, nombreProducto, precioUnitario, cantidad, subtotal: precioUnitario * cantidad,
})
const guardarOrdenes = (lista) => localStorage.setItem('ordenesServidor', JSON.stringify(lista))

const renderizar = (ruta) =>
  render(
    <MemoryRouter initialEntries={[ruta]}>
      <SesionProvider>
        <CarritoProvider>
          <Header />
          <Routes>
            <Route path="/" element={<p>Inicio</p>} />
            <Route path="/login" element={<p>Pantalla de login</p>} />
            <Route path="/carrito" element={<Carrito />} />
            <Route path="/perfil" element={<RutaProtegida><Perfil /></RutaProtegida>} />
            <Route
              path="/ordenes"
              element={<RutaProtegida roles={['VENDEDOR', 'ADMIN']}><Ordenes /></RutaProtegida>}
            />
          </Routes>
        </CarritoProvider>
      </SesionProvider>
    </MemoryRouter>,
  )

describe('Órdenes de compra', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    guardarOrdenes([
      orden(2, 8, 'Bruno', [linea(3, 'Halo', 5000, 1)]),
      orden(1, 1, 'Ana', [linea(1, 'God of War', 10000, 2), linea(3, 'Halo', 5000, 1)]),
    ])
  })

  it('el VENDEDOR ve todas las órdenes con cliente, cantidad, total y el total vendido', async () => {
    guardarSesionFalsa({ nombre: 'Vale', rol: 'VENDEDOR' })
    renderizar('/ordenes')

    const tabla = await screen.findByRole('table', { name: 'Órdenes' })
    const filas = within(tabla).getAllByRole('row')
    expect(filas).toHaveLength(3) // encabezado + 2 órdenes
    expect(within(filas[1]).getByText('#2')).toBeInTheDocument()
    expect(within(filas[2]).getByText('Ana')).toBeInTheDocument()
    expect(within(filas[2]).getByText('$25.000')).toBeInTheDocument()
    expect(screen.getByText('$30.000')).toBeInTheDocument() // total vendido
    expect(ordenesApi.listarOrdenesApi).toHaveBeenCalled()
  })

  it('"Ver detalle" pide la orden por id y muestra sus juegos; "Ocultar" la cierra', async () => {
    const user = userEvent.setup()
    guardarSesionFalsa({ nombre: 'Vale', rol: 'VENDEDOR' })
    renderizar('/ordenes')

    await user.click(await screen.findByRole('button', { name: 'Ver detalle de la orden 1' }))

    expect(ordenesApi.obtenerOrdenApi).toHaveBeenCalledWith(1)
    const detalle = await screen.findByRole('table', { name: 'Detalle de la orden 1' })
    expect(within(detalle).getByText('God of War')).toBeInTheDocument()
    expect(within(detalle).getByText('$20.000')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Ocultar detalle de la orden 1' }))
    expect(screen.queryByRole('table', { name: 'Detalle de la orden 1' })).not.toBeInTheDocument()
  })

  it('el ADMIN también puede ver las órdenes', async () => {
    guardarSesionFalsa({ nombre: 'Admin', rol: 'ADMIN' })
    renderizar('/ordenes')
    expect(await screen.findByRole('table', { name: 'Órdenes' })).toBeInTheDocument()
  })

  it('un CLIENTE no puede entrar a /ordenes y no se llama a la API', () => {
    guardarSesionFalsa({ nombre: 'Ana', rol: 'CLIENTE' })
    renderizar('/ordenes')
    expect(screen.getByRole('heading', { name: 'Acceso denegado' })).toBeInTheDocument()
    expect(ordenesApi.listarOrdenesApi).not.toHaveBeenCalled()
  })

  it('sin órdenes muestra un aviso', async () => {
    guardarOrdenes([])
    guardarSesionFalsa({ nombre: 'Vale', rol: 'VENDEDOR' })
    renderizar('/ordenes')
    expect(await screen.findByText('Todavía no hay órdenes.')).toBeInTheDocument()
  })

  it('si carrito-service responde con error lo muestra', async () => {
    ordenesApi.listarOrdenesApi.mockRejectedValueOnce({ response: { data: { ERROR: 'NO TIENES PERMISOS PARA REALIZAR ESTA ACCIÓN' } } })
    guardarSesionFalsa({ nombre: 'Vale', rol: 'VENDEDOR' })
    renderizar('/ordenes')
    expect(await screen.findByRole('alert')).toHaveTextContent('NO TIENES PERMISOS PARA REALIZAR ESTA ACCIÓN')
  })

  it('el menú muestra "Órdenes" al VENDEDOR pero no al CLIENTE', () => {
    guardarSesionFalsa({ nombre: 'Vale', rol: 'VENDEDOR' })
    const { unmount } = renderizar('/')
    expect(screen.getByRole('link', { name: 'Órdenes' })).toHaveAttribute('href', '/ordenes')
    unmount()
    localStorage.removeItem('usuarioSesion')

    guardarSesionFalsa({ nombre: 'Ana', rol: 'CLIENTE' })
    renderizar('/')
    expect(screen.queryByRole('link', { name: 'Órdenes' })).not.toBeInTheDocument()
  })

  it('"Mis compras" en Mi cuenta muestra solo las órdenes del cliente', async () => {
    guardarSesionFalsa({ id: 1, nombre: 'Ana', rol: 'CLIENTE' })
    renderizar('/perfil')

    const seccion = await screen.findByRole('region', { name: 'Mis compras' })
    expect(await within(seccion).findByText('Orden #1')).toBeInTheDocument()
    expect(within(seccion).queryByText('Orden #2')).not.toBeInTheDocument()
    expect(ordenesApi.misComprasApi).toHaveBeenCalled()
  })

  it('el VENDEDOR no tiene "Mis compras" en Mi cuenta', () => {
    guardarSesionFalsa({ nombre: 'Vale', rol: 'VENDEDOR' })
    renderizar('/perfil')
    expect(screen.queryByRole('region', { name: 'Mis compras' })).not.toBeInTheDocument()
    expect(ordenesApi.misComprasApi).not.toHaveBeenCalled()
  })

  it('al confirmar la compra se muestra el número de la orden creada', async () => {
    const user = userEvent.setup()
    guardarOrdenes([])
    guardarSesionFalsa({ id: 1, nombre: 'Ana', rol: 'CLIENTE' })
    localStorage.setItem('carritoServidor', JSON.stringify([
      { productoId: 1, nombreProducto: 'God of War', precioUnitario: 10000, cantidad: 1 },
    ]))
    renderizar('/carrito')

    await screen.findByText('God of War')
    await user.click(screen.getByRole('button', { name: 'Finalizar compra' }))

    expect(await screen.findByText('#1')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ver mis compras' })).toHaveAttribute('href', '/perfil')
  })
})
