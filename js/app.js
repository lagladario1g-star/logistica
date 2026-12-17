const nodos = [];   // nombres
const matriz = [];  // matriz de adyacencia (0 = sin conexión)
const $ = id => document.getElementById(id);

// Devuelve el índice del nodo; si no existe, lo crea y agranda la matriz
function indice(nombre) {
  let i = nodos.findIndex(n => n.toLowerCase() === nombre.toLowerCase());
  if (i >= 0) return i;
  nodos.push(nombre);
  matriz.forEach(fila => fila.push(0));
  matriz.push(Array(nodos.length).fill(0));
  return nodos.length - 1;
}

function nuevaConexion() {
  const div = document.createElement('div');
  div.className = 'row g-2 mb-2 conexion';
  div.innerHTML = `
    <div class="col-7"><input class="form-control destino" placeholder="Conexión" aria-label="Conexión"></div>
    <div class="col-3"><input class="form-control peso" type="number" min="0.1" step="any" placeholder="Peso" aria-label="Peso"></div>
    <div class="col-2"><button type="button" class="btn btn-outline-danger w-100" aria-label="Quitar">×</button></div>`;
  div.querySelector('button').onclick = () => div.remove();
  $('conexiones').appendChild(div);
}

function avisar(texto, ok) {
  $('aviso').textContent = texto;
  $('aviso').className = 'mt-2 ' + (ok ? 'text-success' : 'text-danger');
}

$('formNodo').onsubmit = e => {
  e.preventDefault();
  const nombre = $('nombre').value.trim();
  if (!nombre) return avisar('Escribe el nombre del nodo.');

  const lista = [];
  for (const fila of document.querySelectorAll('.conexion')) {
    const destino = fila.querySelector('.destino').value.trim();
    const peso = Number(fila.querySelector('.peso').value);
    if (!destino && !peso) continue;               // fila vacía
    if (!destino || !(peso > 0)) return avisar('Cada conexión necesita nombre y un peso mayor que 0.');
    if (destino.toLowerCase() === nombre.toLowerCase()) return avisar('Un nodo no puede conectarse consigo mismo.');
    lista.push({ destino, peso });
  }

  const a = indice(nombre);
  lista.forEach(({ destino, peso }) => {
    const b = indice(destino);
    matriz[a][b] = matriz[b][a] = peso;            // ida y vuelta
  });

  e.target.reset();
  $('conexiones').innerHTML = '';
  nuevaConexion();
  avisar(`Nodo "${nombre}" guardado.`, true);
  mostrarDatos();
};

function mostrarDatos() {
  $('tabla').innerHTML = '';
  nodos.forEach((nombre, i) => {
    const tr = $('tabla').insertRow();
    const c1 = tr.insertCell(), c2 = tr.insertCell();
    c1.className = c2.className = 'p-3';           // espacio interno (Bootstrap)
    const caja = document.createElement('div');
    caja.className = 'd-flex justify-content-between align-items-center gap-2';
    const texto = document.createElement('span');
    texto.textContent = '• ' + nombre;
    const x = document.createElement('button');
    x.type = 'button';
    x.className = 'btn btn-sm btn-outline-danger';
    x.textContent = '×';
    x.setAttribute('aria-label', 'Eliminar nodo ' + nombre);
    x.title = 'Eliminar nodo';
    x.onclick = () => eliminarNodo(i);
    caja.append(texto, x);
    c1.appendChild(caja);
    c2.textContent = matriz[i]
      .map((p, j) => p ? `${nodos[j]} (${p})` : null)
      .filter(Boolean).join(', ') || 'Sin conexiones';
  });
  if (!nodos.length) $('tabla').innerHTML = '<tr><td colspan="2" class="p-3">Aún no hay nodos. Agrega el primero.</td></tr>';

  for (const id of ['inicio', 'fin']) {
    const sel = $(id), actual = sel.value;
    sel.replaceChildren(new Option('Selecciona…', ''), ...nodos.map((n, i) => new Option(n, i)));
    sel.value = actual;
  }
  $('directa').textContent = $('mejor').textContent = '—';
}

// Elimina un nodo y todas sus conexiones. Los demás nodos se conservan (aunque queden sin conexiones)
function eliminarNodo(i) {
  const nombre = nodos[i];
  if (!confirm(`¿Eliminar el nodo "${nombre}" y todas sus conexiones?`)) return;

  // Recordar la selección de Búsqueda por nombre, porque los índices se corren
  const guardados = ['inicio', 'fin'].map(id => $(id).value === '' ? null : nodos[$(id).value]);

  nodos.splice(i, 1);                 // quita el nodo
  matriz.splice(i, 1);                // quita su fila
  matriz.forEach(fila => fila.splice(i, 1));  // quita su columna (las conexiones hacia él)

  mostrarDatos();
  ['inicio', 'fin'].forEach((id, k) => {
    const pos = guardados[k] === null ? -1 : nodos.indexOf(guardados[k]);
    $(id).value = pos >= 0 ? pos : '';
  });
  avisar(`Nodo "${nombre}" eliminado.`, true);
}

// Algoritmo de Dijkstra sobre la matriz de adyacencia
function dijkstra(origen, destino) {
  const dist = nodos.map(() => Infinity);
  const previo = nodos.map(() => null);
  const visitado = new Set();
  dist[origen] = 0;

  while (visitado.size < nodos.length) {
    let u = -1;
    dist.forEach((d, i) => { if (!visitado.has(i) && (u < 0 || d < dist[u])) u = i; });
    if (dist[u] === Infinity || u === destino) break;
    visitado.add(u);
    matriz[u].forEach((peso, v) => {
      if (peso && dist[u] + peso < dist[v]) {
        dist[v] = dist[u] + peso;
        previo[v] = u;
      }
    });
  }

  if (dist[destino] === Infinity) return null;
  const camino = [];
  for (let n = destino; n !== null; n = previo[n]) camino.unshift(nodos[n]);
  return { camino, total: +dist[destino].toFixed(2) };
}

$('buscar').onclick = () => {
  const a = $('inicio').value, b = $('fin').value;
  if (a === '' || b === '' || a === b) {
    $('directa').textContent = $('mejor').textContent = 'Elige dos nodos diferentes.';
    return;
  }
  const directo = matriz[a][b];
  $('directa').textContent = directo ? `${nodos[a]} - ${nodos[b]} (${directo})` : 'No existe';
  const ruta = dijkstra(Number(a), Number(b));
  $('mejor').textContent = ruta ? `${ruta.camino.join(' - ')} (${ruta.total})` : 'No existe';
};

$('otra').onclick = nuevaConexion;
nuevaConexion();
mostrarDatos();

// Al elegir una sección del menú, se resalta un ratito
document.querySelectorAll('#menu .nav-link').forEach(enlace => {
  enlace.addEventListener('click', () => {
    const seccion = document.querySelector(enlace.getAttribute('href'));
    seccion.classList.remove('resaltada');
    void seccion.offsetWidth;                       // reinicia la animación si se repite
    seccion.classList.add('resaltada');
    setTimeout(() => seccion.classList.remove('resaltada'), 2200);
  });
});
