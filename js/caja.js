// Datos de ejemplo guardados en el navegador (no hay base de datos en esta entrega)
const $ = (s) => document.querySelector(s);
const $$ = (s) => document.querySelectorAll(s);
const leer = (k, def) => JSON.parse(localStorage.getItem(k)) ?? def;
const guardar = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const dinero = (n) => "$" + Number(n).toFixed(2);
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const hoy = () => new Date().toLocaleDateString("en-CA");
const id = new URLSearchParams(location.search).get("id");

const ORDENES = [
    { id: "OS-001", cliente: "Ana Torres", equipo: "Laptop HP", servicio: "Mantenimiento", detalle: "Limpieza y cambio de pasta térmica", total: 25 },
    { id: "OS-002", cliente: "Luis Mero", equipo: "Impresora Epson", servicio: "Reparación", detalle: "Cambio de rodillos", total: 38.5 },
    { id: "OS-003", cliente: "Rosa Vera", equipo: "PC de escritorio", servicio: "Formateo", detalle: "Instalación de sistema y programas", total: 20 }
];
let clientes = leer("clientes", [
    { nombre: "Ana Torres", cedula: "1200000001", correo: "ana@correo.com", telefono: "0990000001", direccion: "Quevedo" },
    { nombre: "Luis Mero", cedula: "1200000002", correo: "luis@correo.com", telefono: "0990000002", direccion: "Quevedo" }
]);
const facturas = leer("facturas", []);

const CAMPOS = [["nombre", "Nombres y apellidos", "text"], ["cedula", "Cédula o RUC", "text"], ["correo", "Correo electrónico", "email"], ["telefono", "Teléfono", "tel"], ["direccion", "Dirección", "text"]];

// Formulario de cliente reutilizado en registro, facturación y edición
function formulario(form, datos, boton, alGuardar) {
    form.innerHTML = CAMPOS.map(([n, etq, tipo]) =>
        `<label class="campo">${etq}<input name="${n}" type="${tipo}" value="${esc(datos[n] ?? "")}" required ${n === "cedula" ? 'pattern="\\d{10}(\\d{3})?" title="10 dígitos (cédula) o 13 (RUC)"' : ""}></label>`
    ).join("") + `<p>Los datos quedarán guardados en el sistema para futuras visitas.</p><button class="btn">${boton}</button>`;
    form.hidden = false;
    form.onsubmit = (e) => {
        e.preventDefault();
        const c = Object.fromEntries(new FormData(form));
        const i = clientes.findIndex((x) => x.cedula === (datos.cedula || c.cedula));
        if (i >= 0) clientes[i] = c; else clientes.push(c);
        guardar("clientes", clientes);
        alGuardar(c);
    };
}
const coincide = (c, q) => (c.nombre + " " + c.cedula).toLowerCase().includes(q.trim().toLowerCase());

// Pantalla 10
if ($("#ordenes")) {
    const pendientes = ORDENES.filter((o) => !facturas.some((f) => f.orden.id === o.id));
    $("#ordenes").innerHTML = pendientes.map((o) =>
        `<tr><td>${o.id}</td><td>${o.cliente}</td><td>${o.equipo}</td><td>${o.servicio}</td><td>${dinero(o.total)}</td><td><a class="btn" href="cobro.html?id=${o.id}">Cobrar</a></td></tr>`
    ).join("") || '<tr><td colspan="6">No hay órdenes por cobrar.</td></tr>';
}

// Pantalla 11
if ($("#resumen")) {
    const orden = ORDENES.find((o) => o.id === id);
    if (!orden || facturas.some((f) => f.orden.id === id)) location.replace("ordenes.html");
    else cobro(orden);
}
function cobro(orden) {
    let cliente = null, facturarA = null;
    $("#resumen").innerHTML = `<h2>Orden ${orden.id}</h2><p><b>${orden.servicio}</b><br>${orden.detalle}</p><p>${orden.equipo}</p><p class="total">${dinero(orden.total)}</p>`;
    const ir = (n) => {
        $$(".paso").forEach((s, i) => (s.hidden = i !== n));
        $$(".pasos li").forEach((li, i) => i === n ? li.setAttribute("aria-current", "step") : li.removeAttribute("aria-current"));
    };
    const elegir = (c) => { cliente = c; $("#elegido").textContent = "Cliente seleccionado: " + c.nombre; };
    ir(0);
    $("#buscar").oninput = (e) => {
        const q = e.target.value;
        const res = q.trim() ? clientes.filter((c) => coincide(c, q)) : [];
        $("#resultados").innerHTML = res.map((c) => `<li><button type="button" class="btn btn-sec" data-c="${esc(c.cedula)}">${esc(c.nombre)}, ${esc(c.cedula)}</button></li>`).join("") || (q.trim() ? "<li>No se encontró el cliente. Puede registrarlo.</li>" : "");
    };
    $("#resultados").onclick = (e) => { const c = clientes.find((x) => x.cedula === e.target.dataset.c); if (c) elegir(c); };
    $("#nuevo").onclick = () => formulario($("#registro"), {}, "Guardar cliente", (c) => { elegir(c); $("#registro").hidden = true; });
    $("#sig1").onclick = () => cliente ? ir(1) : ($("#elegido").textContent = "Seleccione o registre un cliente para continuar.");
    const conDatos = () => $("[name=tipo]:checked").value === "datos";
    const mostrarDatos = () => {
        if (conDatos()) formulario($("#datos"), cliente, "Guardar datos y continuar", (c) => { cliente = facturarA = c; ir(2); });
        else $("#datos").hidden = true;
        $("#sig2").hidden = conDatos();
    };
    $$("[name=tipo]").forEach((r) => (r.onchange = mostrarDatos));
    $("#sig2").onclick = () => { facturarA = null; ir(2); };
    $$("[data-ir]").forEach((b) => (b.onclick = () => ir(Number(b.dataset.ir))));

    const calcular = () => {
        const efectivo = $("#forma").value === "Efectivo";
        $("#monto").readOnly = !efectivo;
        if (!efectivo) $("#monto").value = orden.total.toFixed(2);
        $("#cambio").textContent = dinero(Math.max(0, $("#monto").value - orden.total));
        $("#aviso").textContent = "";
    };
    $("#forma").onchange = () => { $("#monto").value = ""; calcular(); };
    $("#monto").oninput = calcular;
    $("#pago").onsubmit = (e) => {
        e.preventDefault();
        const monto = Number($("#monto").value);
        if (monto < orden.total) return ($("#aviso").textContent = "El monto recibido no cubre el total.");
        const num = "F-" + String(facturas.length + 1).padStart(4, "0");
        facturas.push({ num, fecha: hoy(), orden, cliente: facturarA, forma: $("#forma").value, monto });
        guardar("facturas", facturas);
        location.href = `factura.html?id=${num}&nuevo=1`;
    };
}

