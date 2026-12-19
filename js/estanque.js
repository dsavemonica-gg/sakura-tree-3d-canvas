window.Estanque3D = (function () {
  const centro = { x: -128, z: 78 };
  const rxBase = 88;
  const rzBase = 64;
  let nivelSuelo = -155;

  let contornoAgua = [];
  let contornoOrilla = [];
  let piedras = [];
  let ondas = [];
  let timerOnda = 0;

  function puntoOrilla(ang, escala = 1) {
    const modulacion = 1 + 0.11 * Math.sin(ang * 3 + 0.6) + 0.07 * Math.cos(ang * 5 - 0.4);
    return {
      x: centro.x + Math.cos(ang) * rxBase * modulacion * escala,
      z: centro.z + Math.sin(ang) * rzBase * modulacion * escala
    };
  }

  function contienePunto(x, z, margen = 0) {
    const ang = Math.atan2((z - centro.z) / rzBase, (x - centro.x) / rxBase);
    const borde = puntoOrilla(ang, 1);
    const dBorde = Math.hypot(borde.x - centro.x, borde.z - centro.z) + margen;
    const dPunto = Math.hypot(x - centro.x, z - centro.z);
    return dPunto < dBorde;
  }

  function crearPiedra(px, pz, radio) {
    const lados = 6;
    const base = [];
    const cima = [];
    const altura = radio * (0.55 + Math.random() * 0.45);

    for (let i = 0; i < lados; i++) {
      const a = (i / lados) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
      const rB = radio * (0.85 + Math.random() * 0.35);
      const rT = rB * (0.45 + Math.random() * 0.25);
      base.push({ x: px + Math.cos(a) * rB, y: nivelSuelo, z: pz + Math.sin(a) * rB });
      cima.push({ x: px + Math.cos(a) * rT, y: nivelSuelo + altura, z: pz + Math.sin(a) * rT });
    }

    const caras = [];
    for (let i = 0; i < lados; i++) {
      const sig = (i + 1) % lados;
      caras.push([base[i], base[sig], cima[sig], cima[i]]);
    }
    caras.push(cima);

    return {
      x: px,
      z: pz,
      hue: 205 + Math.random() * 20,
      lum: 34 + Math.random() * 14,
      caras
    };
  }

  function generar(ySuelo = -155) {
    nivelSuelo = ySuelo;
    contornoAgua = [];
    contornoOrilla = [];
    piedras = [];
    ondas = [];

    const segs = 28;
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const pAgua = puntoOrilla(a, 1.0);
      const pOrilla = puntoOrilla(a, 1.11);
      contornoAgua.push({ x: pAgua.x, y: nivelSuelo + 0.4, z: pAgua.z });
      contornoOrilla.push({ x: pOrilla.x, y: nivelSuelo + 0.2, z: pOrilla.z });
    }

    const totalPiedras = 20;
    for (let i = 0; i < totalPiedras; i++) {
      const a = (i / totalPiedras) * Math.PI * 2 + (Math.random() - 0.5) * 0.16;
      const p = puntoOrilla(a, 1.03 + Math.random() * 0.08);
      piedras.push(crearPiedra(p.x, p.z, 8 + Math.random() * 11));
    }
  }

  function posPato(t) {
    const ang = t * 0.42;
    return {
      x: centro.x + Math.cos(ang) * 44 + Math.sin(ang * 2) * 7,
      z: centro.z + Math.sin(ang) * 28
    };
  }

  // Construir cajas estilo cubo/voxel para el pato ánade real (como la imagen)
  function agregarCajaDuck(wPt, x0, x1, y0, y1, z0, z1, hue, sat, lumBase, dirLuz, factorNoche, proyectar, cola, mostrarVertices, zBias = 0) {
    const v = [
      wPt(x0, y0, z0), wPt(x1, y0, z0), wPt(x1, y0, z1), wPt(x0, y0, z1),
      wPt(x0, y1, z0), wPt(x1, y1, z0), wPt(x1, y1, z1), wPt(x0, y1, z1)
    ];

    const caras = [
      [v[4], v[5], v[6], v[7]], // arriba
      [v[0], v[3], v[2], v[1]], // abajo
      [v[1], v[2], v[6], v[5]], // frente (+X)
      [v[0], v[4], v[7], v[3]], // atrás (-X)
      [v[3], v[7], v[6], v[2]], // derecha (+Z)
      [v[0], v[1], v[5], v[4]]  // izquierda (-Z)
    ];

    for (let i = 0; i < caras.length; i++) {
      const pts3D = caras[i];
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
      if (!valida) continue;

      const lum = Math.round(lumBase * ilum * (1 - factorNoche * 0.4));
      cola.push({
        capa: 0,
        tipo: "poligono",
        z: zSum * 0.25 + zBias,
        puntos: ptsProy,
        relleno: `hsl(${hue}, ${sat}%, ${lum}%)`,
        borde: `hsla(${hue}, ${Math.min(100, sat + 5)}%, ${Math.max(12, lum - 14)}%, 0.4)`,
        grosorBorde: 0.65,
        mostrarVertices
      });
    }
  }

  function agregarPato(proyectar, estado, cola) {
    const { tiempo, dirLuz, factorNoche, mostrarVertices } = estado;
    const actual = posPato(tiempo);
    const sig = posPato(tiempo + 0.03);
    const fdx = sig.x - actual.x;
    const fdz = sig.z - actual.z;
    const mag = Math.hypot(fdx, fdz) || 1;

    const fx = fdx / mag;
    const fz = fdz / mag;
    const rx = -fz;
    const rz = fx;
    const bob = Math.sin(tiempo * 4.2) * 0.6;

    const wPt = (lx, ly, lz) => ({
      x: actual.x + fx * lx + rx * lz,
      y: nivelSuelo + 0.8 + bob + ly,
      z: actual.z + fz * lx + rz * lz
    });

    // 1. Cuerpo estilo bloque: pecho marrón, lomo/costados blancos, cola marrón
    agregarCajaDuck(wPt, 2.5, 6.2, 0.2, 5.4, -3.9, 3.9, 25, 58, 28, dirLuz, factorNoche, proyectar, cola, mostrarVertices); // Pecho marrón
    agregarCajaDuck(wPt, -4.5, 2.5, 0.2, 5.4, -3.9, 3.9, 210, 15, 92, dirLuz, factorNoche, proyectar, cola, mostrarVertices); // Cuerpo blanco
    agregarCajaDuck(wPt, -7.2, -4.5, 0.5, 5.4, -3.6, 3.6, 25, 58, 26, dirLuz, factorNoche, proyectar, cola, mostrarVertices); // Cola marrón

    // 2. Alas rectangulares grises con banda azul a cada lado
    [-1, 1].forEach((lado) => {
      const zIn = lado * 4.0;
      const zOut = lado * 5.0;
      const zMin = Math.min(zIn, zOut), zMax = Math.max(zIn, zOut);
      // Ala blanca/gris clara
      agregarCajaDuck(wPt, -3.8, 2.2, 1.8, 5.0, zMin, zMax, 210, 12, 82, dirLuz, factorNoche, proyectar, cola, mostrarVertices);
      // Punta gris oscura del ala
      agregarCajaDuck(wPt, -5.6, -3.6, 1.6, 4.3, zMin, zMax, 215, 14, 52, dirLuz, factorNoche, proyectar, cola, mostrarVertices);

      // Franja azul en el ala (solo dibujar si mira a la cámara)
      const pCentroAla = proyectar(wPt(-1.2, 3.4, lado * 4.5).x, wPt(-1.2, 3.4, lado * 4.5).y, wPt(-1.2, 3.4, lado * 4.5).z);
      const pCentroCuerpo = proyectar(wPt(-1.2, 3.4, 0).x, wPt(-1.2, 3.4, 0).y, wPt(-1.2, 3.4, 0).z);
      if (pCentroAla && pCentroCuerpo && pCentroAla.z < pCentroCuerpo.z) {
        const az = lado * 5.06;
        const ptsAzul = [wPt(-2.4, 2.6, az), wPt(-0.2, 2.6, az), wPt(-0.2, 4.1, az), wPt(-2.4, 4.1, az)];
        const prAzul = ptsAzul.map((pt) => proyectar(pt.x, pt.y, pt.z)).filter(Boolean);
        if (prAzul.length === 4) {
          cola.push({
            capa: 0,
            tipo: "poligono",
            z: pCentroAla.z - 2.2,
            puntos: prAzul,
            relleno: `hsl(220, 88%, ${Math.round(54 * (1 - factorNoche * 0.4))}%)`
          });
        }
      }
    });

    // 3. Cabeza cúbica verde
    agregarCajaDuck(wPt, 2.8, 8.2, 5.4, 10.6, -2.7, 2.7, 132, 74, 34, dirLuz, factorNoche, proyectar, cola, mostrarVertices);

    // 4. Pico amarillo plano
    agregarCajaDuck(wPt, 8.2, 12.0, 5.7, 7.6, -2.2, 2.2, 48, 95, 55, dirLuz, factorNoche, proyectar, cola, mostrarVertices);

    // 5. Ojos negros cuadrados en los lados de la cabeza
    const pHeadCenter = proyectar(wPt(5.5, 8.0, 0).x, wPt(5.5, 8.0, 0).y, wPt(5.5, 8.0, 0).z);
    [-1, 1].forEach((lado) => {
      const zOjo = lado * 2.76;
      const cOjo3 = wPt(6.3, 8.8, zOjo);
      const pCentroOjo = proyectar(cOjo3.x, cOjo3.y, cOjo3.z);
      if (pCentroOjo && pHeadCenter && pCentroOjo.z < pHeadCenter.z) {
        const ptsOjo = [wPt(5.6, 8.1, zOjo), wPt(6.9, 8.1, zOjo), wPt(6.9, 9.4, zOjo), wPt(5.6, 9.4, zOjo)];
        const prOjo = ptsOjo.map((pt) => proyectar(pt.x, pt.y, pt.z)).filter(Boolean);
        if (prOjo.length === 4) {
          cola.push({
            capa: 0,
            tipo: "poligono",
            z: pCentroOjo.z - 2.5,
            puntos: prOjo,
            relleno: "#090d16"
          });
        }
      }
    });

    // 6. Patas naranjas remando levemente
    const pataleo = Math.sin(tiempo * 7) * 1.1;
    agregarCajaDuck(wPt, -1.0 + pataleo, 1.0 + pataleo, -1.4, 0.2, -2.4, -1.1, 26, 92, 52, dirLuz, factorNoche, proyectar, cola, false);
    agregarCajaDuck(wPt, -1.0 - pataleo, 1.0 - pataleo, -1.4, 0.2, 1.1, 2.4, 26, 92, 52, dirLuz, factorNoche, proyectar, cola, false);

    // 7. Estela de ondas en el agua (capa -1 para no tapar nunca al pato)
    if (tiempo - timerOnda > 0.42) {
      timerOnda = tiempo;
      ondas.push({ x: actual.x - fx * 6, z: actual.z - fz * 6, radio: 4, alfa: 0.65 });
      if (ondas.length > 10) ondas.shift();
    }
  }

  function obtenerDibujos(proyectar, estado, cola) {
    const { dt, progreso, dirLuz, factorNoche, factorAtardecer, intensidadFarol, mostrarVertices } = estado;
    const esc = Math.min(1, progreso / 0.35);
    if (esc <= 0) return;

    // 1. Orilla y espejo de agua en capa -1 (siempre debajo de pato y piedras)
    const ptsOrilla = [], ptsAgua = [];
    let zOrilla = 0, zAgua = 0;

    for (let i = 0; i < contornoAgua.length; i++) {
      const o = contornoOrilla[i];
      const a = contornoAgua[i];
      const pO = proyectar(centro.x + (o.x - centro.x) * esc, o.y, centro.z + (o.z - centro.z) * esc);
      const pA = proyectar(centro.x + (a.x - centro.x) * esc, a.y, centro.z + (a.z - centro.z) * esc);
      if (pO) { ptsOrilla.push(pO); zOrilla += pO.z; }
      if (pA) { ptsAgua.push(pA); zAgua += pA.z; }
    }

    if (ptsOrilla.length > 3) {
      cola.push({
        capa: -1,
        tipo: "poligono",
        z: zOrilla / ptsOrilla.length + 2,
        puntos: ptsOrilla,
        relleno: `hsla(30, 32%, ${Math.round(28 - factorNoche * 14)}%, 0.92)`
      });
    }

    if (ptsAgua.length > 3) {
      const hueAgua = Math.round(198 + factorAtardecer * 120 + factorNoche * 22);
      const lumAgua = Math.round(46 - factorNoche * 22 + intensidadFarol * 8);
      cola.push({
        capa: -1,
        tipo: "poligono",
        z: zAgua / ptsAgua.length,
        puntos: ptsAgua,
        relleno: `hsla(${hueAgua}, 68%, ${lumAgua}%, 0.88)`,
        borde: `hsla(195, 85%, ${65 - factorNoche * 25}%, 0.55)`,
        grosorBorde: 1.3
      });
    }

    // 2. Ondas en capa -1
    for (let i = ondas.length - 1; i >= 0; i--) {
      const o = ondas[i];
      o.radio += dt * 16;
      o.alfa -= dt * 0.25;
      if (o.alfa <= 0) {
        ondas.splice(i, 1);
        continue;
      }
      const segs = 12;
      for (let s = 0; s < segs; s++) {
        const a1 = (s / segs) * Math.PI * 2;
        const a2 = ((s + 1) / segs) * Math.PI * 2;
        const pA = proyectar(o.x + Math.cos(a1) * o.radio, nivelSuelo + 0.5, o.z + Math.sin(a1) * o.radio);
        const pB = proyectar(o.x + Math.cos(a2) * o.radio, nivelSuelo + 0.5, o.z + Math.sin(a2) * o.radio);
        if (pA && pB) {
          cola.push({
            capa: -1,
            tipo: "arista",
            z: (pA.z + pB.z) * 0.5 - 2,
            pA,
            pB,
            grosor: 1.1,
            color: `rgba(224, 242, 254, ${o.alfa.toFixed(2)})`
          });
        }
      }
    }

    // 3. Piedras 3D en capa 0
    for (let i = 0; i < piedras.length; i++) {
      const pied = piedras[i];
      for (let c = 0; c < pied.caras.length; c++) {
        const cara = pied.caras[c];
        const pts3D = cara.map((pt) => ({
          x: pied.x + (pt.x - pied.x) * esc,
          y: nivelSuelo + (pt.y - nivelSuelo) * esc,
          z: pied.z + (pt.z - pied.z) * esc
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
        if (!valida) continue;

        const lum = Math.round(pied.lum * ilum * (1 - factorNoche * 0.45));
        cola.push({
          capa: 0,
          tipo: "poligono",
          z: zSum / ptsProy.length,
          puntos: ptsProy,
          relleno: `hsl(${pied.hue}, 14%, ${lum}%)`,
          borde: `hsla(${pied.hue}, 18%, ${lum + 14}%, 0.4)`,
          grosorBorde: 0.7,
          mostrarVertices
        });
      }
    }

    // 4. Pato nadando en capa 0
    if (esc > 0.7) {
      agregarPato(proyectar, estado, cola);
    }
  }

  return { generar, contienePunto, obtenerDibujos };
})();