import { dinero } from "../utils/formato";

// Tabla con las líneas de una orden. La usan la vista del vendedor y "Mis compras".
function DetalleOrden({ orden }) {
  return (
    <div className="table-responsive">
      <table className="table table-sm align-middle mb-0" aria-label={`Detalle de la orden ${orden.id}`}>
        <thead>
          <tr>
            <th scope="col">Juego</th>
            <th scope="col" className="text-end">Precio</th>
            <th scope="col" className="text-end">Cantidad</th>
            <th scope="col" className="text-end">Subtotal</th>
          </tr>
        </thead>
        <tbody>
          {orden.detalles.map((d) => (
            <tr key={d.productoId}>
              <td>{d.nombreProducto}</td>
              <td className="text-end">{dinero(d.precioUnitario)}</td>
              <td className="text-end">{d.cantidad}</td>
              <td className="text-end">{dinero(d.subtotal)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row" colSpan={3} className="text-end">Total</th>
            <td className="text-end"><strong>{dinero(orden.total)}</strong></td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

export default DetalleOrden;
