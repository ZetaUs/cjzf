const canvas = document.getElementById('fireworks');
const ctx = canvas.getContext('2d');
const palette = ['#ff4d4d', '#ffd93d', '#ff8c42', '#ff6fb5', '#7ee8fa', '#ffffff', '#a98bff'];
const rockets = [];
const sparks = [];
let width = 0;
let height = 0;

function resize() {
    const dpr = window.devicePixelRatio || 1;
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

window.addEventListener('resize', resize);
resize();

function launch(x, targetY) {
    rockets.push({
        x: typeof x === 'number' ? x : width * 0.15 + Math.random() * width * 0.7,
        y: height + 6,
        targetY: typeof targetY === 'number' ? targetY : height * 0.1 + Math.random() * height * 0.42,
        vy: -(Math.random() * 3.5 + 9),
        color: palette[Math.floor(Math.random() * palette.length)]
    });
}

function explode(x, y, color) {
    const count = 70 + Math.floor(Math.random() * 50);
    for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 4.6 + 1.2;
        sparks.push({
            x: x,
            y: y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            alpha: 1,
            decay: Math.random() * 0.012 + 0.008,
            size: Math.random() * 1.8 + 0.8,
            color: Math.random() < 0.6 ? color : palette[Math.floor(Math.random() * palette.length)]
        });
    }
}

function frame() {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
    ctx.fillRect(0, 0, width, height);

    ctx.globalCompositeOperation = 'lighter';

    for (let i = rockets.length - 1; i >= 0; i--) {
        const rocket = rockets[i];
        rocket.y += rocket.vy;
        rocket.vy += 0.05;
        ctx.globalAlpha = 1;
        ctx.fillStyle = rocket.color;
        ctx.beginPath();
        ctx.arc(rocket.x, rocket.y, 2, 0, Math.PI * 2);
        ctx.fill();
        if (rocket.y <= rocket.targetY || rocket.vy >= 0) {
            explode(rocket.x, rocket.y, rocket.color);
            rockets.splice(i, 1);
        }
    }

    for (let i = sparks.length - 1; i >= 0; i--) {
        const spark = sparks[i];
        spark.x += spark.vx;
        spark.y += spark.vy;
        spark.vx *= 0.985;
        spark.vy = spark.vy * 0.985 + 0.06;
        spark.alpha -= spark.decay;
        if (spark.alpha <= 0) {
            sparks.splice(i, 1);
            continue;
        }
        ctx.globalAlpha = spark.alpha;
        ctx.fillStyle = spark.color;
        ctx.beginPath();
        ctx.arc(spark.x, spark.y, spark.size, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.globalAlpha = 1;
    requestAnimationFrame(frame);
}

function autoLaunch() {
    launch();
    if (Math.random() < 0.35) {
        launch();
    }
    setTimeout(autoLaunch, 600 + Math.random() * 700);
}

window.addEventListener('pointerdown', function (event) {
    launch(event.clientX, Math.min(event.clientY, height - 80));
});
