const canvas = document.getElementById("universo");
const ctx = canvas.getContext("2d");

const TAU = Math.PI * 2;

/* ================== AJUSTES FÁCILES ================== */
const PISOS = 6;                                // pisos de ramas del árbol
const RADIOS_ANILLOS = [0.36, 0.54, 0.72, 0.9]; // anillos de puntos alrededor de la base
/* ==================================================== */

let ancho, alto;
let arbol = [];
let cubos = [];
let chispas = [];
let luces = [];
let puntosEstrella = [];
let cintas = [];
let orbitales = [];
let cubosOrb = [];
let estrellas = [];
let meteoros = [];
let copos = [];

// Giro de la escena con el mouse / dedo
let giroVista = 0;      // ángulo acumulado
let velGiro = 0;        // inercia
let arrastrando = false;
let ultimoX = 0;

function ajustarCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    ancho = window.innerWidth;
    alto = window.innerHeight;

    canvas.width = ancho * dpr;
    canvas.height = alto * dpr;

    canvas.style.width = ancho + "px";
    canvas.style.height = alto + "px";

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

window.addEventListener("resize", ajustarCanvas);
ajustarCanvas();

/* ---------- Control: arrastra para girar la escena ---------- */

canvas.style.touchAction = "none";
canvas.style.cursor = "grab";

window.addEventListener("pointerdown", e => {
    arrastrando = true;
    ultimoX = e.clientX;
    velGiro = 0;
    canvas.style.cursor = "grabbing";
});

window.addEventListener("pointermove", e => {
    if (!arrastrando) return;
    const dx = e.clientX - ultimoX;
    ultimoX = e.clientX;
    const d = dx * 0.008;
    giroVista += d;
    velGiro = d;
});

function soltar() {
    arrastrando = false;
    canvas.style.cursor = "grab";
}
window.addEventListener("pointerup", soltar);
window.addEventListener("pointercancel", soltar);

/* ---------- Sprites de brillo ---------- */

function crearBrillo(r, g, b, tam = 64) {
    const c = document.createElement("canvas");
    c.width = c.height = tam;
    const x = c.getContext("2d");
    const grad = x.createRadialGradient(tam / 2, tam / 2, 0, tam / 2, tam / 2, tam / 2);
    grad.addColorStop(0, `rgba(${r},${g},${b},1)`);
    grad.addColorStop(0.25, `rgba(${r},${g},${b},0.5)`);
    grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
    x.fillStyle = grad;
    x.fillRect(0, 0, tam, tam);
    return c;
}

const brilloBlanco = crearBrillo(255, 255, 255);
const brilloDorado = crearBrillo(255, 215, 110, 128);
const brilloTurquesa = crearBrillo(80, 255, 200, 128);
const spritesLuces = [
    crearBrillo(255, 205, 110),
    crearBrillo(255, 90, 95),
    crearBrillo(110, 190, 255),
    crearBrillo(255, 255, 255)
];

/* ---------- Medidas según la pantalla ---------- */

function medidas() {
    const H = Math.min(alto * 0.42, ancho * 1.0);
    return {
        H,
        e: H / 400,
        cx: ancho / 2,
        cy: alto * 0.62,
        yAro: alto * 0.62 + H * 0.04,
        A: H * 0.36,
        rxBase: Math.min(ancho * 0.52, H)
    };
}

/* ---------- Árbol de puntos con ramas en pisos ---------- */

// 0-4 verdes/turquesa (oscuro → brillante), 5-7 cálidos
const COLORES = [
    "#14803f", "#1fb55a", "#3ee37f", "#6bf2a6", "#4fe8d0",
    "#ffe27a", "#ffffff", "#ffb3c8"
];

// Radio aproximado del contorno a cada altura
function envolvente(h) {
    return Math.pow(1 - h, 0.92) * 0.92;
}

