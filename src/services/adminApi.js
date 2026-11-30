import { apiProductos, apiUsuarios } from "./http";

// Acciones que solo puede hacer un ADMIN. El backend lo vuelve a revisar con @PreAuthorize:
// esconder los botones en el front no basta, el que manda es el backend.
export async function listarUsuarios() {
  const { data } = await apiUsuarios.get("/usuarios");
  return data;
}

export async function actualizarUsuario(id, { nombre, rol }) {
  const { data } = await apiUsuarios.put(`/usuarios/${id}`, { nombre, rol });
  return data;
}

export async function eliminarUsuario(id) {
  await apiUsuarios.delete(`/usuarios/${id}`);
}

export async function listarCategorias() {
  const { data } = await apiProductos.get("/categorias");
  return data;
}

export async function crearProducto(producto) {
  const { data } = await apiProductos.post("/productos", producto);
  return data;
}

export async function eliminarProducto(id) {
  await apiProductos.delete(`/productos/${id}`);
}
