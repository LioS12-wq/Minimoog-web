const audio = new AudioContext();
const gain = audio.createGain();
gain.gain.value = 0
gain.connect(audio.destination);
const filter1 = audio.createBiquadFilter();
const filter2 = audio.createBiquadFilter();
filter1.type = "lowpass";
filter2.type = "lowpass";
filter1.frequency.value = 1000;
filter2.frequency.value = 1000;
filter1.Q.value = 5;
filter1.connect(filter2).connect(gain);

const detunes = [0, 7, -1200];
const oscillators = detunes.map((cents) => {
    const osc = audio.createOscillator();
    osc.type = "sawtooth"
    osc.detune.value = cents;
    osc.connect(filter1);
    osc.start();
    return osc;
});

const keys=["KeyA", "KeyW", "KeyS", "KeyE", "KeyD", "KeyF", "KeyT",
        "KeyG", "KeyY", "KeyH", "KeyU", "KeyJ", "KeyK"];
let current = null; 

function value(id) {
    return Number(document.getElementById(id).value);
}
document.addEventListener("keydown", (Event) => {
    const step = keys.indexOf(Event.code);
    if (step === -1 || Event.repeat) return;
    audio.resume();
    current = Event.code;
    oscillators.forEach((osc) => {
        osc.frequency.value = 220 * Math.pow(2, step / 12);
    });
    const now = audio.currentTime;
    const attack = value("attack");
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(gain.gain.value, now);
    gain.gain.linearRampToValueAtTime(0.1, now + attack);
    gain.gain.setTargetAtTime(0.1 * value("sustain"), now + attack, value("decay") / 3);
});

document.addEventListener("keyup", (event) => {
    if (event.code !==current) return;
    const now = audio.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(gain.gain.value, now);
    gain.gain.setTargetAtTime(0, now, value("decay") / 3); 
});

document.getElementById("cutoff").addEventListener("input", (Event) => {
    const freq = 50 * Math.pow(400, Number(Event.target.value));
    filter1.frequency.value = freq;
    filter2.frequency.value = freq;
});

document.getElementById("resonance").addEventListener("input", (Event) => {
    filter1.Q.value = Number(Event.target.value);
});