function crearArbol() {
    arbol = [];
    cubos = COLORES.map(() => []);
    chispas = [];

    function agregar(h, ang, radio, d, tam) {
        let b;
        if (Math.random() < 0.04 + 0.08 * (1 - h)) {
            b = 5 + Math.floor(Math.random() * 3);
        } else {
            b = Math.max(0, Math.min(4, Math.floor(d * 3.2 + Math.random() * 1.6)));
        }

        const p = { h, ang, radio, tam, x: 0, y: 0, z: 0, s: 1 };
        arbol.push(p);
        cubos[b].push(p);

        if (Math.random() < 0.03) {
            chispas.push({ p, fase: Math.random() * TAU });
        }
    }

    // Ramas: salen del tronco, bajan hacia afuera y se abren en abanico
    for (let k = 0; k < PISOS; k++) {
        const hBot = Math.max(0, k / PISOS - 0.02);
        const hTop = Math.min(1, (k + 1.5) / PISOS);
        const Rk = Math.pow(1 - k / PISOS, 0.95) * 0.98;
        const ramas = 12 + (PISOS - 1 - k) * 3;

        for (let r = 0; r < ramas; r++) {
            const ang0 = (r / ramas) * TAU + Math.random() * 0.4 + k * 0.5;

            for (let i = 0; i < 30; i++) {
                const d = Math.pow(Math.random(), 0.75);
                const lat = (Math.random() - 0.5) * (0.12 + d * 0.22);
                const h = hTop - (hTop - hBot) * Math.pow(d, 1.25) + (Math.random() - 0.5) * 0.012;

                agregar(
                    Math.min(1, Math.max(0, h)),
                    ang0 + lat,
                    Rk * d * (0.92 + Math.random() * 0.16),
                    d,
                    0.9 + Math.random() * 1.5
                );
            }
        }
    }

    // Tronco / relleno interior
    for (let i = 0; i < 260; i++) {
        const h = Math.random() * 0.97;
        agregar(h, Math.random() * TAU, envolvente(h) * 0.35 * Math.random(), 0, 0.9 + Math.random() * 1.2);
    }
}

// Guirnaldas doradas en espiral con luces de colores
function crearLuces() {
    luces = [];

    for (let g = 0; g < 2; g++) {
        const n = 230;
        for (let i = 0; i < n; i++) {
            const s = i / n;
            const h = 0.05 + s * 0.86;
            const luz = i % 7 === 0;

            luces.push({
                h,
                ang: s * TAU * 6.5 + g * Math.PI,
                radio: envolvente(h) * 0.88,
                luz,
                sprite: spritesLuces[(Math.floor(i / 7) + g * 2) % spritesLuces.length],
                fase: Math.random() * TAU,
                x: 0, y: 0, z: 0
            });
        }
    }
}

function crearEstrellaPuntos() {
    puntosEstrella = [];

    const vertices = [];
    for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? 1 : 0.42;
        const a = i * Math.PI / 5 - Math.PI / 2;
        vertices.push([Math.cos(a) * r, Math.sin(a) * r]);
    }

    // Contorno
    for (let i = 0; i < 10; i++) {
        const a = vertices[i];
        const b = vertices[(i + 1) % 10];
        for (let k = 0; k < 26; k++) {
            const t = Math.random();
            puntosEstrella.push({
                x: a[0] + (b[0] - a[0]) * t + (Math.random() - 0.5) * 0.05,
                y: a[1] + (b[1] - a[1]) * t + (Math.random() - 0.5) * 0.05,
                fase: Math.random() * TAU
            });
        }
    }

    function dentro(px, py) {
        let c = false;
        for (let i = 0, j = 9; i < 10; j = i++) {
            const xi = vertices[i][0], yi = vertices[i][1];
            const xj = vertices[j][0], yj = vertices[j][1];
            if ((yi > py) !== (yj > py) &&
                px < (xj - xi) * (py - yi) / (yj - yi) + xi) c = !c;
        }
        return c;
    }

    let n = 0;
    while (n < 160) {
        const px = Math.random() * 2 - 1;
        const py = Math.random() * 2 - 1;
        if (dentro(px, py)) {
            puntosEstrella.push({ x: px, y: py, fase: Math.random() * TAU });
            n++;
        }
    }
}

/* ---------- Anillos de puntos y polvo del disco ---------- */

