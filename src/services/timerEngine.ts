/**
 * FCC Master Race Clock & Acoustic Countdown Synthesizer
 * Genera el audio reglamentario de rampa CRI (5-4-3-2-1-GO) con Web Audio API
 * y provee cronometraje de alta resolución en MINUTOS, SEGUNDOS Y MILÉSIMAS (.mmm)
 * con soporte para:
 * 1. Modo Hora UTC / GPS Oficial del Día.
 * 2. Modo Iniciar Cronómetro desde CERO (00:00:00.000).
 * 3. Parada (Pausa), Reanudación y Reinicio a cero.
 */

export type ClockMode = 'utc' | 'zero';

class PrecisionTimerEngine {
  private audioCtx: AudioContext | null = null;
  private soundEnabled: boolean = true;
  private timeOffsetMs: number = 0; // Ajuste fino con reloj maestro UTC / GPS
  private isPaused: boolean = true;
  private pausedTimeMs: number = 0;
  
  // El reloj inicia siempre en cero y detenido; solo corre tras una orden explícita.
  private clockMode: ClockMode = 'zero';
  private zeroBaseEpoch: number = Date.now();
  private accumulatedZeroMs: number = 0;

  constructor() {
    // Inicialización lazy de Web Audio API para no violar políticas de autoplay
  }

