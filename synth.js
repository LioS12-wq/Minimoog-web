const audio = new AudioContext();
const button = document.getElementById("play");

button.addEventListener("click", () => {
    audio.resume();
    const osc = audio.createOscillator(); 
    const gain = audio.createGain();
    osc.type = "sawtooth";
    osc.frequency.value = 220;
    osc.connect(gain).connect(audio.destination);
    osc.start();
    osc.stop(audio.currentTime + 3);
});