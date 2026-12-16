var form = document.getElementById('form')
var message = document.getElementById('message')
var url = '/api/login'

if (window.location.pathname == '/register.html' || window.location.pathname == '/register') {
    url = '/api/register'
}

form.onsubmit = function(e) {
    e.preventDefault()
    message.innerHTML = 'Загрузка...'
    var btn = form.querySelector('button')
    btn.disabled = true

    var nameInput = document.getElementById('name').value
    var passInput = document.getElementById('password').value

    fetch(url, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({name: nameInput, password: passInput})
    })
    .then(function(res) { return res.json() })
    .then(function(data) {
        if (data.error) {
            message.innerHTML = data.error
            btn.disabled = false
        } else {
            window.location.href = '/'
        }
    })
    .catch(function(err) {
        console.log(err)
        message.innerHTML = 'Ошибка какая-то'
        btn.disabled = false
    })
}