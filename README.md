# Kaki EQ — Página Web Oficial de Promoción y Descarga (v2.0.2)

Sitio web responsivo y fluido diseñado con la estética **WinUI 3 / Fluent Design** de **Kaki EQ**, el reproductor offline de alta fidelidad para Windows 11 y 10 con motor DirectX BASS de 32 bits, WASAPI Exclusive bit-perfect, espectro FFT en vivo, Constelación Armónica 2D, Kronatl y Modo Karaoke IA.

---

## 🚀 Qué incluye la web

- **Diseño WinUI 3 Fluent / Mica:**
  - Superficies translúcidas (`backdrop-filter: blur`), iluminación ambiental púrpura (`#BB86FC`) y cian (`#03DAC6`), más **Modo Oscuro / Claro** persistente con logotipo adaptativo.
  - Animaciones fluidas mediante `IntersectionObserver` (respetando `prefers-reduced-motion`).

- **Simulador Interactivo del Ecualizador DSP (10 Bandas + FFT + Destino por Salida):**
  - Sliders verticales WinUI 3 cross-browser (`32Hz` a `16kHz` + `PREAMP`, rango `-15 dB` a `+15 dB`, doble clic para restablecer a `0 dB` y control por teclado).
  - Selector de **Destino DSP** (*Master*, *Altavoces*, *Auriculares Cable*, *Bluetooth*) donde cada dispositivo guarda su propia curva.
  - **Curva DSP Spline + Espectro FFT 1024 pts en tiempo real** usando Web Audio API (`BiquadFilterNode` + `AnalyserNode`).
  - Perfiles oficiales (`Plano`, `Bass Boost`, `Rock`, `Pop`, `Jazz`, `Voz / Podcast`, `Electrónica`) y mejoras rápidas (*Refuerzo de Bajos*, *Claridad Vocal*, *Brillo & Aire*).
  - **Prueba de audio local:** reproduce la base sintetizada integrada o carga cualquier archivo de audio de tu PC en el navegador (100% local) para oír el ecualizador y ver el FFT al instante.

- **Vista Previa Interactiva y Galería Completa (33 Capturas Oficiales):**
  - Mockup de ventana WinUI 3 en el Hero con 7 pestañas (*Inicio*, *EQ + FFT*, *Reproductor*, *Karaoke IA*, *Constelación*, *Kronatl*, *Mini-Player*).
  - Galería completa con las **33 capturas oficiales**, filtros por categoría, encuadre sin recortes para widgets/menús compactos y visor modal Lightbox con soporte táctil (swipe) y teclado.

- **Hub de Descarga Directa Oficial (v2.0.2):**
  - Instalador: `downloads/KakiEQ_Setup_v2.0.2.exe` (`72.0 MB`, x64).
  - Verificación de integridad **SHA-256** copiable con un clic:
    ```text
    E89DC8E8D3B920EA74B667829E5D0AC8801B27E4328B99353F5CF62C4D727E05
    ```
  - Notas de lanzamiento de la versión `v2.0.2`, ficha técnica y preguntas frecuentes.

---

## 📁 Estructura del Proyecto

```text
Descarga-KakiEQ/
├── index.html                     # Estructura HTML5 y las 33 capturas
├── css/styles.css                 # Sistema WinUI 3, sliders, temas y responsividad
├── js/
│   ├── equalizer-simulator.js     # Simulador 10 bandas, FFT 1024 pts y perfiles por salida
│   └── main.js                    # Tema, Hero tabs, galería, lightbox swipe y animaciones
├── assets/
│   ├── brand/                     # Logotipos blanco/negro oficiales, CFJyA y favicon
│   └── screenshots/               # 33 capturas oficiales actualizadas de Kaki EQ v2.0.2
└── downloads/
    └── KakiEQ_Setup_v2.0.2.exe    # Instalador oficial para Windows (x64)
```

---

## 🌐 Cómo Visualizar Localmente

```powershell
cd c:\Users\W11\source\repos\Descarga-KakiEQ
python -m http.server 8080
```
Luego abre `http://localhost:8080` en tu navegador (o abre `index.html` directamente).
