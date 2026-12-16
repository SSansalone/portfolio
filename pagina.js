// Inicio y pantalla de trabajos. Cada giro de la rueda avanza un trabajo;
// con teclado, barra o dedo manda la posición del scroll.
{
  const $ = (s) => document.querySelector(s);
  const viaje = $(".viaje"), escena = $(".escena"), pantalla = $(".pantalla"), base = $(".pantalla img"), tiras = $(".tiras"), indice = $(".indice");
  const fichas = [...document.querySelectorAll(".fichas article")];
  const total = fichas.length;
  const quieto = matchMedia("(prefers-reduced-motion: reduce)");
  // La versión en inglés está en /en/ y usa las mismas imágenes
  const raiz = document.currentScript.getAttribute("src").replace("pagina.js", "");
  const foto = (i) => `${raiz}img/${fichas[Math.max(i, 1) - 1].dataset.img}.jpg`;

  // Abierta con doble clic no hay servidor que busque el index.html de cada carpeta
  if (location.protocol === "file:") document.querySelectorAll("a[href$='/']:not([href^=http])").forEach((a) => { a.href += "index.html"; });

  // Muro de capturas
  const color = Object.fromEntries(fichas.map((f) => [f.dataset.img, f.dataset.c]));
  const muro = [
    ["observatorio-socio", "gambeta-manager", "censo-lista", "movielist", "despliegues-codigo"],
    ["gambeta", "observatorio-codigo", "despliegues", "metro", "torneos"],
    ["movielist-grafica", "censo", "social", "uruguayrp-galeria", "batalla-sala"],
    ["despliegues", "uruguayrp", "observatorio-admin", "batalla", "reservas"],
  ];
  $(".muro").innerHTML = muro.map((col) => `<div>${[...col, ...col].map((n) =>
    `<img src="${raiz}img/muro/${n}.jpg" width="640" height="400" alt="" style="--b:${color[n.split("-")[0]]}">`).join("")}</div>`).join("");

  indice.innerHTML = fichas.map((f, i) => `<li><button type="button" data-ir="${i + 1}" aria-label="${f.querySelector("h2").textContent}">${f.querySelector("h2").textContent}</button></li>`).join("");
  const botones = [...indice.querySelectorAll("button")];

  // Cartel giratorio: la imagen se corta en tiras y cada una gira un cuarto de vuelta
  let giros = [];
  const girar = (de, a, sentido) => {
    giros.forEach((g) => g.cancel());
    giros = [];
    base.src = a;
    if (de === a || quieto.matches) { tiras.classList.remove("gira"); return; }
    const W = pantalla.clientWidth, H = pantalla.clientHeight, n = W < 500 ? 7 : 12, w = W / n, r = w / 2;
    tiras.replaceChildren();
    tiras.classList.add("gira");
    for (let i = 0; i < n; i++) {
      const tira = document.createElement("div");
      tira.className = "tira";
      tira.style.cssText = `left:${i * w}px;width:${w + .6}px`;
      const caras = [[de, 0], [a, 90 * sentido]].map(([img, grados]) => {
        const cara = document.createElement("i");
        cara.style.cssText = `background-image:url(${img});background-size:${W}px ${H}px;background-position:${-i * w}px 0;transform:rotateY(${grados}deg) translateZ(${r}px)`;
        tira.append(cara);
        return cara;
      });
      tiras.append(tira);
      const tiempo = { duration: 720, delay: (sentido > 0 ? i : n - 1 - i) * 38, easing: "cubic-bezier(.65,0,.25,1)", fill: "both" };
      giros.push(
        tira.animate([{ transform: `translateZ(${-r}px)` }, { transform: `translateZ(${-r}px) rotateY(${-90 * sentido}deg)` }], tiempo),
        caras[0].animate([{ opacity: 1 }, { opacity: .1 }], tiempo),
        caras[1].animate([{ opacity: .1 }, { opacity: 1 }], tiempo));
    }
    const estos = giros;
    Promise.all(estos.map((g) => g.finished)).then(() => {
      if (estos === giros) { tiras.classList.remove("gira"); tiras.replaceChildren(); }
    }, () => {});
  };

  let estado = 0, paso = 0, alto = 0, ancho = 0;
  const mostrar = (i) => {
    if (i === estado) return;
    const antes = estado, sentido = i > antes ? 1 : -1;
    estado = i;
    escena.classList.toggle("en-obra", i > 0);
    if (i > 0) {
      fichas.forEach((f, k) => {
        f.style.setProperty("--sale", k + 1 < i ? "-50px" : "50px");
        f.classList.toggle("actual", k + 1 === i);
      });
      escena.style.setProperty("--c", fichas[i - 1].dataset.c);
      escena.style.setProperty("--d", fichas[i - 1].dataset.d);
    } else {
      fichas.forEach((f) => f.classList.remove("actual"));
      escena.style.removeProperty("--c");
      escena.style.removeProperty("--d");
    }
    botones.forEach((b, k) => k + 1 === i ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current"));
    girar(foto(antes), foto(i), sentido);
  };

  // En el inicio, la pantalla se acomoda en el lugar que deja libre el texto
  const acomodar = () => {
    const inicio = $(".inicio"), vw = escena.clientWidth, vh = escena.clientHeight, w = pantalla.offsetWidth;
    let x0 = 0, x1 = vw, y0 = 70, y1 = vh - 30;
    if (innerWidth > 860) {
      const r = document.createRange();
      const bordes = [...inicio.children].flatMap((e) => { r.selectNodeContents(e); return [...r.getClientRects()].map((c) => c.right); });
      x0 = Math.max(...bordes) + 24;
    } else y1 = inicio.offsetTop - 8;
    const k = Math.max(.2, Math.min(.85, (x1 - x0) * .96 / (w * 1.2), (y1 - y0) / (w * .8)));
    pantalla.style.setProperty("--k", k.toFixed(3));
    pantalla.style.setProperty("--x", Math.round((x0 + x1) / 2 - pantalla.offsetLeft - w / 2) + "px");
    pantalla.style.setProperty("--y", Math.round((y0 + y1) / 2 - pantalla.offsetTop - pantalla.offsetHeight / 2) + "px");
  };

  const ir = (i) => scrollTo({ top: viaje.offsetTop + i * paso, behavior: "instant" });
  const leer = () => {
    $(".barra").classList.toggle("solida", scrollY > viaje.offsetTop + total * paso + alto * .5);
    mostrar(Math.max(0, Math.min(total, Math.round((scrollY - viaje.offsetTop) / paso))));
  };
  const medir = () => {
    // En el celular la barra del navegador cambia el alto: solo se mide de nuevo si el cambio es grande
    if (innerWidth === ancho && Math.abs(innerHeight - alto) < 130) { acomodar(); return; }
    const antes = estado, dentro = paso && scrollY <= viaje.offsetTop + total * paso;
    ancho = innerWidth; alto = innerHeight; paso = Math.round(alto * .6);
    viaje.style.height = `calc(100svh + ${total * paso}px)`;
    viaje.querySelectorAll(".tope").forEach((t) => t.remove());
    for (let i = 0; i <= total; i++) {
      const t = document.createElement("span");
      t.className = "tope";
      t.style.top = i * paso + "px";
      viaje.append(t);
    }
    if (dentro) ir(antes);
    acomodar();
    leer();
  };
  medir();
  addEventListener("resize", medir);
  document.fonts?.ready.then(acomodar);
  addEventListener("scroll", leer, { passive: true });

  let libre = 0, ultimo = 0, fuerza = 0;
  addEventListener("wheel", (e) => {
    const y = scrollY - viaje.offsetTop;
    if (e.ctrlKey || !e.deltaY || y < -1 || y > total * paso + 1) return;
    const sentido = Math.sign(e.deltaY), ahora = performance.now();
    const f = Math.abs(e.deltaY) * (e.deltaMode ? 40 : 1);
    // La inercia del touchpad llega con fuerza decreciente: no cuenta como un giro nuevo
    const nuevo = ahora - ultimo > 160 || (f >= fuerza * .99 && f > 8);
    ultimo = ahora; fuerza = f;
    const sigue = estado + sentido;
    if (ahora >= libre && nuevo && (sigue < 0 || sigue > total)) return;
    e.preventDefault();
    if (ahora < libre || !nuevo) return;
    libre = ahora + 800;
    ir(sigue);
  }, { passive: false });

  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-ir]");
    if (b) { e.preventDefault(); ir(+b.dataset.ir); }
  });

  // Al cambiar de idioma se sigue en el mismo lugar
  try {
    $(".idioma").addEventListener("click", () => { sessionStorage.lugar = scrollY; });
    if (sessionStorage.lugar) scrollTo({ top: +sessionStorage.lugar, behavior: "instant" });
    delete sessionStorage.lugar;
  } catch {}

  // "Trabajos" desde el CV entra directo al primero
  if (location.hash === "#trabajos") addEventListener("load", () => setTimeout(() => ir(1)));

  addEventListener("load", () => fichas.forEach((_, i) => { new Image().src = foto(i + 1); }));
}
