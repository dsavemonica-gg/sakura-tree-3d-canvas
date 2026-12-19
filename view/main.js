(function () {
  const relojEl = document.getElementById("reloj");
  const vientoEl = document.getElementById("estadoViento");
  const panelEl = document.getElementById("panel");

  Render3D.inicializar("escena");
  const componentes = [Cesped3D, Estanque3D, Farol3D, Rosas3D, Arbol3D];

  const estado = {
    nivelSuelo: -155,
    mostrarVertices: false,
    progreso: 0,
    tiempo: 0,
    dt: 0,

    // Reloj de 24h (inicia a las 15:30 para ver tarde -> atardecer -> noche)
    hora: 15.5,
    horaObjetivo: null,

    // Viento aleatorio
    vientoFuerza: 0.25,
    vientoObj: 0.25,
    vientoAng: 0.4,
    vientoAngObj: 0.4,
    vientoTimer: 3.0,
    vientoFase: 0,
    vientoX: 0,
    vientoZ: 0,

    // Iluminación y cielo calculados
    dirLuz: { x: 0.4, y: 0.8, z: 0.3 },
    factorDia: 1,
    factorNoche: 0,
    factorAtardecer: 0,
    intensidadFarol: 0,
    solPos: { x: 0, y: 500, z: 0 },
    lunaPos: { x: 0, y: -500, z: 0 },
    cielo: { arriba: "#1e3a8a", medio: "#3b82f6", horizonte: "#93c5fd" }
  };

  function lerpColorRGB(c1, c2, t) {
    const r = Math.round(c1[0] + (c2[0] - c1[0]) * t);
    const g = Math.round(c1[1] + (c2[1] - c1[1]) * t);
    const b = Math.round(c1[2] + (c2[2] - c1[2]) * t);
    return `rgb(${r}, ${g}, ${b})`;
  }

  function mezclarCielo(tDia, tAtardecer) {
    const dia = { arriba: [29, 78, 216], medio: [59, 130, 246], horizonte: [147, 197, 253] };
    const ocaso = { arriba: [49, 16, 66], medio: [190, 24, 93], horizonte: [249, 115, 22] };
    const noche = { arriba: [2, 6, 23], medio: [15, 23, 42], horizonte: [30, 27, 75] };

    const mezcla = (clave) => {
      const base = [
        noche[clave][0] + (dia[clave][0] - noche[clave][0]) * tDia,
        noche[clave][1] + (dia[clave][1] - noche[clave][1]) * tDia,
        noche[clave][2] + (dia[clave][2] - noche[clave][2]) * tDia
      ];
      return lerpColorRGB(base, ocaso[clave], tAtardecer * 0.78);
    };

    return { arriba: mezcla("arriba"), medio: mezcla("medio"), horizonte: mezcla("horizonte") };
  }

  function actualizarRelojYClima(dt) {
    // 1. Avance del reloj (natural o transición suave hacia Día/Noche)
    if (estado.horaObjetivo !== null) {
      let diff = estado.horaObjetivo - estado.hora;
      if (diff < 0) diff += 24;
      const paso = dt * 4.5; // Transición natural y fluida
      if (diff <= paso || diff > 23.8) {
        estado.hora = estado.horaObjetivo;
        estado.horaObjetivo = null;
      } else {
        estado.hora = (estado.hora + paso) % 24;
      }
    } else {
      // Reloj natural continuo (1 hora cada ~6 segundos)
      estado.hora = (estado.hora + dt * 0.16) % 24;
    }

    // 2. Posición solar y lunar según la hora
    const angSol = ((estado.hora - 6) / 24) * Math.PI * 2;
    const altSol = Math.sin(angSol);
    const cosSol = Math.cos(angSol);

    estado.solPos = { x: cosSol * 2200, y: altSol * 2200, z: 750 };
    estado.lunaPos = { x: -cosSol * 2200, y: -altSol * 2200, z: -750 };

    estado.factorDia = Math.max(0, Math.min(1, (altSol + 0.22) / 0.52));
    estado.factorNoche = 1 - estado.factorDia;
    estado.factorAtardecer = Math.max(0, 1 - Math.abs(altSol) * 3.4);

    // El farol se enciende solo cuando oscurece
    estado.intensidadFarol = Math.max(0, Math.min(1, (0.14 - altSol) / 0.28));

    // Dirección de la luz principal (sol de día, luna de noche)
    const fuente = altSol >= 0 ? estado.solPos : estado.lunaPos;
    const mag = Math.hypot(fuente.x, fuente.y, fuente.z) || 1;
    estado.dirLuz = { x: fuente.x / mag, y: Math.max(0.2, fuente.y / mag), z: fuente.z / mag };
    estado.cielo = mezclarCielo(estado.factorDia, estado.factorAtardecer);

    // Actualizar texto del reloj
    const hh = Math.floor(estado.hora);
    const mm = Math.floor((estado.hora - hh) * 60);
    const strHora = `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
    let icono = "☀️ Día";
    if (estado.factorNoche > 0.75) icono = "🌙 Noche";
    else if (estado.factorAtardecer > 0.35) icono = hh < 12 ? "🌅 Amanecer" : "🌇 Atardecer";
    relojEl.textContent = `${icono} · ${strHora}`;

    // 3. Viento aleatorio con pausas de calma y ráfagas
    estado.vientoTimer -= dt;
    if (estado.vientoTimer <= 0) {
      estado.vientoTimer = 2.5 + Math.random() * 4.5;
      // Alternar entre calma y ráfagas aleatorias
      estado.vientoObj = Math.random() < 0.35 ? 0.04 : 0.25 + Math.random() * 0.75;
      estado.vientoAngObj += (Math.random() - 0.5) * 1.6;
    }

    estado.vientoFuerza += (estado.vientoObj - estado.vientoFuerza) * dt * 0.75;
    estado.vientoAng += (estado.vientoAngObj - estado.vientoAng) * dt * 0.5;
    estado.vientoFase += dt * (1.2 + estado.vientoFuerza * 2.6);

    const amplitud = estado.vientoFuerza * 15;
    estado.vientoX = Math.cos(estado.vientoAng) * amplitud;
    estado.vientoZ = Math.sin(estado.vientoAng) * amplitud;

    let descViento = "Calma";
    if (estado.vientoFuerza > 0.65) descViento = "Ráfaga fuerte";
    else if (estado.vientoFuerza > 0.25) descViento = "Brisa suave";
    vientoEl.textContent = `🍃 Viento: ${descViento}`;
  }

  function regenerarTodo() {
    estado.progreso = 0;
    componentes.forEach((comp) => comp.generar(estado.nivelSuelo));
  }

  let ultimoTiempo = 0;
  function loop(tiempoMs) {
    const dt = Math.min((tiempoMs - ultimoTiempo) / 1000, 0.05);
    ultimoTiempo = tiempoMs;

    estado.dt = dt;
    estado.tiempo = tiempoMs * 0.001;
    if (estado.progreso < 1) {
      estado.progreso = Math.min(1, estado.progreso + dt * 0.34);
    }

    actualizarRelojYClima(dt);
    Render3D.actualizarCamara(dt);
    Render3D.renderizar(componentes, estado);

    requestAnimationFrame(loop);
  }

  // Botones
  document.getElementById("btnDia").addEventListener("click", () => {
    estado.horaObjetivo = 11.5;
  });

  document.getElementById("btnNoche").addEventListener("click", () => {
    estado.horaObjetivo = 22.5;
  });

  document.getElementById("btnRegenerar").addEventListener("click", regenerarTodo);
  document.getElementById("btnCentrar").addEventListener("click", Render3D.centrarCamara);

  document.getElementById("btnVertices").addEventListener("click", (e) => {
    estado.mostrarVertices = !estado.mostrarVertices;
    e.target.textContent = `📐 Vértices: ${estado.mostrarVertices ? "ON" : "OFF"}`;
    e.target.classList.toggle("activo", estado.mostrarVertices);
  });

  document.getElementById("btnMinimizar").addEventListener("click", (e) => {
    panelEl.classList.toggle("minimizado");
    e.target.textContent = panelEl.classList.contains("minimizado") ? "+" : "−";
  });

  regenerarTodo();
  requestAnimationFrame(loop);
})();