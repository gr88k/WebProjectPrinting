fetch('/api/me').then(function(response) {
    return response.json();
}).then(function(user) {
    if (user.logged_in !== true) {
        window.location.href = '/login';
        return;
    }

    document.getElementById('name').textContent = user.name;
    document.getElementById('wpm').textContent = user.best_wpm;
});

document.getElementById('logout').addEventListener('click', function() {
    const button = document.getElementById('logout');
    const message = document.getElementById('message');
    button.disabled = true;
    message.textContent = 'Выходим из аккаунта...';

    fetch('/api/logout', { method: 'POST' }).then(function(response) {
        if (response.ok) {
            window.location.href = '/';
        } else {
            button.disabled = false;
            message.textContent = 'Не удалось выйти. Попробуй ещё раз.';
        }
    }).catch(function() {
        button.disabled = false;
        message.textContent = 'Нет соединения с сервером. Проверь, что server.py запущен.';
    });
});