// Pantalla 12
if ($("#factura")) {
    const f = facturas.find((x) => x.num === id) ?? facturas.at(-1);
    if (!f) {
        $("#factura").textContent = "Aún no hay facturas registradas.";
        $(".acciones").hidden = true;
    } else {
        const c = f.cliente;
        if (location.search.includes("nuevo")) $("#mensaje").textContent = "Pago registrado correctamente.";
        $("#factura").innerHTML = `<h2>Servicio Técnico BF</h2><p>Factura ${f.num}<br>Fecha: ${f.fecha}</p>
            <p><b>Cliente:</b> ${c ? `${esc(c.nombre)}<br>Cédula/RUC: ${esc(c.cedula)}<br>${esc(c.direccion)}<br>${esc(c.correo)}` : "Consumidor final"}</p>
            <table><tr><th>Servicio</th><th>Detalle</th><th>Total</th></tr><tr><td>${f.orden.servicio}</td><td>${f.orden.detalle} (${f.orden.equipo})</td><td>${dinero(f.orden.total)}</td></tr></table>
            <p class="total">Total: ${dinero(f.orden.total)}</p><p>${f.forma}. Recibido ${dinero(f.monto)}, cambio ${dinero(f.monto - f.orden.total)}</p>`;
        $("#imprimir").onclick = () => print();
        $("#enviar").onclick = () => ($("#mensaje").textContent = c ? `Envío simulado a ${c.correo}.` : "Consumidor final no tiene correo registrado.");
    }
}

// Pantalla 13
if ($("#clientes")) {
    const pintar = () => ($("#clientes").innerHTML = clientes.filter((c) => coincide(c, $("#filtro").value)).map((c) =>
        `<tr><td>${esc(c.nombre)}</td><td>${esc(c.cedula)}</td><td>${esc(c.telefono)}</td><td>${esc(c.correo)}</td><td><button type="button" class="btn btn-sec" data-c="${esc(c.cedula)}">Ver o editar</button></td></tr>`
    ).join("") || '<tr><td colspan="5">No hay clientes que coincidan.</td></tr>');
    $("#filtro").oninput = pintar;
    $("#clientes").onclick = (e) => {
        const c = clientes.find((x) => x.cedula === e.target.dataset.c);
        if (!c) return;
        formulario($("#editar"), c, "Guardar cambios", () => { $("#editar").hidden = true; pintar(); });
        $("#editar input").focus();
    };
    pintar();
}

// Pantalla 14
if ($("#historial")) {
    const delDia = facturas.filter((f) => f.fecha === hoy());
    const suma = (l) => dinero(l.reduce((t, f) => t + f.orden.total, 0));
    $("#cierre").innerHTML = [["Cobros", delDia.length], ...["Efectivo", "Transferencia", "Tarjeta"].map((p) => [p, suma(delDia.filter((f) => f.forma === p))]), ["Total del día", suma(delDia)]]
        .map(([t, v]) => `<div class="tarjeta">${t}<p class="total">${v}</p></div>`).join("");
    const pintar = () => ($("#historial").innerHTML = facturas.filter((f) =>
        (!$("#fecha").value || f.fecha === $("#fecha").value) && (!$("#fpago").value || f.forma === $("#fpago").value)
    ).map((f) => `<tr><td>${f.num}</td><td>${f.fecha}</td><td>${esc(f.cliente?.nombre ?? "Consumidor final")}</td><td>${f.forma}</td><td>${dinero(f.orden.total)}</td><td><a href="factura.html?id=${f.num}">Ver factura</a></td></tr>`
    ).join("") || '<tr><td colspan="6">No hay cobros con ese filtro.</td></tr>');
    $("#fecha").oninput = $("#fpago").onchange = pintar;
    pintar();
}

// Consumo de API pública (JSONPlaceholder)
if ($("#cargar")) {
    $("#cargar").onclick = async () => {
        $("#cargar").disabled = true;
        $("#estado").textContent = "Cargando...";
        try {
            const respuesta = await fetch("https://jsonplaceholder.typicode.com/users");
            if (!respuesta.ok) throw new Error(respuesta.status);
            const usuarios = await respuesta.json();
            $("#tarjetas").innerHTML = usuarios.map((u) =>
                `<article class="tarjeta"><h3>${esc(u.name)}</h3><p>${esc(u.email)}</p><p>${esc(u.phone)}</p></article>`
            ).join("");
            $("#estado").textContent = `Se cargaron ${usuarios.length} clientes de ejemplo.`;
        } catch {
            $("#estado").textContent = "No se pudieron cargar los datos. Revise su conexión e intente de nuevo.";
        } finally {
            $("#cargar").disabled = false;
        }
    };
}
