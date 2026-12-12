// =====================================================================
//  Canción de fondo. Los celulares no permiten que empiece sola, así que
//  suena al tocar el botón. El volumen pasa por Web Audio porque el iPhone
//  ignora la propiedad "volume" de <audio>.
// =====================================================================
import { icon } from './icons.js';

export function iniciarMusica(boton, { archivo, inicio = 0, volumen = 0.2, texto }) {
  const audio = new Audio();
  audio.preload = 'none';
  audio.src = archivo;

  let contexto, ganancia;
  let colocada = false;      // ya está en el segundo de inicio
  let pausadaPorSalir = false;

  const subirVolumen = () => {
    const t = contexto.currentTime;
    ganancia.gain.cancelScheduledValues(t);
    ganancia.gain.setValueAtTime(0, t);
    ganancia.gain.linearRampToValueAtTime(volumen, t + 2);
  };

  const pintar = () => {
    const suena = !audio.paused;
    boton.innerHTML = `${icon(suena ? 'pause' : 'music-note')}<span>${suena ? 'Pausar' : texto}</span>`;
    boton.setAttribute('aria-label', suena ? 'Pausar la canción' : texto);
  };

  const irAlInicio = () => { audio.currentTime = inicio; };

  audio.addEventListener('loadedmetadata', irAlInicio);
  audio.addEventListener('seeked', () => {
    if (colocada) return;
    colocada = true;
    subirVolumen();
  });
  audio.addEventListener('ended', () => { irAlInicio(); audio.play().catch(pintar); });
  audio.addEventListener('play', pintar);
  audio.addEventListener('pause', pintar);

  const tocar = () => {
    if (!contexto) {
      // En iPhone, permite que suene aunque el teléfono esté en silencio
      if (navigator.audioSession) navigator.audioSession.type = 'playback';
      contexto = new (window.AudioContext || window.webkitAudioContext)();
      ganancia = contexto.createGain();
      ganancia.gain.value = 0;
      contexto.createMediaElementSource(audio).connect(ganancia).connect(contexto.destination);
    }
    contexto.resume();
    if (colocada) subirVolumen();
    // Si el navegador no logra saltar al segundo de inicio, que suene de todos modos
    else setTimeout(() => {
      if (colocada || audio.paused || audio.readyState < 3) return;
      colocada = true;
      subirVolumen();
    }, 4000);
    return audio.play().catch(pintar);
  };

  boton.addEventListener('click', () => {
    pausadaPorSalir = false;
    if (audio.paused) tocar(); else audio.pause();
  });

  // Se detiene al cambiar de app (por ejemplo, al abrir el mapa) y sigue al volver
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && !audio.paused) { pausadaPorSalir = true; audio.pause(); }
    else if (!document.hidden && pausadaPorSalir) { pausadaPorSalir = false; tocar(); }
  });

  // Al bajar queda solo el ícono, para no tapar el texto
  const compactar = () => boton.classList.toggle('is-compact', window.scrollY > window.innerHeight * 0.35);
  window.addEventListener('scroll', compactar, { passive: true });
  compactar();

  pintar();
  boton.hidden = false;
}
