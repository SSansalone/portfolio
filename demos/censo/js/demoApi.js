// Versión pública: la API de censo.develotion.com ya no responde, así que se reemplaza
// por datos de ejemplo guardados en el navegador. Las personas son inventadas.
(function () {
  const BASE = "https://censo.develotion.com/";
  const CLAVE = "censo-demo";
  const D = [
    [3218, "Montevideo", [["Montevideo", -34.9011, -56.1645]]],
    [3219, "Canelones", [["Canelones", -34.5228, -56.2778], ["Las Piedras", -34.7302, -56.2192], ["Ciudad de la Costa", -34.8258, -55.9506], ["Atlántida", -34.7719, -55.7584]]],
    [3220, "Maldonado", [["Maldonado", -34.9000, -54.9500], ["Punta del Este", -34.9600, -54.9500], ["Piriápolis", -34.8620, -55.2740]]],
    [3221, "Rocha", [["Rocha", -34.4833, -54.3333], ["La Paloma", -34.6627, -54.1645], ["Chuy", -33.6971, -53.4616]]],
    [3222, "Colonia", [["Colonia del Sacramento", -34.4626, -57.8400], ["Carmelo", -34.0002, -58.2840]]],
    [3223, "Salto", [["Salto", -31.3833, -57.9667]]],
    [3224, "Paysandú", [["Paysandú", -32.3214, -58.0756]]],
    [3225, "Tacuarembó", [["Tacuarembó", -31.7333, -55.9833], ["Paso de los Toros", -32.8167, -56.5167]]],
    [3226, "Rivera", [["Rivera", -30.9053, -55.5508]]],
    [3227, "Durazno", [["Durazno", -33.3806, -56.5236]]],
    [3228, "Florida", [["Florida", -34.0956, -56.2142]]],
    [3229, "San José", [["San José de Mayo", -34.3375, -56.7136]]],
    [3230, "Soriano", [["Mercedes", -33.2524, -58.0305]]],
    [3231, "Río Negro", [["Fray Bentos", -33.1325, -58.2956]]],
    [3232, "Artigas", [["Artigas", -30.4000, -56.4667]]],
    [3233, "Cerro Largo", [["Melo", -32.3667, -54.1833]]],
    [3234, "Treinta y Tres", [["Treinta y Tres", -33.2333, -54.3833]]],
    [3235, "Lavalleja", [["Minas", -34.3759, -55.2377]]],
    [3236, "Flores", [["Trinidad", -33.5165, -56.8997]]],
  ];
  const departamentos = D.map(([id, nombre]) => ({ id, nombre }));
  let n = 100;
  const ciudades = D.flatMap(([idDepartamento, , cs]) =>
    cs.map(([nombre, latitud, longitud]) => ({ id: n++, idDepartamento, nombre, latitud, longitud })));
  const ocupaciones = ["Dependiente", "Independiente", "Estudiante", "Jubilado", "No trabaja"]
    .map((ocupacion, i) => ({ id: i + 1, ocupacion }));
  const idC = (nombre) => ciudades.find((c) => c.nombre === nombre);
  const persona = (id, nombre, ciudad, fechaNacimiento, ocupacion) =>
    ({ id, nombre, departamento: idC(ciudad).idDepartamento, ciudad: idC(ciudad).id, fechaNacimiento, ocupacion });
  const iniciales = [
    persona(1, "Lucía Techera", "Montevideo", "1994-03-12", 1),
    persona(2, "Martín Olivera", "Salto", "1988-07-30", 2),
    persona(3, "Ana Laura Bentancur", "Montevideo", "2004-01-22", 3),
    persona(4, "Julio Silveira", "Melo", "1951-11-05", 4),
    persona(5, "Camila Rodríguez", "Ciudad de la Costa", "1999-09-17", 1),
    persona(6, "Diego Pereyra", "Colonia del Sacramento", "1979-05-02", 2),
    persona(7, "Sofía Larrosa", "Montevideo", "2006-08-14", 3),
  ];
  const leer = () => { try { return JSON.parse(localStorage.getItem(CLAVE)) || iniciales; } catch (e) { return iniciales; } };
  const guardar = (p) => { try { localStorage.setItem(CLAVE, JSON.stringify(p)); } catch (e) {} };
  const json = (d) => new Response(JSON.stringify(d), { status: 200, headers: { "Content-Type": "application/json" } });
  const real = window.fetch.bind(window);

  window.fetch = async function (url, op) {
    if (typeof url !== "string" || !url.startsWith(BASE)) return real(url, op);
    const u = new URL(url), ruta = u.pathname, metodo = (op && op.method) || "GET";
    if (ruta === "/departamentos.php") return json({ departamentos });
    if (ruta === "/ocupaciones.php") return json({ ocupaciones });
    if (ruta === "/ciudades.php") {
      const d = u.searchParams.get("idDepartamento");
      return json({ ciudades: d ? ciudades.filter((c) => c.idDepartamento == d) : ciudades });
    }
    if (ruta === "/personas.php" && metodo === "POST") {
      const p = JSON.parse(op.body);
      guardar([...leer(), { ...p, id: Date.now() }]);
      return json({ ok: true });
    }
    if (ruta === "/personas.php" && metodo === "DELETE") {
      guardar(leer().filter((p) => p.id != u.searchParams.get("idCenso")));
      return json({ ok: true });
    }
    if (ruta === "/personas.php") return json({ personas: leer() });
    return new Response("{}", { status: 404 });
  };
  localStorage.setItem("apiKey", "publico");
  localStorage.setItem("userId", "1");
})();
