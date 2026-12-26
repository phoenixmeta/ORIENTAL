"""Serve the private review on this computer and open the museum."""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import webbrowser

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--port", type=int, default=0)
parser.add_argument("--no-browser", action="store_true")
options = parser.parse_args()
handler = partial(SimpleHTTPRequestHandler, directory=Path(__file__).resolve().parent / "site")
with ThreadingHTTPServer(("127.0.0.1", options.port), handler) as server:
    url = f"http://127.0.0.1:{server.server_port}/"
    print(url, flush=True)
    if not options.no_browser:
        webbrowser.open(url)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
