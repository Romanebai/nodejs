const http = require("http");
const PORT = 3000;
const os = require("os");
const dns = require("dns");


function loadCpu() {
    const cpus = os.cpus();
    let idle = 0;
    let total = 0;

    cpus.forEach(cpu => {
        idle += cpu.times.idle;
        total += Object.values(cpu.times).reduce((a, b) => a + b, 0);
    });

    return (((total - idle) / total) * 100).toFixed(2);
}

const server = http.createServer((req,res) => {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');

    if (req.url.startsWith("/resolve")) {
        try {
            const urlObj = new URL(req.url, "http://localhost:3000");
            let domain = urlObj.searchParams.get("domain");

            if (!domain) {
                res.statusCode = 400;
                return res.end("Paramètre domain manquant");
            }

            if (!/^https?:\/\//.test(domain)) {
                domain = "http://" + domain;
            }

            const hostname = new URL(domain).hostname;

            dns.lookup(hostname, (err, address) => {
                if (err) {
                    res.statusCode = 500;
                    res.end("Erreur DNS");
                } else {
                    res.end(`Adresse IP de ${hostname} : ${address}`);
                }
            });
            } catch {
            res.statusCode = 400;
            res.end("URL invalide");
        }
        return;
    }


    switch(req.url){
        case "/":
            res.write("Bienvenue sur la page d'accueil!")
            res.end()
            break;

        case "/status":
            res.writeHead(200, {
            'Content-Type': 'text/event-stream',
            'Cache-Control': 'no-cache',
            'Connection': 'keep-alive'
            }); 

            const interval = setInterval(() => {
            const data = {
                cpu: loadCpu() + " %",
                mem: Math.round(os.freemem() / 1024 / 1024) + " MB",
                uptime: Math.round(os.uptime()) + " s"
            };

            res.write(`data: ${JSON.stringify(data)}\n\n`);
            }, 1000);

            req.on('close', () => clearInterval(interval));
            break;
        default:
            res.statusCode = 404;
            res.write("Page non trouvée.")
            res.end()
    }
});

server.listen(PORT, () => {
    console.log("Serveur running at http://localhost:3000")
});
