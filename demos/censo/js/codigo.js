let apiKey;
let idUser;
let departamentos;
let ciudades;
let ocupaciones;
const menu = document.querySelector("#menu");
inicializar();

function inicializar() {
  Inicio();
}

function AgregarEventos() {
  document.querySelector("#btnAgregarPersona").addEventListener("click", () => MostrarPagina("pageAgregarPersona"));
  document.querySelector("#btnListarPersonas").addEventListener("click", () => { MostrarPagina("pageListarPersonas"); ListarPersonas(); });
  document.querySelector("#btnMapa").addEventListener("click", () => { MostrarPagina("pageMapa"); Mapa(); });
  document.querySelector("#btnAgregar").addEventListener("click", AgregarPersona);
  document.querySelector("#selectDepartamento").addEventListener("ionChange", CargarCiudades);
  document.querySelector("#selectFiltro").addEventListener("ionChange", ListarPersonas);
}

function MostrarPagina(id) {
  OcultarPaginas();
  document.querySelector("#" + id).style.display = "flex";
}

function CerrarMenu() {
  menu.close();
}

function OcultarPaginas() {
  let paginas = document.querySelectorAll("ion-page");
  for (let i = 0; i < paginas.length; i++) {
    paginas[i].style.display = "none";
  }
}

async function Inicio() {
  idUser = localStorage.getItem("userId");
  apiKey = localStorage.getItem("apiKey");
  AgregarEventos();
  CargarOcupaciones();
  CargarDepartamentos();
  departamentos = await obtenerDepartamentos();
  ciudades = await obtenerCiudades();
  ocupaciones = await obtenerOcupaciones();
  if (location.hash === "#mapa") {
    MostrarPagina("pageMapa");
    Mapa();
  } else {
    MostrarPagina("pageListarPersonas");
    ListarPersonas();
  }
}

function CargarOcupaciones() {
  const apiKey = localStorage.getItem("apiKey");

  if (apiKey) {

    fetch("https://censo.develotion.com/ocupaciones.php", {
      method: "GET",
      headers: {
        "Content-type": "application/json",
        apikey: apiKey,
        iduser: localStorage.getItem("userId"),
      },
    })
      .then(function (response) {
        if (response.ok) {
          return response.json();
        } else {
          return Promise.reject(response);
        }
      })
      .then(function (data) {
        let html = ''

        data.ocupaciones.forEach(element => {
            html += `<ion-select-option value=${element.id}>${element.ocupacion}</ion-select-option>`
        });

        document.querySelector("#selectOcupacion").innerHTML = html
        document.querySelector("#selectFiltro").innerHTML = html + '<ion-select-option value="all">Sin filtro</ion-select-option>'

      });
  }
}

function CargarDepartamentos(){

    fetch("https://censo.develotion.com/departamentos.php", {
      method: "GET",
      headers: {
        "Content-type": "application/json",
        apikey: apiKey,
        iduser: idUser
      },
    })
      .then(function (response) {
        if (response.ok) {
          return response.json();
        } else {
          return Promise.reject(response);
        }
      })
      .then(function (data) {
        let html = ''

        data.departamentos.forEach(element => {
            html += `<ion-select-option value=${element.id}>${element.nombre}</ion-select-option>`
        });

        document.querySelector("#selectDepartamento").innerHTML = html

      });
}

function CargarCiudades(evt){
  const idDepartamento = evt.target.value;

  fetch("https://censo.develotion.com/ciudades.php?idDepartamento="+idDepartamento, {
    method: "GET",
    headers: {
      "Content-type": "application/json",
      apikey: apiKey,
      iduser: idUser
    },
  })
    .then(function (response) {
      if (response.ok) {
        return response.json();
      } else {
        return Promise.reject(response);
      }
    })
    .then(function (data) {
      let html = ''
      data.ciudades.forEach(element => {
          html += `<ion-select-option value=${element.id}>${element.nombre}</ion-select-option>`
      });

      document.querySelector("#selectCiudad").innerHTML = html

    });
}

function AgregarPersona(){
    let nombrePersona = document.querySelector("#nombreAgregar").value;
    let departamentoP = document.querySelector("#selectDepartamento").value;;
    let ciudadP = document.querySelector("#selectCiudad").value;

    let fechaNacimiento = document.querySelector("#fchNacimiento").value;
    let selectOcupacionP = document.querySelector("#selectOcupacion").value;

    document.querySelector("#errorAgregarPersona").innerHTML = ""

    if(nombrePersona && departamentoP && ciudadP && fechaNacimiento && selectOcupacionP){
      fetch("https://censo.develotion.com/personas.php", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "apikey": apiKey,
          "iduser": idUser
        },
        body: JSON.stringify({ idUsuario: idUser, nombre: nombrePersona, departamento: departamentoP, ciudad:ciudadP, fechaNacimiento:fechaNacimiento, ocupacion: selectOcupacionP }),
      }).then(function (response) {

        if (response.ok) {
          return response.json();
        } else {
          return Promise.reject(response);
        }
      }).then(function(data){

          document.querySelector("#errorAgregarPersona").innerHTML = "Persona agregada con exito"
      }).catch(function(error){

        document.querySelector("#errorAgregarPersona").innerHTML = "Error en la solicitud"
      })
    }else{
      document.querySelector("#errorAgregarPersona").innerHTML = "Todos los campos son necesarios"
    }
}

