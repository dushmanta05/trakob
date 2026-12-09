import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { pathToFileURL } from 'node:url';

function sendJson(response: ServerResponse, status: number, body: unknown) {
	response.writeHead(status, { 'content-type': 'application/json' });
	response.end(JSON.stringify(body));
}

function handleRequest(request: IncomingMessage, response: ServerResponse) {
	if (request.method === 'GET' && request.url === '/health') {
		sendJson(response, 200, { status: 'ok', service: 'latex' });
		return;
	}

	if (request.method === 'POST' && request.url === '/compile') {
		sendJson(response, 501, { error: 'compile_not_implemented' });
		return;
	}

	sendJson(response, 404, { error: 'not_found' });
}

export function createLatexServer(): Server {
	return createServer((request, response) => {
		handleRequest(request, response);
	});
}

export function startLatexServer(): Server {
	const port = Number(process.env.LATEX_PORT ?? 8080);
	const host = process.env.HOST ?? '0.0.0.0';
	const server = createLatexServer();

	server.listen(port, host, () => {
		console.log(`latex service listening on http://${host}:${port}`);
	});

	return server;
}

const entrypoint = process.argv[1];

if (entrypoint && import.meta.url === pathToFileURL(entrypoint).href) {
	startLatexServer();
}
