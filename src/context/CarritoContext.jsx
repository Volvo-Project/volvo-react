import { createContext, useContext, useEffect, useRef, useState } from "react";
import { useSesionOpcional } from "./SesionContext";
import { obtenerProductos } from "../services/productosApi";
import {
  actualizarCantidadApi,
  agregarItemApi,
  confirmarCompraApi,
  eliminarItemApi,
  obtenerCarritoApi,
  vaciarCarritoApi,
} from "../services/carritoApi";
import { mensajeError } from "../utils/mensajeError";

// Contexto = "mochila compartida": cualquier componente puede leer y modificar
// el carrito sin pasar props por todos los niveles.
//
// Carrito "híbrido":
//  - Visitante (sin sesión): el carrito vive en localStorage, como antes.
//  - CLIENTE o ADMIN con sesión: el carrito vive en carrito-service (MySQL), que valida
//    existencia y stock contra producto-service. Lo que el visitante tenía en localStorage
//    se traspasa a su carrito del servidor al iniciar sesión.
const CarritoContext = createContext(null);
const CLAVE = "carrito";
const ROLES_CON_CARRITO = ["CLIENTE", "ADMIN"];

function leerCarrito() {
  try {
    const datos = JSON.parse(localStorage.getItem(CLAVE) || "[]");
    return Array.isArray(datos) ? datos : [];
  } catch {
    return [];
  }
}

// La API responde { productoId, nombreProducto, precioUnitario, ... };
// la página usa { id, nombre, precio, imagen, cantidad }. Aquí se traduce.
function desdeApi(carrito, imagenes) {
  return (carrito?.items ?? []).map((item) => ({
    id: item.productoId,
    nombre: item.nombreProducto,
    precio: item.precioUnitario,
    cantidad: item.cantidad,
    imagen: imagenes[item.productoId],
  }));
}

