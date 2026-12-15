"""Preview only the portfolio, never the shared workspace or private projects."""
import argparse
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from build_portfolio_public import build
from portfolio_public import PUBLIC, public_files


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--port', type=int, default=8875)
    args = parser.parse_args()
    if args.port == 8765:
        parser.error('Port 8765 is reserved for other projects. Use the photography port 8875.')
    allowed = set(public_files())

    class PortfolioHandler(SimpleHTTPRequestHandler):
        def __init__(self, *args, **kwargs):
            super().__init__(*args, directory=str(PUBLIC), **kwargs)

        def send_head(self):
            path = Path(self.translate_path(self.path))
            if path.is_dir():
                path /= 'index.html'
            try:
                name = path.resolve().relative_to(PUBLIC.resolve()).as_posix()
            except ValueError:
                name = ''
            if name not in allowed:
                self.send_error(404, 'Not part of the photography portfolio')
                return None
            return super().send_head()

        def list_directory(self, path):
            self.send_error(404, 'Directory listing disabled')
            return None

        def end_headers(self):
            self.send_header('Cache-Control', 'no-store')
            self.send_header('X-Portfolio-Project', 'prashannajeet-photography')
            super().end_headers()

    try:
        server = ThreadingHTTPServer(('127.0.0.1', args.port), PortfolioHandler)
    except OSError as error:
        raise SystemExit(f'Cannot start photography on port {args.port}: {error}. No other server was stopped or replaced.')
    with server:
        # Claim the port before rebuilding so a duplicate launch cannot disturb live assets.
        build()
        print(f'Photography portfolio: http://127.0.0.1:{args.port}/', flush=True)
        server.serve_forever()


if __name__ == '__main__':
    main()
