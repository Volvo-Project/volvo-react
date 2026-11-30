import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Perfil from '../pages/Perfil'
import { SesionProvider } from '../context/SesionContext'
import { perfilApi } from '../services/authApi'
import { guardarSesionFalsa } from './sesionFalsa'

const renderizar = () =>
  render(
    <MemoryRouter>
      <SesionProvider>
        <Perfil />
      </SesionProvider>
    </MemoryRouter>,
  )

describe('Página Mi cuenta', () => {
  it('muestra los datos y confirma que vienen del servidor (GET /auth/me)', async () => {
    guardarSesionFalsa({ nombre: 'Ana Pérez', correo: 'ana@gmail.com', rol: 'CLIENTE' })
    renderizar()
    expect(screen.getByText('ana@gmail.com')).toBeInTheDocument()
    expect(screen.getByText('Cliente')).toBeInTheDocument()
    expect(await screen.findByRole('status')).toHaveTextContent('Datos verificados con el servidor')
    expect(perfilApi).toHaveBeenCalled()
  })

  it('muestra el rol Vendedor con su nombre legible', () => {
    guardarSesionFalsa({ nombre: 'Vale', rol: 'VENDEDOR' })
    renderizar()
    expect(screen.getByText('Vendedor')).toBeInTheDocument()
  })

  it('si el servidor falla muestra el error pero mantiene los datos de la sesión', async () => {
    guardarSesionFalsa({ nombre: 'Admin', rol: 'ADMIN' })
    perfilApi.mockRejectedValueOnce({ response: { data: { ERROR: 'EL USUARIO YA NO ESTÁ ACTIVO' } } })
    renderizar()
    expect(await screen.findByRole('alert')).toHaveTextContent('EL USUARIO YA NO ESTÁ ACTIVO')
    expect(screen.getByText('Administrador')).toBeInTheDocument()
  })
})
