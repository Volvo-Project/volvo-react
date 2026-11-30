import { describe, it, expect, vi } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { SesionProvider, useSesion } from '../context/SesionContext'
import { loginApi, registroApi } from '../services/authApi'
import { EVENTO_SESION_EXPIRADA } from '../utils/tokenStorage'
import { guardarSesionFalsa } from './sesionFalsa'

const montar = () => renderHook(() => useSesion(), { wrapper: SesionProvider })
const datos = { nombre: 'Ana', correo: 'ana@gmail.com', contrasena: '1234' }

describe('SesionContext (con JWT)', () => {
  it('empieza sin sesión', () => {
    const { result } = montar()
    expect(result.current.sesion).toBeNull()
    expect(result.current.esAdmin).toBe(false)
  })

  it('registrar llama a la API con el correo en minúsculas', async () => {
    const { result } = montar()
    let respuesta
    await act(async () => { respuesta = await result.current.registrar({ ...datos, correo: 'ANA@Gmail.com' }) })
    expect(respuesta.ok).toBe(true)
    expect(registroApi).toHaveBeenCalledWith({ nombre: 'Ana', correo: 'ana@gmail.com', contrasena: '1234' })
  })

  it('registrar un correo repetido (409) devuelve un mensaje claro', async () => {
    const { result } = montar()
    await act(async () => { await result.current.registrar(datos) })
    let respuesta
    await act(async () => { respuesta = await result.current.registrar(datos) })
    expect(respuesta).toEqual({ ok: false, error: 'Este correo ya está registrado' })
  })

  it('iniciarSesion guarda el token y los datos, pero NO la contraseña', async () => {
    const { result } = montar()
    await act(async () => { await result.current.registrar(datos) })
    await act(async () => { await result.current.iniciarSesion('ana@gmail.com', '1234') })
    expect(result.current.sesion).toMatchObject({ nombre: 'Ana', correo: 'ana@gmail.com', rol: 'CLIENTE' })
    const guardada = JSON.parse(localStorage.getItem('usuarioSesion'))
    expect(guardada.token.split('.')).toHaveLength(3)
    expect(guardada.refreshToken).toBeTruthy()
    expect(localStorage.getItem('usuarioSesion')).not.toContain('1234')
  })

  it('iniciarSesion con contraseña incorrecta (401) falla y no crea sesión', async () => {
    const { result } = montar()
    await act(async () => { await result.current.registrar(datos) })
    let respuesta
    await act(async () => { respuesta = await result.current.iniciarSesion('ana@gmail.com', 'mala') })
    expect(respuesta).toEqual({ ok: false, error: 'El correo o la contraseña no son correctos' })
    expect(result.current.sesion).toBeNull()
  })

  it('si el servidor no responde, avisa que no se pudo conectar', async () => {
    loginApi.mockRejectedValueOnce(Object.assign(new Error('Network Error'), { request: {} }))
    const { result } = montar()
    let respuesta
    await act(async () => { respuesta = await result.current.iniciarSesion('ana@gmail.com', '1234') })
    expect(respuesta).toEqual({ ok: false, error: 'No se pudo conectar con el servidor' })
  })

  it('cerrarSesion borra la sesión', () => {
    guardarSesionFalsa()
    const { result } = montar()
    act(() => { result.current.cerrarSesion() })
    expect(result.current.sesion).toBeNull()
    expect(localStorage.getItem('usuarioSesion')).toBeNull()
  })

  it('recupera la sesión guardada al recargar la página', () => {
    guardarSesionFalsa({ nombre: 'Luis', rol: 'ADMIN' })
    const { result } = montar()
    expect(result.current.sesion.nombre).toBe('Luis')
    expect(result.current.esAdmin).toBe(true)
    expect(result.current.tieneRol('ADMIN', 'CLIENTE')).toBe(true)
  })

  it('descarta la sesión si el refresh token ya expiró', () => {
    guardarSesionFalsa({ nombre: 'Luis' }, -60)
    expect(montar().result.current.sesion).toBeNull()
    expect(localStorage.getItem('usuarioSesion')).toBeNull()
  })

  it('descarta una sesión antigua sin token (formato de la versión sin backend)', () => {
    localStorage.setItem('usuarioSesion', JSON.stringify({ nombre: 'Luis', correo: 'l@duoc.cl', rol: 'Cliente' }))
    expect(montar().result.current.sesion).toBeNull()
  })

  it('cuando axios avisa que la sesión expiró, se cierra la sesión', () => {
    guardarSesionFalsa()
    const { result } = montar()
    act(() => { window.dispatchEvent(new Event(EVENTO_SESION_EXPIRADA)) })
    expect(result.current.sesion).toBeNull()
  })

  it('useSesion fuera del proveedor lanza un error claro', () => {
    const silenciar = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() => renderHook(() => useSesion())).toThrow('SesionProvider')
    silenciar.mockRestore()
  })
})
