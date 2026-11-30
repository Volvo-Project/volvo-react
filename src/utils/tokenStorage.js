// Manejo del JWT en el navegador.
// La sesión se guarda en localStorage para que sobreviva a una recarga de página (F5).
// Al leerla se revisa que los tokens existan y que el refresh token no haya expirado:
// si expiró, la sesión se descarta y el usuario tiene que volver a iniciar sesión.
export const CLAVE_SESION = "usuarioSesion";
export const EVENTO_SESION_EXPIRADA = "volvo:sesion-expirada";

// Lee el payload del JWT (la parte del medio). NO verifica la firma: eso lo hace el backend.
// Se usa solo para saber cuándo expira el token.
export function decodificarToken(token) {
  try {
    const base64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const binario = atob(base64);
    const bytes = Uint8Array.from(binario, (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return null;
  }
}

export function tokenExpirado(token) {
  const payload = decodificarToken(token);
  if (!payload || typeof payload.exp !== "number") return true;
  return payload.exp * 1000 <= Date.now();
}

export function leerSesion() {
  let sesion;
  try {
    sesion = JSON.parse(localStorage.getItem(CLAVE_SESION));
  } catch {
    sesion = null;
  }
  if (!sesion?.token || !sesion?.refreshToken || !sesion?.usuario) return null;
  if (tokenExpirado(sesion.refreshToken)) {
    localStorage.removeItem(CLAVE_SESION);
    return null;
  }
  return sesion;
}

export function guardarSesion(sesion) {
  localStorage.setItem(CLAVE_SESION, JSON.stringify(sesion));
}

// Después de renovar: se cambian los tokens y se mantienen los datos del usuario
export function actualizarTokens(token, refreshToken, usuario) {
  const actual = leerSesion();
  if (!actual) return;
  guardarSesion({ ...actual, token, refreshToken, usuario: usuario ?? actual.usuario });
}

export function borrarSesion() {
  localStorage.removeItem(CLAVE_SESION);
}
