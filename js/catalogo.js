let formulario = document.getElementById("formulario");
let tablas = document.querySelectorAll("table");      // 0: servicios, 1: repuestos
let tipo = formulario.querySelector("select");
let nombre = formulario.querySelector('input[type="text"]');
let [precio, stock] = formulario.querySelectorAll('input[type="number"]');
let filaEditar = null;

// Nuevo ítem
document.querySelector("a.btn").addEventListener("click", () => {
    filaEditar = null;
    formulario.reset();
});

// Editar
tablas.forEach((tabla, i) => {
    tabla.addEventListener("click", (evento) => {
        if (evento.target.textContent !== "Editar") return;

        filaEditar = evento.target.closest("tr");
        let celdas = filaEditar.cells;
        let esRepuesto = i === 1;

        formulario.reset();
        tipo.value = esRepuesto ? "Repuesto" : "Servicio";
        nombre.value = celdas[0].textContent;
        stock.value = esRepuesto ? celdas[1].textContent : "";
        precio.value = celdas[esRepuesto ? 2 : 1].textContent.replace("$", "");
    });
});

// Guardar
formulario.addEventListener("submit", (evento) => {
    evento.preventDefault();

    let esRepuesto = tipo.value === "Repuesto";
    let destino = tablas[esRepuesto ? 1 : 0];
    let fila = filaEditar;

    // Fila nueva, o el ítem cambió de tipo
    if (fila === null || fila.closest("table") !== destino) {
        if (fila !== null) fila.remove();
        fila = destino.insertRow();
    }

    let datos = [nombre.value];
    if (esRepuesto) datos.push(stock.value || "0");
    datos.push("$" + Number(precio.value).toFixed(2));

    fila.textContent = "";
    datos.forEach((dato) => fila.insertCell().textContent = dato);
    fila.insertCell().innerHTML = '<a href="#formulario">Editar</a>';

    filaEditar = null;
    formulario.reset();
    window.location.hash = "";
});