const COLORES_ORB = ["#5dffd0", "#ffd95a", "#7dffb0", "#ffffff", "#ff9fb8"];

function crearOrbitales() {
    orbitales = [];
    cubosOrb = COLORES_ORB.map(() => []);

    function agregar(p, c) {
        p.x = 0; p.y = 0; p.z = 0;
        orbitales.push(p);
        cubosOrb[c].push(p);
    }

    const anillos = [
        { r: RADIOS_ANILLOS[0], n: 200, vel: 0.00048, c: 0, tam: 1.9 },
        { r: RADIOS_ANILLOS[1], n: 240, vel: -0.00036, c: 1, tam: 1.8 },
        { r: RADIOS_ANILLOS[2], n: 280, vel: 0.00028, c: 2, tam: 1.7 },
        { r: RADIOS_ANILLOS[3], n: 320, vel: -0.00021, c: 0, tam: 1.6 }
    ];

    anillos.forEach(an => {
        for (let i = 0; i < an.n; i++) {
            agregar({
                r: an.r + (Math.random() - 0.5) * 0.012,
                a0: Math.random() * TAU,
                vel: an.vel * (0.92 + Math.random() * 0.16),
                tam: an.tam * (0.7 + Math.random() * 0.6),
                alfa: 0.85
            }, Math.random() < 0.18 ? 3 : an.c);
        }
    });

    // Polvo del disco (gira más rápido en el centro)
    for (let i = 0; i < 650; i++) {
        const c = Math.random() < 0.4 ? 0 : (Math.random() < 0.6 ? 1 : (Math.random() < 0.5 ? 3 : 4));
        agregar({
            r: 0.12 + 0.88 * Math.sqrt(Math.random()),
            a0: Math.random() * TAU,
            vel: 0.0003,
            tam: 0.8 + Math.random() * 1.1,
            alfa: 0.3 + Math.random() * 0.25
        }, c);
    }
}

/* ---------- Brazos de la galaxia ---------- */

function crearCintas() {
    cintas = [];

    const defs = [
        { color: "#ffd95a", claro: "#fff2bd", ang0: Math.PI * 0.95, n: 1000 },
        { color: "#5dffd0", claro: "#d4fff0", ang0: Math.PI * -0.05, n: 1000 },
        { color: "#ff9fb8", claro: "#ffe0ea", ang0: Math.PI * 0.45, n: 700 },
        { color: "#8fb4ff", claro: "#e0ebff", ang0: Math.PI * 1.45, n: 700 }
    ];

    const o = () => (Math.random() < 0.5 ? -1 : 1) * Math.pow(Math.random(), 2.2);

    defs.forEach(d => {
        const nucleo = [];
        const polvo = [];

        for (let i = 0; i < d.n; i++) {
            const esNucleo = Math.random() < 0.45;
            const k = esNucleo ? 0.28 : 1;

            const p = {
                u0: Math.random(),
                o1: o() * k,
                o2: o() * k,
                tam: 0.9 + Math.random() * 1.6,
                x: 0, y: 0, z: 0, s: 1, al: 0
            };

            (esNucleo ? nucleo : polvo).push(p);
        }

        cintas.push({ ...d, nucleo, polvo });
    });

    // Polvo fino adicional para dar profundidad a la galaxia.
    for (let i = 0; i < 5000; i++) {
        const c = cintas[i % cintas.length];
        c.polvo.push({
            u0: Math.random(),
            o1: o() * 1.25,
            o2: o() * 1.25,
            tam: 0.45 + Math.random() * 1.0,
            x: 0, y: 0, z: 0, s: 1, al: 0
        });
    }
}

/* ---------- Fondo ---------- */

function crearEstrellas() {
    estrellas = [];
    for (let i = 0; i < 480; i++) {
        estrellas.push({
            x: Math.random(),
            y: Math.random(),
            radio: Math.random() * 1.5 + 0.3,
            brillo: Math.random() * 6,
            velocidad: Math.random() * 0.02 + 0.005
        });
    }
}

