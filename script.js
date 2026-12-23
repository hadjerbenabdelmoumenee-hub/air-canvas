import {
    FilesetResolver,
    HandLandmarker,
} from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs";

const WASM = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm";
const MODEL =
    "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";
const COLORS = ["#ff4d6d", "#ffd166", "#3ddc97", "#4cc9f0", "#ffffff"];

const $ = (selector) => document.querySelector(selector);
const video = $("#video");
const drawing = $("#drawing");
const cursor = $("#cursor");
const ink = drawing.getContext("2d");
const pointer = cursor.getContext("2d");

let detector;
let color = COLORS[0];
let last = null; // previous pen position
let lastFrame = -1;

// Color bar at the top
const swatches = COLORS.map((value) => {
    const swatch = document.createElement("div");
    swatch.style.background = value;
    swatch.addEventListener("click", () => pick(value));
    $("#palette").appendChild(swatch);
    return swatch;
});

function pick(value) {
    color = value;
    swatches.forEach((s, i) => s.classList.toggle("active", COLORS[i] === value));
}
pick(color);

function distance(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
}

// A finger is up when its tip is farther from the wrist than its middle joint
function isUp(hand, tip) {
    return distance(hand[tip], hand[0]) > distance(hand[tip - 2], hand[0]) * 1.1;
}

function handle(hand) {
    const [index, middle, ring, pinky] = [8, 12, 16, 20].map((tip) => isUp(hand, tip));
    const erase = index && middle && ring && pinky;
    const move = index && middle && !ring && !pinky;
    const draw = index && !middle && !ring && !pinky;

    // Use the palm for erasing, the index tip otherwise. x is mirrored.
    const target = hand[erase ? 9 : 8];
    let x = (1 - target.x) * drawing.width;
    let y = target.y * drawing.height;

    pointer.beginPath();
    pointer.arc(x, y, erase ? 40 : 10, 0, Math.PI * 2);
    pointer.strokeStyle = erase ? "white" : color;
    pointer.lineWidth = 3;
    pointer.stroke();

    if (move && target.y < 0.15) {
        const i = Math.floor((x / drawing.width) * COLORS.length);
        if (COLORS[i]) pick(COLORS[i]);
    }

    if (!draw && !erase) {
        last = null;
        return;
    }

    // Smooth out shaky hands
    if (last && last.erase === erase) {
        x = last.x + (x - last.x) * 0.5;
        y = last.y + (y - last.y) * 0.5;
        ink.globalCompositeOperation = erase ? "destination-out" : "source-over";
        ink.strokeStyle = color;
        ink.lineWidth = erase ? 80 : 6;
        ink.lineCap = "round";
        ink.beginPath();
        ink.moveTo(last.x, last.y);
        ink.lineTo(x, y);
        ink.stroke();
    }
    last = { x, y, erase };
}

function loop() {
    if (video.currentTime !== lastFrame) {
        lastFrame = video.currentTime;
        const result = detector.detectForVideo(video, performance.now());
        pointer.clearRect(0, 0, cursor.width, cursor.height);
        if (result.landmarks.length) handle(result.landmarks[0]);
        else last = null;
    }
    requestAnimationFrame(loop);
}

async function start() {
    $("#start").disabled = true;
    $("#status").textContent = "Loading the hand tracking model...";
    try {
        const files = await FilesetResolver.forVisionTasks(WASM);
        detector = await HandLandmarker.createFromOptions(files, {
            baseOptions: { modelAssetPath: MODEL },
            runningMode: "VIDEO",
            numHands: 1,
        });
        video.srcObject = await navigator.mediaDevices.getUserMedia({ video: true });
        await video.play();

        // Match the canvases to the camera
        const { videoWidth: w, videoHeight: h } = video;
        drawing.width = cursor.width = w;
        drawing.height = cursor.height = h;
        $("#stage").style.aspectRatio = `${w} / ${h}`;

        $("#status").textContent = "Show your hand and start drawing!";
        loop();
    } catch (error) {
        console.error(error);
        $("#status").textContent = `Could not start: ${error.message}`;
        $("#start").disabled = false;
    }
}

$("#start").addEventListener("click", start);
$("#clear").addEventListener("click", () => ink.clearRect(0, 0, drawing.width, drawing.height));
$("#save").addEventListener("click", () => {
    const link = document.createElement("a");
    link.download = "air-canvas.png";
    link.href = drawing.toDataURL("image/png");
    link.click();
});