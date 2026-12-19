window.Rosas3D = (function () {
  let rosas = [];
  let nivelSuelo = -155;

  const configuraciones = [
    { x: 112, z: -72, escala: 1.0, numPetalos: 20, delay: 0.1 },
    { x: -165, z: -65, escala: 0.85, numPetalos: 18, delay: 0.2 },
    { x: 145, z: 88, escala: 0.8, numPetalos: 16, delay: 0.26 },
    { x: 18, z: 148, escala: 0.92, numPetalos: 18, delay: 0.16 }
  ];

  function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }
  function lerp(a, b, t) {
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t };
  }

  function obtenerPosiciones() { return configuraciones; }

  function generar(ySuelo = -155) {
    nivelSuelo = ySuelo;
    rosas = configuraciones.map((cfg) =>
      crearRosa(cfg.x, nivelSuelo, cfg.z, cfg.escala, cfg.numPetalos, cfg.delay)
    );
  }

  function crearRosa(rx, ry, rz, escala, numPetalos, delay) {
    const alturaTallo = 45 * escala;
    const curvaX = (rx > 0 ? 4 : -4) * escala;
    const tallo = [];
    for (let i = 0; i <= 4; i++) {
      const f = i / 4;
      tallo.push({ x: rx + curvaX * f * f, y: ry + alturaTallo * f, z: rz - 4 * escala * Math.sin(f * 1.57) });
    }

    const cima = tallo[4];
    const hojasTallo = [
      { segIdx: 1, inicio: 0.22, puntos: crearHojaTallo(tallo[1], 1, escala) },
      { segIdx: 2, inicio: 0.32, puntos: crearHojaTallo(tallo[2], -1, escala) }
    ];

    const sepalos = [];
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.3;
      const dx = Math.cos(a), dz = Math.sin(a), tx = -dz, tz = dx;
      sepalos.push([
        { x: cima.x, y: cima.y - 1 * escala, z: cima.z },
        { x: cima.x + dx * 5.5 * escala + tx * 3 * escala, y: cima.y - 1.5 * escala, z: cima.z + dz * 5.5 * escala + tz * 3 * escala },
        { x: cima.x + dx * 12 * escala, y: cima.y - 4 * escala, z: cima.z + dz * 12 * escala },
        { x: cima.x + dx * 5.5 * escala - tx * 3 * escala, y: cima.y - 1.5 * escala, z: cima.z + dz * 5.5 * escala - tz * 3 * escala }
      ]);
    }

    const petalos = [];
    const anguloAureo = 2.39996323;
    for (let i = 0; i < numPetalos; i++) {
      const u = i / Math.max(1, numPetalos - 1);
      const theta = i * anguloAureo;
      const dx = Math.cos(theta), dz = Math.sin(theta), tx = -dz, tz = dx;
      const rBase = (1.2 + u * 6.2) * escala;
      const yBase = -u * 2.4 * escala;
      const hPet = (9 + u * 9.5) * escala;
      const wPet = (4.5 + u * 8.5) * escala;
      const ap = 0.22 + u * 0.92;

      const rMid = rBase + Math.sin(ap * 0.72) * hPet * 0.78;
      const yMid = yBase + Math.cos(ap * 0.72) * hPet * 0.78;
      const rTop = rBase + Math.sin(ap) * hPet;
      const yTop = yBase + Math.cos(ap) * hPet;

      petalos.push({
        u,
        hue: 342 + u * 12,
        luz: 38 + u * 22,
        puntos: [
          { x: cima.x + dx * rBase, y: cima.y + yBase, z: cima.z + dz * rBase },
          { x: cima.x + dx * (rMid - wPet * 0.1) + tx * wPet * 0.6, y: cima.y + yMid, z: cima.z + dz * (rMid - wPet * 0.1) + tz * wPet * 0.6 },
          { x: cima.x + dx * rTop, y: cima.y + yTop, z: cima.z + dz * rTop },
          { x: cima.x + dx * (rMid - wPet * 0.1) - tx * wPet * 0.6, y: cima.y + yMid, z: cima.z + dz * (rMid - wPet * 0.1) - tz * wPet * 0.6 }
        ]
      });
    }

    return { rx, rz, escala, delay, tallo, hojasTallo, sepalos, petalos };
  }

  function crearHojaTallo(origen, lado, escala) {
    const l = 14 * escala, w = 5 * escala;
    return [
      { x: origen.x, y: origen.y, z: origen.z },
      { x: origen.x + lado * l * 0.4, y: origen.y + l * 0.2 + w * 0.3, z: origen.z + w },
      { x: origen.x + lado * l * 0.9, y: origen.y + l * 0.35 - 1.5 * escala, z: origen.z + lado * l * 0.3 },
      { x: origen.x + lado * l * 0.4, y: origen.y + l * 0.2 - w * 0.3, z: origen.z - w }
    ];
  }

  function obtenerDibujos(proyectar, estado, cola) {
    const { vientoX, vientoZ, vientoFase, mostrarVertices, progreso, dirLuz, factorNoche } = estado;

    for (let r = 0; r < rosas.length; r++) {
      const rosa = rosas[r];
      const rProg = Math.max(0, Math.min(1, (progreso - rosa.delay) / (0.88 - rosa.delay)));
      if (rProg <= 0) continue;

      const osc = Math.sin(vientoFase * 1.4 + rosa.rx * 0.05);
      const vx = vientoX * 0.55 + osc * 1.5;
      const vz = vientoZ * 0.55 + Math.cos(vientoFase + rosa.rz * 0.05) * 1.2;

      const aplicarViento = (pt) => {
        const f = Math.max(0, (pt.y - nivelSuelo) / (45 * rosa.escala));
        return { x: pt.x + vx * f * f, y: pt.y, z: pt.z + vz * f * f };
      };

      const talloMundo = rosa.tallo.map(aplicarViento);
      const cimaMundo = talloMundo[4];
      const talloProg = Math.max(0, Math.min(1, rProg / 0.45)) * 4;

      for (let i = 0; i < 4; i++) {
        const fSeg = Math.max(0, Math.min(1, talloProg - i));
        if (fSeg <= 0) break;
        const pA = proyectar(talloMundo[i].x, talloMundo[i].y, talloMundo[i].z);
        const fin = lerp(talloMundo[i], talloMundo[i + 1], fSeg);
        const pB = proyectar(fin.x, fin.y, fin.z);

        if (pA && pB) {
          cola.push({
            tipo: "arista",
            z: (pA.z + pB.z) * 0.5,
            pA,
            pB,
            grosor: 2.6 * rosa.escala,
            color: (n) => `hsla(130, 65%, ${Math.round((32 + n * 18) * (1 - factorNoche * 0.4))}%, 0.9)`
          });
        }
      }

      rosa.hojasTallo.forEach((hoja) => {
        const hProg = Math.max(0, Math.min(1, (rProg - hoja.inicio) / 0.2));
        if (hProg <= 0) return;
        const esc = easeOutCubic(hProg);
        const origen = talloMundo[hoja.segIdx];
        const pts3D = hoja.puntos.map((pt) => lerp(origen, aplicarViento(pt), esc));
        const ilum = Render3D.calcularIluminacion(pts3D[0], pts3D[1], pts3D[2], dirLuz, true);

        const ptsProy = [];
        let zSum = 0;
        for (let k = 0; k < 4; k++) {
          const p = proyectar(pts3D[k].x, pts3D[k].y, pts3D[k].z);
          if (!p) return;
          ptsProy.push(p);
          zSum += p.z;
        }
        cola.push({
          tipo: "poligono",
          curva: true,
          z: zSum * 0.25,
          puntos: ptsProy,
          relleno: `hsla(130, 72%, ${Math.round(42 * ilum * (1 - factorNoche * 0.4))}%, 0.88)`,
          borde: "hsla(135, 75%, 60%, 0.55)",
          mostrarVertices
        });
      });

      const sepProg = easeOutCubic(Math.max(0, Math.min(1, (rProg - 0.42) / 0.2)));
      if (sepProg > 0) {
        rosa.sepalos.forEach((sep) => {
          const pts3D = sep.map((pt) => lerp(cimaMundo, aplicarViento(pt), sepProg));
          const ptsProy = [];
          let zSum = 0;
          for (let k = 0; k < 4; k++) {
            const p = proyectar(pts3D[k].x, pts3D[k].y, pts3D[k].z);
            if (!p) return;
            ptsProy.push(p);
            zSum += p.z;
          }
          cola.push({
            tipo: "poligono",
            curva: true,
            z: zSum * 0.25,
            puntos: ptsProy,
            relleno: `hsla(125, 70%, ${Math.round(36 * (1 - factorNoche * 0.4))}%, 0.88)`
          });
        });
      }

      if (rProg > 0.46) {
        for (let i = 0; i < rosa.petalos.length; i++) {
          const pet = rosa.petalos[i];
          const petProg = easeOutCubic(Math.max(0, Math.min(1, (rProg - (0.46 + pet.u * 0.28)) / 0.24)));
          if (petProg <= 0) continue;

          const pts3D = pet.puntos.map((pt) => lerp(cimaMundo, aplicarViento(pt), petProg));
          const ilum = Render3D.calcularIluminacion(pts3D[0], pts3D[1], pts3D[2], dirLuz, true);

          const ptsProy = [];
          let zSum = 0;
          let valido = true;
          for (let k = 0; k < 4; k++) {
            const p = proyectar(pts3D[k].x, pts3D[k].y, pts3D[k].z);
            if (!p) { valido = false; break; }
            ptsProy.push(p);
            zSum += p.z;
          }
          if (valido) {
            const lum = Math.round(pet.luz * ilum * (1 - factorNoche * 0.38));
            cola.push({
              tipo: "poligono",
              curva: true,
              z: zSum * 0.25,
              puntos: ptsProy,
              relleno: `hsla(${pet.hue}, 84%, ${lum}%, 0.9)`,
              borde: `hsla(${pet.hue}, 95%, ${Math.min(85, lum + 20)}%, 0.65)`,
              mostrarVertices
            });
          }
        }
      }
    }
  }

  return { generar, obtenerDibujos, obtenerPosiciones };
})();