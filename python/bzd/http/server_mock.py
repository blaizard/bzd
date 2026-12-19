import asyncio
import typing

from bzd.http.server import RESTServerContext, RESTServerContextRequest


def makeRESTServerContext(data: bytes = b"", headers: typing.Mapping[str, str] | None = None) -> RESTServerContext:
	"""Build a custom RESTServerContext for testing."""

	if headers is None:
		headers = {
			"Content-Length": str(len(data)),
		}

	reader = asyncio.StreamReader()
	reader.feed_data(data)
	reader.feed_eof()
	request = RESTServerContextRequest(data=reader, headers=headers)
	return RESTServerContext(request=request)
