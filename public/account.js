const form = document.getElementById('form');
const message = document.getElementById('message');
const page = window.location.pathname;
let action = '/api/login';

if (page === '/register.html' || page === '/register') {
    action = '/api/register';
}

form.addEventListener('submit', function(event) {
    event.preventDefault();
    message.textContent = 'Проверяем данные...';
    const button = form.querySelector('button');
    button.disabled = true;

    fetch(action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            name: document.getElementById('name').value,
            password: document.getElementById('password').value
        })
    }).then(function(response) {
        return response.json().then(function(data) {
            return { ok: response.ok, data: data };
        });
    }).then(function(result) {
        if (result.ok) {
            window.location.href = '/';
        } else {
            message.textContent = result.data.error || 'Не удалось войти';
            button.disabled = false;
        }
    }).catch(function() {
        message.textContent = 'Не удалось связаться с сервером. Проверь, что server.py запущен.';
        button.disabled = false;
    });
});
