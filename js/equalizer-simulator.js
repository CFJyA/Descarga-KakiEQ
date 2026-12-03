/**
 * KAKI EQ - Interactive 10-Band DSP Equalizer Simulator (v2.0.3)
 * Real-time Web Audio API processing, 1024-pt FFT spectrum analyzer,
 * Catmull-Rom DSP curve canvas, per-device DSP target profiles,
 * custom WinUI 3 vertical sliders, synth demo & local audio playback.
 */

(function () {
  'use strict';

  const FREQUENCIES = [32, 64, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];
  const FREQ_LABELS = ['32Hz', '64Hz', '125Hz', '250Hz', '500Hz', '1kHz', '2kHz', '4kHz', '8kHz', '16kHz'];

  // Exact preset curves matching EqualizerViewModel.cs
  const PRESETS = {
    plano: { name: 'Plano', preamp: 0, gains: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
    bass: { name: 'Bass Boost', preamp: -1.0, gains: [7.0, 6.0, 4.0, 2.0, 0, 0, 0, 0, 0, 0] },
    rock: { name: 'Rock', preamp: -1.0, gains: [4.5, 3.0, -1.5, -2.5, -0.5, 2.5, 4.0, 5.5, 6.0, 6.0] },
    pop: { name: 'Pop', preamp: 0, gains: [-1.5, -1.0, 2.0, 3.5, 4.5, 3.0, 1.0, -1.0, -1.5, -1.5] },
    jazz: { name: 'Jazz', preamp: 0, gains: [3.5, 2.5, 1.0, 1.5, -1.5, -1.5, 0, 1.5, 3.0, 3.5] },
    voz: { name: 'Voz / Podcast', preamp: 0, gains: [-2.0, -3.5, -2.0, 1.5, 4.0, 4.5, 3.5, 1.5, 0, -1.0] },
    electronica: { name: 'Electrónica', preamp: -1.0, gains: [5.0, 4.5, 2.0, 0, -2.0, 1.5, 3.0, 4.0, 5.0, 5.5] }
  };

  // Independent DSP profiles per output target (matching Equalizer_MultiOutPuts.png)
  const targetProfiles = {
    master: { enabled: true, preamp: 0, gains: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], presetKey: 'plano' },
    speakers: { enabled: true, preamp: -0.5, gains: [4.0, 3.5, 1.5, 0, 0.5, 1.5, 2.5, 3.0, 3.5, 3.0], presetKey: null },
    wired: { enabled: true, preamp: 0, gains: [2.0, 1.5, 0, -0.5, 1.0, 2.5, 3.0, 2.0, 2.5, 3.0], presetKey: null },
    bluetooth: { enabled: true, preamp: -1.0, gains: [6.0, 5.0, 3.0, 1.0, 0, 1.5, 2.5, 3.5, 4.5, 4.0], presetKey: null }
  };

  let currentTargetId = 'master';
  let eqEnabled = true;
  let preampGain = 0;
  let bandGains = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  let activePresetKey = 'plano';

  // Web Audio API State
  let audioCtx = null;
  let graphInitialized = false;
  let preampNode = null;
  let filterNodes = [];
  let analyserNode = null;
  let masterGain = null;
  let fftData = null;

  // Playback source state ('synth' or 'file')
  let audioMode = 'synth';
  let isAudioPlaying = false;
  let synthInterval = null;
  let animFrameId = null;
  let userAudioEl = null;
  let userMediaSource = null;
  let currentObjectUrl = null;

  // Slider handles map for fast updates
  let preampControl = null;
  const bandControls = [];

  // DOM Elements
  const canvas = document.getElementById('dspCurveCanvas');
  const eqToggle = document.getElementById('eqToggleSwitch');
  const resetBtn = document.getElementById('btnResetEq');
  const dspTargetSelect = document.getElementById('dspTargetSelect');
  const audioPreviewBtn = document.getElementById('btnAudioPreview');
  const audioFileInput = document.getElementById('audioFileInput');
  const audioTrackStatus = document.getElementById('audioTrackStatus');
  const preampSlot = document.getElementById('preampSliderSlot');
  const preampBadge = document.getElementById('preampGainBadge');
  const bandSlidersContainer = document.getElementById('bandSlidersRow');
  const presetChips = document.querySelectorAll('.preset-chip');

  const btnEnhanceBass = document.getElementById('btnEnhanceBass');
  const btnEnhanceVocal = document.getElementById('btnEnhanceVocal');
  const btnEnhanceTreble = document.getElementById('btnEnhanceTreble');

  function init() {
    buildPreampSlider();
    buildBandSliders();
    attachEventListeners();
    setupCanvas();
    drawDspFrame();

    window.addEventListener('resize', () => {
      setupCanvas();
      drawDspFrame();
    });

    // Redraw canvas immediately when Dark/Light theme changes
    const themeObserver = new MutationObserver(() => {
      drawDspFrame();
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme']
    });
  }

  /**
   * Create an accessible WinUI-styled custom vertical slider (-15 dB to +15 dB)
   */
  function createWinUIVerticalSlider({ id, label, initialValue, onChange, onReset }) {
    const root = document.createElement('div');
    root.className = 'winui-vslider';
    root.id = id;
    root.setAttribute('role', 'slider');
    root.setAttribute('tabindex', '0');
    root.setAttribute('aria-label', label);
    root.setAttribute('aria-valuemin', '-15');
    root.setAttribute('aria-valuemax', '15');
    root.setAttribute('aria-valuenow', String(initialValue));
    root.title = `${label}: arrastra o haz doble clic para volver a 0 dB`;

    // Tick marks (7 markers: +15, +10, +5, 0, -5, -10, -15)
    const ticks = document.createElement('div');
    ticks.className = 'winui-vslider-ticks';
    for (let i = 0; i < 7; i++) {
      const tick = document.createElement('span');
      tick.className = i === 3 ? 'winui-vslider-tick is-zero' : 'winui-vslider-tick';
      ticks.appendChild(tick);
    }

    const track = document.createElement('div');
    track.className = 'winui-vslider-track';

    const fill = document.createElement('div');
    fill.className = 'winui-vslider-fill';

    const thumb = document.createElement('div');
    thumb.className = 'winui-vslider-thumb';

    track.appendChild(fill);
    track.appendChild(thumb);
    root.appendChild(ticks);
    root.appendChild(track);

    let currentVal = initialValue;

    function setVisualValue(val) {
      currentVal = Math.max(-15, Math.min(15, Math.round(val * 2) / 2));
      const pct = ((currentVal + 15) / 30) * 100;
      fill.style.height = `${pct}%`;
      thumb.style.bottom = `${pct}%`;
      root.setAttribute('aria-valuenow', currentVal.toFixed(1));
    }

    function valueFromClientY(clientY) {
      const rect = track.getBoundingClientRect();
      if (rect.height <= 0) return currentVal;
      const ratio = 1 - (clientY - rect.top) / rect.height;
      const clamped = Math.max(0, Math.min(1, ratio));
      const raw = -15 + clamped * 30;
      return Math.round(raw * 2) / 2;
    }

    let isDragging = false;

    root.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      isDragging = true;
      root.classList.add('dragging');
      root.setPointerCapture(e.pointerId);
      const next = valueFromClientY(e.clientY);
      setVisualValue(next);
      onChange(currentVal);
    });

    root.addEventListener('pointermove', (e) => {
      if (!isDragging) return;
      const next = valueFromClientY(e.clientY);
      if (next !== currentVal) {
        setVisualValue(next);
        onChange(currentVal);
      }
    });

    const endDrag = (e) => {
      if (!isDragging) return;
      isDragging = false;
      root.classList.remove('dragging');
      if (root.hasPointerCapture(e.pointerId)) {
        root.releasePointerCapture(e.pointerId);
      }
    };

    root.addEventListener('pointerup', endDrag);
    root.addEventListener('pointercancel', endDrag);

    // Double-click snaps back to 0 dB
    root.addEventListener('dblclick', () => {
      setVisualValue(0);
      if (onReset) onReset();
      else onChange(0);
    });

    // Keyboard accessibility
    root.addEventListener('keydown', (e) => {
      const step = e.shiftKey ? 2.0 : 0.5;
      let next = null;
      if (e.key === 'ArrowUp' || e.key === 'ArrowRight') next = currentVal + step;
      else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') next = currentVal - step;
      else if (e.key === 'PageUp') next = currentVal + 3.0;
      else if (e.key === 'PageDown') next = currentVal - 3.0;
      else if (e.key === 'Home') next = 15;
      else if (e.key === 'End') next = -15;

      if (next !== null) {
        e.preventDefault();
        setVisualValue(next);
        onChange(currentVal);
      }
    });

    setVisualValue(initialValue);

    return {
      element: root,
      setValue: setVisualValue,
      setBypassed: (bypassed) => {
        root.classList.toggle('is-bypassed', bypassed);
      }
    };
  }

  function buildPreampSlider() {
    if (!preampSlot) return;
    preampSlot.innerHTML = '';
    preampControl = createWinUIVerticalSlider({
      id: 'preampVSlider',
      label: 'Preamp Ganancia',
      initialValue: preampGain,
      onChange: (val) => {
        updatePreamp(val);
      }
    });
    preampSlot.appendChild(preampControl.element);
  }

  function buildBandSliders() {
    if (!bandSlidersContainer) return;
    bandSlidersContainer.innerHTML = '';
    bandControls.length = 0;

    FREQUENCIES.forEach((_, index) => {
      const col = document.createElement('div');
      col.className = 'band-slider-column';

      const badge = document.createElement('div');
      badge.className = 'band-db-badge';
      badge.id = `badgeBand_${index}`;
      badge.textContent = '0 dB';

      const sliderCtrl = createWinUIVerticalSlider({
        id: `sliderBand_${index}`,
        label: `Banda ${FREQ_LABELS[index]}`,
        initialValue: bandGains[index],
        onChange: (val) => updateBandGain(index, val)
      });

      const label = document.createElement('div');
      label.className = 'slider-freq-label';
      label.textContent = FREQ_LABELS[index];

      col.appendChild(badge);
      col.appendChild(sliderCtrl.element);
      col.appendChild(label);

      bandSlidersContainer.appendChild(col);
      bandControls.push(sliderCtrl);
    });
  }

  function formatGain(val) {
    if (val > 0) return `+${val.toFixed(1)} dB`;
    if (val < 0) return `${val.toFixed(1)} dB`;
    return '0 dB';
  }

  function updatePreamp(val) {
    preampGain = val;
    targetProfiles[currentTargetId].preamp = val;
    if (preampBadge) {
      preampBadge.textContent = formatGain(val);
      preampBadge.style.color = val > 0 ? 'var(--accent-primary)' : val < 0 ? 'var(--danger-coral)' : 'var(--accent-text)';
    }
    if (preampNode && audioCtx) {
      const linearGain = Math.pow(10, (eqEnabled ? val : 0) / 20);
      preampNode.gain.setTargetAtTime(linearGain, audioCtx.currentTime, 0.04);
    }
    drawDspFrame();
  }

  function updateBandGain(index, val, keepPreset = false) {
    bandGains[index] = val;
    targetProfiles[currentTargetId].gains[index] = val;

    const badge = document.getElementById(`badgeBand_${index}`);
    if (badge) {
      badge.textContent = formatGain(val);
      badge.style.color = val > 0 ? 'var(--accent-primary)' : val < 0 ? 'var(--danger-coral)' : 'var(--accent-text)';
    }

    if (filterNodes[index] && audioCtx) {
      filterNodes[index].gain.setTargetAtTime(eqEnabled ? val : 0, audioCtx.currentTime, 0.04);
    }

    if (!keepPreset) {
      activePresetKey = null;
      targetProfiles[currentTargetId].presetKey = null;
      setActivePresetChip(null);
    }

    drawDspFrame();
  }

  function applyPreset(key) {
    const preset = PRESETS[key];
    if (!preset) return;

    activePresetKey = key;
    targetProfiles[currentTargetId].presetKey = key;
    preampGain = preset.preamp;
    targetProfiles[currentTargetId].preamp = preampGain;

    if (preampControl) preampControl.setValue(preampGain);
    if (preampBadge) {
      preampBadge.textContent = formatGain(preampGain);
      preampBadge.style.color = preampGain > 0 ? 'var(--accent-primary)' : preampGain < 0 ? 'var(--danger-coral)' : 'var(--accent-text)';
    }
    if (preampNode && audioCtx) {
      const linearGain = Math.pow(10, (eqEnabled ? preampGain : 0) / 20);
      preampNode.gain.setTargetAtTime(linearGain, audioCtx.currentTime, 0.04);
    }

    preset.gains.forEach((gain, i) => {
      bandGains[i] = gain;
      targetProfiles[currentTargetId].gains[i] = gain;
      if (bandControls[i]) bandControls[i].setValue(gain);
      const badge = document.getElementById(`badgeBand_${i}`);
      if (badge) {
        badge.textContent = formatGain(gain);
        badge.style.color = gain > 0 ? 'var(--accent-primary)' : gain < 0 ? 'var(--danger-coral)' : 'var(--accent-text)';
      }
      if (filterNodes[i] && audioCtx) {
        filterNodes[i].gain.setTargetAtTime(eqEnabled ? gain : 0, audioCtx.currentTime, 0.04);
      }
    });

    setActivePresetChip(key);
    drawDspFrame();
  }

  function switchDspTarget(targetId) {
    if (!targetProfiles[targetId]) return;
    currentTargetId = targetId;
    const profile = targetProfiles[targetId];

    eqEnabled = profile.enabled;
    preampGain = profile.preamp;
    bandGains = [...profile.gains];
    activePresetKey = profile.presetKey;

    if (eqToggle) eqToggle.checked = eqEnabled;
    if (preampControl) {
      preampControl.setValue(preampGain);
      preampControl.setBypassed(!eqEnabled);
    }
    if (preampBadge) {
      preampBadge.textContent = formatGain(preampGain);
      preampBadge.style.color = preampGain > 0 ? 'var(--accent-primary)' : preampGain < 0 ? 'var(--danger-coral)' : 'var(--accent-text)';
    }

    bandGains.forEach((gain, i) => {
      if (bandControls[i]) {
        bandControls[i].setValue(gain);
        bandControls[i].setBypassed(!eqEnabled);
      }
      const badge = document.getElementById(`badgeBand_${i}`);
      if (badge) {
        badge.textContent = formatGain(gain);
        badge.style.color = gain > 0 ? 'var(--accent-primary)' : gain < 0 ? 'var(--danger-coral)' : 'var(--accent-text)';
      }
    });

    setActivePresetChip(activePresetKey);
    applyBypassState();
    drawDspFrame();
  }

  function setActivePresetChip(key) {
    presetChips.forEach((chip) => {
      chip.classList.toggle('active', key !== null && chip.getAttribute('data-preset') === key);
    });
  }

  function applyBypassState() {
    if (preampControl) preampControl.setBypassed(!eqEnabled);
    bandControls.forEach((ctrl) => ctrl.setBypassed(!eqEnabled));

    if (!audioCtx) return;
    const pGain = eqEnabled ? Math.pow(10, preampGain / 20) : 1;
    if (preampNode) {
      preampNode.gain.setTargetAtTime(pGain, audioCtx.currentTime, 0.04);
    }
    filterNodes.forEach((node, i) => {
      node.gain.setTargetAtTime(eqEnabled ? bandGains[i] : 0, audioCtx.currentTime, 0.04);
    });
  }

  function attachEventListeners() {
    if (eqToggle) {
      eqToggle.addEventListener('change', (e) => {
        eqEnabled = e.target.checked;
        targetProfiles[currentTargetId].enabled = eqEnabled;
        applyBypassState();
        drawDspFrame();
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        applyPreset('plano');
      });
    }

    if (dspTargetSelect) {
      dspTargetSelect.addEventListener('change', (e) => {
        switchDspTarget(e.target.value);
      });
    }

    presetChips.forEach((chip) => {
      chip.addEventListener('click', () => {
        const key = chip.getAttribute('data-preset');
        applyPreset(key);
      });
    });

    // Exact enhancement values matching EqualizerView.xaml.cs
    if (btnEnhanceBass) {
      btnEnhanceBass.addEventListener('click', () => {
        const values = [6.0, 5.0, 3.0];
        values.forEach((v, idx) => {
          if (bandControls[idx]) bandControls[idx].setValue(v);
          updateBandGain(idx, v);
        });
      });
    }

    if (btnEnhanceVocal) {
      btnEnhanceVocal.addEventListener('click', () => {
        const map = { 5: 4.0, 6: 4.5, 7: 3.0 };
        Object.entries(map).forEach(([idx, v]) => {
          const i = Number(idx);
          if (bandControls[i]) bandControls[i].setValue(v);
          updateBandGain(i, v);
        });
      });
    }

    if (btnEnhanceTreble) {
      btnEnhanceTreble.addEventListener('click', () => {
        const map = { 8: 5.0, 9: 5.5 };
        Object.entries(map).forEach(([idx, v]) => {
          const i = Number(idx);
          if (bandControls[i]) bandControls[i].setValue(v);
          updateBandGain(i, v);
        });
      });
    }

    if (audioPreviewBtn) {
      audioPreviewBtn.addEventListener('click', toggleAudioPreview);
    }

    if (audioFileInput) {
      audioFileInput.addEventListener('change', handleLocalAudioFile);
    }
  }

  /**
   * Setup Canvas resolution for crisp High-DPI rendering
   */
  function setupCanvas() {
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  /**
   * Draw 1024-pt FFT Spectrum Bars + Catmull-Rom DSP Frequency Curve
   */
  function drawDspFrame() {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();
    const w = rect.width;
    const h = rect.height;
    if (w <= 0 || h <= 0) return;

    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    ctx.clearRect(0, 0, w, h);

    // 1. Grid lines (+7.5 dB, 0 dB, -7.5 dB)
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = isLight ? 'rgba(25, 25, 35, 0.14)' : 'rgba(255, 255, 255, 0.09)';

    const zeroY = h / 2;
    [h * 0.25, zeroY, h * 0.75].forEach((y) => {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    });
    ctx.setLineDash([]);

    // 2. Real-time 1024-pt FFT Spectrum Analyzer Bars (28 Hz - 16.5 kHz)
    if (isAudioPlaying && analyserNode && fftData) {
      analyserNode.getByteFrequencyData(fftData);
      const barCount = 40;
      const barGap = 4;
      const barWidth = Math.max(4, (w - barGap * (barCount - 1)) / barCount);
      const sampleRate = audioCtx ? audioCtx.sampleRate : 48000;
      const nyquist = sampleRate / 2;

      for (let i = 0; i < barCount; i++) {
        const t0 = i / barCount;
        const t1 = (i + 1) / barCount;
        const f0 = 28 * Math.pow(16500 / 28, t0);
        const f1 = 28 * Math.pow(16500 / 28, t1);
        const bin0 = Math.max(0, Math.floor((f0 / nyquist) * fftData.length));
        const bin1 = Math.min(fftData.length - 1, Math.max(bin0, Math.ceil((f1 / nyquist) * fftData.length)));

        let peak = 0;
        for (let b = bin0; b <= bin1; b++) {
          if (fftData[b] > peak) peak = fftData[b];
        }

        const norm = peak / 255;
        const barH = Math.max(3, norm * (h - 10));
        const bx = i * (barWidth + barGap);
        const by = h - barH;

        const barGrad = ctx.createLinearGradient(0, by, 0, h);
        if (isLight) {
          barGrad.addColorStop(0, 'rgba(124, 77, 255, 0.42)');
          barGrad.addColorStop(1, 'rgba(0, 137, 123, 0.14)');
        } else {
          barGrad.addColorStop(0, 'rgba(3, 218, 198, 0.36)');
          barGrad.addColorStop(1, 'rgba(187, 134, 252, 0.14)');
        }

        ctx.fillStyle = barGrad;
        ctx.beginPath();
        if (ctx.roundRect) {
          ctx.roundRect(bx, by, barWidth, barH, [3, 3, 0, 0]);
        } else {
          ctx.rect(bx, by, barWidth, barH);
        }
        ctx.fill();
      }
    }

    // 3. Map 10 bands to spline control points
    const points = [];
    const paddingX = w * 0.045;
    const stepX = (w - paddingX * 2) / (FREQUENCIES.length - 1);

    FREQUENCIES.forEach((_, i) => {
      const gain = eqEnabled ? bandGains[i] : 0;
      const x = paddingX + i * stepX;
      const clampedGain = Math.max(-15, Math.min(15, gain));
      const y = zeroY - (clampedGain / 15) * (zeroY - 12);
      points.push({ x, y });
    });

    if (points.length === 0) return;

    const buildSplinePath = (closeToBottom) => {
      const path = new Path2D();
      path.moveTo(0, points[0].y);
      path.lineTo(points[0].x, points[0].y);

      for (let i = 0; i < points.length - 1; i++) {
        const p0 = i > 0 ? points[i - 1] : points[i];
        const p1 = points[i];
        const p2 = points[i + 1];
        const p3 = i < points.length - 2 ? points[i + 2] : p2;

        const cp1x = p1.x + (p2.x - p0.x) / 6;
        const cp1y = p1.y + (p2.y - p0.y) / 6;
        const cp2x = p2.x - (p3.x - p1.x) / 6;
        const cp2y = p2.y - (p3.y - p1.y) / 6;

        path.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, p2.x, p2.y);
      }

      path.lineTo(w, points[points.length - 1].y);

      if (closeToBottom) {
        path.lineTo(w, h);
        path.lineTo(0, h);
        path.closePath();
      }
      return path;
    };

    // Soft area fill below EQ curve
    const fillPath = buildSplinePath(true);
    const fillGradient = ctx.createLinearGradient(0, 0, 0, h);
    fillGradient.addColorStop(0, isLight ? 'rgba(124, 77, 255, 0.22)' : 'rgba(187, 134, 252, 0.26)');
    fillGradient.addColorStop(0.6, isLight ? 'rgba(0, 137, 123, 0.08)' : 'rgba(3, 218, 198, 0.10)');
    fillGradient.addColorStop(1, 'rgba(18, 18, 24, 0.0)');
    ctx.fillStyle = fillGradient;
    ctx.fill(fillPath);

    // Stroke spline curve with glow
    const linePath = buildSplinePath(false);
    ctx.save();
    ctx.shadowColor = eqEnabled ? (isLight ? '#7c4dff' : '#bb86fc') : '#757575';
    ctx.shadowBlur = eqEnabled ? 12 : 2;
    ctx.lineWidth = 3;

    const strokeGrad = ctx.createLinearGradient(0, 0, w, 0);
    strokeGrad.addColorStop(0, isLight ? '#7c4dff' : '#bb86fc');
    strokeGrad.addColorStop(0.5, isLight ? '#00897b' : '#03dac6');
    strokeGrad.addColorStop(1, isLight ? '#e65100' : '#ffb74d');

    ctx.strokeStyle = eqEnabled ? strokeGrad : 'rgba(150, 150, 150, 0.45)';
    ctx.stroke(linePath);
    ctx.restore();

    // Band node handles
    points.forEach((pt) => {
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 4.2, 0, Math.PI * 2);
      ctx.fillStyle = eqEnabled ? (isLight ? '#ffffff' : '#ffffff') : '#888888';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = eqEnabled ? (isLight ? '#7c4dff' : '#bb86fc') : '#555555';
      ctx.stroke();
    });
  }

  /**
   * Build the Web Audio processing graph once and reuse it cleanly
   */
  function ensureAudioGraph() {
    if (!audioCtx) {
      const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AudioContextCtor();
    }

    if (graphInitialized) return;

    preampNode = audioCtx.createGain();
    preampNode.gain.value = eqEnabled ? Math.pow(10, preampGain / 20) : 1;

    filterNodes = [];
    let tail = preampNode;

    FREQUENCIES.forEach((freq, i) => {
      const filter = audioCtx.createBiquadFilter();
      filter.type = 'peaking';
      filter.frequency.value = freq;
      filter.Q.value = 1.4;
      filter.gain.value = eqEnabled ? bandGains[i] : 0;
      tail.connect(filter);
      tail = filter;
      filterNodes.push(filter);
    });

    analyserNode = audioCtx.createAnalyser();
    analyserNode.fftSize = 1024;
    analyserNode.smoothingTimeConstant = 0.8;
    fftData = new Uint8Array(analyserNode.frequencyBinCount);

    masterGain = audioCtx.createGain();
    masterGain.gain.value = 0.3;

    tail.connect(analyserNode);
    analyserNode.connect(masterGain);
    masterGain.connect(audioCtx.destination);

    graphInitialized = true;
  }

  function startRenderLoop() {
    stopRenderLoop();
    const tick = () => {
      if (!isAudioPlaying) return;
      drawDspFrame();
      animFrameId = requestAnimationFrame(tick);
    };
    animFrameId = requestAnimationFrame(tick);
  }

  function stopRenderLoop() {
    if (animFrameId !== null) {
      cancelAnimationFrame(animFrameId);
      animFrameId = null;
    }
  }

  function updatePlayButtonUI(playing) {
    if (!audioPreviewBtn) return;
    audioPreviewBtn.classList.toggle('playing', playing);
    if (playing) {
      audioPreviewBtn.innerHTML = `
        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
          <rect x="6" y="4" width="4" height="16"></rect>
          <rect x="14" y="4" width="4" height="16"></rect>
        </svg>
        <span>Pausar Audio</span>
      `;
    } else {
      audioPreviewBtn.innerHTML = `
        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
          <polygon points="5 3 19 12 5 21 5 3"></polygon>
        </svg>
        <span>${audioMode === 'file' ? 'Reproducir tu Canción' : 'Escuchar Demo con EQ'}</span>
      `;
    }
  }

  function toggleAudioPreview() {
    if (isAudioPlaying) {
      stopAudioPreview();
    } else {
      startAudioPreview();
    }
  }

  async function startAudioPreview() {
    try {
      ensureAudioGraph();
      if (audioCtx.state === 'suspended') {
        await audioCtx.resume();
      }

      masterGain.gain.setTargetAtTime(audioMode === 'file' ? 0.85 : 0.28, audioCtx.currentTime, 0.04);

      if (audioMode === 'file' && userAudioEl) {
        await userAudioEl.play();
      } else {
        playSynthGroove();
      }

      isAudioPlaying = true;
      updatePlayButtonUI(true);
      startRenderLoop();
    } catch (err) {
      console.warn('No se pudo iniciar Web Audio:', err);
    }
  }

  function stopAudioPreview() {
    if (synthInterval) {
      clearInterval(synthInterval);
      synthInterval = null;
    }

    if (userAudioEl && !userAudioEl.paused) {
      userAudioEl.pause();
    }

    if (masterGain && audioCtx) {
      masterGain.gain.setTargetAtTime(0, audioCtx.currentTime, 0.04);
    }

    isAudioPlaying = false;
    stopRenderLoop();
    updatePlayButtonUI(false);
    drawDspFrame();
  }

  /**
   * Allow visitors to test Kaki EQ's 10-band curve & FFT directly with their own audio file
   */
  async function handleLocalAudioFile(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    try {
      stopAudioPreview();
      ensureAudioGraph();

      if (!userAudioEl) {
        userAudioEl = new Audio();
        userAudioEl.loop = true;
        userAudioEl.crossOrigin = 'anonymous';
        userMediaSource = audioCtx.createMediaElementSource(userAudioEl);
        userMediaSource.connect(preampNode);
      }

      if (currentObjectUrl) {
        URL.revokeObjectURL(currentObjectUrl);
      }
      currentObjectUrl = URL.createObjectURL(file);
      userAudioEl.src = currentObjectUrl;
      audioMode = 'file';

      if (audioTrackStatus) {
        audioTrackStatus.textContent = `Cargado: ${file.name}`;
      }

      await startAudioPreview();
    } catch (err) {
      console.warn('Error cargando archivo local:', err);
      if (audioTrackStatus) {
        audioTrackStatus.textContent = 'No se pudo decodificar este archivo';
      }
    }
  }

  // Built-in chord progression & groove generator
  const chords = [
    [130.81, 164.81, 196.0, 246.94],
    [110.0, 130.81, 164.81, 196.0],
    [146.83, 174.61, 220.0, 261.63],
    [98.0, 123.47, 146.83, 174.61]
  ];
  let chordIndex = 0;

  function playSynthGroove() {
    if (synthInterval) clearInterval(synthInterval);
    triggerChord(chords[chordIndex]);

    synthInterval = setInterval(() => {
      chordIndex = (chordIndex + 1) % chords.length;
      triggerChord(chords[chordIndex]);
    }, 1700);
  }

  function triggerChord(chordFreqs) {
    if (!audioCtx || audioCtx.state !== 'running' || !preampNode) return;
    const now = audioCtx.currentTime;

    // Sub bass
    const bassOsc = audioCtx.createOscillator();
    const bassGain = audioCtx.createGain();
    bassOsc.type = 'triangle';
    bassOsc.frequency.setValueAtTime(chordFreqs[0] / 2, now);
    bassGain.gain.setValueAtTime(0.34, now);
    bassGain.gain.exponentialRampToValueAtTime(0.001, now + 1.5);
    bassOsc.connect(bassGain);
    bassGain.connect(preampNode);
    bassOsc.start(now);
    bassOsc.stop(now + 1.6);

    // Warm synth pad
    chordFreqs.forEach((freq) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.065, now + 0.25);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.6);
      osc.connect(gain);
      gain.connect(preampNode);
      osc.start(now);
      osc.stop(now + 1.7);
    });

    // Crisp transient hi-hat sparkle
    const noiseBuffer = audioCtx.createBuffer(1, Math.floor(audioCtx.sampleRate * 0.05), audioCtx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < noiseBuffer.length; i++) {
      output[i] = Math.random() * 2 - 1;
    }
    const whiteNoise = audioCtx.createBufferSource();
    whiteNoise.buffer = noiseBuffer;
    const noiseFilter = audioCtx.createBiquadFilter();
    noiseFilter.type = 'highpass';
    noiseFilter.frequency.value = 6800;
    const noiseGain = audioCtx.createGain();
    noiseGain.gain.setValueAtTime(0.09, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
    whiteNoise.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(preampNode);
    whiteNoise.start(now);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
