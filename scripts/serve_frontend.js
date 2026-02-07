const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3000;
const MIMES = {
    '.html': 'text/html',
    '.css': 'text/css',
    '.js': 'text/javascript',
    '.json': 'application/json',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
};

const server = http.createServer((req, res) => {
    console.log(`Request: ${req.url}`);
    
    // safe path handling
    let filePath = path.join(__dirname, '../frontend', req.url === '/' ? 'index.html' : req.url);
    
    // Prevent directory traversal
    if (!filePath.startsWith(path.join(__dirname, '../frontend'))) {
        res.writeHead(403);
        res.end("Forbidden");
        return;
    }

    fs.readFile(filePath, (err, content) => {
        if (err) {
            if (err.code === 'ENOENT') {
                res.writeHead(404);
                res.end("404 Not Found");
                console.log("  -> 404");
            } else {
                res.writeHead(500);
                res.end("500 Internal Server Error");
                console.log("  -> 500", err);
            }
        } else {
            const ext = path.extname(filePath);
            const contentType = MIMES[ext] || 'application/octet-stream';
            res.writeHead(200, { 'Content-Type': contentType });
            res.end(content, 'utf-8');
            console.log(`  -> 200 (${contentType})`);
        }
    });
});

server.listen(PORT, () => {
    console.log(`\n🚀 Server running at http://localhost:${PORT}/`);
    console.log(`👉 Open http://localhost:${PORT}/ in your browser to test.`);
    console.log(`(Press Ctrl+C to stop)`);
});
