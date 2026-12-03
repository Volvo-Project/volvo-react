import { useEffect, useState } from "react";
import DetalleOrden from "../components/DetalleOrden";
import { listarOrdenesApi, obtenerOrdenApi } from "../services/ordenesApi";
import { mensajeError } from "../utils/mensajeError";
import { dinero, fechaHora } from "../utils/formato";

// Vista del vendedor (RF15): todas las órdenes que generaron los clientes al confirmar su compra.
// Solo la ven VENDEDOR y ADMIN (RutaProtegida en App.jsx); el backend lo vuelve a revisar con @PreAuthorize.
function Ordenes() {
  const [ordenes, setOrdenes] = useState(null);
  const [error, setError] = useState("");
  const [abierta, setAbierta] = useState(null); // orden cuyo detalle se está mirando
  const [cargandoDetalle, setCargandoDetalle] = useState(false);

  useEffect(() => {
    let activo = true;
    listarOrdenesApi()
      .then((datos) => activo && setOrdenes(datos))
      .catch((e) => activo && setError(mensajeError(e, "No se pudieron cargar las órdenes")));
    return () => {
      activo = false;
    };
  }, []);

  // El detalle se pide a GET /ordenes/{id}, así se ve la orden tal como está guardada
  async function verDetalle(id) {
    if (abierta?.id === id) {
      setAbierta(null);
      return;
    }
    setCargandoDetalle(true);
    setError("");
    try {
      setAbierta(await obtenerOrdenApi(id));
    } catch (e) {
      setError(mensajeError(e, "No se pudo cargar el detalle de la orden"));
    } finally {
      setCargandoDetalle(false);
    }
  }

  const totalVendido = (ordenes ?? []).reduce((suma, o) => suma + o.total, 0);

  return (
    <>
      <div className="page-heading header-text">
        <div className="container">
          <div className="row">
            <div className="col-lg-12">
              <h1>Órdenes</h1>
              <span>Compras confirmadas por los clientes</span>
            </div>
          </div>
        </div>
      </div>

      <section className="container py-5" aria-label="Listado de órdenes">
        {error && (
          <p className="avisoerror" role="alert">
            {error}
          </p>
        )}

        {ordenes === null && !error && <p>Cargando órdenes...</p>}

        {ordenes?.length === 0 && <p>Todavía no hay órdenes.</p>}

        {ordenes?.length > 0 && (
          <>
            <p>
              <strong>{ordenes.length}</strong> órdenes · Total vendido: <strong>{dinero(totalVendido)}</strong>
            </p>
            <div className="table-responsive">
              <table className="table table-striped align-middle" aria-label="Órdenes">
                <thead>
                  <tr>
                    <th scope="col">N°</th>
                    <th scope="col">Fecha</th>
                    <th scope="col">Cliente</th>
                    <th scope="col" className="text-end">Juegos</th>
                    <th scope="col" className="text-end">Total</th>
                    <th scope="col"></th>
                  </tr>
                </thead>
                <tbody>
                  {ordenes.map((o) => (
                    <tr key={o.id}>
                      <td>#{o.id}</td>
                      <td>{fechaHora(o.fecha)}</td>
                      <td>
                        {o.nombreUsuario ?? "—"}
                        <br />
                        <small className="text-muted">{o.correoUsuario}</small>
                      </td>
                      <td className="text-end">{o.totalItems}</td>
                      <td className="text-end">{dinero(o.total)}</td>
                      <td className="text-end">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-primary"
                          onClick={() => verDetalle(o.id)}
                          disabled={cargandoDetalle}
                          aria-label={`${abierta?.id === o.id ? "Ocultar" : "Ver"} detalle de la orden ${o.id}`}
                        >
                          {abierta?.id === o.id ? "Ocultar" : "Ver detalle"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {abierta && (
          <article className="p-4 mt-4 shadow rounded" aria-label={`Orden ${abierta.id}`}>
            <h2 className="h5">Orden #{abierta.id}</h2>
            <p className="mb-3">
              {fechaHora(abierta.fecha)} · {abierta.nombreUsuario} ({abierta.correoUsuario})
            </p>
            <DetalleOrden orden={abierta} />
          </article>
        )}
      </section>
    </>
  );
}

export default Ordenes;