function crearCopos() {
    copos = [];
    for (let i = 0; i < 80; i++) {
        copos.push({
            x: Math.random(),
            y: Math.random(),
            r: Math.random() * 1.6 + 0.5,
            v: Math.random() * 0.0007 + 0.0002,
            fase: Math.random() * TAU
        });
    }
}

function crearMeteoro() {
    meteoros.push({
        x: Math.random() * ancho,
        y: -20,
        velocidadX: Math.random() * 5 + 3,
        velocidadY: Math.random() * 5 + 3,
        vida: 1,
        longitud: Math.random() * 65 + 35
    });
}

/* ================== DIBUJO ================== */

function dibujarEstrellas() {
    estrellas.forEach(e => {
        e.brillo += e.velocidad;
        const opacidad = 0.4 + Math.abs(Math.sin(e.brillo)) * 0.6;

        ctx.beginPath();
        ctx.arc(e.x * ancho, e.y * alto, e.radio, 0, TAU);
        ctx.fillStyle = `rgba(255, 245, 220, ${opacidad})`;
        ctx.fill();
    });
}

function dibujarAura(m) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const gy = m.cy - m.H * 0.45;
    const grad = ctx.createRadialGradient(m.cx, gy, 10, m.cx, gy, m.H * 0.95);
    grad.addColorStop(0, "rgba(40, 200, 110, 0.16)");
    grad.addColorStop(0.55, "rgba(30, 150, 90, 0.05)");
    grad.addColorStop(1, "rgba(20, 100, 60, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, ancho, alto);
    ctx.restore();
}

