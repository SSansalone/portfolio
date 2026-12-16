// Versión en JavaScript de ImplementacionSistema.java para una sola región.
// Mantiene las operaciones originales: encolar, desencolar, insertar ordenado, apilar y desapilar.
{
  class Cola {
    inicio = null; fin = null;
    encolar(dato) {
      const nodo = { dato, sig: null };
      if (!this.inicio) this.inicio = nodo; else this.fin.sig = nodo;
      this.fin = nodo;
    }
    desencolar() {
      const { dato } = this.inicio;
      this.inicio = this.inicio.sig;
      if (!this.inicio) this.fin = null;
      return dato;
    }
    esVacia() { return this.inicio === null; }
  }

  class Pila {
    inicio = null;
    apilar(dato) { this.inicio = { dato, sig: this.inicio }; }
    desapilar() { const { dato } = this.inicio; this.inicio = this.inicio.sig; return dato; }
    esVacia() { return this.inicio === null; }
  }

  class ListaDoblePorCodigo {
    inicio = null; fin = null;
    insertarOrdenado(dato) {
      let despues = this.inicio;
      while (despues && despues.dato.codigo < dato.codigo) despues = despues.sig;
      const antes = despues ? despues.ant : this.fin;
      const nodo = { dato, ant: antes, sig: despues };
      if (antes) antes.sig = nodo; else this.inicio = nodo;
      if (despues) despues.ant = nodo; else this.fin = nodo;
    }
    eliminar(dato) {
      let nodo = this.inicio;
      while (nodo && nodo.dato !== dato) nodo = nodo.sig;
      if (!nodo) return;
      if (nodo.ant) nodo.ant.sig = nodo.sig; else this.inicio = nodo.sig;
      if (nodo.sig) nodo.sig.ant = nodo.ant; else this.fin = nodo.ant;
    }
  }

  const recorrer = (estructura) => {
    const datos = [];
    for (let n = estructura.inicio; n; n = n.sig) datos.push(n.dato);
    return datos;
  };

  // Modelos de ejemplo, con el formato de código que exige el sistema: AAA-000-XXXX
  const modelos = [
    ["TXT-310-b7Kd", "Resumen de actas"], ["AUD-042-r9Pw", "Transcripción de llamadas"],
    ["VIS-118-Qx71", "Lectura de matrículas"], ["MUL-205-Tt4e", "Asistente de ventas"],
    ["AUD-007-m3Lz", "Detección de alarmas"], ["TXT-128-c5Hn", "Clasificador de correo"],
    ["VIS-064-Ya20", "Control de calidad"],
  ].map(([codigo, descripcion]) => ({ codigo, descripcion }));

  const pendientes = new Cola(), activos = new ListaDoblePorCodigo(), historial = new Pila();
  const $ = (id) => document.getElementById(id);
  let ultimo = null;

  const libres = () => {
    const usados = [...recorrer(pendientes), ...recorrer(activos)];
    return modelos.filter((m) => !usados.includes(m));
  };
  const pedir = () => { const m = libres()[0]; pendientes.encolar(m); return m; };
  const procesar = () => { const m = pendientes.desencolar(); activos.insertarOrdenado(m); historial.apilar(m); return m; };
  const retirar = () => { const m = historial.desapilar(); activos.eliminar(m); return m; };

  const dibujar = (id, datos, vacio) => {
    $(id).replaceChildren(...(datos.length ? datos : [null]).map((m) => {
      const li = document.createElement("li");
      if (!m) { li.className = "vacia"; li.textContent = vacio; return li; }
      const b = document.createElement("b");
      b.textContent = m.codigo;
      li.append(b, m.descripcion);
      if (m === ultimo) li.className = "nuevo";
      return li;
    }));
  };

  const pintar = (mensaje) => {
    dibujar("cola", recorrer(pendientes), "No hay pedidos en espera.");
    dibujar("lista", recorrer(activos), "No hay modelos activos.");
    dibujar("pila", recorrer(historial), "Todavía no se procesó nada.");
    $("b-pedir").disabled = libres().length === 0;
    $("b-procesar").disabled = pendientes.esVacia();
    $("b-retirar").disabled = historial.esVacia();
    if (mensaje) $("estado").textContent = mensaje;
  };

  const accion = (id, hacer, mensaje) => $(id).addEventListener("click", () => {
    ultimo = hacer();
    pintar(mensaje(ultimo));
  });
  accion("b-pedir", pedir, (m) => `${m.codigo} entró al final de la cola.`);
  accion("b-procesar", procesar, (m) => `${m.codigo} salió de la cola, quedó activo en su lugar por código y arriba en el historial.`);
  accion("b-retirar", retirar, (m) => `${m.codigo} salió de la pila y dejó de estar activo.`);

  for (let i = 0; i < 5; i++) pedir();
  procesar(); procesar();
  ultimo = null;
  pintar();
}
