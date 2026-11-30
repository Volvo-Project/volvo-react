import { beforeEach, describe, it, expect, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import Admin from '../pages/Admin'
import { SesionProvider } from '../context/SesionContext'
import {
  actualizarUsuario,
  crearProducto,
  eliminarProducto,
  eliminarUsuario,
  listarCategorias,
  listarUsuarios,
} from '../services/adminApi'
import { guardarSesionFalsa } from './sesionFalsa'

const admin = { id: 1, nombre: 'Admin', correo: 'admin@duoc.cl', rol: 'ADMIN', activo: true }
const ana = { id: 2, nombre: 'Ana', correo: 'ana@gmail.com', rol: 'CLIENTE', activo: true }

function renderizar() {
  guardarSesionFalsa(admin)
  listarUsuarios.mockResolvedValueOnce([admin, ana])
  listarCategorias.mockResolvedValueOnce([{ id: 1, nombre: 'Acción' }])
  return render(
    <MemoryRouter>
      <SesionProvider>
        <Admin />
      </SesionProvider>
    </MemoryRouter>,
  )
}

const tablaUsuarios = () => within(screen.getByRole('table', { name: 'Usuarios' }))

describe('Panel de administración', () => {
  beforeEach(() => vi.clearAllMocks())

  it('lista usuarios y productos traídos de los microservicios', async () => {
    renderizar()
    expect(await tablaUsuarios().findByText('ana@gmail.com')).toBeInTheDocument()
    expect(within(screen.getByRole('table', { name: 'Productos' })).getAllByRole('row').length).toBeGreaterThan(1)
  })

  it('el admin no puede quitarse su propio rol ni eliminarse', async () => {
    renderizar()
    await tablaUsuarios().findByText('ana@gmail.com')
    expect(screen.getByLabelText('Rol de admin@duoc.cl')).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Eliminar usuario admin@duoc.cl' })).toBeDisabled()
  })

  it('cambia el rol de un usuario', async () => {
    const user = userEvent.setup()
    actualizarUsuario.mockResolvedValueOnce({ ...ana, rol: 'ADMIN' })
    renderizar()
    await tablaUsuarios().findByText('ana@gmail.com')
    await user.selectOptions(screen.getByLabelText('Rol de ana@gmail.com'), 'ADMIN')
    expect(actualizarUsuario).toHaveBeenCalledWith(2, { nombre: 'Ana', rol: 'ADMIN' })
    expect(await screen.findByRole('status')).toHaveTextContent('Rol de Ana actualizado a ADMIN')
  })

  it('muestra el error del backend si no tiene permisos (403)', async () => {
    const user = userEvent.setup()
    eliminarUsuario.mockRejectedValueOnce({ response: { status: 403, data: { ERROR: 'NO TIENES PERMISOS PARA REALIZAR ESTA ACCIÓN' } } })
    renderizar()
    await tablaUsuarios().findByText('ana@gmail.com')
    await user.click(screen.getByRole('button', { name: 'Eliminar usuario ana@gmail.com' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('NO TIENES PERMISOS')
    expect(tablaUsuarios().getByText('ana@gmail.com')).toBeInTheDocument()
  })

  it('elimina un usuario', async () => {
    const user = userEvent.setup()
    renderizar()
    await tablaUsuarios().findByText('ana@gmail.com')
    await user.click(screen.getByRole('button', { name: 'Eliminar usuario ana@gmail.com' }))
    expect(eliminarUsuario).toHaveBeenCalledWith(2)
    expect(await screen.findByRole('status')).toHaveTextContent('Usuario ana@gmail.com eliminado')
    expect(tablaUsuarios().queryByText('ana@gmail.com')).not.toBeInTheDocument()
  })

  it('no deja crear un producto con campos vacíos', async () => {
    const user = userEvent.setup()
    renderizar()
    await tablaUsuarios().findByText('ana@gmail.com')
    await user.click(screen.getByRole('button', { name: 'Crear producto' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Completa todos los campos del producto')
    expect(crearProducto).not.toHaveBeenCalled()
  })

  it('crea un producto con números y la categoría elegida', async () => {
    const user = userEvent.setup()
    renderizar()
    await tablaUsuarios().findByText('ana@gmail.com')
    await user.type(screen.getByLabelText('Código'), 'TEST-01')
    await user.type(screen.getByLabelText('Nombre'), 'Juego Test')
    await user.type(screen.getByLabelText('Precio'), '5990')
    await user.type(screen.getByLabelText('Stock'), '10')
    await user.type(screen.getByLabelText('Género'), 'Acción')
    await user.type(screen.getByLabelText('Imagen (card)'), '/a.jpg')
    await user.type(screen.getByLabelText('Imagen (detalle)'), '/b.jpg')
    await user.selectOptions(screen.getByLabelText('Categoría'), '1')
    await user.click(screen.getByRole('button', { name: 'Crear producto' }))
    expect(crearProducto).toHaveBeenCalledWith(expect.objectContaining({ codigo: 'TEST-01', precio: 5990, stock: 10, categoriaId: 1 }))
    expect(await screen.findByRole('status')).toHaveTextContent('Producto Juego Test creado')
  })

  it('elimina un producto', async () => {
    const user = userEvent.setup()
    renderizar()
    const productos = within(screen.getByRole('table', { name: 'Productos' }))
    const boton = (await productos.findAllByRole('button'))[0]
    await user.click(boton)
    expect(eliminarProducto).toHaveBeenCalled()
    expect(await screen.findByRole('status')).toHaveTextContent(/Producto .* eliminado/)
  })

  it('si falla la carga muestra un error', async () => {
    guardarSesionFalsa(admin)
    listarUsuarios.mockRejectedValueOnce({ request: {} })
    render(
      <MemoryRouter>
        <SesionProvider>
          <Admin />
        </SesionProvider>
      </MemoryRouter>,
    )
    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo conectar con el servidor')
  })
})
