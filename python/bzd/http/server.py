import asyncio
import dataclasses
import json
import mimetypes
import pathlib
import typing
from http import HTTPStatus

HandlerCallback = typing.Callable[["RESTServerContext"], typing.Awaitable[None]]
Handlers = dict[str, dict[str, HandlerCallback]]
StaticRoutes = dict[str, pathlib.Path]

METHODS_ = {"get", "post", "put", "delete", "head", "patch"}


@dataclasses.dataclass
class RESTServerContextRequest:
	headers: typing.Mapping[str, str]
	data: asyncio.StreamReader


@dataclasses.dataclass
class RESTServerContextResponse:
	headers: list[tuple[str, str]] = dataclasses.field(default_factory=list)
	data: list[bytes] = dataclasses.field(default_factory=list)


class RESTServerContext:
	def __init__(self, request: RESTServerContextRequest) -> None:
		self.request = request
		self.response = RESTServerContextResponse()
		self.body_: bytes | None = None

	def _getHeader(self, name: str) -> str | None:
		nameLower = name.lower()
		for key, value in self.request.headers.items():
			if key.lower() == nameLower:
				return value
		return None

	# ---- Request Specific interface ----

	async def read(self) -> bytes:
		"""Return the raw request body bytes."""

		if self.body_ is None:
			contentLength = int(self._getHeader("Content-Length") or "0")
			data = bytearray()
			while len(data) < contentLength:
				chunk = await self.request.data.read(contentLength - len(data))
				if not chunk:
					break
				data.extend(chunk)
			self.body_ = bytes(data)

		return self.body_

	async def readJson(self) -> typing.Any:
		"""Decode the request body in JSON.

		Raises:
			json.JSONDecodeError: if the body is not valid JSON.
		"""

		return json.loads((await self.read()).decode("utf-8"))

	# ---- Response Specific interface ----

	def header(self, key: str, value: str) -> None:
		"""Add a header to the response."""

		self.response.headers.append((key, value))

	def write(self, data: bytes | str) -> None:
		if isinstance(data, str):
			data = data.encode("utf-8")
		self.response.data.append(data)


async def _send(
	writer: asyncio.StreamWriter,
	status: HTTPStatus,
	headers: list[tuple[str, str]],
	data: list[bytes],
) -> None:
	lines = [
		f"HTTP/1.1 {status.value} {status.phrase}",
		*(f"{key}: {value}" for key, value in headers),
		"Connection: close",
		"",
		"",
	]
	writer.write("\r\n".join(lines).encode("utf-8"))
	for chunk in data:
		writer.write(chunk)
	await writer.drain()


async def _notFound(writer: asyncio.StreamWriter) -> None:
	await _send(writer, HTTPStatus.NOT_FOUND, [], [])


class HttpServer:
	def __init__(self, port: int = 0, bind: str = "0.0.0.0") -> None:
		self.port = port
		self.bind = bind
		self.handlers: Handlers = {method: {} for method in METHODS_}
		self.staticRoutes: StaticRoutes = {}

	async def _handleStatic(self, path: str, writer: asyncio.StreamWriter) -> bool:
		for uri, staticPath in self.staticRoutes.items():
			if path.lower().startswith(uri):
				requestedPath = path[len(uri) :].strip("/")
				requestedPath = requestedPath if requestedPath else "index.html"
				fullPath = staticPath / requestedPath
				if not fullPath.is_file():
					return False

				content = await asyncio.to_thread(fullPath.read_bytes)
				contentType = mimetypes.guess_type(fullPath)[0] or "text/html"
				await _send(writer, HTTPStatus.OK, [("Content-type", contentType)], [content])
				return True
		return False

	async def _handleRequest(
		self,
		method: str,
		path: str,
		headers: typing.Mapping[str, str],
		reader: asyncio.StreamReader,
		writer: asyncio.StreamWriter,
	) -> None:
		methodName = method.lower()
		handler = self.handlers.get(methodName, {}).get(path)
		if handler is not None:
			request = RESTServerContextRequest(headers=headers, data=reader)
			context = RESTServerContext(request=request)
			try:
				await handler(context)
			except Exception as e:  # noqa: BLE001
				await _send(writer, HTTPStatus.INTERNAL_SERVER_ERROR, [], [str(e).encode("utf8")])
				return

			await _send(writer, HTTPStatus.OK, context.response.headers, context.response.data)
			return

		if methodName == "get" and await self._handleStatic(path, writer):
			return

		await _notFound(writer)

	async def _handleClient(self, reader: asyncio.StreamReader, writer: asyncio.StreamWriter) -> None:
		try:
			try:
				headerData = await reader.readuntil(b"\r\n\r\n")
			except (asyncio.IncompleteReadError, asyncio.LimitOverrunError):
				return

			lines = headerData.decode("iso-8859-1").split("\r\n")
			method, path, _ = lines[0].split(" ", 2)
			headers: dict[str, str] = {}
			for line in lines[1:]:
				if ":" in line:
					key, value = line.split(":", 1)
					headers[key.strip()] = value.strip()

			await self._handleRequest(method, path, headers, reader, writer)
		finally:
			writer.close()
			await writer.wait_closed()

	def addRoute(self, method: str, uri: str, handler: HandlerCallback) -> None:
		method = method.lower()
		assert method in self.handlers, f"The route method {method} is not valid, expected any of {self.handlers.keys()!s}."
		assert uri not in self.handlers[method], f"The route '{uri}' is already set for '{method}'."

		self.handlers[method][uri] = handler

	def addStaticRoute(self, uri: str, path: pathlib.Path) -> None:
		assert uri not in self.staticRoutes, f"The static route '{uri}' is already set."

		self.staticRoutes[uri] = path

	async def start(self) -> None:
		server = await asyncio.start_server(self._handleClient, self.bind, self.port, reuse_address=True)
		self.bind, self.port = server.sockets[0].getsockname()[:2]
		print(f"Serving http://{self.bind}:{self.port}", flush=True)
		try:
			await server.serve_forever()
		finally:
			server.close()
			await server.wait_closed()
