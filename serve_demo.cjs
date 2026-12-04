const http = require('http');
const fs = require('fs');

const server = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/html' });
  res.end(fs.readFileSync('public/external-demo.html'));
});

server.listen(8080, () => {
  console.log('Demo server listening on http://localhost:8080');
});
