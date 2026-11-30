import { describe, it, expect } from 'vitest'
import {
  actualizarTokens,
  borrarSesion,
  decodificarToken,
  guardarSesion,
  leerSesion,
  tokenExpirado,
} from '../utils/tokenStorage'
import { crearTokenFalso, sesionFalsa } from './sesionFalsa'

describe('tokenStorage (manejo del JWT en el navegador)', () => {
  it('decodifica el payload del token, incluso con tildes', () => {
    const payload = decodificarToken(crearTokenFalso({ sub: 'ana@gmail.com', nombre: 'Ana Pérez', rol: 'ADMIN' }))
    expect(payload).toMatchObject({ sub: 'ana@gmail.com', nombre: 'Ana Pérez', rol: 'ADMIN' })
    expect(typeof payload.exp).toBe('number')
  })

  it('devuelve null si el texto no es un JWT', () => {
    expect(decodificarToken('esto-no-es-un-token')).toBeNull()
    expect(decodificarToken(undefined)).toBeNull()
  })

  it('tokenExpirado distingue tokens vigentes, vencidos y sin exp', () => {
    expect(tokenExpirado(crearTokenFalso({ sub: 'a' }, 60))).toBe(false)
    expect(tokenExpirado(crearTokenFalso({ sub: 'a' }, -60))).toBe(true)
    expect(tokenExpirado('basura')).toBe(true)
  })

  it('guardar y leer la sesión', () => {
    const sesion = sesionFalsa()
    guardarSesion(sesion)
    expect(leerSesion()).toEqual(sesion)
  })

  it('leerSesion devuelve null con JSON inválido o sin tokens', () => {
    localStorage.setItem('usuarioSesion', '{malo')
    expect(leerSesion()).toBeNull()
    localStorage.setItem('usuarioSesion', JSON.stringify({ usuario: { nombre: 'Ana' } }))
    expect(leerSesion()).toBeNull()
  })

  it('leerSesion borra la sesión si el refresh token expiró', () => {
    guardarSesion(sesionFalsa({}, -10))
    expect(leerSesion()).toBeNull()
    expect(localStorage.getItem('usuarioSesion')).toBeNull()
  })

  it('actualizarTokens cambia los tokens y mantiene el usuario', () => {
    guardarSesion(sesionFalsa({ nombre: 'Ana' }))
    const nuevoRefresh = crearTokenFalso({ sub: 'ana@gmail.com', tipo: 'refresh' }, 7200)
    actualizarTokens('nuevo-access', nuevoRefresh)
    expect(leerSesion()).toMatchObject({ token: 'nuevo-access', refreshToken: nuevoRefresh, usuario: { nombre: 'Ana' } })
  })

  it('actualizarTokens no hace nada si no hay sesión', () => {
    actualizarTokens('a', 'b')
    expect(localStorage.getItem('usuarioSesion')).toBeNull()
  })

  it('borrarSesion elimina la sesión', () => {
    guardarSesion(sesionFalsa())
    borrarSesion()
    expect(leerSesion()).toBeNull()
  })
})
