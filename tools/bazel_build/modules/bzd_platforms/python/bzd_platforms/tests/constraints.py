import unittest

from bzd_platforms.constraints import getConstraintsFromString


class TestRun(unittest.TestCase):
	def testGetConstraintsFromString(self) -> None:
		self.assertEqual(getConstraintsFromString("linux"), ("linux", None))
		self.assertEqual(getConstraintsFromString("linux,arm64"), ("linux", "arm64"))
		self.assertEqual(getConstraintsFromString("aarch64"), (None, "arm64"))
		self.assertEqual(getConstraintsFromString("x86-64"), (None, "x86_64"))
		self.assertEqual(getConstraintsFromString("abc-aarch64-linux-gnu"), ("linux", "arm64"))
		self.assertEqual(getConstraintsFromString("abc-aarch64-apple-darwin24.5"), ("osx", "arm64"))
		self.assertEqual(getConstraintsFromString("esp32-xtensa_lx7"), ("esp32", "xtensa_lx7"))
		self.assertEqual(getConstraintsFromString("esp-xtensa"), (None, "xtensa"))


if __name__ == "__main__":
	unittest.main()
