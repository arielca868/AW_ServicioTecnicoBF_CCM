// Datos de ejemplo guardados en el navegador (no hay base de datos en esta entrega)
const $ = (s) => document.querySelector(s);
const ESTADOS = ["Recibido", "En diagnóstico", "En reparación", "Listo para entrega", "Entregado"];
const dinero = (n) => "$" + Number(n).toFixed(2);
const hoy = () => new Date().toLocaleDateString("en-CA");
const fecha = (f) => f.split("-").reverse().join("/");
// Evita que lo escrito por el usuario se interprete como HTML
const esc = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const etiqueta = (e) => `<span class="estado">${e}</span>`;

const EJEMPLOS = [
    { id: "OS-001", fecha: "2026-12-21", cliente: "Ana Torres", telefono: "0990000001", tipo: "Laptop", marca: "HP", modelo: "", accesorios: "Cargador", falla: "Se calienta", servicio: "Mantenimiento", detalle: "Limpieza y cambio de pasta térmica", total: 25, estado: "Listo para entrega", tecnico: "Carlos Vera" },
    { id: "OS-002", fecha: "2026-12-22", cliente: "Luis Mero", telefono: "0990000002", tipo: "Impresora", marca: "Epson", modelo: "", accesorios: "", falla: "No toma el papel", servicio: "Reparación", parte: "Rodillos", detalle: "Cambio de rodillos", total: 38.5, estado: "Listo para entrega", tecnico: "Carlos Vera" },
    { id: "OS-003", fecha: "2026-12-23", cliente: "Rosa Vera", telefono: "0990000003", tipo: "PC de escritorio", marca: "Genérica", modelo: "", accesorios: "", falla: "Sistema muy lento", servicio: "Mantenimiento", detalle: "Instalación de sistema y programas", total: 20, estado: "Listo para entrega", tecnico: "Carlos Vera" },
    { id: "OS-004", fecha: "2026-12-24", cliente: "Pedro Loor", telefono: "0990000004", tipo: "Celular", marca: "Samsung", modelo: "A15", accesorios: "", falla: "Pantalla rota", servicio: "Reemplazo de pieza", repuesto: "Pantalla", detalle: "Cambio de pantalla", costo: 35, mano: 10, total: 45, estado: "En reparación", tecnico: "Carlos Vera" },
    { id: "OS-005", fecha: "2026-12-18", cliente: "María Cedeño", telefono: "0990000005", tipo: "Consola de videojuegos", marca: "Sony", modelo: "PS4", accesorios: "Un control", falla: "No enciende", servicio: "Reparación", parte: "Fuente de poder", detalle: "Reparación de la fuente", total: 40, estado: "Entregado", tecnico: "Carlos Vera" }
];

const ordenes = JSON.parse(localStorage.getItem("bf_ordenes")) ?? EJEMPLOS;
const guardar = () => localStorage.setItem("bf_ordenes", JSON.stringify(ordenes));

// Pantalla 7: lista de órdenes
if ($("#lista")) {
    const pintar = () => {
        const texto = $("#buscar").value.trim().toLowerCase();
        const filas = ordenes.filter((o) =>
            (o.id + " " + o.cliente).toLowerCase().includes(texto) &&
            (!$("#festado").value || o.estado === $("#festado").value) &&
            (!$("#fequipo").value || o.tipo === $("#fequipo").value));

        $("#lista").innerHTML = filas.map((o) =>
            `<tr><td>${o.id}</td><td>${esc(o.cliente)}</td><td>${o.tipo} ${esc(o.marca)}</td><td>${o.servicio}</td>
             <td>${etiqueta(o.estado)}</td><td>${fecha(o.fecha)}</td><td><a href="orden.html?id=${o.id}">Ver detalle</a></td></tr>`
        ).join("") || '<tr><td colspan="7">No hay órdenes con ese filtro.</td></tr>';
    };
    $("#buscar").oninput = $("#festado").onchange = $("#fequipo").onchange = pintar;
    pintar();
}

// Pantalla 8: nueva orden
if ($("#orden")) {
    const form = $("#orden");
    const variante = () => document.querySelector(`.variante[data-servicio="${form.servicio.value}"]`);
    const valor = (nombre) => variante().querySelector(`[name=${nombre}]`)?.value ?? "";
    const total = () => form.servicio.value === "Reemplazo de pieza"
        ? Number(valor("costo")) + Number(valor("mano"))
        : Number(valor("precio"));

    const actualizar = () => {
        // El mantenimiento solo aplica a laptop, PC e impresora
        const sinMantenimiento = ["Consola de videojuegos", "Celular"].includes($("#tipo").value);
        form.servicio[0].disabled = sinMantenimiento;
        if (sinMantenimiento && form.servicio[0].checked) form.servicio[2].checked = true;
        $("#aviso").textContent = sinMantenimiento ? "El mantenimiento solo aplica a laptop, PC de escritorio e impresora." : "";

        // Solo se muestra (y se valida) el bloque del servicio elegido
        document.querySelectorAll(".variante").forEach((v) => (v.hidden = v.disabled = v !== variante()));
        $("#total").textContent = dinero(total());
    };
    form.oninput = form.onchange = actualizar;
    actualizar();

    form.onsubmit = (e) => {
        e.preventDefault();
        const datos = new FormData(form);
        const numero = Math.max(0, ...ordenes.map((o) => Number(o.id.slice(3)))) + 1;
        const orden = Object.fromEntries(datos);
        orden.id = "OS-" + String(numero).padStart(3, "0");
        orden.fecha = hoy();
        orden.estado = "Recibido";
        orden.tecnico = "Carlos Vera";
        orden.trabajos = datos.getAll("trabajos").join(", ");
        orden.detalle = valor("descripcion");
        orden.total = total();
        ordenes.push(orden);
        guardar();
        location.href = `orden.html?id=${orden.id}&nueva=1`;
    };
}

