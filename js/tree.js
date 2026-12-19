window.Arbol3D = (function () {
  let vertices = [];
  let aristas = [];
  let raices = [];
  let monticulo = [];
  let flores = [];
  let petalosCayendo = [];
  let anclasColumpio = { a: -1, b: -1 };
  let nivelSuelo = -155;
  const profMax = 5;
  const centroBase = { x: 8, z: -22 };

  function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }

  function crearMonticuloTierra() {
    monticulo = [];
    const segs = 14;
    const rExt = 52;
    const rMed = 26;
    const cima = { x: centroBase.x, y: nivelSuelo + 10, z: centroBase.z };
    const anilloExt = [];
    const anilloMed = [];

    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const jitter = 0.88 + Math.random() * 0.24;
      anilloExt.push({
        x: centroBase.x + Math.cos(a) * rExt * jitter,
        y: nivelSuelo,
        z: centroBase.z + Math.sin(a) * rExt * jitter
      });
      anilloMed.push({
        x: centroBase.x + Math.cos(a) * rMed * jitter,
        y: nivelSuelo + 6.5,
        z: centroBase.z + Math.sin(a) * rMed * jitter
      });
    }

    for (let i = 0; i < segs; i++) {
      const sig = (i + 1) % segs;
      monticulo.push({
        pts: [anilloExt[i], anilloExt[sig], anilloMed[sig], anilloMed[i]],
        lum: 18 + Math.random() * 6
      });
      monticulo.push({
        pts: [anilloMed[i], anilloMed[sig], cima],
        lum: 21 + Math.random() * 5
      });
    }
  }

  function generar(ySuelo = -155) {
    nivelSuelo = ySuelo;
    vertices = [];
    aristas = [];
    raices = [];
    flores = [];
    petalosCayendo = [];

    crearMonticuloTierra();

    // Base del tronco dentro del montículo
    vertices.push({ x: centroBase.x, y: nivelSuelo + 6, z: centroBase.z, prof: 0, padre: -1, radio: 17 });

    // Raíces expuestas agarrándose al montículo de tierra (como en la imagen)
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
      const dirX = Math.cos(a), dirZ = Math.sin(a);
      const pInicio = { x: centroBase.x + dirX * 9, y: nivelSuelo + 18, z: centroBase.z + dirZ * 9 };
      const pMed = { x: centroBase.x + dirX * 24, y: nivelSuelo + 8.5, z: centroBase.z + dirZ * 24 };
      const pFin = { x: centroBase.x + dirX * (38 + Math.random() * 8), y: nivelSuelo + 1.5, z: centroBase.z + dirZ * (38 + Math.random() * 8) };
      raices.push({ p0: pInicio, p1: pMed, p2: pFin });
    }

    // Tronco curvo en S estilo bonsái
    const segsTronco = [
      { dx: -0.45, dy: 0.88, dz: 0.12, len: 25, radio: 14.5 },
      { dx: -0.32, dy: 0.92, dz: 0.15, len: 24, radio: 12.8 }, // aquí sale brote bajo izq.
      { dx: 0.52, dy: 0.84, dz: -0.08, len: 28, radio: 11.2 },
      { dx: 0.45, dy: 0.88, dz: -0.1, len: 26, radio: 9.8 },  // aquí sale brote medio der.
      { dx: -0.38, dy: 0.91, dz: 0.05, len: 25, radio: 8.6 }   // copa principal
    ];

    let idxActual = 0;
    const nodosTronco = [0];
    segsTronco.forEach((s) => {
      const m = Math.hypot(s.dx, s.dy, s.dz);
      idxActual = agregarNodo(idxActual, s.dx / m, s.dy / m, s.dz / m, s.len, 1, s.radio);
      nodosTronco.push(idxActual);
    });

    const idxBroteIzq = nodosTronco[2];
    const idxBroteDer = nodosTronco[4];
    const idxCopa = nodosTronco[5];

    // Dos pequeños brotes de flores a media altura del tronco (detalle característico de la foto)
    const bIzq = agregarNodo(idxBroteIzq, -0.88, 0.35, 0.25, 22, 3, 2.5);
    ramificar(bIzq, -0.88, 0.35, 0.25, 16, 4, 1.8);

    const bDer = agregarNodo(idxBroteDer, 0.85, 0.32, 0.35, 24, 3, 2.5);
    ramificar(bDer, 0.85, 0.32, 0.35, 16, 4, 1.8);

    // Rama especial derecha y horizontal para sostener el columpio
    const idxRamaColumpio = agregarNodo(idxCopa, 0.92, 0.06, 0.22, 48, 2, 6.2);
    const idxAnclaA = agregarNodo(idxRamaColumpio, 0.96, 0.02, 0.14, 24, 2, 5.0);
    const idxAnclaB = agregarNodo(idxAnclaA, 0.95, 0.04, 0.14, 30, 3, 4.0);
    anclasColumpio = { a: idxAnclaA, b: idxAnclaB };

    ramificar(idxAnclaB, 0.72, 0.52, 0.28, 46, 4, 2.8);
    ramificar(idxAnclaA, 0.35, 0.8, -0.35, 48, 3, 3.2);

    // Copa ancha asimétrica con frondosidad estilo sakura de la foto
    const ramasCopa = [
      { dx: -0.92, dy: 0.32, dz: 0.22, len: 74 },
      { dx: -0.68, dy: 0.62, dz: -0.45, len: 72 },
      { dx: -0.18, dy: 0.78, dz: -0.62, len: 70 },
      { dx: 0.45, dy: 0.68, dz: -0.58, len: 68 },
      { dx: -0.22, dy: 0.86, dz: 0.46, len: 66 }
    ];

    ramasCopa.forEach((d) => {
      const m = Math.hypot(d.dx, d.dy, d.dz);
      const idx = agregarNodo(idxCopa, d.dx / m, d.dy / m, d.dz / m, d.len, 2, 6.5);
      ramificar(idx, d.dx / m, d.dy / m, d.dz / m, d.len * 0.72, 3, 4.5);
    });

    for (let i = 0; i < 120; i++) {
      petalosCayendo.push(crearPetaloSuelto(true));
    }
  }

  function agregarNodo(idxPadre, dx, dy, dz, longitud, prof, radio) {
    const p = vertices[idxPadre];
    const idx = vertices.length;
    vertices.push({
      x: p.x + dx * longitud,
      y: p.y + dy * longitud,
      z: p.z + dz * longitud,
      prof,
      padre: idxPadre,
      radio
    });
    aristas.push({ a: idxPadre, b: idx, prof, rA: p.radio, rB: radio });
    return idx;
  }

  function ramificar(idxPadre, dx, dy, dz, longitud, prof, radio) {
    if (prof >= profMax - 1) {
      // Racimos densos: blancos-rosados suaves + toques coral
      const cant = prof === profMax ? 9 : 5;
      for (let f = 0; f < cant; f++) {
        flores.push(crearFlorSakura(idxPadre, prof));
      }
    }
    if (prof >= profMax) return;

    const refX = Math.abs(dx) < 0.9 ? 1 : 0;
    const refY = Math.abs(dx) < 0.9 ? 0 : 1;
    let ux = -dz * refY;
    let uy = dz * refX;
    let uz = dx * refY - dy * refX;
    const uLen = Math.hypot(ux, uy, uz) || 1;
    ux /= uLen; uy /= uLen; uz /= uLen;

    const vx = dy * uz - dz * uy;
    const vy = dz * ux - dx * uz;
    const vz = dx * uy - dy * ux;

    const hijos = prof <= 3 ? 3 : 2;
    const fase = Math.random() * Math.PI * 2;

    for (let i = 0; i < hijos; i++) {
      const ang = fase + (i * Math.PI * 2) / hijos + (Math.random() - 0.5) * 0.45;
      const inc = 0.44 + Math.random() * 0.32;

      let ndx = dx * Math.cos(inc) + (ux * Math.cos(ang) + vx * Math.sin(ang)) * Math.sin(inc);
      let ndy = dy * Math.cos(inc) + (uy * Math.cos(ang) + vy * Math.sin(ang)) * Math.sin(inc);
      let ndz = dz * Math.cos(inc) + (uz * Math.cos(ang) + vz * Math.sin(ang)) * Math.sin(inc);

      ndy += 0.05;
      const mag = Math.hypot(ndx, ndy, ndz);
      ndx /= mag; ndy /= mag; ndz /= mag;

      const idxNuevo = agregarNodo(idxPadre, ndx, ndy, ndz, longitud, prof + 1, radio * 0.68);
      ramificar(idxNuevo, ndx, ndy, ndz, longitud * (0.72 + Math.random() * 0.08), prof + 1, radio * 0.68);
    }
  }

  function crearFlorSakura(idxVertice, prof) {
    const esCoral = Math.random() < 0.22; // Acentos coral rojizo como en la foto
    const tam = esCoral ? (8 + Math.random() * 6) : (12 + Math.random() * 10);
    const ancho = esCoral ? (5 + Math.random() * 3) : (8 + Math.random() * 5);
    const yaw = Math.random() * Math.PI * 2;
    const pitch = (Math.random() - 0.45) * 1.4;

    const dx = Math.cos(yaw) * Math.cos(pitch);
    const dy = Math.sin(pitch);
    const dz = Math.sin(yaw) * Math.cos(pitch);
    const lx = -Math.sin(yaw), lz = Math.cos(yaw);

    const spread = esCoral ? 14 : 18;
    const ox = (Math.random() - 0.5) * spread;
    const oy = (Math.random() - 0.5) * 13;
    const oz = (Math.random() - 0.5) * spread;

    return {
      idxVertice,
      prof,
      hue: esCoral ? (350 + Math.random() * 8) : (338 + Math.random() * 14),
      sat: esCoral ? 86 : (55 + Math.random() * 25),
      lum: esCoral ? (62 + Math.random() * 10) : (86 + Math.random() * 11),
      fase: Math.random() * Math.PI * 2,
      locales: [
        { x: ox, y: oy, z: oz },
        { x: ox + dx * tam * 0.5 + lx * ancho * 0.65, y: oy + dy * tam * 0.5 + 1.4, z: oz + dz * tam * 0.5 + lz * ancho * 0.65 },
        { x: ox + dx * tam, y: oy + dy * tam, z: oz + dz * tam },
        { x: ox + dx * tam * 0.5 - lx * ancho * 0.65, y: oy + dy * tam * 0.5 - 1.4, z: oz + dz * tam * 0.5 - lz * ancho * 0.65 }
      ]
    };
  }

  function crearPetaloSuelto(enEspera = false) {
    const flor = flores.length ? flores[Math.floor(Math.random() * flores.length)] : null;
    const v = flor ? vertices[flor.idxVertice] : { x: 0, y: 20, z: 0 };
    return {
      x: v.x + (Math.random() - 0.5) * 28,
      y: v.y + (Math.random() - 0.5) * 18,
      z: v.z + (Math.random() - 0.5) * 28,
      vy: -(16 + Math.random() * 14),
      fase: Math.random() * Math.PI * 2,
      estado: enEspera ? "espera" : "cayendo",
      tiempoEspera: enEspera ? Math.random() * 9 : 0,
      tiempoSuelo: 0,
      maxSuelo: 10 + Math.random() * 10,
      hue: 338 + Math.random() * 14,
      tam: 4.5 + Math.random() * 3.5,
      enAgua: false
    };
  }

  function dibujarPrismaRama(pA, pB, rA, rB, hue, sat, lumBase, factorNoche, dirLuz, proyectar, cola) {
    const dx = pB.x - pA.x, dy = pB.y - pA.y, dz = pB.z - pA.z;
    const len = Math.hypot(dx, dy, dz) || 1;
    const ux = dx / len, uy = dy / len, uz = dz / len;

    const refX = Math.abs(ux) < 0.85 ? 1 : 0;
    const refZ = Math.abs(ux) < 0.85 ? 0 : 1;
    let ax = uy * refZ, ay = uz * refX - ux * refZ, az = -uy * refX;
    const aLen = Math.hypot(ax, ay, az) || 1;
    ax /= aLen; ay /= aLen; az /= aLen;

    const bx = uy * az - uz * ay, by = uz * ax - ux * az, bz = ux * ay - uy * ax;
    const lados = 5;
    const anilloA = [], anilloB = [];

    for (let i = 0; i < lados; i++) {
      const ang = (i / lados) * Math.PI * 2;
      const c = Math.cos(ang), s = Math.sin(ang);
      anilloA.push({ x: pA.x + (ax * c + bx * s) * rA, y: pA.y + (ay * c + by * s) * rA, z: pA.z + (az * c + bz * s) * rA });
      anilloB.push({ x: pB.x + (ax * c + bx * s) * rB, y: pB.y + (ay * c + by * s) * rB, z: pB.z + (az * c + bz * s) * rB });
    }

    for (let i = 0; i < lados; i++) {
      const sig = (i + 1) % lados;
      const pts3D = [anilloA[i], anilloA[sig], anilloB[sig], anilloB[i]];
      const ilum = Render3D.calcularIluminacion(pts3D[0], pts3D[1], pts3D[2], dirLuz, true);

      const ptsProy = [];
      let zSum = 0;
      let valida = true;
      for (let k = 0; k < 4; k++) {
        const p = proyectar(pts3D[k].x, pts3D[k].y, pts3D[k].z);
        if (!p) { valida = false; break; }
        ptsProy.push(p);
        zSum += p.z;
      }
      if (valida) {
        const lum = Math.round(lumBase * ilum * (1 - factorNoche * 0.45));
        cola.push({
          capa: 0,
          tipo: "poligono",
          z: zSum * 0.25,
          puntos: ptsProy,
          relleno: `hsl(${hue}, ${sat}%, ${lum}%)`,
          borde: `hsla(${hue}, ${sat}%, ${lum + 7}%, 0.4)`,
          grosorBorde: 0.6
        });
      }
    }
  }

  function agregarColumpio(proyectar, mundo, estado, cola) {
    const a = mundo[anclasColumpio.a];
    const b = mundo[anclasColumpio.b];
    if (!a || !b) return;

    const { tiempo, vientoFuerza, vientoFase, dirLuz, factorNoche, progreso } = estado;
    const colProg = easeOutCubic(Math.max(0, Math.min(1, (progreso - 0.35) / 0.28)));
    if (colProg <= 0.05) return;

    const ancla1 = { x: a.x + (b.x - a.x) * 0.15, y: a.y + (b.y - a.y) * 0.15, z: a.z + (b.z - a.z) * 0.15 };
    const ancla2 = { x: a.x + (b.x - a.x) * 0.85, y: a.y + (b.y - a.y) * 0.85, z: a.z + (b.z - a.z) * 0.85 };

    const rdx = ancla2.x - ancla1.x, rdz = ancla2.z - ancla1.z;
    const rMag = Math.hypot(rdx, rdz) || 1;
    const swX = -rdz / rMag, swZ = rdx / rMag;

    const amplitud = 0.08 + vientoFuerza * 0.32;
    const anguloPendulo = Math.sin(tiempo * 1.55 + vientoFase * 0.2) * amplitud;
    const largoCuerda = 80 * colProg;

    const dyC = -Math.cos(anguloPendulo) * largoCuerda;
    const dSw = Math.sin(anguloPendulo) * largoCuerda;

    const baseAsientoY = Math.min(ancla1.y, ancla2.y) + dyC;
    const pIzq = { x: ancla1.x + swX * dSw, y: baseAsientoY, z: ancla1.z + swZ * dSw };
    const pDer = { x: ancla2.x + swX * dSw, y: baseAsientoY, z: ancla2.z + swZ * dSw };

    const prA1 = proyectar(ancla1.x, ancla1.y, ancla1.z);
    const prA2 = proyectar(ancla2.x, ancla2.y, ancla2.z);
    const prI = proyectar(pIzq.x, pIzq.y, pIzq.z);
    const prD = proyectar(pDer.x, pDer.y, pDer.z);

    if (prA1 && prI) cola.push({ capa: 0, tipo: "arista", z: (prA1.z + prI.z) * 0.5, pA: prA1, pB: prI, grosor: 1.5, color: "#cbd5e1" });
    if (prA2 && prD) cola.push({ capa: 0, tipo: "arista", z: (prA2.z + prD.z) * 0.5, pA: prA2, pB: prD, grosor: 1.5, color: "#cbd5e1" });

    const wTabla = 6.5, gTabla = 2.6;
    const c1 = { x: pIzq.x - swX * wTabla, y: pIzq.y, z: pIzq.z - swZ * wTabla };
    const c2 = { x: pDer.x - swX * wTabla, y: pDer.y, z: pDer.z - swZ * wTabla };
    const c3 = { x: pDer.x + swX * wTabla, y: pDer.y, z: pDer.z + swZ * wTabla };
    const c4 = { x: pIzq.x + swX * wTabla, y: pIzq.y, z: pIzq.z + swZ * wTabla };
    const b1 = { ...c1, y: c1.y - gTabla }, b2 = { ...c2, y: c2.y - gTabla };
    const b3 = { ...c3, y: c3.y - gTabla }, b4 = { ...c4, y: c4.y - gTabla };

    [[c1, c2, c3, c4], [c1, c2, b2, b1], [c3, c4, b4, b3], [c2, c3, b3, b2], [c4, c1, b1, b4]].forEach((pts3D) => {
      const ilum = Render3D.calcularIluminacion(pts3D[0], pts3D[1], pts3D[2], dirLuz, true);
      const ptsProy = [];
      let zSum = 0;
      for (let k = 0; k < 4; k++) {
        const p = proyectar(pts3D[k].x, pts3D[k].y, pts3D[k].z);
        if (!p) return;
        ptsProy.push(p);
        zSum += p.z;
      }
      const lum = Math.round(44 * ilum * (1 - factorNoche * 0.45));
      cola.push({
        capa: 0,
        tipo: "poligono",
        z: zSum * 0.25,
        puntos: ptsProy,
        relleno: `hsl(26, 52%, ${lum}%)`,
        borde: `hsla(28, 60%, ${lum + 14}%, 0.65)`,
        grosorBorde: 0.8
      });
    });
  }

  function obtenerDibujos(proyectar, estado, cola) {
    const { dt, tiempo, vientoX, vientoZ, vientoFuerza, vientoFase, mostrarVertices, progreso, dirLuz, factorNoche, factorDia } = estado;
    const progresoRamas = Math.min(profMax, (progreso / 0.82) * profMax);

    // 1. Montículo de tierra sólido bajo el sakura (capa -1 para no tapar raíces)
    const escM = Math.min(1, progreso / 0.25);
    if (escM > 0.05) {
      for (let i = 0; i < monticulo.length; i++) {
        const m = monticulo[i];
        const pts3D = m.pts.map((pt) => ({
          x: centroBase.x + (pt.x - centroBase.x) * escM,
          y: nivelSuelo + (pt.y - nivelSuelo) * escM,
          z: centroBase.z + (pt.z - centroBase.z) * escM
        }));
        const ilum = Render3D.calcularIluminacion(pts3D[0], pts3D[1], pts3D[2], dirLuz, true);
        const ptsProy = [];
        let zSum = 0;
        let valida = true;
        for (let k = 0; k < pts3D.length; k++) {
          const p = proyectar(pts3D[k].x, pts3D[k].y, pts3D[k].z);
          if (!p) { valida = false; break; }
          ptsProy.push(p);
          zSum += p.z;
        }
        if (valida) {
          const lum = Math.round(m.lum * ilum * (1 - factorNoche * 0.45));
          cola.push({
            capa: -1,
            tipo: "poligono",
            z: zSum / ptsProy.length - 2,
            puntos: ptsProy,
            relleno: `hsl(24, 34%, ${lum}%)`,
            borde: `hsla(24, 30%, ${lum + 6}%, 0.45)`,
            grosorBorde: 0.6
          });
        }
      }
    }

    // 2. Sombra bajo la copa (capa -1)
    if (factorDia > 0.08 && progreso > 0.3) {
      const segsS = 18;
      const ptsSombra = [];
      let zS = 0;
      const escS = Math.min(1, progreso / 0.8);
      for (let i = 0; i < segsS; i++) {
        const a = (i / segsS) * Math.PI * 2;
        const sx = centroBase.x - dirLuz.x * 36 + Math.cos(a) * 115 * escS;
        const sz = centroBase.z - dirLuz.z * 36 + Math.sin(a) * 95 * escS;
        const p = proyectar(sx, nivelSuelo + 0.25, sz);
        if (p) { ptsSombra.push(p); zS += p.z; }
      }
      if (ptsSombra.length > 4) {
        cola.push({
          capa: -1,
          tipo: "poligono",
          z: zS / ptsSombra.length + 4,
          puntos: ptsSombra,
          relleno: `rgba(2, 6, 23, ${(0.22 * factorDia).toFixed(2)})`
        });
      }
    }

    // 3. Raíces expuestas sobre el montículo
    if (progreso > 0.15) {
      const escR = easeOutCubic(Math.min(1, (progreso - 0.15) / 0.22));
      for (let i = 0; i < raices.length; i++) {
        const rz = raices[i];
        dibujarPrismaRama(rz.p0, rz.p1, 5.2 * escR, 3.6 * escR, 20, 28, 22, factorNoche, dirLuz, proyectar, cola);
        dibujarPrismaRama(rz.p1, rz.p2, 3.6 * escR, 1.5 * escR, 20, 28, 22, factorNoche, dirLuz, proyectar, cola);
      }
    }

    // 4. Vértices del tronco y ramas
    const mundo = new Array(vertices.length);
    const proyecciones = new Array(vertices.length);

    for (let i = 0; i < vertices.length; i++) {
      const v = vertices[i];
      let x = v.x, y = v.y, z = v.z;

      if (v.prof > 0) {
        const factorH = Math.max(0, (y - nivelSuelo) / 230);
        const onda = factorH * factorH;
        const osc = Math.sin(vientoFase * 1.1 + y * 0.02 + z * 0.02);
        x += (vientoX * 1.1 + osc * (2 + vientoFuerza * 6)) * onda;
        z += (vientoZ * 1.1 + Math.cos(vientoFase * 0.9 + x * 0.02) * (1.8 + vientoFuerza * 4)) * onda;

        const avance = Math.max(0, Math.min(1, progresoRamas - (v.prof - 1)));
        if (avance <= 0) {
          mundo[i] = null;
          proyecciones[i] = null;
          continue;
        }
        if (avance < 1 && mundo[v.padre]) {
          const p = mundo[v.padre];
          x = p.x + (x - p.x) * avance;
          y = p.y + (y - p.y) * avance;
          z = p.z + (z - p.z) * avance;
        }
      }

      mundo[i] = { x, y, z };
      proyecciones[i] = proyectar(x, y, z);
    }

    // Tronco oscuro estilo cerezo/bonsái
    for (let i = 0; i < aristas.length; i++) {
      const ar = aristas[i];
      const mA = mundo[ar.a], mB = mundo[ar.b];
      if (!mA || !mB) continue;

      if (ar.prof <= 2) {
        dibujarPrismaRama(mA, mB, ar.rA, ar.rB, 18, 28, 22, factorNoche, dirLuz, proyectar, cola);
      } else {
        const pA = proyecciones[ar.a], pB = proyecciones[ar.b];
        if (pA && pB) {
          cola.push({
            capa: 0,
            tipo: "arista",
            z: (pA.z + pB.z) * 0.5,
            pA,
            pB,
            grosor: Math.max(1.2, ar.rB * 1.4),
            color: (n) => `hsla(18, 24%, ${Math.round((22 + n * 14) * (1 - factorNoche * 0.45))}%, 0.95)`
          });
        }
      }
    }

    if (mostrarVertices) {
      for (let i = 0; i < proyecciones.length; i++) {
        const p = proyecciones[i];
        if (!p) continue;
        cola.push({
          capa: 0,
          tipo: "vertice",
          z: p.z,
          p,
          radio: 2.3,
          color: "#f9a8d4",
          etiqueta: `Sakura · Nodo #${i} (Nivel ${vertices[i].prof})`
        });
      }
    }

    agregarColumpio(proyectar, mundo, estado, cola);

    // 5. Copa frondosa de sakura
    for (let i = 0; i < flores.length; i++) {
      const fl = flores[i];
      const base = mundo[fl.idxVertice];
      if (!base) continue;

      const fProg = easeOutCubic(Math.max(0, Math.min(1, (progresoRamas - (fl.prof - 0.85)) * 1.4)));
      if (fProg <= 0.02) continue;

      const flutter = Math.sin(vientoFase * 2.2 + fl.fase) * (0.8 + vientoFuerza * 2.2);
      const pts3D = [];
      const ptsProy = [];
      let zSum = 0;
      let valida = true;

      for (let k = 0; k < 4; k++) {
        const loc = fl.locales[k];
        const pt = {
          x: base.x + loc.x * fProg + (k === 2 ? flutter : 0),
          y: base.y + loc.y * fProg + (k === 2 ? flutter * 0.4 : 0),
          z: base.z + loc.z * fProg
        };
        pts3D.push(pt);
        const p = proyectar(pt.x, pt.y, pt.z);
        if (!p) { valida = false; break; }
        ptsProy.push(p);
        zSum += p.z;
      }

      if (valida) {
        const ilum = Render3D.calcularIluminacion(pts3D[0], pts3D[1], pts3D[2], dirLuz, true);
        const lum = Math.round(fl.lum * (0.72 + ilum * 0.28) * (1 - factorNoche * 0.36));
        cola.push({
          capa: 0,
          tipo: "poligono",
          curva: true,
          z: zSum * 0.25,
          puntos: ptsProy,
          relleno: `hsla(${fl.hue}, ${fl.sat}%, ${lum}%, 0.88)`,
          borde: `hsla(${fl.hue + 4}, ${fl.sat}%, ${Math.min(97, lum + 8)}%, 0.45)`,
          grosorBorde: 0.65
        });
      }
    }

    // 6. Pétalos cayendo (capa 0) y posándose en el suelo/estanque (capa -1)
    if (progreso > 0.72) {
      for (let i = 0; i < petalosCayendo.length; i++) {
        const pt = petalosCayendo[i];

        if (pt.estado === "espera") {
          pt.tiempoEspera -= dt;
          if (pt.tiempoEspera <= 0) Object.assign(pt, crearPetaloSuelto(false));
          continue;
        }

        let alfa = 0.88;
        if (pt.estado === "cayendo") {
          const flutterX = Math.sin(tiempo * 3.1 + pt.fase) * (12 + vientoFuerza * 14);
          const flutterZ = Math.cos(tiempo * 2.5 + pt.fase) * (10 + vientoFuerza * 10);

          pt.x += (vientoX * 2.6 + flutterX) * dt;
          pt.z += (vientoZ * 2.6 + flutterZ) * dt;
          pt.y += pt.vy * dt;

          if (pt.y <= nivelSuelo + 0.65) {
            pt.y = nivelSuelo + 0.65;
            pt.estado = "suelo";
            pt.tiempoSuelo = 0;
            pt.enAgua = window.Estanque3D ? window.Estanque3D.contienePunto(pt.x, pt.z, -2) : false;
          }
        } else if (pt.estado === "suelo") {
          pt.tiempoSuelo += dt;
          if (pt.enAgua) {
            pt.x += vientoX * 0.25 * dt;
            pt.z += vientoZ * 0.25 * dt;
          }
          if (pt.tiempoSuelo > pt.maxSuelo - 2.5) {
            alfa = Math.max(0, ((pt.maxSuelo - pt.tiempoSuelo) / 2.5) * 0.88);
          }
          if (pt.tiempoSuelo >= pt.maxSuelo) {
            Object.assign(pt, crearPetaloSuelto(false));
            continue;
          }
        }

        const rot = pt.estado === "suelo" ? pt.fase : tiempo * 2.5 + pt.fase;
        const dx = Math.cos(rot) * pt.tam, dz = Math.sin(rot) * pt.tam;
        const lx = -Math.sin(rot) * (pt.tam * 0.55), lz = Math.cos(rot) * (pt.tam * 0.55);
        const tiltY = pt.estado === "suelo" ? 0 : Math.sin(tiempo * 4 + pt.fase) * 2.2;

        const p0 = proyectar(pt.x - dx * 0.5, pt.y - tiltY * 0.5, pt.z - dz * 0.5);
        const p1 = proyectar(pt.x + lx, pt.y, pt.z + lz);
        const p2 = proyectar(pt.x + dx * 0.5, pt.y + tiltY * 0.5, pt.z + dz * 0.5);
        const p3 = proyectar(pt.x - lx, pt.y, pt.z - lz);

        if (p0 && p1 && p2 && p3) {
          const lum = Math.round(88 * (1 - factorNoche * 0.36));
          cola.push({
            capa: pt.estado === "suelo" ? -1 : 0,
            tipo: "poligono",
            curva: true,
            z: (p0.z + p2.z) * 0.5 - (pt.estado === "suelo" ? 1 : 0),
            puntos: [p0, p1, p2, p3],
            relleno: `hsla(${pt.hue}, 82%, ${lum}%, ${alfa.toFixed(2)})`
          });
        }
      }
    }
  }

  return { generar, obtenerDibujos };
})();