# Volvo React

Tienda de videojuegos hecha en React. Es la migración de [volvo-web](https://github.com/Volvo-Project/volvo-html), que estaba hecha con HTML, CSS y jQuery.

## Tecnologías

- React 19 + Vite
- React Router (navegación entre páginas)
- Bootstrap 5 y react-bootstrap (diseño responsivo)
- Vitest + Testing Library (pruebas unitarias)
- axios (conexión con los microservicios) y JWT para la sesión

## Cómo ejecutarlo

```bash
npm install
npm run dev
```

## Pruebas

```bash
npm run test:run   # corre todas las pruebas una vez
npm test           # deja las pruebas corriendo mientras se edita
npm run coverage   # pruebas + reporte de cobertura (coverage/index.html)
```

131 pruebas en 26 archivos, con 99,39 % de cobertura de líneas. El detalle está en [docs/cobertura-testing.md](docs/cobertura-testing.md).

## Estructura

```
src/
├── components/   partes del inicio (Header, Banner, Trending, Footer...)
├── pages/        una por página (catálogo, detalle, carrito, login...)
├── context/      carrito y sesión compartidos entre páginas
├── hooks/        hook propio para formularios (useFormulario)
├── utils/        validaciones de formularios
├── data/         juegos y blogs
├── styles/       CSS del sitio original
└── tests/        pruebas unitarias
```

## Páginas

| Ruta | Página |
|---|---|
| `/` | Inicio |
| `/producto` | Catálogo con búsqueda, filtros y paginación |
| `/producto/:id` | Detalle del juego |
| `/carrito` | Carrito de compras |
| `/login` y `/registro` | Inicio de sesión y registro |
| `/contacto` | Formulario de contacto |
| `/nosotros` | Sobre nosotros |
| `/blogs` y `/blogs/:id` | Blogs |
| `/perfil` | Mi cuenta (requiere sesión) |
| `/admin` | Panel de administración (solo rol ADMIN) |

## Autenticación (JWT)

- El login y el registro llaman a **auth-service** (`/api/v1/auth`). El login devuelve un
  `token` (30 min) y un `refreshToken` (7 días), que se guardan en `localStorage` con los datos
  públicos del usuario (nunca la contraseña). Así la sesión sobrevive a una recarga de página.
- `src/services/http.js` crea los clientes **axios**. Un interceptor agrega
  `Authorization: Bearer <token>` a cada petición; si el backend responde 401, renueva el token con
  `/auth/refresh` y repite la petición. Si la renovación falla, se cierra la sesión.
- `RutaProtegida` restringe páginas: sin sesión manda al login y, si la ruta exige un rol
  (`roles={["ADMIN"]}`), muestra "Acceso denegado". El link "Admin" del menú solo lo ven los ADMIN.
- La restricción del front es de interfaz; el backend vuelve a validar el token y el rol
  (`@PreAuthorize`) en cada endpoint protegido.

Variables de entorno: ver `.env.example` (`VITE_API_BASE_URL` y `VITE_API_AUTH_URL`).

Usuarios de prueba (creados por auth-service): `admin@duoc.cl` / `Admin1234` y `cliente@duoc.cl` / `Cliente123`.

## Autores

- Nicolás Olivares
- Matías Rodriguez
- Emiliano Cerda
