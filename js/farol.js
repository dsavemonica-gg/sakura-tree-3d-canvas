window.Farol3D = (function () {
  const pos = { x: -24, z: 98 };
  let nivelSuelo = -155;
  let carasPiedra = [];
  let carasLuz = [];

  function agregarCaja(lista, cx, y0, y1, cz, rx0, rz0, rx1, rz1, hue, sat, lumBase) {
    const b0 = { x: cx - rx0, y: y0, z: cz - rz0 };
    const b1 = { x: cx + rx0, y: y0, z: cz - rz0 };
    const b2 = { x: cx + rx0, y: y0, z: cz + rz0 };
    const b3 = { x: cx - rx0, y: y0, z: cz + rz0 };

    const t0 = { x: cx - rx1, y: y1, z: cz - rz1 };
    const t1 = { x: cx + rx1, y: y1, z: cz - rz1 };
    const t2 = { x: cx + rx1, y: y1, z: cz + rz1 };
    const t3 = { x: cx - rx1, y: y1, z: cz + rz1 };

    const caras = [
      [b0, b1, t1, t0],
      [b1, b2, t2, t1],
      [b2, b3, t3, t2],
      [b3, b0, t0, t3],
      [t0, t1, t2, t3]
    ];

    caras.forEach((pts) => lista.push({ pts, hue, sat, lumBase }));
  }

  function generar(ySuelo = -155) {
    nivelSuelo = ySuelo;
    carasPiedra = [];
    carasLuz = [];

    const y = nivelSuelo;
    // 1. Pedestal inferior
    agregarCaja(carasPiedra, pos.x, y, y + 8, pos.z, 15, 15, 11, 11, 210, 10, 38);
    // 2. Pilar central
    agregarCaja(carasPiedra, pos.x, y + 8, y + 40, pos.z, 6, 6, 5.2, 5.2, 210, 10, 42);
    // 3. Plataforma de soporte
    agregarCaja(carasPiedra, pos.x, y + 40, y + 46, pos.z, 13, 13, 12, 12, 210, 10, 40);

    // 4. Cámara luminosa (papel/fuego) + 4 esquinas de piedra
    agregarCaja(carasLuz, pos.x, y + 46, y + 61, pos.z, 7.5, 7.5, 7.5, 7.5, 42, 95, 52);

    // 5. Techo de pagoda en dos niveles
    agregarCaja(carasPiedra, pos.x, y + 61, y + 69, pos.z, 19, 19, 9, 9, 210, 12, 36);
    agregarCaja(carasPiedra, pos.x, y + 69, y + 76, pos.z, 4, 4, 1.2, 1.2, 210, 12, 46);
  }

  function obtenerPosicion() {
    return { x: pos.x, y: nivelSuelo + 54, z: pos.z };
  }

  function obtenerDibujos(proyectar, estado, cola) {
    const { dirLuz, intensidadFarol, factorNoche, progreso, mostrarVertices } = estado;
    const esc = Math.min(1, progreso / 0.35);
    if (esc <= 0) return;

    const escalarDesdeSuelo = (pt) => ({
      x: pos.x + (pt.x - pos.x) * esc,
      y: nivelSuelo + (pt.y - nivelSuelo) * esc,
      z: pos.z + (pt.z - pos.z) * esc
    });

    // Partes de piedra con iluminación solar/lunar + reflejo cálido del farol
    for (let i = 0; i < carasPiedra.length; i++) {
      const cara = carasPiedra[i];
      const pts3D = cara.pts.map(escalarDesdeSuelo);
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

      const oscuridadNoche = 1 - factorNoche * 0.45;
      const lum = Math.round(cara.lumBase * ilum * oscuridadNoche + intensidadFarol * 10);

      cola.push({
        tipo: "poligono",
        z: zSum / ptsProy.length,
        puntos: ptsProy,
        relleno: `hsl(${cara.hue}, ${cara.sat}%, ${lum}%)`,
        borde: `hsla(${cara.hue}, 15%, ${Math.min(80, lum + 15)}%, 0.45)`,
        grosorBorde: 0.7,
        mostrarVertices
      });
    }

    // Cámara de luz (apagada de día, encendida de noche)
    for (let i = 0; i < carasLuz.length; i++) {
      const cara = carasLuz[i];
      const pts3D = cara.pts.map(escalarDesdeSuelo);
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

      const lum = 38 + intensidadFarol * 48;
      const sat = 18 + intensidadFarol * 80;
      cola.push({
        tipo: "poligono",
        z: zSum / ptsProy.length,
        puntos: ptsProy,
        relleno: `hsla(42, ${sat}%, ${lum}%, ${0.85 + intensidadFarol * 0.15})`,
        borde: intensidadFarol > 0.1 ? "rgba(254, 240, 138, 0.9)" : "rgba(148, 163, 184, 0.5)",
        grosorBorde: 0.9
      });
    }

    // Halo de luz cálida en la noche
    if (intensidadFarol > 0.05 && esc > 0.8) {
      const pCentro = proyectar(pos.x, nivelSuelo + 53, pos.z);
      if (pCentro) {
        cola.push({
          tipo: "luz",
          z: pCentro.z - 5,
          p: pCentro,
          radio: 115,
          rgb: "251, 191, 36",
          intensidad: intensidadFarol
        });
      }
    }
  }

  return { generar, obtenerPosicion, obtenerDibujos };
})();