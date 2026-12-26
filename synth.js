const audio = new AudioContext();
const gain = audio.createGain();
gain.gain.value = 0
const master = audio.createGain();
gain.connect(master).connect(audio.destination);
const filter1 = audio.createBiquadFilter();
const filter2 = audio.createBiquadFilter();
filter1.type = "lowpass";
filter2.type = "lowpass";
filter1.frequency.value = 1000;
filter2.frequency.value = 1000;
filter1.Q.value = 5;
filter1.connect(filter2).connect(gain);

const oscillators = [0, 1, 2].map(() => {
    const osc = audio.createOscillator();
    const level = audio.createGain();
    osc.connect(level).connect(filter1);
    osc.start();
    return { osc, level };
});  

const buffer = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
const data = buffer.getChannelData(0);
for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

const noise = audio.createBufferSource();
noise.buffer = buffer;
noise.loop = true;
const noiseLevel = audio.createGain();
noise.connect(noiseLevel).connect(filter1);
noise.start();

const keys=["KeyA", "KeyW", "KeyS", "KeyE", "KeyD", "KeyF", "KeyT",
        "KeyG", "KeyY", "KeyH", "KeyU", "KeyJ", "KeyK"];
let current = null; 
let firstNote = true;

let lastStep = 0;

function makeWave(harmonic) {
    const real = new Float32Array(64);
    const imag = new Float32Array(64);
    for (let n = 1; n < 64; n++) [real[n], imag [n]] = harmonic(n);
    return audio.createPeriodicWave(real, imag);
}
const pulse = (width) => makeWave( (n) => [
    Math.sin(2 * Math.PI * n * width) / n,
    (1 - Math.cos(2 * Math.PI * n * width)) / n,
]);
const waves = {
    trisaw: makeWave( (n) => [0,
        (n % 2 ? 1 : -1) / (n * Math.PI) +
        4 * Math.sin(n * Math.PI / 2) / (Math.PI * Math.PI * n * n)]),
    wide: pulse(0.25),
    narrow: pulse(0.125),
};

function value(id) {
    return Number(document.getElementById(id).value);
}

function filterOn() {
    const now = audio.currentTime;
    const peak = value("amount");
    const attack = value("fattack");
    [filter1, filter2].forEach((filter) => {
        filter.detune.cancelScheduledValues(now);
        filter.detune.setValueAtTime(filter.detune.value, now);
        filter.detune.linearRampToValueAtTime(peak, now + attack);
        filter.detune.setTargetAtTime(peak * value("fsustain"), now + attack, value("fdecay") / 3);
    });
    
}

function filterOff() {
    const now = audio.currentTime;
    [filter1, filter2].forEach((filter) => {
        filter.detune.cancelScheduledValues(now);
        filter.detune.setValueAtTime(filter.detune.value, now);
        filter.detune.setTargetAtTime(0, now, value("fdecay") / 3);
    });
}

document.addEventListener("keydown", (Event) => {
    const step = keys.indexOf(Event.code);
    if (step === -1 || Event.repeat) return;
    audio.resume();
    current = Event.code;
    const freq = 220 * Math.pow(2, step / 12);
    const glide = value("glide");
    oscillators.forEach(({ osc}, i) => {
        if (i === 2 && !checked("osc3key")) return;
        osc.frequency.cancelScheduledValues(audio.currentTime);
        osc.frequency.setValueAtTime(osc.frequency.value, audio.currentTime);
        if (glide === 0 || firstNote) {
            osc.frequency.setValueAtTime(freq, audio.currentTime);
        } else{
            osc.frequency.setTargetAtTime(freq, audio.currentTime, glide / 3);
        }
       
    });
    firstNote = false

    const now = audio.currentTime;
    const attack = value("attack");
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(gain.gain.value, now);
    gain.gain.linearRampToValueAtTime(0.1, now + attack);
    gain.gain.setTargetAtTime(0.1 * value("sustain"), now + attack, value("decay") / 3);
    lastStep = step;
    updateCutoff();
    filterOn();
});

document.addEventListener("keyup", (event) => {
    if (event.code !==current) return;
    const now = audio.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(gain.gain.value, now);
    gain.gain.setTargetAtTime(0, now, value("decay") / 3); 
    filterOff();
});

function updateCutoff() {
    let freq = 50 * Math.pow(400, value("cutoff"));
    if (checked("keytrack")) freq *= Math.pow(2, lastStep / 12);
    filter1.frequency.value = freq;
    filter2.frequency.value = freq
}

document.getElementById("bend").addEventListener("change", (Event) => {
    Event.target.value = 0;
    updateSound();
});

document.getElementById("resonance").addEventListener("input", (Event) => {
    filter1.Q.value = Number(Event.target.value);
});

const oscSend = audio.createGain();
const noiseSend = audio.createGain();
const pitchMod = audio.createGain(); 

const filterMod = audio.createGain();
oscillators[2].osc.connect(oscSend);
noise.connect(noiseSend);
[oscSend, noiseSend].forEach((send) => {
    send.connect(pitchMod);
    send.connect(filterMod);
});
oscillators.forEach(({ osc }) => pitchMod.connect(osc.detune));
filterMod.connect(filter1.detune);
filterMod.connect(filter2.detune);

function checked(id) {
    return document.getElementById(id).checked;
}

function updateSound() {
    oscillators.forEach(({ osc, level }, i) => { 
    const wave = document.getElementById("wave" + i).value;
    if (waves [wave]) osc.setPeriodicWave(waves [wave]);
    else osc.type = wave;
    osc.detune.value = value("range" + i) + value("detune" + i) + value("tune") + value("bend");
    level.gain.value = checked("on" + i) ? value("level" + i) : 0;
    });
    noiseLevel.gain.value = checked("noiseon" ) ? value("noise") : 0
    master.gain.value = value("master");
    updateCutoff();
    const useNoise = document.getElementById("modsource").value === "noise";
    oscSend.gain.value = useNoise ? 0 : 1;
    noiseSend.gain.value = useNoise ? 1 : 0;
    pitchMod.gain.value = checked("modpitch") ? value("mod") * 600 : 0;
    filterMod.gain.value = checked ("modfilter") ? value("mod") * 2400 : 0;

    if (!checked("osc3key")) {
        oscillators[2].osc.frequency.cancelScheduledValues(audio.currentTime);
        oscillators[2].osc.frequency.value = 220;
    }
}

document.addEventListener("input", updateSound);
document.addEventListener("change", (Event) => Event.target.blur());
updateSound();