function obtenerDepartamentos(){
  return fetch("https://censo.develotion.com/departamentos.php",{
    method: "GET",
    headers: {
      "Content-type": "application/json",
      apikey: apiKey,
      iduser: idUser
    }
  }).then(function (response) {
    if (response.ok) {
      return response.json();
    } else {
      return Promise.reject(response);
    }
  }).then(function(data){
    return data.departamentos
  })
}

function obtenerCiudades(){
  return fetch("https://censo.develotion.com/ciudades.php",{
    method: "GET",
    headers: {
      "Content-type": "application/json",
      apikey: apiKey,
      iduser: idUser
    }
  }).then(function (response) {
    if (response.ok) {
      return response.json();
    } else {
      return Promise.reject(response);
    }
  }).then(function(data){
    return data.ciudades
  })
}

function obtenerOcupaciones(){
  return fetch("https://censo.develotion.com/ocupaciones.php",{
    method: "GET",
    headers: {
      "Content-type": "application/json",
      apikey: apiKey,
      iduser: idUser
    }
  }).then(function (response) {
    if (response.ok) {
      return response.json();
    } else {
      return Promise.reject(response);
    }
  }).then(function(data){
    return data.ocupaciones
  })
}

async function ListarPersonas(){

  fetch("https://censo.develotion.com/personas.php?idUsuario="+idUser,{
    method: "GET",
    headers:{
      "Content-Type": "application/json",
      "apikey": apiKey,
      "iduser": idUser
    }
  }).then(function (response) {
    if (response.ok) {
      return response.json();
    } else {
      return Promise.reject(response);
    }
  }).then(function (data) {
    //Muestra el total de censados
    const totalUsuario = data.personas.length;
    const Montevideo = data.personas.filter(function(item){
      return item.departamento == 3218
    }).length
    const RestoPais = data.personas.filter(function(item){
      return item.departamento != 3218
    }).length
    document.querySelector("#cantidadUsuario").innerHTML = "Total censados por el usuario: "+ totalUsuario;
    document.querySelector("#cantidadMontevideo").innerHTML = "Total censados Montevideo: "+ Montevideo;
    document.querySelector("#cantidadResto").innerHTML = "Total censados resto del País: "+ RestoPais;

    let html = ""
    html += '<tr><th>Nombre</th><th>Departamento</th><th>Ciudad</th><th>Fecha Nacimiento</th><th>Ocupacion</th><th>Elemento</th></tr>'
    const filtro= document.querySelector("#selectFiltro")?.value;

    data.personas.filter(function(item){
      return !filtro || item.ocupacion == filtro || filtro == "all"
    }).forEach(element => {
      const departamento = departamentos.find(function(item){return item.id==element.departamento})
      const ciudad = ciudades.find(function (item){return item.id==element.ciudad})
      const ocupacion = ocupaciones.find(function (item){return item.id==element.ocupacion})
        html += `<tr><td>${element.nombre}</td><td>${departamento?.nombre}</td><td>${ciudad?.nombre}</td><td>${element.fechaNacimiento}</td><td>${ocupacion?.ocupacion}</td><td><ion-button value="${element.id}" class="btnBorrar">Borrar</ion-button></td></tr>`
    });

    document.querySelector("#tableHTML").innerHTML = html
    // document.querySelectorAll("#btnBorrar").addEventListener("click", EliminarPersona);
    document.querySelectorAll(".btnBorrar").forEach(function (element){
      element.addEventListener("click", EliminarPersona)
    })

  });
  
}

function EliminarPersona(evt){

  const idCenso = evt.currentTarget.getAttribute("value")

  fetch("https://censo.develotion.com/personas.php?idCenso="+idCenso,{
    method: "DELETE",
    headers:{
      "Content-Type": "application/json",
      "apikey": apiKey,
      "iduser": idUser
    }
  }).then(function (response) {
    if (response.ok) {
      document.querySelector("#msgListar").innerHTML = "Persona borrada con éxito"
      ListarPersonas()
    } else {
      return Promise.reject(response);
    }
  })
}

let mapa, marcadores;
async function Mapa() {
  if (!mapa) {
    mapa = L.map("map").fitBounds([[-35.1, -58.5], [-30.1, -53.2]]);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: "&copy; OpenStreetMap" }).addTo(mapa);
    marcadores = L.layerGroup().addTo(mapa);
  }
  setTimeout(() => {
    mapa.invalidateSize();
    mapa.fitBounds([[-35.1, -58.5], [-30.1, -53.2]]);
  }, 300);
  const { personas } = await (await fetch("https://censo.develotion.com/personas.php?idUsuario=" + idUser)).json();
  marcadores.clearLayers();
  ciudades.forEach((ciudad) => {
    const cantidad = personas.filter((p) => p.ciudad == ciudad.id).length;
    if (cantidad > 0) {
      L.circleMarker([ciudad.latitud, ciudad.longitud], { radius: 8 + cantidad * 3, color: "#3880ff", fillOpacity: 0.5 })
        .bindPopup(ciudad.nombre + ": " + cantidad + (cantidad === 1 ? " persona censada" : " personas censadas"))
        .addTo(marcadores);
    }
  });
}

// function cantidadCensados(){
//   fetch("https://censo.develotion.com/totalCensados.php",{
//     method: "GET",
//     headers:{
//       "Content-Type": "application/json",
//       "apikey": apiKey,
//       "iduser": idUser
//     }
//   }).then(function (response) {
//     if (response.ok) {
//       return response.json();
//     } else {
//       throw new Error("Error al obtener censados")
//     }
//     }).then(function (data){
//       const totalCensados = data.total
//       // document.querySelector("#cantidadResto").innerHTML = "Total censados: "+ totalCensados;
//     })
// }