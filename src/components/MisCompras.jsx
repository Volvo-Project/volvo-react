import { useEffect, useState } from "react";
import DetalleOrden from "./DetalleOrden";
import { misComprasApi } from "../services/ordenesApi";
import { mensajeError } from "../utils/mensajeError";
import { fechaHora } from "../utils/formato";

// "Mis compras" en la página Mi cuenta: las órdenes del usuario del token (GET /ordenes/mias).
function MisCompras() {
  const [compras, setCompras] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let activo = true;
    misComprasApi()
      .then((datos) => activo && setCompras(datos))
      .catch((e) => activo && setError(mensajeError(e, "No se pudieron cargar tus compras")));
    return () => {
      activo = false;
    };
  }, []);

  return (
    <section className="p-4 shadow rounded" aria-label="Mis compras">
      <h2 className="h5">Mis compras</h2>
      {error && <p className="avisoerror">{error}</p>}
      {compras === null && !error && <p>Cargando tus compras...</p>}
      {compras?.length === 0 && <p>Aún no has comprado nada.</p>}
      {compras?.map((orden) => (
        <article key={orden.id} className="mb-4">
          <p className="mb-2">
            <strong>Orden #{orden.id}</strong> · {fechaHora(orden.fecha)}
          </p>
          <DetalleOrden orden={orden} />
        </article>
      ))}
    </section>
  );
}

export default MisCompras;
