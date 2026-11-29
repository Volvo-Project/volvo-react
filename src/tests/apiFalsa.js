import productos from '../data/productos'

export const productosApi = productos.map((producto, indice) => ({
  ...producto,
  id: indice + 1,
  codigo: producto.idJuego,
}))
