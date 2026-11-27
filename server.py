from http.server import HTTPServer, SimpleHTTPRequestHandler
import os

PORT = 8000

# сайт лежит в папке public
os.chdir(os.path.join(os.path.dirname(__file__), "public"))

server = HTTPServer(("localhost", PORT), SimpleHTTPRequestHandler)
print("Сервер запущен: http://localhost:" + str(PORT))
server.serve_forever()
