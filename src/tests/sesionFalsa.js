// Ayudantes para las pruebas: arman JWT "de mentira" (firma falsa) con una fecha de expiración.
// El front nunca verifica la firma (eso lo hace el backend), solo lee "exp" del payload.
const base64url = (objeto) => Buffer.from(JSON.stringify(objeto)).toString('base64url')

export function crearTokenFalso(payload, segundos = 1800) {
  const exp = Math.floor(Date.now() / 1000) + segundos
  return `${base64url({ alg: 'HS256', typ: 'JWT' })}.${base64url({ ...payload, exp })}.firma-falsa`
}

export function sesionFalsa(
  { id = 1, nombre = 'Ana Pérez', correo = 'ana@gmail.com', rol = 'CLIENTE' } = {},
  segundosRefresh = 3600,
) {
  return {
    token: crearTokenFalso({ sub: correo, rol, nombre, tipo: 'access' }),
    refreshToken: crearTokenFalso({ sub: correo, tipo: 'refresh' }, segundosRefresh),
    usuario: { id, nombre, correo, rol },
  }
}

export function guardarSesionFalsa(datos, segundosRefresh) {
  localStorage.setItem('usuarioSesion', JSON.stringify(sesionFalsa(datos, segundosRefresh)))
}
