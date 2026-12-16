// Versión para el navegador del proyecto en C# (Dominio: Miembros, Post, Comentarios, SIstema).
// Todo vive en memoria: al recargar la página vuelve a los datos de ejemplo.
{
  const $ = (s) => document.querySelector(s);

  // ---- Dominio ----
  class Miembro {
    static ultId = 0;
    constructor(nombre, apellido, bloqueado = false) {
      Object.assign(this, { id: ++Miembro.ultId, nombre, apellido, bloqueado, amigos: [], solicitudes: [] });
    }
    get completo() { return `${this.nombre} ${this.apellido}`; }
    esAmigoDe(m) { return this.amigos.includes(m); }
    tieneSolicitudDe(m) { return this.solicitudes.includes(m); }
    agregarAmigo(m) { if (m && !this.esAmigoDe(m)) this.amigos.push(m); }
    enviarInvitacion(amigo) {
      if (amigo && !this.esAmigoDe(amigo) && !amigo.tieneSolicitudDe(this)) amigo.solicitudes.push(this);
    }
    aceptar(amigo) {
      if (!this.tieneSolicitudDe(amigo)) return;
      this.agregarAmigo(amigo);
      amigo.agregarAmigo(this);
      this.rechazar(amigo);
    }
    rechazar(amigo) { this.solicitudes = this.solicitudes.filter((s) => s !== amigo); }
  }
  class Post {
    static ultId = 0;
    constructor(titulo, autor, fecha = "recién") {
      Object.assign(this, { id: ++Post.ultId, titulo, autor, fecha, comentarios: [], reacciones: new Map() });
    }
    comentar(autor, contenido) { this.comentarios.push({ autor, contenido }); }
    reaccionar(m, tipo) { this.reacciones.get(m) === tipo ? this.reacciones.delete(m) : this.reacciones.set(m, tipo); }
    cuenta(tipo) { return [...this.reacciones.values()].filter((t) => t === tipo).length; }
  }

  // ---- Precarga ----
  const [camila, rodrigo, julieta, matias, sofia, nicolas] = [
    ["Camila", "Ferreira"], ["Rodrigo", "Pereyra"], ["Julieta", "Silva"], ["Matías", "Olivera"], ["Sofía", "Cabrera"], ["Nicolás", "Duarte", true],
  ].map((d) => new Miembro(...d));
  const miembros = [camila, rodrigo, julieta, matias, sofia, nicolas].sort((a, b) => a.apellido.localeCompare(b.apellido) || a.nombre.localeCompare(b.nombre));
  let posts = [];
  const precargar = (autor, fecha, titulo, comentarios = [], likes = [], dislikes = []) => {
    const p = new Post(titulo, autor, fecha);
    comentarios.forEach(([a, t]) => p.comentar(a, t));
    likes.forEach((m) => p.reaccionar(m, "like"));
    dislikes.forEach((m) => p.reaccionar(m, "dislike"));
    posts.push(p);
  };
  precargar(julieta, "hace 20 minutos", "¿Alguien para ir a la rambla hoy de tarde? Llevo mate.", [[camila, "Voy. ¿A qué hora?"], [julieta, "A las seis, en Kibón."]], [camila, matias]);
  precargar(rodrigo, "hace 2 horas", "Vendo bicicleta rodado 26, poco uso.", [[sofia, "¿Tiene cambios?"]], [sofia]);
  precargar(sofia, "ayer", "Terminé el parcial de Programación 2. Que sea lo que tenga que ser.", [[rodrigo, "¡Seguro salió bien!"]], [rodrigo, julieta, matias]);
  precargar(matias, "ayer", "El verano en el Cabo no se discute.", [[camila, "Yo prefiero La Paloma."]], [julieta], [camila]);
  camila.agregarAmigo(julieta);
  julieta.agregarAmigo(camila);
  rodrigo.enviarInvitacion(camila);
  matias.enviarInvitacion(camila);
  camila.enviarInvitacion(sofia);

  // ---- Vista ----
  let yo = camila; // null = administrador
  const h = (tag, props = {}, ...hijos) => {
    const e = Object.assign(document.createElement(tag), props);
    e.append(...hijos.filter((x) => x !== null));
    return e;
  };
  const boton = (texto, accion, clase = "boton hueco", aria) => {
    const b = h("button", { type: "button", className: clase, textContent: texto, onclick: accion });
    if (aria) b.setAttribute("aria-label", aria);
    return b;
  };
  const avisar = (texto) => { $("#aviso").textContent = texto; $("#aviso").hidden = !texto; };
  const hacer = (accion, texto = "") => () => { accion(); avisar(texto); pintar(); };

  const tarjeta = (p) => {
    const bloqueado = yo?.bloqueado;
    const reaccion = (tipo, texto) => {
      const b = boton(`${texto} ${p.cuenta(tipo)}`, hacer(() => p.reaccionar(yo, tipo)));
      b.setAttribute("aria-pressed", p.reacciones.get(yo) === tipo);
      b.disabled = bloqueado;
      return b;
    };
    const acciones = yo
      ? h("div", { className: "acciones" }, reaccion("like", "Me gusta"), reaccion("dislike", "No me gusta"))
      : h("div", { className: "acciones" },
          h("span", { className: "nota", textContent: `${p.cuenta("like")} me gusta, ${p.cuenta("dislike")} no me gusta` }),
          boton("Banear publicación", hacer(() => { posts = posts.filter((x) => x !== p); }, `Se quitó la publicación de ${p.autor.completo}.`), "boton peligro", `Banear la publicación de ${p.autor.completo}`));
    let comentar = null;
    if (yo && !bloqueado) {
      const campo = h("input", { className: "campo", placeholder: "Escribir un comentario", required: true, maxLength: 200 });
      campo.setAttribute("aria-label", `Comentar la publicación de ${p.autor.completo}`);
      comentar = h("form", { className: "comentar", onsubmit: (e) => {
        e.preventDefault();
        if (campo.value.trim()) hacer(() => p.comentar(yo, campo.value.trim()))();
      } }, campo, h("button", { className: "boton", textContent: "Comentar" }));
    }
    return h("article", { className: "post" },
      h("p", {}, h("span", { className: "autor", textContent: p.autor.completo }), h("span", { className: "fecha", textContent: p.fecha })),
      h("p", { className: "texto", textContent: p.titulo }),
      acciones,
      p.comentarios.length ? h("ul", { className: "comentarios" }, ...p.comentarios.map((c) => h("li", {}, h("strong", { textContent: c.autor.nombre + ": " }), c.contenido))) : null,
      comentar);
  };

  const vinculo = (m) => {
    if (!yo) return m.bloqueado
      ? boton("Desbloquear", hacer(() => { m.bloqueado = false; }, `${m.completo} ya puede publicar.`), "boton hueco", `Desbloquear a ${m.completo}`)
      : boton("Bloquear", hacer(() => { m.bloqueado = true; }, `${m.completo} quedó sin permiso para publicar, comentar y reaccionar.`), "boton peligro", `Bloquear a ${m.completo}`);
    if (yo.esAmigoDe(m)) return h("span", { className: "nota", textContent: "Amigos" });
    if (m.tieneSolicitudDe(yo)) return h("span", { className: "nota", textContent: "Solicitud enviada" });
    if (yo.tieneSolicitudDe(m)) return h("span", { className: "nota", textContent: "Te envió solicitud" });
    return boton("Enviar solicitud", hacer(() => yo.enviarInvitacion(m), `Le enviaste una solicitud a ${m.completo}. Para aceptarla, entrá como ${m.nombre}.`), "boton hueco", `Enviar solicitud a ${m.completo}`);
  };

  const pintar = () => {
    const texto = $("#buscar").value.trim().toLowerCase();
    const visibles = posts.filter((p) => p.titulo.toLowerCase().includes(texto));
    $("#muro").replaceChildren(...(visibles.length ? visibles.map(tarjeta) : [h("p", { className: "post nota", textContent: "No se encontraron resultados." })]));
    $("#publicar").hidden = !yo || yo.bloqueado;
    $("#panel-solicitudes").hidden = !yo;
    if (yo) $("#solicitudes").replaceChildren(...(yo.solicitudes.length
      ? yo.solicitudes.map((s) => h("li", {}, s.completo, h("span", { className: "acciones" },
          boton("Aceptar", hacer(() => yo.aceptar(s), `Vos y ${s.completo} ahora son amigos.`), "boton", `Aceptar a ${s.completo}`),
          boton("Rechazar", hacer(() => yo.rechazar(s), `Rechazaste la solicitud de ${s.completo}.`), "boton hueco", `Rechazar a ${s.completo}`))))
      : [h("li", { className: "nota", textContent: "No hay solicitudes de amistad." })]));
    $("#gente").replaceChildren(...miembros.filter((m) => m !== yo).map((m) => h("li", {}, m.completo, vinculo(m))));
  };

  $("#quien").append(...miembros.map((m) => new Option(m.completo, m.id, m === yo, m === yo)), new Option("Administrador", "admin"));
  $("#quien").addEventListener("change", (e) => {
    yo = miembros.find((m) => m.id === +e.target.value) || null;
    avisar(yo?.bloqueado ? "Esta cuenta está bloqueada: podés leer, pero no publicar, comentar ni reaccionar. La desbloquea el administrador." : "");
    pintar();
  });
  $("#publicar").addEventListener("submit", (e) => {
    e.preventDefault();
    const campo = $("#contenido");
    if (!campo.value.trim()) return;
    posts.unshift(new Post(campo.value.trim(), yo));
    campo.value = $("#buscar").value = "";
    avisar("");
    pintar();
  });
  $("#buscar").addEventListener("input", pintar);
  pintar();
}
