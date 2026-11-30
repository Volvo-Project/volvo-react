import { describe, it, expect } from 'vitest'
import { mensajeError } from '../utils/mensajeError'

describe('mensajeError', () => {
  it('usa el campo ERROR que manda el backend', () => {
    expect(mensajeError({ response: { data: { ERROR: 'NO TIENES PERMISOS' } } })).toBe('NO TIENES PERMISOS')
  })

  it('con errores de validación usa el primer mensaje', () => {
    expect(mensajeError({ response: { data: { nombre: 'EL NOMBRE ES OBLIGATORIO' } } })).toBe('EL NOMBRE ES OBLIGATORIO')
  })

  it('si no hubo respuesta avisa que no hay conexión', () => {
    expect(mensajeError({ request: {} })).toBe('No se pudo conectar con el servidor')
  })

  it('en otro caso usa el mensaje por defecto', () => {
    expect(mensajeError(new Error('x'), 'Falló')).toBe('Falló')
    expect(mensajeError({ response: { data: 'texto' } })).toBe('Ocurrió un error, intenta nuevamente')
  })
})
