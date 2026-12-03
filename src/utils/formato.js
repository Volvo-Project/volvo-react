// Formatos chilenos que se repiten en varias páginas
export const dinero = (valor) => `$${Number(valor ?? 0).toLocaleString("es-CL")}`;

export const fechaHora = (iso) =>
  new Date(iso).toLocaleString("es-CL", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
