import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom'
import RutaProtegida from '../components/RutaProtegida'
import { SesionProvider } from '../context/SesionContext'
import { guardarSesionFalsa } from './sesionFalsa'

function LoginFalso() {
  const { state } = useLocation()
  return <p>Login: {state?.motivo} ({state?.volverA})</p>
}

const renderizar = (ruta) =>
  render(
    <MemoryRouter initialEntries={[ruta]}>
      <SesionProvider>
        <Routes>
          <Route path="/login" element={<LoginFalso />} />
          <Route path="/privada" element={<RutaProtegida><p>Contenido privado</p></RutaProtegida>} />
          <Route path="/admin" element={<RutaProtegida roles={['ADMIN']}><p>Contenido admin</p></RutaProtegida>} />
        </Routes>
      </SesionProvider>
    </MemoryRouter>,
  )

describe('RutaProtegida', () => {
  it('sin sesión manda al login con el motivo y la ruta a la que quería ir', () => {
    renderizar('/privada')
    expect(screen.getByText('Login: Debes iniciar sesión para ver esta página (/privada)')).toBeInTheDocument()
    expect(screen.queryByText('Contenido privado')).not.toBeInTheDocument()
  })

  it('con sesión muestra el contenido', () => {
    guardarSesionFalsa()
    renderizar('/privada')
    expect(screen.getByText('Contenido privado')).toBeInTheDocument()
  })

  it('un CLIENTE que entra a /admin ve Acceso denegado', () => {
    guardarSesionFalsa({ rol: 'CLIENTE' })
    renderizar('/admin')
    expect(screen.getByRole('heading', { name: 'Acceso denegado' })).toBeInTheDocument()
    expect(screen.queryByText('Contenido admin')).not.toBeInTheDocument()
  })

  it('un ADMIN entra a /admin', () => {
    guardarSesionFalsa({ rol: 'ADMIN' })
    renderizar('/admin')
    expect(screen.getByText('Contenido admin')).toBeInTheDocument()
  })
})
