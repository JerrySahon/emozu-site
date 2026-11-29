(() => {
  const room = document.getElementById('room-view');
  const lights = document.getElementById('lights');
  const sound = document.getElementById('sound');
  const water = document.getElementById('water');
  const soundButton = document.getElementById('sound-preview');
  const readout = document.getElementById('room-readout');
  const waterModes = {
    room: 'room-temp water',
    cool: 'cool water',
    warm: 'lukewarm water',
  };
  let audio;
  let tone;
  let level;

  function updateRoom() {
    const lightLevel = lights.valueAsNumber;
    const soundLevel = sound.valueAsNumber;
    const setting = soundLevel < 29 ? 'Quiet' : soundLevel < 70 ? 'Mixed' : 'Active';
    room.style.setProperty('--exposure', String(.82 + .27 * lightLevel / 100));
    room.style.setProperty('--warmth', String(1 - lightLevel / 100));
    room.style.setProperty('--quiet-ref', String(Math.max(0, Math.min(1, (62 - lightLevel) / 33))));
    room.style.setProperty('--room-tone', String(soundLevel / 100));
    document.getElementById('light-value').value = lightLevel + '%';
    document.getElementById('sound-value').value = setting;
    readout.value = lightLevel + '% light · ' + setting.toLowerCase() + ' sound · ' + waterModes[water.value];
    if (level) level.gain.setTargetAtTime(.045 * (soundLevel / 100) ** 2, audio.currentTime, .1);
  }

  function stopTone() {
    if (!tone) return;
    tone.stop();
    tone.disconnect();
    tone = null;
    level.disconnect();
    level = null;
    soundButton.setAttribute('aria-pressed', 'false');
    soundButton.textContent = 'Preview room tone';
  }

  function startTone() {
    const length = Math.round(audio.sampleRate * 5);
    const buffer = audio.createBuffer(1, length, audio.sampleRate);
    const samples = buffer.getChannelData(0);
    let previous = 0;
    for (let i = 0; i < samples.length; i++) {
      previous = .934 * previous + .066 * (Math.random() * 2 - 1);
      samples[i] = previous;
    }
    tone = audio.createBufferSource();
    tone.buffer = buffer;
    tone.loop = true;
    level = audio.createGain();
    level.gain.value = 0;
    tone.connect(level).connect(audio.destination);
    tone.start();
    soundButton.setAttribute('aria-pressed', 'true');
    soundButton.textContent = 'Mute room tone';
    updateRoom();
  }

  soundButton.addEventListener('click', async () => {
    if (tone) {
      stopTone();
      return;
    }
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) {
      soundButton.disabled = true;
      soundButton.textContent = 'Sound preview unavailable';
      return;
    }
    if (!audio) audio = new Audio();
    try {
      await audio.resume();
      if (!tone) startTone();
    } catch {
      soundButton.textContent = 'Sound preview unavailable';
    }
  });

  for (const control of [lights, sound, water]) control.addEventListener('input', updateRoom);
  document.getElementById('quiet').addEventListener('click', () => {
    lights.value = '28';
    sound.value = '12';
    updateRoom();
  });
  document.getElementById('reset').addEventListener('click', () => {
    lights.value = '65';
    sound.value = '55';
    water.value = 'room';
    stopTone();
    updateRoom();
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stopTone(); });
  updateRoom();
})();
