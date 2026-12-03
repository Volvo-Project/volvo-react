import { useEffect, useState } from "react";
import { useSesion } from "../context/SesionContext";
import { perfilApi } from "../services/authApi";
import { mensajeError } from "../utils/mensajeError";
import MisCompras from "../components/MisCompras";

const NOMBRE_ROL = { ADMIN: "Administrador", VENDEDOR: "Vendedor", CLIENTE: "Cliente" };

// Página privada: pide los datos a GET /api/v1/auth/me usando el token.
// Si se ve esta página después de recargar, es porque la sesión se mantuvo.
function Perfil() {
  const { sesion } = useSesion();
  const [perfil, setPerfil] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let activo = true;
    perfilApi()
      .then((datos) => activo && setPerfil(datos))
      .catch((e) => activo && setError(mensajeError(e, "No se pudieron cargar tus datos")));
    return () => {
      activo = false;
    };
  }, []);

  const datos = perfil ?? sesion;

  return (
    <>
      <div className="page-heading header-text">
        <div className="container">
          <div className="row">
            <div className="col-lg-12">
              <h1>Mi cuenta</h1>
              <span>Datos de tu sesión</span>
            </div>
          </div>
        </div>
      </div>

      <div className="container py-5 d-flex flex-column align-items-center gap-4">
        <div className="p-4 shadow rounded" style={{ maxWidth: "400px", width: "100%" }}>
          <p>
            <strong>Nombre:</strong> {datos.nombre}
          </p>
          <p>
            <strong>Correo:</strong> {datos.correo}
          </p>
          <p>
            <strong>Rol:</strong> {NOMBRE_ROL[datos.rol] ?? datos.rol}
          </p>
          {perfil && (
            <p className="aviso" role="status">
              Datos verificados con el servidor
            </p>
          )}
          {error && (
            <p className="avisoerror" role="alert">
              {error}
            </p>
          )}
        </div>
        {/* Solo quien compra (CLIENTE o ADMIN) tiene historial de compras en carrito-service */}
        {["CLIENTE", "ADMIN"].includes(sesion.rol) && (
          <div style={{ maxWidth: "720px", width: "100%" }}>
            <MisCompras />
          </div>
        )}
      </div>
    </>
  );
}

export default Perfil;
