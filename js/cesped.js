window.Cesped3D = (function () {
  let briznas = [];
  let anillos = [];
  let bordeSuelo = [];
  let nivelSuelo = -155;

  function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }
  function lerp(a, b, t) {
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t };
  }

  function generar(ySuelo = -155) {
    nivelSuelo = ySuelo;
    briznas = [];
    anillos = [];
    bordeSuelo = [];

    // Disco sólido del terreno (radio 375) y su espesor de tierra abajo
    const segsDisco = 36;
    const radioTerreno = 375;
    for (let i = 0; i < segsDisco; i++) {
      const a = (i / segsDisco) * Math.PI * 2;
      bordeSuelo.push({
        top: { x: Math.cos(a) * radioTerreno, y: ySuelo, z: Math.sin(a) * radioTerreno },
        bot: { x: Math.cos(a) * radioTerreno, y: ySuelo - 16, z: Math.sin(a) * radioTerreno }
      });
    }

    // Líneas decorativas sobre el terreno
    [225, 375].forEach((radio, idx) => {
      const segs = 40;
      for (let i = 0; i < segs; i++) {
        const a1 = (i / segs) * Math.PI * 2;
        const a2 = ((i + 1) / segs) * Math.PI * 2;
        anillos.push({
          a: { x: Math.cos(a1) * radio, y: ySuelo + 0.1, z: Math.sin(a1) * radio },
          b: { x: Math.cos(a2) * radio, y: ySuelo + 0.1, z: Math.sin(a2) * radio },
          alpha: idx === 0 ? 0.14 : 0.25,
          delay: (i / segs) * 0.15
        });
      }
    });

    const posRosas = window.Rosas3D ? window.Rosas3D.obtenerPosiciones() : [];
    const posFarol = window.Farol3D ? window.Farol3D.obtenerPosicion() : null;

    const totalMatas = 135;
    for (let i = 0; i < totalMatas; i++) {
      const ang = Math.random() * Math.PI * 2;
      const r = 46 + Math.sqrt(Math.random()) * 315;
      const cx = Math.cos(ang) * r;
      const cz = Math.sin(ang) * r;

      if (window.Estanque3D && window.Estanque3D.contienePunto(cx, cz, 22)) continue;
      if (posFarol && Math.hypot(cx - posFarol.x, cz - posFarol.z) < 24) continue;
      if (posRosas.some((pr) => Math.hypot(cx - pr.x, cz - pr.z) < 20)) continue;

      const delayBase = (r / 360) * 0.35;

      for (let b = 0; b < 3; b++) {
        const bx = cx + (Math.random() - 0.5) * 9;
        const bz = cz + (Math.random() - 0.5) * 9;
        const altura = 15 + Math.random() * 23;
        const incAng = Math.random() * Math.PI * 2;
        const ap = 4 + Math.random() * 9;

        briznas.push({
          base: { x: bx, y: ySuelo, z: bz },
          mid: { x: bx + Math.cos(incAng) * ap * 0.45, y: ySuelo + altura * 0.58, z: bz + Math.sin(incAng) * ap * 0.45 },
          tip: { x: bx + Math.cos(incAng) * ap, y: ySuelo + altura, z: bz + Math.sin(incAng) * ap },
          hue: 105 + Math.random() * 35,
          fase: Math.random() * Math.PI * 2,
          delay: delayBase + Math.random() * 0.16
        });
      }
    }
  }

  function obtenerDibujos(proyectar, estado, cola) {
    const { vientoX, vientoZ, vientoFase, mostrarVertices, progreso, factorNoche, factorAtardecer } = estado;
    const oscNoche = 1 - factorNoche * 0.48;

    // 1. Suelo sólido opaco en capa -2 (tierra y pasto de base)
    const ptsDisco = [];
    let zDisco = 0;
    const escTerreno = easeOutCubic(Math.min(1, progreso / 0.28));

    if (escTerreno > 0.05) {
      for (let i = 0; i < bordeSuelo.length; i++) {
        const sig = (i + 1) % bordeSuelo.length;
        const tA = bordeSuelo[i].top, bA = bordeSuelo[i].bot;
        const tB = bordeSuelo[sig].top, bB = bordeSuelo[sig].bot;

        const pTA = proyectar(tA.x * escTerreno, tA.y, tA.z * escTerreno);
        const pTB = proyectar(tB.x * escTerreno, tB.y, tB.z * escTerreno);
        const pBA = proyectar(bA.x * escTerreno, bA.y, bA.z * escTerreno);
        const pBB = proyectar(bB.x * escTerreno, bB.y, bB.z * escTerreno);

        if (pTA) {
          ptsDisco.push(pTA);
          zDisco += pTA.z;
        }
        // Borde lateral de tierra del terreno
        if (pTA && pTB && pBA && pBB) {
          cola.push({
            capa: -2,
            tipo: "poligono",
            z: (pTA.z + pTB.z + pBA.z + pBB.z) * 0.25 + 1,
            puntos: [pTA, pTB, pBB, pBA],
            relleno: `hsl(26, 36%, ${Math.round(22 * oscNoche)}%)`
          });
        }
      }

      if (ptsDisco.length > 4) {
        const hueSuelo = Math.round(98 - factorAtardecer * 18);
        const lumSuelo = Math.round(25 * oscNoche);
        cola.push({
          capa: -2,
          tipo: "poligono",
          z: zDisco / ptsDisco.length,
          puntos: ptsDisco,
          relleno: `hsl(${hueSuelo}, 32%, ${lumSuelo}%)`
        });
      }
    }

    // 2. Anillos guía en capa -1
    for (let i = 0; i < anillos.length; i++) {
      const seg = anillos[i];
      const f = Math.max(0, Math.min(1, (progreso - seg.delay) / 0.15));
      if (f <= 0) continue;
      const fin = f < 1 ? lerp(seg.a, seg.b, f) : seg.b;
      const pA = proyectar(seg.a.x, seg.a.y, seg.a.z);
      const pB = proyectar(fin.x, fin.y, fin.z);
      if (pA && pB) {
        cola.push({
          capa: -1,
          tipo: "arista",
          z: (pA.z + pB.z) * 0.5,
          pA,
          pB,
          grosor: 1,
          color: `rgba(187, 247, 208, ${seg.alpha})`
        });
      }
    }

    // 3. Briznas de césped en capa 0
    for (let i = 0; i < briznas.length; i++) {
      const g = briznas[i];
      const gProg = Math.max(0, Math.min(1, (progreso - g.delay) / 0.35));
      if (gProg <= 0) continue;

      const esc = easeOutCubic(gProg);
      const ola = Math.sin(vientoFase * 1.5 + g.fase + g.base.x * 0.022);
      const vx = vientoX * 0.75 + ola * 1.6;
      const vz = vientoZ * 0.75 + Math.cos(vientoFase + g.fase + g.base.z * 0.022) * 1.2;

      const midObj = { x: g.mid.x + vx * 0.45, y: g.mid.y, z: g.mid.z + vz * 0.45 };
      const tipObj = { x: g.tip.x + vx, y: g.tip.y, z: g.tip.z + vz };

      const pBase = proyectar(g.base.x, g.base.y, g.base.z);
      if (!pBase) continue;

      if (esc <= 0.55) {
        const curMid = lerp(g.base, midObj, esc / 0.55);
        const pMid = proyectar(curMid.x, curMid.y, curMid.z);
        if (!pMid) continue;
        cola.push({
          capa: 0,
          tipo: "arista",
          z: (pBase.z + pMid.z) * 0.5,
          pA: pBase,
          pB: pMid,
          grosor: 1.9,
          color: (n) => `hsla(${g.hue}, 70%, ${Math.round((34 + n * 20) * oscNoche)}%, 0.9)`
        });
      } else {
        const curTip = lerp(midObj, tipObj, (esc - 0.55) / 0.45);
        const pMid = proyectar(midObj.x, midObj.y, midObj.z);
        const pTip = proyectar(curTip.x, curTip.y, curTip.z);
        if (!pMid || !pTip) continue;

        cola.push({
          capa: 0,
          tipo: "arista",
          z: (pBase.z + pMid.z) * 0.5,
          pA: pBase,
          pB: pMid,
          grosor: 1.9,
          color: (n) => `hsla(${g.hue}, 70%, ${Math.round((34 + n * 20) * oscNoche)}%, 0.9)`
        });
        cola.push({
          capa: 0,
          tipo: "arista",
          z: (pMid.z + pTip.z) * 0.5,
          pA: pMid,
          pB: pTip,
          grosor: 1.1,
          color: (n) => `hsla(${g.hue + 8}, 74%, ${Math.round((38 + n * 20) * oscNoche)}%, 0.9)`
        });

        if (mostrarVertices) {
          cola.push({ capa: 0, tipo: "vertice", z: pTip.z, p: pTip, radio: 1.3, color: "#86efac" });
        }
      }
    }
  }

  return { generar, obtenerDibujos };
})();