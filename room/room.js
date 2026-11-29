(() => {
  const room = document.getElementById('room-view');
  const lights = document.getElementById('lights');
  const sound = document.getElementById('sound');
  const water = document.getElementById('water');
  const readout = document.getElementById('room-readout');
  const waterModes = {
    room: {label:'room-temp water', color:'#a3bdba'},
    cool: {label:'cool water', color:'#6bafc4'},
    warm: {label:'lukewarm water', color:'#d5a077'},
  };
  function render() {
    const lightLevel = lights.valueAsNumber;
    const soundLevel = sound.valueAsNumber;
    const quiet = soundLevel < 29 ? 'Quiet' : soundLevel < 70 ? 'Mixed' : 'Active';
    const cup = waterModes[water.value];
    room.style.setProperty('--light', String(.45 + .72 * lightLevel / 100));
    room.style.setProperty('--blind', String(.80 - .76 * lightLevel / 100));
    room.style.setProperty('--water', cup.color);
    document.getElementById('light-value').value = lightLevel + '%';
    document.getElementById('sound-value').value = quiet;
    readout.value = lightLevel + '% light · ' + quiet.toLowerCase() + ' sound · ' + cup.label;
  }
  for (const control of [lights, sound, water]) control.addEventListener('input', render);
  document.getElementById('quiet').addEventListener('click', () => {
    lights.value = '35';
    sound.value = '15';
    render();
  });
  document.getElementById('reset').addEventListener('click', () => {
    lights.value = '65';
    sound.value = '55';
    water.value = 'room';
    render();
  });
  render();
})();
