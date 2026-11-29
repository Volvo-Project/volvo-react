import { describe, it, expect } from 'vitest'
import { render, screen, waitForElementToBeRemoved } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Producto from '../pages/Producto'
import { obtenerProductos } from '../services/productosApi'

const dosJuegos = [
  { id: 1, codigo: 'A-01', nombre: 'Juego A', categoria: 'Acción', imagen: '/a.jpg', posicionCard: '0%', precio: 12990, esGratis: false },
  { id: 2, codigo: 'B-02', nombre: 'Juego B', categoria: 'Terror', imagen: '/b.jpg', posicionCard: '0%', precio: 0, esGratis: true },
]

describe('Producto con datos simulados (mock)', () => {
  it('renderiza exactamente los 2 productos del mock', async () => {
    obtenerProductos.mockResolvedValueOnce(dosJuegos)
    render(<MemoryRouter><Producto /></MemoryRouter>)
    expect(await screen.findAllByRole('heading', { level: 4 })).toHaveLength(2)
  })

  it('formatea el precio y marca el juego gratis', async () => {
    obtenerProductos.mockResolvedValueOnce(dosJuegos)
    render(<MemoryRouter><Producto /></MemoryRouter>)
    expect(await screen.findByText('$12.990')).toBeInTheDocument()
    expect(screen.getByText('Gratis')).toBeInTheDocument()
  })

  it('si la API falla no muestra tarjetas', async () => {
    obtenerProductos.mockRejectedValueOnce(new Error('NO SE PUDIERON CARGAR LOS PRODUCTOS'))
    render(<MemoryRouter><Producto /></MemoryRouter>)
    await waitForElementToBeRemoved(() => screen.queryByText('Cargando juegos...'))
    expect(screen.queryAllByRole('heading', { level: 4 })).toHaveLength(0)
  })
})
