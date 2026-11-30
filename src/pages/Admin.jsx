import { useEffect, useState } from "react";
import { useSesion } from "../context/SesionContext";
import {
  actualizarUsuario,
  crearProducto,
  eliminarProducto,
  eliminarUsuario,
  listarCategorias,
  listarUsuarios,
} from "../services/adminApi";
import { obtenerProductos } from "../services/productosApi";
import { mensajeError } from "../utils/mensajeError";

const PRODUCTO_VACIO = {
  codigo: "",
  nombre: "",
  precio: "",
  stock: "",
  genero: "",
  categoriaId: "",
  imagen: "",
  imagenDetalle: "",
};

const CAMPOS_PRODUCTO = [
  ["codigo", "Código", "text"],
  ["nombre", "Nombre", "text"],
  ["precio", "Precio", "number"],
  ["stock", "Stock", "number"],
  ["genero", "Género", "text"],
  ["imagen", "Imagen (card)", "text"],
  ["imagenDetalle", "Imagen (detalle)", "text"],
];

// Panel del ADMIN: solo se llega aquí a través de <RutaProtegida roles={["ADMIN"]}>.
// Cada acción manda el JWT y el backend la vuelve a validar (@PreAuthorize("hasRole('ADMIN')")).
function Admin() {
  const { sesion } = useSesion();
  const [usuarios, setUsuarios] = useState([]);
  const [productos, setProductos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [nuevo, setNuevo] = useState(PRODUCTO_VACIO);
  const [cargando, setCargando] = useState(true);
  const [mensaje, setMensaje] = useState(null);

  useEffect(() => {
    let activo = true;
    Promise.all([listarUsuarios(), obtenerProductos(), listarCategorias()])
      .then(([u, p, c]) => {
        if (!activo) return;
        setUsuarios(u);
        setProductos(p);
        setCategorias(c);
      })
      .catch((e) => activo && avisar("avisoerror", mensajeError(e, "No se pudieron cargar los datos")))
      .finally(() => activo && setCargando(false));
    return () => {
      activo = false;
    };
  }, []);

  function avisar(tipo, texto) {
    setMensaje({ tipo, texto });
  }

  async function cambiarRol(usuario, rol) {
    try {
      const actualizado = await actualizarUsuario(usuario.id, { nombre: usuario.nombre, rol });
      setUsuarios((lista) => lista.map((u) => (u.id === usuario.id ? actualizado : u)));
      avisar("aviso", `Rol de ${usuario.nombre} actualizado a ${rol}`);
    } catch (e) {
      avisar("avisoerror", mensajeError(e, "No se pudo cambiar el rol"));
    }
  }

  async function borrarUsuario(usuario) {
    try {
      await eliminarUsuario(usuario.id);
      setUsuarios((lista) => lista.filter((u) => u.id !== usuario.id));
      avisar("aviso", `Usuario ${usuario.correo} eliminado`);
    } catch (e) {
      avisar("avisoerror", mensajeError(e, "No se pudo eliminar el usuario"));
    }
  }

  async function borrarProducto(producto) {
    try {
      await eliminarProducto(producto.id);
      setProductos((lista) => lista.filter((p) => p.id !== producto.id));
      avisar("aviso", `Producto ${producto.nombre} eliminado`);
    } catch (e) {
      avisar("avisoerror", mensajeError(e, "No se pudo eliminar el producto"));
    }
  }

  async function agregarProducto(e) {
    e.preventDefault();
    const faltan = Object.entries(nuevo).filter(([, valor]) => String(valor).trim() === "");
    if (faltan.length > 0) {
      avisar("avisoerror", "Completa todos los campos del producto");
      return;
    }
    try {
      const creado = await crearProducto({
        ...nuevo,
        precio: Number(nuevo.precio),
        stock: Number(nuevo.stock),
        categoriaId: Number(nuevo.categoriaId),
      });
      setProductos((lista) => [...lista, creado]);
      setNuevo(PRODUCTO_VACIO);
      avisar("aviso", `Producto ${creado.nombre} creado`);
    } catch (error) {
      avisar("avisoerror", mensajeError(error, "No se pudo crear el producto"));
    }
  }

  const cambiarCampo = (e) => setNuevo({ ...nuevo, [e.target.name]: e.target.value });

  return (
    <>
      <div className="page-heading header-text">
        <div className="container">
          <div className="row">
            <div className="col-lg-12">
              <h1>Panel de administración</h1>
              <span>Solo usuarios con rol ADMIN</span>
            </div>
          </div>
        </div>
      </div>

      <div className="container py-5">
        {mensaje && (
          <p className={`${mensaje.tipo} text-center`} role={mensaje.tipo === "aviso" ? "status" : "alert"}>
            {mensaje.texto}
          </p>
        )}
        {cargando && <p className="text-center">Cargando...</p>}

        <h2 className="h4 mt-3">Usuarios</h2>
        <div className="table-responsive">
          <table className="table table-striped align-middle" aria-label="Usuarios">
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Correo</th>
                <th>Rol</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {usuarios.map((u) => {
                const soyYo = u.correo === sesion.correo;
                return (
                  <tr key={u.id}>
                    <td>{u.nombre}</td>
                    <td>{u.correo}</td>
                    <td>
                      <select
                        className="form-select form-select-sm"
                        aria-label={`Rol de ${u.correo}`}
                        value={u.rol}
                        disabled={soyYo}
                        onChange={(e) => cambiarRol(u, e.target.value)}
                      >
                        <option value="CLIENTE">CLIENTE</option>
                        <option value="VENDEDOR">VENDEDOR</option>
                        <option value="ADMIN">ADMIN</option>
                      </select>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-danger"
                        disabled={soyYo}
                        onClick={() => borrarUsuario(u)}
                        aria-label={`Eliminar usuario ${u.correo}`}
                      >
                        Eliminar
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <h2 className="h4 mt-5">Productos</h2>
        <form noValidate onSubmit={agregarProducto} className="row g-2 mb-4" aria-label="Nuevo producto">
          {CAMPOS_PRODUCTO.map(([nombre, etiqueta, tipo]) => (
            <div className="col-md-3" key={nombre}>
              <label htmlFor={`p-${nombre}`} className="form-label">
                {etiqueta}
              </label>
              <input
                id={`p-${nombre}`}
                name={nombre}
                type={tipo}
                min={tipo === "number" ? 0 : undefined}
                className="form-control form-control-sm"
                value={nuevo[nombre]}
                onChange={cambiarCampo}
              />
            </div>
          ))}
          <div className="col-md-3">
            <label htmlFor="p-categoriaId" className="form-label">
              Categoría
            </label>
            <select
              id="p-categoriaId"
              name="categoriaId"
              className="form-select form-select-sm"
              value={nuevo.categoriaId}
              onChange={cambiarCampo}
            >
              <option value="">Seleccione</option>
              {categorias.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombre}
                </option>
              ))}
            </select>
          </div>
          <div className="col-12">
            <button type="submit" className="btn btn-primary btn-sm">
              Crear producto
            </button>
          </div>
        </form>

        <div className="table-responsive">
          <table className="table table-striped align-middle" aria-label="Productos">
            <thead>
              <tr>
                <th>Código</th>
                <th>Nombre</th>
                <th>Precio</th>
                <th>Stock</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {productos.map((p) => (
                <tr key={p.id}>
                  <td>{p.codigo}</td>
                  <td>{p.nombre}</td>
                  <td>${Number(p.precio).toLocaleString("es-CL")}</td>
                  <td>{p.stock}</td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-danger"
                      onClick={() => borrarProducto(p)}
                      aria-label={`Eliminar producto ${p.nombre}`}
                    >
                      Eliminar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

export default Admin;