// Aro grande brillante del suelo
function dibujarAro(m, tiempo) {
    const rx = m.rxBase;
    const ry = rx * 0.27;
    const pulso = 0.85 + Math.sin(tiempo * 0.002) * 0.15;

    ctx.save();
    ctx.translate(m.cx, m.yAro);

    ctx.fillStyle = "rgba(0, 18, 10, 0.55)";
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, TAU);
    ctx.fill();

    ctx.globalCompositeOperation = "lighter";
    ctx.shadowColor = "#2cff8c";
    ctx.shadowBlur = 35;
    ctx.strokeStyle = `rgba(35, 200, 105, ${0.5 * pulso})`;
    ctx.lineWidth = 14 * m.e + 4;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, TAU);
    ctx.stroke();

    ctx.shadowBlur = 14;
    ctx.strokeStyle = `rgba(150, 255, 195, ${0.7 * pulso})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx * 0.985, ry * 0.985, 0, 0, TAU);
    ctx.stroke();

    ctx.restore();
}

// Núcleo luminoso de la galaxia en la base del árbol
function dibujarNucleo(m, tiempo) {
    const pulso = 0.85 + Math.sin(tiempo * 0.0025) * 0.15;

    ctx.save();
    ctx.globalCompositeOperation = "lighter";

    let s = m.H * 0.9 * pulso;
    ctx.globalAlpha = 0.22;
    ctx.drawImage(brilloTurquesa, m.cx - s / 2, m.yAro - s * 0.2, s, s * 0.4);

    s = m.H * 0.45 * pulso;
    ctx.globalAlpha = 0.3;
    ctx.drawImage(brilloDorado, m.cx - s / 2, m.yAro - s * 0.25, s, s * 0.5);

    ctx.restore();
}

/* ----- Anillos de puntos y polvo del disco ----- */

function actualizarOrbitales(m, tiempo) {
    for (let i = 0; i < orbitales.length; i++) {
        const p = orbitales[i];
        const ang = p.a0 + tiempo * p.vel / (0.45 + p.r) + giroVista;
        const rx = p.r * m.rxBase;
        const sn = Math.sin(ang);

        p.x = m.cx + Math.cos(ang) * rx;
        p.y = m.yAro + sn * rx * 0.27;
        p.z = sn;
    }
}

function dibujarOrbitales(m, frente) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";

    ctx.lineWidth = 1;
    ctx.strokeStyle = "#78ffc8";
    ctx.globalAlpha = frente ? 0.22 : 0.1;

    RADIOS_ANILLOS.forEach(r => {
        ctx.beginPath();
        ctx.ellipse(
            m.cx, m.yAro,
            r * m.rxBase, r * m.rxBase * 0.27,
            0,
            frente ? 0 : Math.PI,
            frente ? Math.PI : TAU
        );
        ctx.stroke();
    });

    for (let b = 0; b < cubosOrb.length; b++) {
        ctx.fillStyle = COLORES_ORB[b];
        const lista = cubosOrb[b];

        for (let i = 0; i < lista.length; i++) {
            const p = lista[i];
            if ((p.z >= 0) !== frente) continue;

            const s = p.tam * m.e * (0.9 + 0.25 * p.z) * 1.2;
            ctx.globalAlpha = p.alfa * (frente ? 1 : 0.6);
            ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s);
        }
    }

    ctx.restore();
}

/* ----- Árbol ----- */

function infoArbol(tiempo) {
    return {
        latido: 1 + Math.sin(tiempo * 0.002) * 0.012,
        cyF: alto * 0.62 + Math.sin(tiempo * 0.0015) * 6,
        rot: tiempo * 0.00032 + giroVista
    };
}

function dibujarArbol(m, tiempo, info) {
    const { latido, cyF, rot } = info;

    for (let i = 0; i < arbol.length; i++) {
        const p = arbol[i];
        const giro = p.ang + rot;
        const rad = p.radio * m.A * latido;
        const sn = Math.sin(giro);

        p.z = sn;
        p.x = m.cx + Math.cos(giro) * rad;
        p.y = cyF - p.h * m.H * latido + sn * rad * 0.16;
        p.s = p.tam * m.e * (0.9 + 0.3 * sn) * 1.15;
    }

    ctx.save();
    ctx.globalCompositeOperation = "lighter";

    for (let pasada = 0; pasada < 2; pasada++) {
        ctx.globalAlpha = pasada === 0 ? 0.42 : 0.92;
        const atras = pasada === 0;

        for (let b = 0; b < cubos.length; b++) {
            ctx.fillStyle = COLORES[b];
            const lista = cubos[b];

            for (let i = 0; i < lista.length; i++) {
                const p = lista[i];
                if ((p.z < 0) === atras) {
                    ctx.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s);
                }
            }
        }
    }

    // Guirnaldas
    for (let i = 0; i < luces.length; i++) {
        const l = luces[i];
        const giro = l.ang + rot;
        const rad = l.radio * m.A * latido;
        const sn = Math.sin(giro);

        l.z = sn;
        l.x = m.cx + Math.cos(giro) * rad;
        l.y = cyF - l.h * m.H * latido + sn * rad * 0.16;
    }

    ctx.fillStyle = "#ffe9a8";

    for (let i = 0; i < luces.length; i++) {
        const l = luces[i];
        if (l.luz) continue;

        const s = 1.7 * m.e * (0.9 + 0.25 * l.z) * 1.15;
        ctx.globalAlpha = l.z < 0 ? 0.35 : 0.85;
        ctx.fillRect(l.x - s / 2, l.y - s / 2, s, s);
    }

    for (let i = 0; i < luces.length; i++) {
        const l = luces[i];
        if (!l.luz) continue;

        const tw = 0.5 + 0.5 * Math.sin(tiempo * 0.004 + l.fase);
        const s = 18 * m.e * (0.8 + tw * 0.5) * (0.85 + 0.2 * l.z);
        const k = l.z < 0 ? 0.5 : 1;

        ctx.globalAlpha = (0.45 + tw * 0.55) * k;
        ctx.drawImage(l.sprite, l.x - s / 2, l.y - s / 2, s, s);

        const c = s * 0.3;
        ctx.globalAlpha = tw * 0.9 * k;
        ctx.drawImage(brilloBlanco, l.x - c / 2, l.y - c / 2, c, c);
    }

    // Destellos
    for (let i = 0; i < chispas.length; i++) {
        const c = chispas[i];
        const tw = Math.max(0, Math.sin(tiempo * 0.004 + c.fase));
        if (tw < 0.05) continue;

        const s = 13 * m.e * tw * (0.8 + 0.3 * c.p.z);
        ctx.globalAlpha = tw * (c.p.z < 0 ? 0.5 : 0.9);
        ctx.drawImage(brilloBlanco, c.p.x - s / 2, c.p.y - s / 2, s, s);
    }

    ctx.restore();
}

// Anillos de luz que suben por el árbol
function dibujarAscendentes(m, tiempo, info, frente) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = "#b5ffdc";
    ctx.shadowColor = "#3dffb0";
    ctx.shadowBlur = 12;

    for (let i = 0; i < 3; i++) {
        const t = (tiempo * 0.00014 + i / 3) % 1;
        const h = 0.04 + t * 0.9;
        const rx = envolvente(h) * m.A * 1.18 * info.latido + 6 * m.e;
        const y = info.cyF - h * m.H * info.latido;
        const a = Math.sin(t * Math.PI);

        ctx.globalAlpha = a * (frente ? 0.9 : 0.3);
        ctx.beginPath();
        ctx.ellipse(
            m.cx, y,
            rx, rx * 0.16,
            0,
            frente ? 0 : Math.PI,
            frente ? Math.PI : TAU
        );
        ctx.stroke();
    }

    ctx.restore();
}

function dibujarEstrellaTope(m, tiempo, info) {
    const R = m.H * 0.075;
    const x = m.cx;
    const y = info.cyF - m.H * info.latido - R * 0.75;
    const giro = tiempo * 0.0011;
    const cg = Math.cos(giro);

    ctx.save();
    ctx.globalCompositeOperation = "lighter";

    const halo = R * 4.2 * (0.9 + Math.sin(tiempo * 0.003) * 0.1);
    ctx.globalAlpha = 0.65;
    ctx.drawImage(brilloDorado, x - halo / 2, y - halo / 2, halo, halo);

    ctx.fillStyle = "#ffd866";

    for (let i = 0; i < puntosEstrella.length; i++) {
        const p = puntosEstrella[i];
        const tw = 0.55 + 0.45 * Math.sin(tiempo * 0.005 + p.fase);
        const px = x + p.x * R * cg;
        const py = y + p.y * R;
        const s = (1.2 + tw * 1.2) * m.e * 1.2;

        ctx.globalAlpha = 0.4 + tw * 0.6;
        ctx.fillRect(px - s / 2, py - s / 2, s, s);
    }

    ctx.restore();
}

/* ----- Brazos de la galaxia ----- */

function actualizarCintas(m, tiempo) {
    const yBase = m.cy + m.H * 0.03;
    const giroG = tiempo * 0.00018 + giroVista;

    cintas.forEach(c => {
        [c.nucleo, c.polvo].forEach(lista => {
            for (let i = 0; i < lista.length; i++) {
                const p = lista[i];
                const u = (p.u0 + tiempo * 0.000028) % 1;

                const a = c.ang0 + 2.9 * Math.pow(u, 0.72) + giroG;
                const rr = (0.1 + 1.12 * Math.pow(u, 0.95)) * m.H;
                const grosor = (0.008 + 0.07 * Math.pow(Math.sin(u * Math.PI * 0.92), 0.9)) * m.H;
                const sa = Math.sin(a);

                p.x = m.cx + Math.cos(a) * rr * 0.95 + p.o1 * grosor;
                p.y = yBase + sa * rr * 0.3 + u * u * 0.38 * m.H + p.o2 * grosor * 0.6;
                p.z = sa;
                p.al = Math.pow(Math.sin(u * Math.PI), 0.55);
                p.s = p.tam * m.e * (1.55 - u * 0.55);
            }
        });
    });
}

function dibujarCintas(m, frente) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";

    cintas.forEach(c => {
        const capas = [
            { lista: c.polvo, color: c.color, a: 0.75 },
            { lista: c.nucleo, color: c.claro, a: 0.95 }
        ];

        capas.forEach(capa => {
            ctx.fillStyle = capa.color;

            for (let i = 0; i < capa.lista.length; i++) {
                const p = capa.lista[i];
                if ((p.z >= 0) !== frente) continue;

                ctx.globalAlpha = p.al * capa.a * (frente ? 1 : 0.6);
                ctx.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s);
            }
        });
    });

    ctx.restore();
}

/* ----- Resto ----- */

function dibujarCopos(tiempo) {
    ctx.fillStyle = "#ffffff";

    copos.forEach(c => {
        c.y += c.v * 16;
        if (c.y > 1.02) {
            c.y = -0.02;
            c.x = Math.random();
        }

        const x = (c.x + Math.sin(tiempo * 0.0006 + c.fase) * 0.01) * ancho;

        ctx.globalAlpha = 0.3 + c.r * 0.2;
        ctx.beginPath();
        ctx.arc(x, c.y * alto, c.r, 0, TAU);
        ctx.fill();
    });

    ctx.globalAlpha = 1;
}

function dibujarMeteoros() {
    meteoros.forEach(m => {
        m.x += m.velocidadX;
        m.y += m.velocidadY;
        m.vida -= 0.012;

        const mod = Math.hypot(m.velocidadX, m.velocidadY);
        const tx = m.x - (m.velocidadX / mod) * m.longitud;
        const ty = m.y - (m.velocidadY / mod) * m.longitud;

        const grad = ctx.createLinearGradient(tx, ty, m.x, m.y);
        grad.addColorStop(0, "rgba(255, 230, 190, 0)");
        grad.addColorStop(1, `rgba(255, 240, 210, ${Math.max(m.vida, 0)})`);

        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(m.x, m.y);
        ctx.strokeStyle = grad;
        ctx.lineWidth = 2;
        ctx.stroke();
    });

    meteoros = meteoros.filter(m =>
        m.vida > 0 && m.x < ancho + 100 && m.y < alto + 100
    );
}

/* ================== ANIMACIÓN ================== */

function animar(tiempo) {
    ctx.clearRect(0, 0, ancho, alto);

    // Inercia al soltar
    if (!arrastrando) {
        giroVista += velGiro;
        velGiro *= 0.95;
    }

    const m = medidas();
    const info = infoArbol(tiempo);

    actualizarOrbitales(m, tiempo);
    actualizarCintas(m, tiempo);

    // Fondo
    dibujarEstrellas();
    dibujarAura(m);
    dibujarAro(m, tiempo);
    dibujarNucleo(m, tiempo);

    // Mitad de atrás
    dibujarOrbitales(m, false);
    dibujarCintas(m, false);
    dibujarAscendentes(m, tiempo, info, false);

    // Árbol
    dibujarArbol(m, tiempo, info);

    // Mitad de adelante
    dibujarOrbitales(m, true);
    dibujarCintas(m, true);
    dibujarAscendentes(m, tiempo, info, true);

    dibujarEstrellaTope(m, tiempo, info);

    dibujarCopos(tiempo);
    dibujarMeteoros();

    if (Math.random() < 0.008) crearMeteoro();

    requestAnimationFrame(animar);
}

/* ================== CONTADOR ================== */

const fechaInicio = new Date("2026-10-24T21:28:00");

function actualizarContador() {
    const ahora = new Date();
    const diferencia = ahora - fechaInicio;

    if (diferencia < 0) return;

    const dias = Math.floor(diferencia / (1000 * 60 * 60 * 24));
    const horas = Math.floor((diferencia / (1000 * 60 * 60)) % 24);
    const minutos = Math.floor((diferencia / (1000 * 60)) % 60);
    const segundos = Math.floor((diferencia / 1000) % 60);

    document.getElementById("tiempo-juntos").innerHTML = `
        <span>${dias} días</span>
        <span>${String(horas).padStart(2, "0")} horas</span>
        <span>${String(minutos).padStart(2, "0")} minutos</span>
        <span>${String(segundos).padStart(2, "0")} segundos</span>
    `;
}

/* ================== INICIO ================== */

crearArbol();
crearLuces();
crearEstrellaPuntos();
crearOrbitales();
crearCintas();
crearEstrellas();
crearCopos();

actualizarContador();
setInterval(actualizarContador, 1000);

requestAnimationFrame(animar);