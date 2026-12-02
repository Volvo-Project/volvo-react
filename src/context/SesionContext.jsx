import { createContext, useContext, useEffect, useState } from "react";
import { loginApi, registroApi } from "../services/authApi";
import { mensajeError } from "../utils/mensajeError";
import {
  EVENTO_SESION_EXPIRADA,
  borrarSesion,
  guardarSesion,
  leerSesion,
} from "../utils/tokenStorage";

// Sesión compartida por Header, Login, Carrito y las rutas protegidas.
// Ahora los usuarios viven en auth-service: el front solo guarda el JWT que devuelve el login.
const SesionContext = createContext(null);

export function SesionProvider({ children }) {
  // Al recargar la página se recupera la sesión de localStorage (si el refresh token sigue vigente)
  const [datos, setDatos] = useState(() => leerSesion());
  const sesion = datos?.usuario ?? null; // { id, nombre, correo, rol }

  // Si el interceptor de axios no pudo renovar el token, se cierra la sesión en pantalla
  useEffect(() => {
    const alExpirar = () => setDatos(null);
    window.addEventListener(EVENTO_SESION_EXPIRADA, alExpirar);
    return () => window.removeEventListener(EVENTO_SESION_EXPIRADA, alExpirar);
  }, []);

  async function registrar({ nombre, correo, contrasena }) {
    try {
      await registroApi({ nombre: nombre.trim(), correo: correo.trim().toLowerCase(), contrasena });
      return { ok: true };
    } catch (error) {
      if (error.response?.status === 409) return { ok: false, error: "Este correo ya está registrado" };
      return { ok: false, error: mensajeError(error, "No se pudo crear la cuenta") };
    }
  }

  async function iniciarSesion(correo, contrasena) {
    try {
      const respuesta = await loginApi(correo.trim().toLowerCase(), contrasena);
      // La contraseña NO se guarda: solo los tokens y los datos públicos del usuario
      const nueva = {
        token: respuesta.token,
        refreshToken: respuesta.refreshToken,
        usuario: respuesta.usuario,
      };
      guardarSesion(nueva);
      setDatos(nueva);
      return { ok: true };
    } catch (error) {
      if (error.response?.status === 401) {
        return { ok: false, error: "El correo o la contraseña no son correctos" };
      }
      return { ok: false, error: mensajeError(error, "No se pudo iniciar sesión") };
    }
  }

  function cerrarSesion() {
    borrarSesion();
    setDatos(null);
  }

  const tieneRol = (...roles) => !!sesion && roles.includes(sesion.rol);
  const esAdmin = tieneRol("ADMIN");

  return (
    <SesionContext.Provider
      value={{ sesion, esAdmin, tieneRol, registrar, iniciarSesion, cerrarSesion }}
    >
      {children}
    </SesionContext.Provider>
  );
}

// Igual que useSesion, pero devuelve null si no hay <SesionProvider> (lo usa CarritoProvider,
// que también funciona solo, sin sesión, por ejemplo en algunas pruebas).
export function useSesionOpcional() {
  return useContext(SesionContext);
}

export function useSesion() {
  const contexto = useContext(SesionContext);
  if (!contexto) {
    throw new Error("useSesion debe usarse dentro de <SesionProvider>");
  }
  return contexto;
}
