import { apiUsuarios } from "./http";

// Endpoints de auth-service (/api/v1/auth)
export async function loginApi(correo, contrasena) {
  const { data } = await apiUsuarios.post("/auth/login", { correo, contrasena });
  return data; // { token, refreshToken, tipo, expiraEn, usuario }
}

export async function registroApi({ nombre, correo, contrasena }) {
  const { data } = await apiUsuarios.post("/auth/registro", { nombre, correo, contrasena });
  return data;
}

export async function perfilApi() {
  const { data } = await apiUsuarios.get("/auth/me");
  return data;
}
