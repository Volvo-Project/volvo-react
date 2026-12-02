import { apiCarrito } from "./http";

// Endpoints de carrito-service (/api/v1/carritos).
// El usuario NO va en la URL: carrito-service lo saca del JWT que agrega el interceptor de http.js.
// Todas las respuestas son el carrito completo:
// { id, usuarioId, items: [{ productoId, nombreProducto, precioUnitario, cantidad, subtotal }], totalItems, total, fechaActualizacion }

export async function obtenerCarritoApi() {
  const { data } = await apiCarrito.get("/carritos");
  return data;
}

export async function agregarItemApi(productoId, cantidad) {
  const { data } = await apiCarrito.post("/carritos/items", { productoId, cantidad });
  return data;
}

export async function actualizarCantidadApi(productoId, cantidad) {
  const { data } = await apiCarrito.put(`/carritos/items/${productoId}`, { cantidad });
  return data;
}

export async function eliminarItemApi(productoId) {
  const { data } = await apiCarrito.delete(`/carritos/items/${productoId}`);
  return data;
}

export async function vaciarCarritoApi() {
  const { data } = await apiCarrito.delete("/carritos");
  return data;
}

// Confirma la compra: carrito-service descuenta el stock en producto-service y vacía el carrito.
// Devuelve el detalle de lo que se compró.
export async function confirmarCompraApi() {
  const { data } = await apiCarrito.post("/carritos/confirmar");
  return data;
}
