import { apiCarrito } from "./http";

// Órdenes (boletas) de carrito-service (/api/v1/ordenes). Se crean al confirmar la compra.
// Cada orden: { id, usuarioId, correoUsuario, nombreUsuario, fecha, totalItems, total,
//               detalles: [{ productoId, nombreProducto, precioUnitario, cantidad, subtotal }] }

// VENDEDOR o ADMIN: todas las órdenes, la más reciente primero
export async function listarOrdenesApi() {
  const { data } = await apiCarrito.get("/ordenes");
  return data;
}

// CLIENTE: sus propias compras (el usuario sale del token)
export async function misComprasApi() {
  const { data } = await apiCarrito.get("/ordenes/mias");
  return data;
}

// Detalle de una orden (un cliente solo puede pedir las suyas)
export async function obtenerOrdenApi(id) {
  const { data } = await apiCarrito.get(`/ordenes/${id}`);
  return data;
}
