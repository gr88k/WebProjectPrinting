let mode = 'time';
let amount = 30;
let text = '';
let timer = null;
let timeLeft = 0;
let startTime = 0;
let started = false;

const wordContainer = document.getElementById('word-container');
const hiddenInput = document.getElementById('hidden-input');
const info = document.getElementById('info');
const result = document.getElementById('result');
const wpmText = document.getElementById('wpm');
const accText = document.getElementById('acc');
const charsText = document.getElementById('chars');
const errorsText = document.getElementById('errors');

function makeText() {
    let count = amount;
    if (mode === 'time') {
        count = 200;
    }

    let list = [];
    for (let i = 0; i < count; i++) {
        let r = Math.floor(Math.random() * words.length);
        list.push(words[r]);
    }
    return list.join(' ');
}

function renderText() {
    wordContainer.innerHTML = '';

    for (let i = 0; i < text.length; i++) {
        const span = document.createElement('span');
        span.textContent = text[i];
        span.id = 'letter-' + i;
        span.className = 'waiting-letter';
        wordContainer.appendChild(span);
    }
}

function setCursor(pos) {
    const old = document.querySelector('.current');
    if (old) {
        old.classList.remove('current');
    }

    const span = document.getElementById('letter-' + pos);
    if (span) {
        span.classList.add('current');

        // прокрутка: текущая строка всегда вторая сверху (42 - высота строки)
        if (span.offsetTop > 42) {
            wordContainer.scrollTop = span.offsetTop - 42;
        } else {
            wordContainer.scrollTop = 0;
        }
    }
}

function restart() {
    clearInterval(timer);
    started = false;
    timeLeft = amount;
    wordContainer.style.display = 'block';
    result.style.display = 'none';

    text = makeText();
    hiddenInput.value = '';
    hiddenInput.maxLength = text.length;
    hiddenInput.disabled = false;

    renderText();
    setCursor(0);

    if (mode === 'time') {
        info.textContent = timeLeft;
    } else {
        info.textContent = '0/' + amount;
    }

    hiddenInput.focus();
}

function tick() {
    timeLeft = timeLeft - 1;
    info.textContent = timeLeft;

    if (timeLeft <= 0) {
        finish();
    }
}

function finish() {
    clearInterval(timer);
    hiddenInput.disabled = true;

    const typedText = hiddenInput.value;
    let correct = 0;
    let errors = 0;
    for (let i = 0; i < typedText.length; i++) {
        if (typedText[i] === text[i]) {
            correct++;
        } else {
            errors++;
        }
    }

    const minutes = (Date.now() - startTime) / 60000;
    let wpm = 0;
    let acc = 0;

    if (minutes > 0) {
        wpm = Math.round(correct / 5 / minutes);
    }
    if (typedText.length > 0) {
        acc = Math.round(correct / typedText.length * 100);
    }

    wpmText.textContent = wpm;
    accText.textContent = acc;
    charsText.textContent = typedText.length;
    errorsText.textContent = errors;
    wordContainer.style.display = 'none';
    result.style.display = 'block';
    setCursor(-1);

    fetch('/api/result', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ wpm: wpm })
    }).then(function(response) {
        if (response.ok) {
            updateAccountLink();
        }
    });
}

hiddenInput.addEventListener('input', function() {
    const typedText = hiddenInput.value;

    if (started === false) {
        started = true;
        startTime = Date.now();
        if (mode === 'time') {
            timer = setInterval(tick, 1000);
        }
    }

    let spaces = 0;
    for (let i = 0; i < text.length; i++) {
        const letterSpan = document.getElementById('letter-' + i);

        if (i < typedText.length) {
            if (typedText[i] === text[i]) {
                letterSpan.className = 'typed-letter';
            } else if (text[i] === ' ') {
                letterSpan.className = 'wrong-space';
            } else {
                letterSpan.className = 'wrong-letter';
            }

            if (text[i] === ' ') {
                spaces++;
            }
        } else {
            letterSpan.className = 'waiting-letter';
        }
    }

    setCursor(typedText.length);

    if (mode === 'words') {
        info.textContent = spaces + '/' + amount;
    }

    if (typedText.length === text.length) {
        finish();
    }
});

function setMode(btn, newMode) {
    const modeButtons = document.getElementById('mode-group').children;
    for (let i = 0; i < modeButtons.length; i++) {
        modeButtons[i].classList.remove('active');
    }
    btn.classList.add('active');

    mode = newMode;

    const timeGroup = document.getElementById('time-group');
    const wordsGroup = document.getElementById('words-group');
    let group = timeGroup;

    if (mode === 'time') {
        timeGroup.style.display = 'flex';
        wordsGroup.style.display = 'none';
    } else {
        timeGroup.style.display = 'none';
        wordsGroup.style.display = 'flex';
        group = wordsGroup;
    }

    amount = Number(group.getElementsByClassName('active')[0].textContent);
    restart();
}

function setAmount(btn) {
    const buttons = btn.parentElement.children;
    for (let i = 0; i < buttons.length; i++) {
        buttons[i].classList.remove('active');
    }
    btn.classList.add('active');

    amount = Number(btn.textContent);
    restart();
}

function updateAccountLink() {
    fetch('/api/me').then(function(response) {
        return response.json();
    }).then(function(user) {
        const link = document.getElementById('account-link');
        if (user.logged_in === true) {
            link.textContent = user.name;
            link.href = '/account';
        } else {
            link.textContent = 'Войти';
            link.href = '/login';
        }
    });
}

document.body.addEventListener('click', function() {
    hiddenInput.focus();
});

updateAccountLink();
restart();
