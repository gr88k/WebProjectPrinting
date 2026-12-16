fetch('/api/me')
    .then(function(r) { return r.json() })
    .then(function(d) {
        if (d.logged_in == true) {
            document.getElementById('name').innerText = d.name
            document.getElementById('wpm').innerText = d.best_wpm
        } else {
            window.location.href = '/login'
        }
    })

var logoutBtn = document.getElementById('logout')
logoutBtn.onclick = function() {
    var msg = document.getElementById('message')
    logoutBtn.disabled = true
    msg.innerText = 'Выходим...'

    fetch('/api/logout', {method: 'POST'})
        .then(function(r) {
            if (r.ok) {
                window.location.href = '/'
            } else {
                logoutBtn.disabled = false
                msg.innerText = 'Не вышло выйти'
            }
        })
        .catch(function() {
            logoutBtn.disabled = false
            msg.innerText = 'Ошибка сети'
        })
}