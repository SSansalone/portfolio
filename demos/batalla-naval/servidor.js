// Reemplaza al servidor de Spring Boot en la versión pública.
// Es el modelo del proyecto en Java pasado a JavaScript: responde los mismos
// pedidos, con los mismos comandos, y guarda las batallas en esta pestaña.
{
  class BatallaException extends Error {}
  const error = (texto) => { throw new BatallaException(texto); };
  const azar = (n) => Math.floor(Math.random() * n);

  const TIPOS = [["Portaaviones", 5], ["Acorazado", 4], ["Crucero", 3], ["Submarino", 2], ["Destructor", 1]]
    .map(([nombre, tamaño]) => ({ nombre, tamaño }));
  const DIRECCIONES = { horizontal: [0, 1], vertical: [-1, 0] };

  // ---- Océano y flota ----
  class Oceano {
    constructor(filas, columnas) {
      this.filas = filas;
      this.columnas = columnas;
      this.barcos = []; // { nombre, tamaño, celdas: [[fila, columna]] }
      this.disparadas = {};
    }
    valida(f, c) { return f >= 0 && f < this.filas && c >= 0 && c < this.columnas; }
    barcoEn(f, c) { return this.barcos.find((b) => b.celdas.some(([x, y]) => x === f && y === c)) || null; }
    disparada(f, c) { return !!this.disparadas[f + "," + c]; }
    celdas() {
      const todas = [];
      for (let f = 0; f < this.filas; f++) for (let c = 0; c < this.columnas; c++) todas.push([f, c]);
      return todas;
    }
    disponibles() {
      return this.barcos.filter((b) => !b.celdas.length).sort((a, b) => b.tamaño - a.tamaño);
    }
    total() { return this.barcos.reduce((t, b) => t + b.tamaño, 0); }
    sanas() {
      return this.total() - this.barcos.reduce((t, b) => t + b.celdas.filter(([f, c]) => this.disparada(f, c)).length, 0);
    }
    hundido(b) { return b.celdas.length > 0 && b.celdas.every(([f, c]) => this.disparada(f, c)); }
    ubicar(barco, filaProa, columnaProa, [df, dc]) {
      if (barco.celdas.length) error("El barco seleccionado ya fue ubicado.");
      const destino = [];
      for (let i = 0; i < barco.tamaño; i++) {
        const f = filaProa + i * df, c = columnaProa + i * dc;
        if (!this.valida(f, c)) error("El barco no puede ubicarse fuera de los límites del océano.");
        if (this.barcoEn(f, c)) error("El barco no puede superponerse con otro barco.");
        destino.push([f, c]);
      }
      for (const [f, c] of destino)
        for (let x = f - 1; x <= f + 1; x++)
          for (let y = c - 1; y <= c + 1; y++)
            if (this.barcoEn(x, y)) error("El barco debe mantener una celda de agua respecto de los demás barcos.");
      barco.celdas = destino;
    }
    ubicarAlAzar() {
      for (const barco of this.disponibles()) {
        let listo = false;
        for (let i = 0; i < 10000 && !listo; i++) {
          try {
            this.ubicar(barco, azar(this.filas), azar(this.columnas), azar(2) ? DIRECCIONES.horizontal : DIRECCIONES.vertical);
            listo = true;
          } catch (e) { if (!(e instanceof BatallaException)) throw e; }
        }
        if (!listo) error("No fue posible ubicar aleatoriamente la flota enemiga.");
      }
    }
    recibir(f, c) {
      if (!this.valida(f, c)) error("La coordenada indicada no es válida.");
      if (this.disparada(f, c)) error("La celda ya fue disparada o no es válida.");
      this.disparadas[f + "," + c] = 1;
      const barco = this.barcoEn(f, c);
      return !barco ? "AGUA" : this.hundido(barco) ? "HUNDIDO" : "IMPACTO";
    }
  }

  // ---- Tácticas de la máquina (Strategy) ----
  const libres = (o) => o.celdas().filter(([f, c]) => !o.disparada(f, c));
  const TACTICAS = {
    "Secuencial": {
      elegir: (m, o) => libres(o).sort((a, b) => b[0] - a[0] || a[1] - b[1])[0],
      informar() {},
    },
    "Espiral": {
      elegir(m, o) {
        const total = o.filas * o.columnas;
        let f = Math.floor((o.filas - 1) / 2), c = Math.floor((o.columnas - 1) / 2), dir = 0, vistos = 0;
        for (let pasos = 1; vistos < total; pasos++)
          for (let r = 0; r < 2; r++) {
            for (let p = 0; p < pasos; p++) {
              if (o.valida(f, c)) { vistos++; if (!o.disparada(f, c)) return [f, c]; }
              if (dir === 0) c++; else if (dir === 1) f--; else if (dir === 2) c--; else f++;
            }
            dir = (dir + 1) % 4;
          }
      },
      informar() {},
    },
    "Caza y ataque": {
      elegir(m, o) {
        while (m.pendientes?.length) {
          const [f, c] = m.pendientes.shift();
          if (o.valida(f, c) && !o.disparada(f, c)) return [f, c];
        }
        const l = libres(o);
        return l[azar(l.length)];
      },
      informar(m, [f, c], resultado) {
        if (resultado === "HUNDIDO") { m.ultimo = m.direccion = null; m.pendientes = []; return; }
        if (resultado !== "IMPACTO") return;
        if (!m.ultimo) { m.ultimo = [f, c]; return; }
        if (!m.direccion) {
          const [uf, uc] = m.ultimo;
          m.direccion = uf === f ? [0, Math.sign(c - uc)] : uc === c ? [Math.sign(f - uf), 0] : null;
        }
        if (m.direccion) (m.pendientes ||= []).push([f + m.direccion[0], c + m.direccion[1]]);
      },
    },
  };

  // ---- Batalla y sus estados (State) ----
  const ESTADOS = {
    EN_PREPARACION: {
      visible: "En preparación",
      iniciar(b) { if (!b.listos()) error("Debe posicionar todos sus barcos primero."); b.estado = "EN_COMBATE"; },
      disparar() { error("No se puede disparar durante la preparación de la batalla."); },
      ubicar(b, indice, f, c, direccion) {
        const barco = b.propio.disponibles()[indice];
        if (!barco) error("El barco seleccionado no está disponible.");
        b.propio.ubicar(barco, f, c, direccion);
      },
    },
    EN_COMBATE: {
      visible: "En combate",
      iniciar() { error("La batalla ya se encuentra en combate."); },
      disparar() {},
      ubicar() { error("No se pueden ubicar barcos cuando la batalla ya comenzó."); },
    },
    GANADA: {
      visible: "Ganada",
      iniciar() { error("La batalla ya finalizó."); },
      disparar() { error("No se puede disparar en una batalla ganada."); },
      ubicar() { error("No se pueden ubicar barcos en una batalla finalizada."); },
    },
    PERDIDA: {
      visible: "Perdida",
      iniciar() { error("La batalla ya finalizó."); },
      disparar() { error("No se puede disparar en una batalla perdida."); },
      ubicar() { error("No se pueden ubicar barcos en una batalla finalizada."); },
    },
  };

  class Batalla {
    constructor(id, lugar, filas, columnas, tactica) {
      Object.assign(this, { id, lugar, tactica, memoria: {}, estado: "EN_PREPARACION", rondas: [], bajas: [] });
      this.propio = new Oceano(filas, columnas);
      this.enemigo = new Oceano(filas, columnas);
    }
    armarFlotas(cantidades) {
      for (const o of [this.propio, this.enemigo])
        for (const t of TIPOS)
          for (let i = 0; i < (cantidades[t.nombre] || 0); i++) o.barcos.push({ ...t, celdas: [] });
    }
    listos() { return this.propio.barcos.length > 0 && !this.propio.disponibles().length; }
    get e() { return ESTADOS[this.estado]; }
    get ronda() { return this.estado === "EN_COMBATE" ? this.rondas.length + 1 : Math.max(this.rondas.length, 1); }
    disparar(f, c) {
      this.e.disparar();
      const humano = { f, c, r: this.enemigo.recibir(f, c) };
      if (humano.r === "HUNDIDO") this.bajas.push(this.enemigo.barcoEn(f, c).tamaño);
      if (this.enemigo.sanas() === 0) {
        this.rondas.push({ humano, maquina: null });
        this.estado = "GANADA";
        return;
      }
      const t = TACTICAS[this.tactica], celda = t.elegir(this.memoria, this.propio);
      const maquina = { f: celda[0], c: celda[1], r: this.propio.recibir(...celda) };
      t.informar(this.memoria, celda, maquina.r);
      this.rondas.push({ humano, maquina });
      if (this.propio.sanas() === 0) this.estado = "PERDIDA";
    }
  }

  // ---- Datos: cuatro batallas de ejemplo, una por estado ----
  const CLAVE = "batalla-naval";
  let batallas = [];
  const guardar = () => { try { sessionStorage.setItem(CLAVE, JSON.stringify(batallas)); } catch {} };
  const ejemplos = () => {
    const nueva = (id, lugar, tactica, flota) => {
      const b = new Batalla(id, lugar, 10, 10, tactica);
      b.armarFlotas(flota);
      batallas.push(b);
      return b;
    };
    const chica = { Crucero: 1, Submarino: 1 };
    const colocar = (o) => { o.barcos[0].celdas = [[0, 0], [0, 1], [0, 2]]; o.barcos[1].celdas = [[3, 5], [4, 5]]; };
    const prep = nueva(1, "Océano Atlántico", "Secuencial", { Portaaviones: 1, Acorazado: 1, Crucero: 1, Submarino: 1, Destructor: 1 });
    prep.enemigo.ubicarAlAzar();
    const combate = nueva(2, "Océano Pacífico", "Espiral", { Acorazado: 1, Crucero: 1, Submarino: 2 });
    combate.propio.ubicarAlAzar();
    combate.enemigo.ubicarAlAzar();
    combate.estado = "EN_COMBATE";
    const blancos = [[0, 0], [0, 1], [0, 2], [3, 5], [4, 5]];
    for (const [id, lugar, gana] of [[3, "Mar Caribe", true], [4, "Mar Mediterráneo", false]]) {
      const b = nueva(id, lugar, gana ? "Caza y ataque" : "Secuencial", chica);
      colocar(b.propio);
      colocar(b.enemigo);
      blancos.forEach(([f, c], i) => {
        const acierto = { f, c, r: i === 2 || i === 4 ? "HUNDIDO" : "IMPACTO" }, agua = { f: 9, c: i, r: "AGUA" };
        (gana ? b.enemigo : b.propio).disparadas[f + "," + c] = 1;
        (gana ? b.propio : b.enemigo).disparadas["9," + i] = 1;
        b.rondas.push(gana ? { humano: acierto, maquina: agua } : { humano: agua, maquina: acierto });
      });
      if (gana) b.bajas = [3, 2];
      b.estado = gana ? "GANADA" : "PERDIDA";
    }
  };
  try {
    batallas = JSON.parse(sessionStorage.getItem(CLAVE) || "[]").map((d) => {
      const b = Object.assign(Object.create(Batalla.prototype), d);
      for (const o of ["propio", "enemigo"]) b[o] = Object.assign(Object.create(Oceano.prototype), d[o]);
      return b;
    });
  } catch {}
  if (!batallas.length) { ejemplos(); guardar(); }

  const buscar = (id) => batallas.find((b) => b.id === +id) || error("La batalla indicada no existe.");

  const crearBatalla = (d) => {
    const entero = (n) => (n === null || n.trim() === "" ? NaN : Number(n));
    if (!d.get("tactica")) error("Debe seleccionar una táctica.");
    if (!TACTICAS[d.get("tactica")]) error("La táctica seleccionada no es válida.");
    const medida = (campo, nombre) => {
      const n = entero(d.get(campo));
      if (!Number.isInteger(n) || n < 6 || n > 12) error(`La cantidad de celdas ${nombre} debe estar entre 6 y 12.`);
      return n;
    };
    const columnas = medida("celdasHorizontales", "horizontales"), filas = medida("celdasVerticales", "verticales");
    const cantidades = {};
    let celdas = 0;
    [["portaaviones", 0], ["acorazados", 1], ["cruceros", 2], ["submarinos", 3], ["destructores", 4]].forEach(([campo, i]) => {
      const n = entero(d.get(campo));
      if (!Number.isInteger(n) || n < 0 || n > 6) error(`La cantidad de ${campo} debe estar entre 0 y 6.`);
      cantidades[TIPOS[i].nombre] = n;
      celdas += n * TIPOS[i].tamaño;
    });
    if (!celdas) error("Debe ingresar al menos un barco.");
    if (celdas / (filas * columnas) >= 0.25) error("La flota no entra en el océano: debe ocupar menos del 25%.");
    const existe = (l) => batallas.some((b) => b.lugar.toLowerCase() === l.toLowerCase());
    let lugar = (d.get("lugarCombate") || "").trim();
    if (lugar) { if (existe(lugar)) error("No se puede librar más de una batalla en el mismo lugar, cambie de nombre."); }
    else do lugar = Array.from({ length: 6 }, () => String.fromCharCode(65 + azar(26))).join(""); while (existe(lugar));
    const b = new Batalla(Math.max(0, ...batallas.map((x) => x.id)) + 1, lugar, filas, columnas, d.get("tactica"));
    b.armarFlotas(cantidades);
    b.enemigo.ubicarAlAzar();
    batallas.push(b);
    return b;
  };

  // ---- Comandos que espera el frontend (Command) ----
  const cmd = (id, parametro) => ({ id, parametro });
  const celda = (f, c, valor) => ({ coordenadaVertical: f, coordenadaHorizontal: c, valor });
  const valorDe = (o, f, c, ocultar) => {
    const barco = o.barcoEn(f, c);
    return o.disparada(f, c) ? (barco ? "impacto" : "agua") : barco && !ocultar ? "barco" : "nada";
  };
  const tablero = (id, o, ocultar) => o.celdas().map(([f, c]) => cmd(id, celda(f, c, valorDe(o, f, c, ocultar))));
  const tiro = (id, d) => cmd(id, celda(d.f, d.c, d.r === "AGUA" ? "agua" : "impacto"));
  const bajas = (b) => cmd("bajasEnemigas", b.bajas.map((t) => `{${t}}`).join(" "));
  const ruta = (b) => (b.estado === "EN_PREPARACION" ? "prepararBatalla.html?id=" : "librarBatalla.html?id=") + b.id;
  const enSala = (b) => ({
    id: b.id, lugarCombate: b.lugar, dimensionesOceano: `${b.propio.columnas} x ${b.propio.filas}`, estado: b.e.visible,
    integridadFlotaPropia: `${b.propio.sanas()} / ${b.propio.total()}`,
    integridadFlotaEnemiga: `${b.enemigo.sanas()} / ${b.enemigo.total()}`, rutaEntrar: ruta(b),
  });
  const despliegue = (b) => [
    ...b.propio.barcos.flatMap((x) => x.celdas).map(([f, c]) => cmd("mostrarAguasPropias", celda(f, c, "barco"))),
    cmd("barcosDisponibles", b.propio.disponibles().map(({ nombre, tamaño }, indice) => ({ indice, nombre, tamaño }))),
    cmd("leyendaAccion", b.propio.disponibles().length ? `Posicione su ${b.propio.disponibles()[0].nombre} en forma horizontal` : "Batalla preparada"),
  ];
  const inicializar = (b, propio, enemigo) => cmd("inicializar", {
    numeroCeldasVerticales: b.propio.filas, numeroCeldasHorizontales: b.propio.columnas,
    escuchadorOceanoPropio: `${propio}?id=${b.id}`, escuchadorOceanoEnemigo: `${enemigo}?id=${b.id}`, lugarCombate: b.lugar,
  });

  let conexion = null; // la vista abierta, que recibe los avisos del modelo (Observer)
  const avisar = (...commands) => conexion?.onmessage?.({ data: JSON.stringify({ commands }) });

  const RUTAS = {
    "/salaDeOperaciones/vistaConectada"() {
      const ganadas = batallas.filter((b) => b.estado === "GANADA").length;
      return [
        cmd("batallasGanadas", ganadas),
        cmd("batallasPerdidas", batallas.filter((b) => b.estado === "PERDIDA").length),
        cmd("exitoBatallas", Math.floor(ganadas * 100 / batallas.length)),
        cmd("listaBatallas", batallas.map(enSala)),
        cmd("entrarBatalla", "/salaDeOperaciones/entrarBatalla"),
        cmd("iniciarNuevaBatalla", "prepararBatalla.html"),
      ];
    },
    "/salaDeOperaciones/entrarBatalla": (d) => [cmd("navegarBatalla", ruta(buscar(d.get("id"))))],
    "/prepararBatalla/vistaConectada": () => [
      cmd("tiposBarco", TIPOS),
      cmd("tacticas", Object.keys(TACTICAS).map((nombre) => ({ nombre }))),
    ],
    "/prepararBatalla/continuar"(d) {
      const b = crearBatalla(d);
      return [cmd("batallaCreada", enSala(b)), cmd("desplegarFlota", b.id), cmd("librarBatalla", "librarBatalla.html"), cmd("volverSalaOperaciones", "index.html")];
    },
    "/prepararBatalla/inicializarDespliegue"(d) {
      const b = buscar(d.get("id"));
      return [inicializar(b, "/prepararBatalla/ubicarBarco", "/prepararBatalla/clickEnAguasEnemigas"), ...despliegue(b),
        cmd("librarBatalla", "librarBatalla.html"), cmd("volverSalaOperaciones", "index.html")];
    },
    "/prepararBatalla/ubicarBarco"(d) {
      const b = buscar(d.get("id"));
      b.e.ubicar(b, +(d.get("indiceBarco") || 0), +d.get("coordenadaVertical"), +d.get("coordenadaHorizontal"),
        DIRECCIONES[d.get("orientacion") || "horizontal"] || error("La orientación debe ser horizontal o vertical."));
      avisar(...despliegue(b));
      return [];
    },
    "/prepararBatalla/clickEnAguasEnemigas": () => [cmd("mensaje", "No puede ubicar barcos en aguas enemigas")],
    "/prepararBatalla/verificarLibrarBatalla"(d) {
      const b = buscar(d.get("id"));
      if (!b.listos()) return [cmd("mensaje", "Debe posicionar todos sus barcos primero")];
      b.e.iniciar(b);
      guardar();
      avisar(cmd("librarBatallaValidada", "librarBatalla.html?id=" + b.id));
      return [];
    },
    "/librarBatalla/vistaConectada"(d) {
      const b = buscar(d.get("id"));
      return [
        cmd("lugarBatalla", b.lugar), cmd("numeroRonda", b.ronda), cmd("estadoBatalla", b.e.visible),
        inicializar(b, "/librarBatalla/clickEnAguasPropias", "/librarBatalla/disparar"), bajas(b),
        cmd("volverSalaOperaciones", "index.html"),
        ...tablero("mostrarAguasPropias", b.propio, false), ...tablero("mostrarAguasEnemigas", b.enemigo, true),
      ];
    },
    "/librarBatalla/disparar"(d) {
      const b = buscar(d.get("id"));
      b.disparar(+d.get("coordenadaVertical"), +d.get("coordenadaHorizontal"));
      const { humano, maquina } = b.rondas[b.rondas.length - 1];
      avisar(cmd("numeroRonda", b.ronda), bajas(b), tiro("mostrarAguasEnemigas", humano), ...(maquina ? [tiro("mostrarAguasPropias", maquina)] : []));
      if (b.estado !== "EN_COMBATE")
        avisar(cmd("estadoBatalla", b.e.visible), cmd("mensaje", "La batalla finalizó: " + b.e.visible),
          ...(b.estado === "PERDIDA" ? tablero("mostrarAguasEnemigas", b.enemigo, false) : []));
      return [];
    },
    "/librarBatalla/clickEnAguasPropias": () => [cmd("mensaje", "Solo puede disparar en aguas enemigas")],
  };

  const fetchReal = window.fetch.bind(window);
  window.fetch = async (url, opciones = {}) => {
    const [camino, consulta = ""] = String(url).split("?");
    const accion = RUTAS[camino];
    if (!accion) return fetchReal(url, opciones);
    try {
      const commands = accion(new URLSearchParams(consulta + "&" + (opciones.body || "")));
      guardar();
      return new Response(JSON.stringify({ commands }), { status: 200 });
    } catch (e) {
      if (e instanceof BatallaException) return new Response(e.message, { status: 299 });
      throw e;
    }
  };
  window.EventSource = class {
    static OPEN = 1;
    readyState = 1;
    constructor() { conexion = this; }
    close() { if (conexion === this) conexion = null; }
  };
  Object.defineProperty(navigator, "sendBeacon", { value: () => true });

  // El tablero original mide siempre 920 px. Acá se adapta al espacio que hay, y en
  // pantallas chicas los dos océanos van uno debajo del otro, a todo el ancho.
  window.ajustarTablero = (board) => {
    const calcular = board._computeLayout;
    board._computeLayout = () => {
      board.container.style.width = board.container.style.height = "";
      const ancho = board.container.clientWidth;
      Object.assign(board.opciones, {
        anchoMaximo: Math.min(ancho, 920),
        tamanoCelda: ancho < 640 ? Math.floor((ancho - 32) / board.columns) : undefined,
      });
      return calcular.call(board);
    };
    window.addEventListener("resize", () => board._scheduleRecalculo());
  };
}