  private getAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.audioCtx) {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioContextClass) {
        this.audioCtx = new AudioContextClass();
      }
    }
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      this.audioCtx.resume();
    }
    return this.audioCtx;
  }

  public setSoundEnabled(enabled: boolean) {
    this.soundEnabled = enabled;
  }

  public isSoundEnabled(): boolean {
    return this.soundEnabled;
  }

  public isClockPaused(): boolean {
    return this.isPaused;
  }

  public getClockMode(): ClockMode {
    return this.clockMode;
  }

  public setTimeOffset(offsetMs: number) {
    this.timeOffsetMs = offsetMs;
  }

  /**
   * Obtiene la hora actual del reloj maestro (en milisegundos).
   * Si está en modo CERO, retorna los milisegundos transcurridos desde 0.
   * Si está en modo UTC, retorna el timestamp epoch absoluto.
   */
  public getMasterTimeMs(): number {
    if (this.clockMode === 'zero') {
      if (this.isPaused) {
        return this.accumulatedZeroMs;
      }
      return this.accumulatedZeroMs + (Date.now() - this.zeroBaseEpoch);
    }

    // Modo UTC
    if (this.isPaused) {
      return this.pausedTimeMs;
    }
    return Date.now() + this.timeOffsetMs;
  }

  /**
   * Pone el cronómetro en CERO absoluto (00:00:00.000) e inicia la marcha
   */
  public startFromZero(): void {
    this.clockMode = 'zero';
    this.accumulatedZeroMs = 0;
    this.zeroBaseEpoch = Date.now();
    this.isPaused = false;
  }

  /**
   * Reinicia a CERO y lo deja en pausa listo para largar (00:00:00.000)
   */
  public resetToZero(andPlay: boolean = false): void {
    this.clockMode = 'zero';
    this.accumulatedZeroMs = 0;
    this.zeroBaseEpoch = Date.now();
    this.isPaused = !andPlay;
    this.pausedTimeMs = 0;
  }

  /**
   * Pausa o congela el reloj maestro
   */
  public pauseClock(): number {
    if (!this.isPaused) {
      if (this.clockMode === 'zero') {
        this.accumulatedZeroMs += (Date.now() - this.zeroBaseEpoch);
        this.isPaused = true;
        return this.accumulatedZeroMs;
      } else {
        this.pausedTimeMs = Date.now() + this.timeOffsetMs;
        this.isPaused = true;
        return this.pausedTimeMs;
      }
    }
    return this.getMasterTimeMs();
  }

  /**
   * Reanuda la marcha del reloj maestro sin saltos artificiales
   */
  public resumeClock(): void {
    if (this.isPaused) {
      if (this.clockMode === 'zero') {
        this.zeroBaseEpoch = Date.now();
        this.isPaused = false;
      } else {
        const now = Date.now();
        this.timeOffsetMs = this.pausedTimeMs - now;
        this.isPaused = false;
      }
    }
  }

  /**
   * Reinicia el reloj maestro a una hora específica (por ejemplo la hora base de inicio de la etapa)
   */
  public resetToTime(targetTimeMs: number): void {
    this.clockMode = 'utc';
    const now = Date.now();
    this.timeOffsetMs = targetTimeMs - now;
    if (this.isPaused) {
      this.pausedTimeMs = targetTimeMs;
    }
  }

  /**
   * Sincroniza con la hora oficial del sistema (UTC/GPS real)
   */
  public syncWithSystemUTC(): void {
    this.clockMode = 'utc';
    this.timeOffsetMs = 0;
    this.isPaused = false;
  }

  /**
   * Retorna las partes formateadas del reloj maestro actual:
   * Horas, Minutos, Segundos y Milésimas (.mmm)
   */
  public getClockDisplayParts(): { hours: string; minutes: string; seconds: string; milliseconds: string; mode: ClockMode } {
    const currentMs = this.getMasterTimeMs();

    if (this.clockMode === 'zero') {
      const totalSec = Math.floor(currentMs / 1000);
      const ms = Math.floor(currentMs % 1000);
      const h = Math.floor(totalSec / 3600);
      const m = Math.floor((totalSec % 3600) / 60);
      const s = totalSec % 60;

      return {
        hours: String(h).padStart(2, '0'),
        minutes: String(m).padStart(2, '0'),
        seconds: String(s).padStart(2, '0'),
        milliseconds: String(ms).padStart(3, '0'),
        mode: 'zero',
      };
    }

    // Modo UTC
    const date = new Date(currentMs);
    return {
      hours: String(date.getHours()).padStart(2, '0'),
      minutes: String(date.getMinutes()).padStart(2, '0'),
      seconds: String(date.getSeconds()).padStart(2, '0'),
      milliseconds: String(date.getMilliseconds()).padStart(3, '0'),
      mode: 'utc',
    };
  }

  /**
   * Genera el pitido reglamentario de rampa de contrarreloj
   * isStart: true para el tono largo de salida (1320Hz, 350ms), false para cuenta regresiva (880Hz, 80ms)
   */
  public playRampBeep(isStart: boolean = false) {
    if (!this.soundEnabled) return;
    try {
      const ctx = this.getAudioContext();
      if (!ctx) return;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(isStart ? 1320 : 880, ctx.currentTime);

      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + (isStart ? 0.35 : 0.09));

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + (isStart ? 0.36 : 0.1));
    } catch {
      // Ignorar errores en navegadores con restricciones de audio
    }
  }

  /**
   * Formatea milisegundos en formato de cronometraje oficial de alta resolución:
   * MINUTOS, SEGUNDOS Y MILÉSIMAS (MM:SS.mmm o HH:MM:SS.mmm)
   */
  public formatDuration(
    ms: number | null | undefined, 
    includeMilliseconds: boolean = true
  ): string {
    if (ms === null || ms === undefined || isNaN(ms) || ms < 0) {
      return includeMilliseconds ? '--:--.---' : '--:--';
    }

    const totalSeconds = Math.floor(ms / 1000);
    const milliseconds = Math.floor(ms % 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    const pad = (n: number, z = 2) => String(n).padStart(z, '0');
    const padMs = (n: number) => String(n).padStart(3, '0');

    if (hours > 0) {
      return includeMilliseconds
        ? `${pad(hours)}:${pad(minutes)}:${pad(seconds)}.${padMs(milliseconds)}`
        : `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
    }

    return includeMilliseconds
      ? `${pad(minutes)}:${pad(seconds)}.${padMs(milliseconds)}`
      : `${pad(minutes)}:${pad(seconds)}`;
  }

  /**
   * Formato de hora del día o cronómetro con milésimas (HH:MM:SS.mmm)
   */
  public formatTimeOfDay(
    timestampMs: number | null | undefined, 
    includeMilliseconds: boolean = true
  ): string {
    if (timestampMs === null || timestampMs === undefined) return '--:--:--';

    if (this.clockMode === 'zero') {
      return this.formatDuration(timestampMs, includeMilliseconds);
    }

    const date = new Date(timestampMs);
    const h = String(date.getHours()).padStart(2, '0');
    const m = String(date.getMinutes()).padStart(2, '0');
    const s = String(date.getSeconds()).padStart(2, '0');
    if (includeMilliseconds) {
      const ms = String(date.getMilliseconds()).padStart(3, '0');
      return `${h}:${m}:${s}.${ms}`;
    }
    return `${h}:${m}:${s}`;
  }

  /**
   * Formatea la diferencia (Gap) respecto al líder de la prueba en MILÉSIMAS
   */
  public formatGap(gapMs: number | null | undefined): string {
    if (gapMs === null || gapMs === undefined) return '—';
    if (gapMs === 0) return 'LÍDER';
    if (gapMs < 0) return `-${this.formatDuration(Math.abs(gapMs), true)}`;
    return `+${this.formatDuration(gapMs, true)}`;
  }

  /**
   * Calcula la velocidad media en Km/h a partir de la distancia y el tiempo en milésimas
   */
  public calculateAverageSpeed(distanceKm: number, durationMs: number | null | undefined): number | null {
    if (!durationMs || durationMs <= 0 || !distanceKm || distanceKm <= 0) return null;
    const hours = durationMs / 3600000;
    return Number((distanceKm / hours).toFixed(3));
  }
}

export const timerEngine = new PrecisionTimerEngine();
