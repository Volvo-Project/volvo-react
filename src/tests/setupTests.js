import '@testing-library/jest-dom/vitest'
import { afterEach, vi } from 'vitest'
import { cleanup } from '@testing-library/react'

vi.mock('../services/productosApi', async () => {
  const { productosApi } = await import('./apiFalsa')
  return {
    obtenerProductos: vi.fn(async () => productosApi),
    obtenerProductoPorId: vi.fn(async (id) => {
      const producto = productosApi.find((p) => p.id === Number(id))
      if (!producto) throw new Error('PRODUCTO NO ENCONTRADO')
      return producto
    }),
  }
})

// Backend de usuarios falso: las pruebas no llaman a auth-service.
// Guarda los usuarios en localStorage("usuarios") y responde como la API real
// (401 si las credenciales no calzan, 409 si el correo ya existe, tokens con "exp").
vi.mock('../services/authApi', async () => {
  const { crearTokenFalso } = await import('./sesionFalsa')
  const leer = () => JSON.parse(localStorage.getItem('usuarios') ?? '[]')
  const errorHttp = (status, ERROR) =>
    Object.assign(new Error(ERROR), { request: {}, response: { status, data: { ERROR } } })

  return {
    registroApi: vi.fn(async ({ nombre, correo, contrasena }) => {
      const usuarios = leer()
      if (usuarios.some((u) => u.correo === correo)) throw errorHttp(409, 'EL CORREO YA ESTÁ REGISTRADO')
      const nuevo = { id: usuarios.length + 1, nombre, correo, contrasena, rol: 'CLIENTE' }
      localStorage.setItem('usuarios', JSON.stringify([...usuarios, nuevo]))
      return { id: nuevo.id, nombre, correo, rol: 'CLIENTE', activo: true }
    }),
    loginApi: vi.fn(async (correo, contrasena) => {
      const encontrado = leer().find((u) => u.correo === correo && u.contrasena === contrasena)
      if (!encontrado) throw errorHttp(401, 'EL CORREO O LA CONTRASEÑA NO SON CORRECTOS')
      const rol = String(encontrado.rol ?? 'CLIENTE').toUpperCase()
      const usuario = { id: encontrado.id ?? 1, nombre: encontrado.nombre, correo: encontrado.correo, rol }
      return {
        token: crearTokenFalso({ sub: usuario.correo, rol, nombre: usuario.nombre, tipo: 'access' }),
        refreshToken: crearTokenFalso({ sub: usuario.correo, tipo: 'refresh' }, 3600),
        tipo: 'Bearer',
        expiraEn: 1800000,
        usuario,
      }
    }),
    perfilApi: vi.fn(async () => JSON.parse(localStorage.getItem('usuarioSesion')).usuario),
  }
})

vi.mock('../services/adminApi', () => ({
  listarUsuarios: vi.fn(async () => []),
  actualizarUsuario: vi.fn(async (id, datos) => ({ id, ...datos, correo: 'x@duoc.cl', activo: true })),
  eliminarUsuario: vi.fn(async () => {}),
  listarCategorias: vi.fn(async () => []),
  crearProducto: vi.fn(async (producto) => ({ id: 999, ...producto })),
  eliminarProducto: vi.fn(async () => {}),
}))

afterEach(() => {
  cleanup()
  localStorage.clear()
})
