window.Render3D = (function () {
  let canvas = null;
  let ctx = null;
  let ancho = 0, alto = 0, dpr = 1;

  // Cámara libre
  let rotX = -0.26;
  let rotY = 0.25;
  let velRotX = 0, velRotY = 0;
  let distCamara = 540;
  let camX = 0, camY = -40, camZ = 15;
  const fov = 480;

  let modoArrastre = null;
  let ultimoX = 0, ultimoY = 0;
  let mouseX = -9999, mouseY = -9999;
  const teclas = {};

  const estrellas = [];
  for (let i = 0; i < 110; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.46;
    estrellas.push({
      x: Math.cos(theta) * Math.cos(phi) * 2400,
      y: Math.sin(phi) * 2400,
      z: Math.sin(theta) * Math.cos(phi) * 2400,
      tam: 0.8 + Math.random() * 1.6,
      fase: Math.random() * Math.PI * 2
    });
  }

  function inicializar(canvasId) {
    canvas = document.getElementById(canvasId);
    ctx = canvas.getContext("2d");

    window.addEventListener("resize", redimensionar);
    redimensionar();

    canvas.addEventListener("contextmenu", (e) => e.preventDefault());

    canvas.addEventListener("pointerdown", (e) => {
      modoArrastre = (e.button === 2 || e.shiftKey) ? "mover" : "rotar";
      ultimoX = e.clientX;
      ultimoY = e.clientY;
      velRotX = 0;
      velRotY = 0;
      canvas.setPointerCapture(e.pointerId);
    });

    canvas.addEventListener("pointermove", (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      if (!modoArrastre) return;

      const dx = e.clientX - ultimoX;
      const dy = e.clientY - ultimoY;
      ultimoX = e.clientX;
      ultimoY = e.clientY;

      if (modoArrastre === "rotar") {
        velRotY = dx * 0.0075;
        velRotX = -dy * 0.0075;
        rotY += velRotY;
        rotX = Math.max(-1.25, Math.min(0.4, rotX + velRotX));
      } else {
        const factor = distCamara * 0.0016;
        const cosY = Math.cos(rotY), sinY = Math.sin(rotY);
        camX -= dx * factor * cosY;
        camZ += dx * factor * sinY;
        camY += dy * factor;
        limitarCamara();
      }
    });

    canvas.addEventListener("pointerup", () => (modoArrastre = null));
    canvas.addEventListener("pointercancel", () => (modoArrastre = null));

    canvas.addEventListener("wheel", (e) => {
      e.preventDefault();
      distCamara = Math.max(140, Math.min(1100, distCamara + e.deltaY * 0.45));
      limitarCamara();
    }, { passive: false });

    window.addEventListener("keydown", (e) => (teclas[e.code] = true));
    window.addEventListener("keyup", (e) => (teclas[e.code] = false));
  }

  function limitarCamara() {
    camX = Math.max(-420, Math.min(420, camX));
    camZ = Math.max(-420, Math.min(420, camZ));
    camY = Math.max(-135, Math.min(200, camY));

    // Evitar que la cámara baje por debajo del nivel del suelo (-155)
    const minWorldY = -138;
    if (camY - distCamara * Math.sin(rotX) < minWorldY) {
      const maxSin = (camY - minWorldY) / distCamara;
      rotX = Math.asin(Math.max(-1, Math.min(1, maxSin)));
    }
  }

  function centrarCamara() {
    rotX = -0.26;
    rotY = 0.25;
    velRotX = 0;
    velRotY = 0;
    distCamara = 540;
    camX = 0;
    camY = -40;
    camZ = 15;
  }

  function redimensionar() {
    if (!canvas) return;
    dpr = window.devicePixelRatio || 1;
    ancho = window.innerWidth;
    alto = window.innerHeight;
    canvas.width = ancho * dpr;
    canvas.height = alto * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function actualizarCamara(dt) {
    if (!modoArrastre) {
      rotX += velRotX;
      rotY += velRotY;
      velRotX *= 0.9;
      velRotY *= 0.9;
      rotX = Math.max(-1.25, Math.min(0.4, rotX));
    }

    const vel = 210 * dt;
    const cosY = Math.cos(rotY), sinY = Math.sin(rotY);

    if (teclas["KeyW"] || teclas["ArrowUp"]) { camX += sinY * vel; camZ += cosY * vel; }
    if (teclas["KeyS"] || teclas["ArrowDown"]) { camX -= sinY * vel; camZ -= cosY * vel; }
    if (teclas["KeyD"] || teclas["ArrowRight"]) { camX += cosY * vel; camZ -= sinY * vel; }
    if (teclas["KeyA"] || teclas["ArrowLeft"]) { camX -= cosY * vel; camZ += sinY * vel; }
    if (teclas["KeyE"] || teclas["Space"]) { camY += vel * 0.75; }
    if (teclas["KeyQ"] || teclas["ShiftLeft"]) { camY -= vel * 0.75; }

    limitarCamara();
  }

  function proyectar(x, y, z) {
    const dx = x - camX;
    const dy = y - camY;
    const dz = z - camZ;

    const cosY = Math.cos(rotY), sinY = Math.sin(rotY);
    const x1 = dx * cosY - dz * sinY;
    const z1 = dz * cosY + dx * sinY;

    const cosX = Math.cos(rotX), sinX = Math.sin(rotX);
    const y2 = dy * cosX - z1 * sinX;
    const z2 = z1 * cosX + dy * sinX;

    const zCam = z2 + distCamara;
    if (zCam <= 10) return null;

    const escala = fov / zCam;
    return {
      px: ancho / 2 + x1 * escala,
      py: alto / 2 - y2 * escala,
      z: z2,
      escala
    };
  }

  function proyectarCielo(x, y, z) {
    const cosY = Math.cos(rotY), sinY = Math.sin(rotY);
    const x1 = x * cosY - z * sinY;
    const z1 = z * cosY + x * sinY;

    const cosX = Math.cos(rotX), sinX = Math.sin(rotX);
    const y2 = y * cosX - z1 * sinX;
    const z2 = z1 * cosX + y * sinX;

    if (z2 <= 50) return null;
    const escala = fov / z2;
    return { px: ancho / 2 + x1 * escala, py: alto / 2 - y2 * escala };
  }

  function calcularIluminacion(p0, p1, p2, dirLuz, dobleCara = false) {
    const ux = p1.x - p0.x, uy = p1.y - p0.y, uz = p1.z - p0.z;
    const vx = p2.x - p0.x, vy = p2.y - p0.y, vz = p2.z - p0.z;

    let nx = uy * vz - uz * vy;
    let ny = uz * vx - ux * vz;
    let nz = ux * vy - uy * vx;
    const mag = Math.hypot(nx, ny, nz) || 1;
    nx /= mag; ny /= mag; nz /= mag;

    let dot = nx * dirLuz.x + ny * dirLuz.y + nz * dirLuz.z;
    if (dobleCara) dot = Math.abs(dot);
    return Math.max(0.28, Math.min(1, 0.38 + 0.62 * Math.max(0, dot)));
  }

  function dibujarCielo(estado) {
    const { cielo, factorNoche, tiempo, solPos, lunaPos } = estado;

    const grad = ctx.createLinearGradient(0, 0, 0, alto);
    grad.addColorStop(0, cielo.arriba);
    grad.addColorStop(0.65, cielo.medio);
    grad.addColorStop(1, cielo.horizonte);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, ancho, alto);

    if (factorNoche > 0.05) {
      for (let i = 0; i < estrellas.length; i++) {
        const s = estrellas[i];
        const p = proyectarCielo(s.x, s.y, s.z);
        if (!p || p.py > alto * 0.78) continue;
        const brillo = (0.45 + 0.55 * Math.sin(tiempo * 2.2 + s.fase)) * factorNoche;
        ctx.fillStyle = `rgba(241, 245, 249, ${brillo.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(p.px, p.py, s.tam, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (solPos && solPos.y > -220) {
      const pSol = proyectarCielo(solPos.x, solPos.y, solPos.z);
      if (pSol) {
        const halo = ctx.createRadialGradient(pSol.px, pSol.py, 10, pSol.px, pSol.py, 90);
        halo.addColorStop(0, "rgba(254, 240, 138, 0.95)");
        halo.addColorStop(0.35, "rgba(253, 224, 71, 0.45)");
        halo.addColorStop(1, "rgba(253, 224, 71, 0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(pSol.px, pSol.py, 90, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (lunaPos && lunaPos.y > -220 && factorNoche > 0.1) {
      const pLuna = proyectarCielo(lunaPos.x, lunaPos.y, lunaPos.z);
      if (pLuna) {
        const halo = ctx.createRadialGradient(pLuna.px, pLuna.py, 8, pLuna.px, pLuna.py, 70);
        halo.addColorStop(0, `rgba(226, 232, 240, ${0.9 * factorNoche})`);
        halo.addColorStop(0.4, `rgba(148, 163, 184, ${0.28 * factorNoche})`);
        halo.addColorStop(1, "rgba(148, 163, 184, 0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(pLuna.px, pLuna.py, 70, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgba(248, 250, 252, ${factorNoche})`;
        ctx.beginPath();
        ctx.arc(pLuna.px, pLuna.py, 17, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function resolverColor(color, niebla) {
    return typeof color === "function" ? color(niebla) : color;
  }

  function renderizar(componentes, estado) {
    if (!ctx) return;

    dibujarCielo(estado);

    const colaDibujo = [];
    for (let i = 0; i < componentes.length; i++) {
      componentes[i].obtenerDibujos(proyectar, estado, colaDibujo);
    }

    let verticeHover = null;
    let mejorDist = 18;
    for (let i = 0; i < colaDibujo.length; i++) {
      const item = colaDibujo[i];
      if (item.tipo !== "vertice" || !item.etiqueta) continue;
      const d = Math.hypot(item.p.px - mouseX, item.p.py - mouseY);
      if (d < mejorDist) {
        mejorDist = d;
        verticeHover = item;
      }
    }

    // Ordenar primero por capa (-2 suelo -> -1 agua/sombras -> 0 objetos 3D) y luego por Z
    colaDibujo.sort((a, b) => {
      const ca = a.capa || 0;
      const cb = b.capa || 0;
      if (ca !== cb) return ca - cb;
      return b.z - a.z;
    });

    for (let i = 0; i < colaDibujo.length; i++) {
      const item = colaDibujo[i];
      const niebla = Math.max(0.22, Math.min(1, 1 - (item.z + 160) / 1150));

      if (item.tipo === "arista") {
        const { pA, pB, grosor, color } = item;
        ctx.beginPath();
        ctx.moveTo(pA.px, pA.py);
        ctx.lineTo(pB.px, pB.py);
        ctx.strokeStyle = resolverColor(color, niebla);
        ctx.lineWidth = Math.max(0.6, grosor * ((pA.escala + pB.escala) * 0.5));
        ctx.lineCap = "round";
        ctx.stroke();

      } else if (item.tipo === "poligono") {
        const pts = item.puntos;
        ctx.beginPath();
        if (item.curva && pts.length === 4) {
          ctx.moveTo(pts[0].px, pts[0].py);
          ctx.quadraticCurveTo(pts[1].px, pts[1].py, pts[2].px, pts[2].py);
          ctx.quadraticCurveTo(pts[3].px, pts[3].py, pts[0].px, pts[0].py);
        } else {
          ctx.moveTo(pts[0].px, pts[0].py);
          for (let k = 1; k < pts.length; k++) {
            ctx.lineTo(pts[k].px, pts[k].py);
          }
          ctx.closePath();
        }

        ctx.fillStyle = resolverColor(item.relleno, niebla);
        ctx.fill();

        if (item.borde) {
          ctx.strokeStyle = resolverColor(item.borde, niebla);
          ctx.lineWidth = (item.grosorBorde || 0.9) * pts[0].escala;
          ctx.stroke();
        }

        if (item.mostrarVertices) {
          ctx.fillStyle = resolverColor(item.borde || item.relleno, niebla);
          const rV = (item.radioVertice || 1.2) * pts[0].escala;
          for (let k = 0; k < pts.length; k++) {
            ctx.beginPath();
            ctx.arc(pts[k].px, pts[k].py, rV, 0, Math.PI * 2);
            ctx.fill();
          }
        }

      } else if (item.tipo === "vertice") {
        const esHover = item === verticeHover;
        const radio = (esHover ? item.radio * 1.9 : item.radio) * item.p.escala;

        ctx.beginPath();
        ctx.arc(item.p.px, item.p.py, radio, 0, Math.PI * 2);
        ctx.fillStyle = esHover ? "#ffffff" : resolverColor(item.color, niebla);
        ctx.fill();

        if (esHover) {
          ctx.beginPath();
          ctx.arc(item.p.px, item.p.py, radio + 4, 0, Math.PI * 2);
          ctx.strokeStyle = "#f9a8d4";
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }

      } else if (item.tipo === "luz") {
        const r = item.radio * item.p.escala;
        if (r <= 1) continue;
        const grad = ctx.createRadialGradient(item.p.px, item.p.py, r * 0.05, item.p.px, item.p.py, r);
        grad.addColorStop(0, `rgba(${item.rgb}, ${(0.75 * item.intensidad).toFixed(2)})`);
        grad.addColorStop(0.35, `rgba(${item.rgb}, ${(0.28 * item.intensidad).toFixed(2)})`);
        grad.addColorStop(1, `rgba(${item.rgb}, 0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(item.p.px, item.p.py, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (verticeHover) {
      const p = verticeHover.p;
      const texto = verticeHover.etiqueta;
      ctx.font = "12px monospace";
      const wTexto = ctx.measureText(texto).width + 12;

      ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
      ctx.fillRect(p.px + 10, p.py - 24, wTexto, 22);
      ctx.strokeStyle = "#f9a8d4";
      ctx.lineWidth = 1;
      ctx.strokeRect(p.px + 10, p.py - 24, wTexto, 22);

      ctx.fillStyle = "#f8fafc";
      ctx.fillText(texto, p.px + 16, p.py - 9);
    }
  }

  return { inicializar, actualizarCamara, centrarCamara, calcularIluminacion, renderizar };
})();