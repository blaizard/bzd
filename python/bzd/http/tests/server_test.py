import json
import unittest

from bzd.http.server_mock import makeRESTServerContext


class TestRESTServerContextRead(unittest.IsolatedAsyncioTestCase):
	async def testReadEmptyBody(self) -> None:
		context = makeRESTServerContext(data=b"")
		self.assertEqual(await context.read(), b"")

	async def testReadRawBytesWithoutContentLength(self) -> None:
		context = makeRESTServerContext(data=b"hello world", headers={})
		self.assertEqual(await context.read(), b"")

	async def testReadWithContentLength(self) -> None:
		context = makeRESTServerContext(data=b"hello world", headers={"Content-Length": "5"})
		self.assertEqual(await context.read(), b"hello")

	async def testReadIsCached(self) -> None:
		context = makeRESTServerContext(data=b"once")
		first = await context.read()
		self.assertEqual(first, b"once")
		second = await context.read()
		self.assertEqual(second, b"once")

	async def testReadWithZeroContentLength(self) -> None:
		context = makeRESTServerContext(data=b"hello world", headers={"Content-Length": "0"})
		self.assertEqual(await context.read(), b"")


class TestRESTServerContextReadJson(unittest.IsolatedAsyncioTestCase):
	async def testReadJsonObject(self) -> None:
		context = makeRESTServerContext(data=b'{"ttl":900,"name":"hello"}')
		self.assertEqual(await context.readJson(), {"ttl": 900, "name": "hello"})

	async def testReadJsonRaisesOnMalformed(self) -> None:
		context = makeRESTServerContext(data=b"not json")
		with self.assertRaises(json.JSONDecodeError):
			await context.readJson()

	async def testReadJsonEmptyRaises(self) -> None:
		context = makeRESTServerContext(data=b"")
		with self.assertRaises(json.JSONDecodeError):
			await context.readJson()


class TestRESTServerContextWrite(unittest.IsolatedAsyncioTestCase):
	async def testWriteString(self) -> None:
		context = makeRESTServerContext()
		context.write("hello")
		self.assertEqual(context.response.data, [b"hello"])

	async def testWriteBytes(self) -> None:
		context = makeRESTServerContext()
		context.write(b"raw")
		self.assertEqual(context.response.data, [b"raw"])

	async def testWriteMultiple(self) -> None:
		context = makeRESTServerContext()
		context.write(b"raw")
		context.write("not raw")
		self.assertEqual(context.response.data, [b"raw", b"not raw"])

	async def testHeader(self) -> None:
		context = makeRESTServerContext()
		context.header("Content-Type", "application/json")
		self.assertIn(("Content-Type", "application/json"), context.response.headers)


if __name__ == "__main__":
	unittest.main()
