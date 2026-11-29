const API = import.meta.env.VITE_API_BASE_URL;

export async function obtenerProductos() {
    const respuesta = await fetch(`${API}/productos`);

    if (!respuesta.ok) {
        throw new Error("NO SE PUDIERON CARGAR LOS PRODUCTOS");
    }

    return respuesta.json();
}

export async function obtenerProductoPorId(id) {
    const respuesta = await fetch(`${API}/productos/${id}`);
    if(!respuesta.ok){
        throw new Error("PRODUCTO NO ENCONTRADO");
    }

    return respuesta.json();

}