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

// Backend de carrito falso: las pruebas no llaman a carrito-service.
// Guarda los items en localStorage("carritoServidor") y responde como la API real:
// 404 si el producto no existe en el catálogo, 409 si no alcanza el stock, 400 si está vacío al confirmar.
// El stock de cada producto se puede fijar en localStorage("stockServidor") ({ "1": 2 }); por defecto 100.
vi.mock('../services/carritoApi', async () => {
  const { productosApi } = await import('./apiFalsa')
  const leer = () => JSON.parse(localStorage.getItem('carritoServidor') ?? '[]')
  const guardar = (items) => localStorage.setItem('carritoServidor', JSON.stringify(items))
  const stockDe = (id) => JSON.parse(localStorage.getItem('stockServidor') ?? '{}')[id] ?? 100
  const errorHttp = (status, ERROR) =>
    Object.assign(new Error(ERROR), { request: {}, response: { status, data: { ERROR } } })
  const respuesta = () => {
    const items = leer().map((i) => ({ ...i, subtotal: i.precioUnitario * i.cantidad }))
    return {
      id: 1,
      usuarioId: 1,
      items,
      totalItems: items.reduce((s, i) => s + i.cantidad, 0),
      total: items.reduce((s, i) => s + i.subtotal, 0),
      fechaActualizacion: new Date().toISOString(),
    }
  }
  const validarStock = (producto, cantidad) => {
    const disponible = stockDe(producto.id)
    if (cantidad > disponible) {
      throw errorHttp(409, `STOCK INSUFICIENTE PARA: ${producto.nombre.toUpperCase()}, DISPONIBLE: ${disponible}, SOLICITADO: ${cantidad}`)
    }
  }
  const buscarProducto = (id) => {
    const producto = productosApi.find((p) => p.id === Number(id))
    if (!producto) throw errorHttp(404, `PRODUCTO CON EL ID ${id} NO ENCONTRADO`)
    return producto
  }

  return {
    obtenerCarritoApi: vi.fn(async () => respuesta()),
    agregarItemApi: vi.fn(async (productoId, cantidad) => {
      const producto = buscarProducto(productoId)
      const items = leer()
      const existente = items.find((i) => i.productoId === producto.id)
      validarStock(producto, (existente?.cantidad ?? 0) + cantidad)
      if (existente) existente.cantidad += cantidad
      else items.push({ productoId: producto.id, nombreProducto: producto.nombre, precioUnitario: producto.precio, cantidad })
      guardar(items)
      return respuesta()
    }),
    actualizarCantidadApi: vi.fn(async (productoId, cantidad) => {
      const items = leer()
      const item = items.find((i) => i.productoId === Number(productoId))
      if (!item) throw errorHttp(404, `PRODUCTO EN EL CARRITO CON EL ID ${productoId} NO ENCONTRADO`)
      validarStock(buscarProducto(productoId), cantidad)
      item.cantidad = cantidad
      guardar(items)
      return respuesta()
    }),
    eliminarItemApi: vi.fn(async (productoId) => {
      guardar(leer().filter((i) => i.productoId !== Number(productoId)))
      return respuesta()
    }),
    vaciarCarritoApi: vi.fn(async () => {
      guardar([])
      return respuesta()
    }),
    confirmarCompraApi: vi.fn(async () => {
      const compra = respuesta()
      if (compra.items.length === 0) throw errorHttp(400, 'EL CARRITO ESTÁ VACÍO, NO HAY NADA QUE CONFIRMAR')
      for (const i of leer()) validarStock(buscarProducto(i.productoId), i.cantidad)
      // Igual que carrito-service: crea la orden (boleta) y vacía el carrito
      const ordenes = JSON.parse(localStorage.getItem('ordenesServidor') ?? '[]')
      const orden = {
        id: ordenes.length + 1,
        usuarioId: 1,
        correoUsuario: 'ana@gmail.com',
        nombreUsuario: 'Ana Pérez',
        fecha: new Date().toISOString(),
        totalItems: compra.totalItems,
        total: compra.total,
        detalles: compra.items,
      }
      localStorage.setItem('ordenesServidor', JSON.stringify([orden, ...ordenes]))
      guardar([])
      return orden
    }),
  }
})

// Órdenes falsas: las que creó confirmarCompraApi, guardadas en localStorage("ordenesServidor")
vi.mock('../services/ordenesApi', () => {
  const leer = () => JSON.parse(localStorage.getItem('ordenesServidor') ?? '[]')
  const usuarioSesion = () => JSON.parse(localStorage.getItem('usuarioSesion') ?? 'null')?.usuario
  return {
    listarOrdenesApi: vi.fn(async () => leer()),
    misComprasApi: vi.fn(async () => leer().filter((o) => o.usuarioId === (usuarioSesion()?.id ?? 1))),
    obtenerOrdenApi: vi.fn(async (id) => {
      const orden = leer().find((o) => o.id === Number(id))
      if (!orden) {
        const ERROR = `ORDEN CON EL ID ${id} NO ENCONTRADO`
        throw Object.assign(new Error(ERROR), { request: {}, response: { status: 404, data: { ERROR } } })
      }
      return orden
    }),
  }
})

afterEach(() => {
  cleanup()
  localStorage.clear()
})