export function CarritoProvider({ children }) {
  const sesion = useSesionOpcional()?.sesion ?? null;
  const usaApi = !!sesion && ROLES_CON_CARRITO.includes(sesion.rol);

  // Estado del visitante: useState(leerCarrito) lee localStorage solo la primera vez.
  const [itemsLocal, setItemsLocal] = useState(leerCarrito);
  // Estado cuando hay sesión: la respuesta de carrito-service
  const [carritoApi, setCarritoApi] = useState(null);
  const [imagenes, setImagenes] = useState({});
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState(null);
  const traspasoHecho = useRef(null);

  // Efecto: cada vez que cambia el carrito del visitante, se guarda en localStorage.
  useEffect(() => {
    localStorage.setItem(CLAVE, JSON.stringify(itemsLocal));
  }, [itemsLocal]);

  // Efecto: al iniciar sesión se traspasa el carrito local al servidor y se carga el carrito.
  const usuarioId = usaApi ? sesion.id : null;
  useEffect(() => {
    if (!usuarioId) {
      setCarritoApi(null);
      traspasoHecho.current = null;
      return;
    }
    let cancelado = false;

    async function traspasarCarritoLocal() {
      const fallidos = [];
      const pendientes = leerCarrito();
      if (pendientes.length === 0) return fallidos;
      // Se borra el carrito local ANTES de enviarlo, para no traspasarlo dos veces
      localStorage.setItem(CLAVE, "[]");
      setItemsLocal([]);
      for (const item of pendientes) {
        try {
          await agregarItemApi(item.id, item.cantidad);
        } catch (e) {
          fallidos.push(`${item.nombre}: ${mensajeError(e, "no se pudo agregar")}`);
        }
      }
      return fallidos;
    }

    async function cargar() {
      setCargando(true);
      setError(null);

      // El traspaso se hace UNA vez por inicio de sesión. Si el efecto se ejecuta de nuevo
      // (StrictMode lo hace dos veces en desarrollo), espera el mismo traspaso en curso.
      if (traspasoHecho.current?.usuarioId !== usuarioId) {
        traspasoHecho.current = { usuarioId, promesa: traspasarCarritoLocal() };
      }
      const fallidos = await traspasoHecho.current.promesa;

      try {
        const datos = await obtenerCarritoApi();
        if (cancelado) return;
        setCarritoApi(datos);
        if (fallidos.length > 0) {
          setError(`Algunos productos no se pasaron a tu carrito. ${fallidos.join(" / ")}`);
        }
      } catch (e) {
        if (!cancelado) setError(mensajeError(e, "No se pudo cargar tu carrito"));
      } finally {
        if (!cancelado) setCargando(false);
      }
    }

    cargar();
    return () => {
      cancelado = true;
    };
  }, [usuarioId]);

  // Las imágenes no las guarda carrito-service: se toman del catálogo de producto-service.
  useEffect(() => {
    if (!usuarioId) return;
    obtenerProductos()
      .then((lista) => setImagenes(Object.fromEntries(lista.map((p) => [p.id, p.imagen]))))
      .catch(() => {}); // sin imágenes se muestra el ícono de respaldo
  }, [usuarioId]);

  // Ejecuta una llamada a la API, actualiza el carrito con la respuesta y devuelve { ok, error }.
  async function llamarApi(peticion, porDefecto) {
    setError(null);
    try {
      const datos = await peticion();
      setCarritoApi(datos);
      return { ok: true, datos };
    } catch (e) {
      const texto = mensajeError(e, porDefecto);
      setError(texto);
      return { ok: false, error: texto };
    }
  }

  const items = usaApi ? desdeApi(carritoApi, imagenes) : itemsLocal;

  // Sin sesión las funciones responden al tiro { ok: true }; con sesión devuelven una promesa.
  function agregar(producto, cantidad) {
    if (usaApi) {
      if (producto.imagen) setImagenes((actual) => ({ ...actual, [producto.id]: producto.imagen }));
      return llamarApi(() => agregarItemApi(producto.id, cantidad), "No se pudo agregar al carrito");
    }
    setItemsLocal((actual) => {
      const existe = actual.find((item) => item.id === producto.id);
      if (existe) {
        // Si ya estaba, se suma la cantidad en vez de duplicar la fila.
        return actual.map((item) =>
          item.id === producto.id ? { ...item, cantidad: item.cantidad + cantidad } : item,
        );
      }
      const { id, nombre, precio, imagen } = producto;
      return [...actual, { id, nombre, precio, imagen, cantidad }];
    });
    return { ok: true };
  }

  function cambiarCantidad(id, diferencia) {
    if (usaApi) {
      const item = items.find((i) => i.id === id);
      if (!item) return { ok: false };
      const nueva = Math.max(1, item.cantidad + diferencia);
      if (nueva === item.cantidad) return { ok: true };
      return llamarApi(() => actualizarCantidadApi(id, nueva), "No se pudo cambiar la cantidad");
    }
    setItemsLocal((actual) =>
      actual.map((item) =>
        item.id === id ? { ...item, cantidad: Math.max(1, item.cantidad + diferencia) } : item,
      ),
    );
    return { ok: true };
  }

  function eliminar(id) {
    if (usaApi) return llamarApi(() => eliminarItemApi(id), "No se pudo eliminar el producto");
    setItemsLocal((actual) => actual.filter((item) => item.id !== id));
    return { ok: true };
  }

  function vaciar() {
    if (usaApi) return llamarApi(() => vaciarCarritoApi(), "No se pudo vaciar el carrito");
    setItemsLocal([]);
    return { ok: true };
  }

  // Solo con sesión: carrito-service descuenta el stock y deja el carrito vacío.
  async function confirmar() {
    if (!usaApi) return { ok: false, error: "Tu cuenta no puede realizar compras" };
    setError(null);
    try {
      const compra = await confirmarCompraApi();
      setCarritoApi({ ...compra, items: [], totalItems: 0, total: 0 });
      return { ok: true, compra };
    } catch (e) {
      const texto = mensajeError(e, "No se pudo confirmar la compra");
      // El stock pudo cambiar: se recarga el carrito para mostrar lo que hay de verdad
      obtenerCarritoApi().then(setCarritoApi).catch(() => {});
      return { ok: false, error: texto };
    }
  }

  // Valores derivados: se calculan a partir de items, no necesitan su propio estado.
  const totalItems = items.reduce((suma, item) => suma + item.cantidad, 0);
  const total = items.reduce((suma, item) => suma + item.precio * item.cantidad, 0);

  return (
    <CarritoContext.Provider
      value={{
        items,
        totalItems,
        total,
        agregar,
        cambiarCantidad,
        eliminar,
        vaciar,
        confirmar,
        usaApi,
        cargando,
        error,
      }}
    >
      {children}
    </CarritoContext.Provider>
  );
}

export function useCarrito() {
  const contexto = useContext(CarritoContext);
  if (!contexto) {
    throw new Error("useCarrito debe usarse dentro de <CarritoProvider>");
  }
  return contexto;
}
