const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(process.argv[2]);
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html' };
http.createServer((req, res) => {
  if (req.method === 'POST' && req.url === '/clip') {
    res.setHeader('access-control-allow-origin', '*');
    const out = fs.createWriteStream(path.join(root, '..', 'clip.webm'));
    req.pipe(out).on('finish', () => res.end('ok'));
    return;
  }
  const file = path.join(root, req.url.split('?')[0]);
  fs.readFile(file, (err, data) => {
    if (err) { res.statusCode = 404; return res.end(); }
    res.setHeader('content-type', types[path.extname(file)] || 'application/octet-stream');
    res.end(data);
  });
}).listen(8917, '127.0.0.1');
