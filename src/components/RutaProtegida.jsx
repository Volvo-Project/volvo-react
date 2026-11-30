import { Link, Navigate, useLocation } from "react-router-dom";
import { useSesion } from "../context/SesionContext";

// Envuelve una página para que solo la vean usuarios con sesión y, si se indica, con cierto rol.
//   <RutaProtegida>                  -> cualquier usuario con sesión
//   <RutaProtegida roles={["ADMIN"]}> -> solo administradores
// Es una restricción de interfaz: la seguridad real la vuelve a revisar el backend con el JWT.
function RutaProtegida({ roles, children }) {
  const { sesion } = useSesion();
  const location = useLocation();

  if (!sesion) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ volverA: location.pathname, motivo: "Debes iniciar sesión para ver esta página" }}
      />
    );
  }

  if (roles && !roles.includes(sesion.rol)) {
    return (
      <div className="container py-5 text-center">
        <h1>Acceso denegado</h1>
        <p role="alert" className="avisoerror">
          No tienes permisos para ver esta página.
        </p>
        <Link to="/" className="btn btn-primary">
          Volver al inicio
        </Link>
      </div>
    );
  }

  return children;
}

export default RutaProtegida;
