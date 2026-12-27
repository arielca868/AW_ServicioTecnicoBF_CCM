let buscar = document.getElementById("buscar");
let formulario = document.getElementById("formulario");
let tabla = document.querySelector("table");
let nuevo = document.querySelector("a.btn");   
let filaEditar = null;                         

// Buscar
buscar.addEventListener("input", function () {
    let texto = buscar.value.toLowerCase();

    for (let i = 1; i < tabla.rows.length; i++) {
        if (tabla.rows[i].textContent.toLowerCase().includes(texto)) {
            tabla.rows[i].style.display = "";
        } else {
            tabla.rows[i].style.display = "none";
        }
    }
});

// Nuevo usuario
nuevo.addEventListener("click", function () {
    filaEditar = null;
    formulario.reset();
});

// Editar
tabla.addEventListener("click", function (evento) {
    if (evento.target.textContent === "Editar") {
        filaEditar = evento.target.closest("tr");   // la fila del enlace

        document.getElementById("nombre").value = filaEditar.cells[0].textContent;
        document.getElementById("usuario").value = filaEditar.cells[1].textContent;
        document.getElementById("rol").value = filaEditar.cells[2].textContent;
        document.getElementById("estado").value = filaEditar.cells[3].textContent;
    }
});

// Guardar
formulario.addEventListener("submit", function (evento) {
    evento.preventDefault();

    let fila = filaEditar;

    if (fila === null) {                 
        fila = tabla.insertRow();
        for (let i = 0; i < 5; i++) {
            fila.insertCell();
        }
        fila.cells[4].innerHTML = '<a href="#formulario">Editar</a>';
    }

    fila.cells[0].textContent = document.getElementById("nombre").value;
    fila.cells[1].textContent = document.getElementById("usuario").value;
    fila.cells[2].textContent = document.getElementById("rol").value;
    fila.cells[3].textContent = document.getElementById("estado").value;

    filaEditar = null;
    formulario.reset();
    window.location.hash = "";          
});