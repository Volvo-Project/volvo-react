import { useEffect, useState} from "react";
import { Link } from "react-router-dom";
import { obtenerProductos } from "../services/productosApi";

const codigosMasJugados = ["WFRM-01", "PUBG-06", "RL-11", "DBD-13", "BRWL-14", "HK-16"];

function TarjetaJuego({ id, nombre, categoria, imagen }) {
  return (
    <div className="col-lg-2 col-md-6 col-sm-6">
      <div className="item">
        <div className="thumb">
          <Link to={`/producto/${id}`}>
            <img src={imagen} alt={`Portada de ${nombre}`} />
          </Link>
        </div>
        <div className="down-content">
          <span className="category">{categoria}</span>
          <h4>{nombre}</h4>
          <Link to={`/producto/${id}`}>Explorar</Link>
        </div>
      </div>
    </div>
  );
}

function MostPlayed() {

  const[masJugados, setMasJugados] = useState([]);

   useEffect(() => {
      obtenerProductos().then((productos) => setMasJugados(productos.filter((p) =>
      codigosMasJugados.includes(p.codigo))),
    ).catch(() => setMasJugados([]));
    },[]);
  return (
    <section className="section most-played">
      <div className="container">
        <div className="row">
          <div className="col-lg-6">
            <div className="section-heading">
              <h6>LO MÁS TOP</h6>
              <h2>Más Jugados</h2>
            </div>
          </div>
          <div className="col-lg-6">
            <div className="main-button">
              <Link to="/producto">Ver Todos</Link>
            </div>
          </div>
          {masJugados.map((juego) => (
            <TarjetaJuego
              key={juego.id}
              id={juego.id}
              nombre={juego.nombre}
              categoria={juego.categoria}
              imagen={juego.imagenHero}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

export default MostPlayed;
