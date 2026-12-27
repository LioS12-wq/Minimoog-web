const piano = document.getElementById("piano");
keys.forEach((code) => {
    const key = document.createElement("div");
    const black =["KeyW", "KeyE", "KeyT", "KeyY", "KeyU"].includes(code);
    key.className = black ? "key black" : "key"; 
    piano.append(key);

let pressed = false;
function send(type) {
    document.dispatchEvent(new KeyboardEvent(type, { code: code}));
}

function release() {
    if(!pressed) return;
    pressed = false;
    send("keyup");
}
key.addEventListener("pointerdown", () => {
    pressed = true;
    send("keydown");
});
key.addEventListener("pointerup", release);
key.addEventListener("pointerleave", release);
key.addEventListener("pointercancel", release);
});