import axios from "axios";
import {
  EVENTO_SESION_EXPIRADA,
  actualizarTokens,
  borrarSesion,
  leerSesion,
} from "../utils/tokenStorage";

// Igual que en el ejemplo de asistencia del profesor: axios conecta el front con el backend.
// Cada microservicio tiene su propia URL (ver .env.example).
export const URL_AUTH = import.meta.env.VITE_API_AUTH_URL;
export const URL_PRODUCTOS = import.meta.env.VITE_API_BASE_URL;
export const URL_CARRITO = import.meta.env.VITE_API_CARRITO_URL;

// Si varias peticiones reciben 401 al mismo tiempo, se renueva el token una sola vez
let renovacionEnCurso = null;

async function renovarToken() {
  const sesion = leerSesion();
  if (!sesion) throw new Error("SIN SESIÓN");
  // axios "limpio" (sin interceptores) para no entrar en un ciclo de 401
  const { data } = await axios.post(`${URL_AUTH}/auth/refresh`, {
    refreshToken: sesion.refreshToken,
  });
  actualizarTokens(data.token, data.refreshToken, data.usuario);
  return data.token;
}

export function crearCliente(baseURL) {
  const cliente = axios.create({ baseURL, headers: { "Content-Type": "application/json" } });

  // 1. Antes de cada petición se agrega "Authorization: Bearer <token>"
  cliente.interceptors.request.use((config) => {
    const sesion = leerSesion();
    if (sesion?.token) config.headers.Authorization = `Bearer ${sesion.token}`;
    return config;
  });

  // 2. Si el backend responde 401 (token expirado), se renueva con el refresh token
  //    y se repite la petición original. Si la renovación falla, se cierra la sesión.
  cliente.interceptors.response.use(
    (respuesta) => respuesta,
    async (error) => {
      const original = error.config;
      if (error.response?.status === 401 && original && !original._reintento && leerSesion()) {
        original._reintento = true;
        try {
          renovacionEnCurso ??= renovarToken().finally(() => {
            renovacionEnCurso = null;
          });
          const nuevoToken = await renovacionEnCurso;
          original.headers.Authorization = `Bearer ${nuevoToken}`;
          return cliente(original);
        } catch {
          borrarSesion();
          window.dispatchEvent(new Event(EVENTO_SESION_EXPIRADA));
        }
      }
      return Promise.reject(error);
    },
  );

  return cliente;
}

export const apiUsuarios = crearCliente(URL_AUTH);
export const apiProductos = crearCliente(URL_PRODUCTOS);
export const apiCarrito = crearCliente(URL_CARRITO);
