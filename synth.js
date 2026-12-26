const audio = new AudioContext();
const osc = audio.createOscillator();
const gain = audio.createGain();

osc.type = "sawtooth";
gain.gain.value = 0;
osc.connect(gain).connect(audio.destination);
osc.start(); 

const keys=["KeyA", "KeyW", "KeyS", "KeyE", "KeyD", "KeyF", "KeyT",
        "KeyG", "KeyY", "KeyH", "KeyU", "KeyJ", "KeyK"];
let current = null; 

document.addEventListener("keydown", (Event) => {
    const step = keys.indexOf(Event.code);
    if (step === -1 || Event.repeat) return;
    audio.resume();
    current = Event.code;
    osc.frequency.value = 220 * Math.pow(2, step / 12);
    gain.gain.setTargetAtTime(0.2, audio.currentTime, 0.01);
});

document.addEventListener("keyup", (event) => {
    if (event.code !==current) return;
    gain.gain.setTargetAtTime(0, audio.currentTime, 0.05);
});