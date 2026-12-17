from http.server import HTTPServer, SimpleHTTPRequestHandler
from http.cookies import SimpleCookie
from urllib.parse import urlparse
import hashlib
import json
import os
import secrets
import time
import mysql.connector

PORT = int(os.environ.get("PORT", "8000"))
DB_CONFIG = {
    "host": os.environ.get("MYSQL_HOST", "127.0.0.1"),
    "port": int(os.environ.get("MYSQL_PORT", "3306")),
    "user": os.environ.get("MYSQL_USER", "root"),
    "password": os.environ.get("MYSQL_PASSWORD", ""),
    "database": os.environ.get("MYSQL_DATABASE", "negrotype"),
}
SESSION_DAYS = 30


def connect_db():
    return mysql.connector.connect(**DB_CONFIG)


def hash_password(password, salt=None):
    if salt is None:
        salt = secrets.token_hex(16)
    hashed = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), bytes.fromhex(salt), 200000)
    return salt + ":" + hashed.hex()


def check_password(password, stored):
    salt, old_hash = stored.split(":", 1)
    return hash_password(password, salt) == stored


def get_session_id(handler):
    cookie = SimpleCookie(handler.headers.get("Cookie", ""))
    if "session" in cookie:
        return cookie["session"].value
    return None


class Handler(SimpleHTTPRequestHandler):
    def send_json(self, status, data, headers=None):
        body = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        if headers:
            for name, value in headers:
                self.send_header(name, value)
        self.end_headers()
        self.wfile.write(body)

    def read_json(self):
        length = int(self.headers.get("Content-Length", "0"))
        if length > 10000:
            raise ValueError("Слишком большой запрос")
        return json.loads(self.rfile.read(length).decode("utf-8"))

    def get_user(self):
        session_id = get_session_id(self)
        if not session_id:
            return None
        connection = connect_db()
        cursor = connection.cursor(dictionary=True)
        cursor.execute(
            "SELECT users.id, users.name, users.best_wpm FROM sessions "
            "JOIN users ON users.id = sessions.user_id "
            "WHERE sessions.session_id = %s AND sessions.expires > %s",
            (session_id, int(time.time()))
        )
        user = cursor.fetchone()
        cursor.close()
        connection.close()
        return user

    def do_GET(self):
        path = urlparse(self.path).path
        if path == "/education":
            self.send_response(301)
            self.send_header("Location", "/education/")
            self.end_headers()
            return
        if path == "/api/me":
            user = self.get_user()
            if user is None:
                self.send_json(200, {"logged_in": False})
            else:
                user["logged_in"] = True
                self.send_json(200, user)
            return
        if path == "/account":
            self.path = "/account.html"
        if path == "/login":
            self.path = "/login.html"
        if path == "/register":
            self.path = "/register.html"
        super().do_GET()

    def do_POST(self):
        path = urlparse(self.path).path
        if path == "/api/logout":
            session_id = get_session_id(self)
            if session_id:
                connection = connect_db()
                cursor = connection.cursor()
                cursor.execute("DELETE FROM sessions WHERE session_id = %s", (session_id,))
                connection.commit()
                cursor.close()
                connection.close()
            self.send_json(200, {"ok": True}, [("Set-Cookie", "session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0")])
            return

        try:
            data = self.read_json()
        except (ValueError, json.JSONDecodeError, UnicodeDecodeError):
            self.send_json(400, {"error": "Неверные данные"})
            return

        if path in ("/api/register", "/api/login"):
            name = str(data.get("name", "")).strip()
            password = str(data.get("password", ""))
            if path == "/api/register" and (len(name) < 3 or len(name) > 40 or len(password) < 8):
                self.send_json(400, {"error": "Имя: от 3 до 40 символов, пароль: от 8 символов"})
                return

            connection = connect_db()
            cursor = connection.cursor(dictionary=True)
            if path == "/api/register":
                cursor.execute("SELECT id FROM users WHERE name = %s", (name,))
                existing_user = cursor.fetchone()
                if existing_user is not None:
                    cursor.close()
                    connection.close()
                    self.send_json(409, {"error": "Это имя уже занято. Войди в аккаунт или выбери другое имя"})
                    return
                cursor.execute(
                    "INSERT INTO users (name, password_hash, best_wpm) VALUES (%s, %s, 0)",
                    (name, hash_password(password))
                )
                user_id = cursor.lastrowid
                connection.commit()
            else:
                cursor.execute("SELECT id, password_hash FROM users WHERE name = %s", (name,))
                user = cursor.fetchone()
                if user is None or not check_password(password, user["password_hash"]):
                    cursor.close()
                    connection.close()
                    self.send_json(401, {"error": "Неверное имя или пароль"})
                    return
                user_id = user["id"]

            cursor = connection.cursor()
            session_id = secrets.token_urlsafe(32)
            expires = int(time.time()) + SESSION_DAYS * 86400
            cursor.execute(
                "INSERT INTO sessions (session_id, user_id, expires) VALUES (%s, %s, %s)",
                (session_id, user_id, expires)
            )
            connection.commit()
            cursor.close()
            connection.close()
            cookie = "session=" + session_id + "; HttpOnly; SameSite=Lax; Path=/; Max-Age=" + str(SESSION_DAYS * 86400)
            self.send_json(200, {"ok": True}, [("Set-Cookie", cookie)])
            return

        if path == "/api/result":
            user = self.get_user()
            if user is None:
                self.send_json(401, {"error": "Войди в аккаунт, чтобы сохранить результат"})
                return
            try:
                wpm = int(data.get("wpm", 0))
            except (TypeError, ValueError):
                self.send_json(400, {"error": "Неверная скорость"})
                return
            if wpm < 0 or wpm > 1000:
                self.send_json(400, {"error": "Неверная скорость"})
                return
            connection = connect_db()
            cursor = connection.cursor()
            cursor.execute("UPDATE users SET best_wpm = GREATEST(best_wpm, %s) WHERE id = %s", (wpm, user["id"]))
            connection.commit()
            cursor.close()
            connection.close()
            self.send_json(200, {"ok": True})
            return

        self.send_json(404, {"error": "Не найдено"})


os.chdir(os.path.join(os.path.dirname(__file__), "public"))
server = HTTPServer(("0.0.0.0", PORT), Handler)
print("Сервер запущен: http://localhost:" + str(PORT))
server.serve_forever()
