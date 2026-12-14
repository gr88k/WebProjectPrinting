const lessons = [
    { name: 'Основной ряд', keys: 'фываолдж' },
    { name: 'Верхний ряд', keys: 'йцукенгшщзхъ' },
    { name: 'Нижний ряд', keys: 'ячсмитьбю' },
    { name: 'Регистр, пунктуация и спецсимволы', keys: '.,!?;:-_()[]{}"\'@#$%^&*+=/\\' },
    { name: 'Цифровой ряд', keys: '1234567890' }
];

const lessonNumber = Number(new URLSearchParams(window.location.search).get('lesson')) - 1;
const lesson = lessons[lessonNumber] || lessons[0];
const title = document.getElementById('title');
const game = document.getElementById('game');
const result = document.getElementById('result');
const textBox = document.getElementById('text');
const input = document.getElementById('input');
const progress = document.getElementById('progress');
const timerText = document.getElementById('timer');
const wpmText = document.getElementById('wpm');
const errorsText = document.getElementById('errors');
const totalTimeText = document.getElementById('total-time');

let text = '';
let started = false;
let finished = false;
let errors = 0;
let startTime = 0;
let timer = null;

function makeText() {
    let line = '';
    for (let i = 0; i < 40; i++) {
        let key = lesson.keys[Math.floor(Math.random() * lesson.keys.length)];
        line = line + key;
        if ((i + 1) % 5 === 0 && i !== 39) {
            line = line + ' ';
        }
    }
    return line;
}

function showText() {
    textBox.innerHTML = '';
    for (let i = 0; i < text.length; i++) {
        const span = document.createElement('span');
        span.textContent = text[i];
        span.id = 'char-' + i;
        span.className = 'wait';
        textBox.appendChild(span);
    }
}

function restart() {
    clearInterval(timer);
    text = makeText();
    started = false;
    finished = false;
    errors = 0;
    startTime = 0;
    input.value = '';
    input.disabled = false;
    title.textContent = lesson.name;
    progress.textContent = '0/' + text.length;
    timerText.textContent = '0:00';
    game.style.display = 'block';
    result.style.display = 'none';
    showText();
    input.focus();
}

function updateText() {
    const typed = input.value;
    errors = 0;

    for (let i = 0; i < text.length; i++) {
        const char = document.getElementById('char-' + i);
        if (i < typed.length) {
            if (typed[i] === text[i]) {
                char.className = 'right';
            } else {
                char.className = 'wrong';
                errors++;
            }
        } else {
            char.className = 'wait';
        }
    }

    progress.textContent = typed.length + '/' + text.length;

    if (typed.length === text.length) {
        finish();
    }
}

function showTime() {
    const seconds = Math.floor((Date.now() - startTime) / 1000);
    const minutes = Math.floor(seconds / 60);
    let rest = seconds % 60;
    if (rest < 10) {
        rest = '0' + rest;
    }
    timerText.textContent = minutes + ':' + rest;
}

function finish() {
    if (finished) {
        return;
    }
    finished = true;
    clearInterval(timer);
    input.disabled = true;

    const seconds = Math.max(1, Math.floor((Date.now() - startTime) / 1000));
    const minutes = seconds / 60;
    let correct = input.value.length - errors;
    let wpm = Math.round(correct / 5 / minutes);

    wpmText.textContent = wpm;
    errorsText.textContent = errors;
    totalTimeText.textContent = timerText.textContent;
    game.style.display = 'none';
    result.style.display = 'block';

    fetch('/api/result', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ wpm: wpm })
    });
}

input.addEventListener('input', function() {
    if (finished) {
        return;
    }
    if (started === false && input.value.length > 0) {
        started = true;
        startTime = Date.now();
        timer = setInterval(showTime, 250);
    }
    updateText();
});

document.body.addEventListener('click', function() {
    if (finished === false) {
        input.focus();
    }
});

restart();