// Pantalla 9: detalle de orden
if ($("#linea")) {
    const parametros = new URLSearchParams(location.search);
    const orden = ordenes.find((o) => o.id === parametros.get("id")) ?? ordenes[0];
    const lista = (pares) => pares.filter(([, v]) => v)
        .map(([t, v]) => `<dt>${t}</dt><dd>${esc(v)}</dd>`).join("");

    const pintar = () => {
        const actual = ESTADOS.indexOf(orden.estado);
        $("#linea").innerHTML = ESTADOS.map((e, i) =>
            `<li class="${i < actual ? "hecho" : ""}" ${i === actual ? 'aria-current="step"' : ""}>${e}</li>`).join("");
        $("#lista-notas").innerHTML = (orden.notas ?? []).map((n) => `<li>${esc(n)}</li>`).join("") || "<li>Sin notas todavía.</li>";
        $("#estado").value = orden.estado;
    };

    $("#titulo").textContent = "Orden " + orden.id;
    if (parametros.has("nueva")) $("#mensaje").textContent = "Orden guardada correctamente.";
    $("#datos").innerHTML = lista([["Cliente", orden.cliente], ["Teléfono", orden.telefono], ["Equipo", `${orden.tipo} ${orden.marca} ${orden.modelo}`],
        ["Accesorios entregados", orden.accesorios], ["Falla reportada", orden.falla], ["Observaciones", orden.observaciones]]);
    $("#trabajo").innerHTML = lista([["Tipo de servicio", orden.servicio], ["Trabajos", orden.trabajos], ["Parte reparada", orden.parte],
        ["Repuesto usado", orden.repuesto], ["Descripción", orden.detalle],
        ["Costo del repuesto", orden.costo && dinero(orden.costo)], ["Mano de obra", orden.mano && dinero(orden.mano)],
        ["Fecha de ingreso", fecha(orden.fecha)], ["Técnico", orden.tecnico]]);
    $("#total").textContent = "Total: " + dinero(orden.total);

    $("#cambiar").onsubmit = (e) => {
        e.preventDefault();
        orden.estado = $("#estado").value;
        guardar();
        pintar();
        $("#mensaje").textContent = "Estado actualizado a: " + orden.estado + ".";
    };
    $("#notas").onsubmit = (e) => {
        e.preventDefault();
        const nota = $("#nota").value.trim();
        if (!nota) return;
        (orden.notas ??= []).push(nota);
        guardar();
        pintar();
        $("#nota").value = "";
    };
    pintar();
}

// Pantalla 6: reportes
if ($("#reporte")) {
    [...new Set(ordenes.map((o) => o.tecnico))].forEach((t) => $("#ftecnico").add(new Option(t)));

    const pintar = () => {
        const filas = ordenes.filter((o) =>
            (!$("#desde").value || o.fecha >= $("#desde").value) &&
            (!$("#hasta").value || o.fecha <= $("#hasta").value) &&
            (!$("#ftecnico").value || o.tecnico === $("#ftecnico").value) &&
            (!$("#fservicio").value || o.servicio === $("#fservicio").value));
        const suma = (l) => dinero(l.reduce((t, o) => t + o.total, 0));

        $("#cantidad").textContent = filas.length;
        $("#ingresos").textContent = suma(filas.filter((o) => o.estado === "Entregado"));
        $("#pendiente").textContent = suma(filas.filter((o) => o.estado !== "Entregado"));
        $("#reporte").innerHTML = filas.map((o) =>
            `<tr><td>${o.id}</td><td>${fecha(o.fecha)}</td><td>${esc(o.cliente)}</td><td>${o.tecnico}</td><td>${o.servicio}</td><td>${etiqueta(o.estado)}</td><td>${dinero(o.total)}</td></tr>`
        ).join("") || '<tr><td colspan="7">No hay órdenes con ese filtro.</td></tr>';
    };
    $("#filtros").onchange = pintar;
    $("#filtros").onreset = () => setTimeout(pintar);
    pintar();
}
