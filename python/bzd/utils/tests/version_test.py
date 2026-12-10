import unittest

from bzd.utils.version import Version


def _parse(value: str) -> Version:
	version = Version.fromString(value)
	assert version is not None, f"Failed to parse a version from '{value}'."
	return version


class TestVersion(unittest.TestCase):
	def testFromString(self) -> None:
		self.assertEqual(_parse("esp v1.2-322_b hello").components, (1, 2, 322, "b"))
		self.assertEqual(_parse("v5.7.0").components, (5, 7, 0))
		self.assertEqual(_parse("esp-gdb-v17.1_20260402").components, (17, 1, 20260402))
		self.assertEqual(_parse("1.2.3-rc1+build5").components, (1, 2, 3, "rc1", "build5"))
		self.assertEqual(_parse("20260402").components, (20260402,))

	def testFromStringMissing(self) -> None:
		self.assertIsNone(Version.fromString("unknown"))
		self.assertIsNone(Version.fromString(""))
		self.assertIsNone(Version.fromString("no version here"))

	def testString(self) -> None:
		self.assertEqual(str(_parse("esp v1.2-322_b hello")), "1.2.322.b")
		self.assertEqual(repr(_parse("v5.7.0")), "<Version 5.7.0>")

	def testEquality(self) -> None:
		self.assertEqual(Version([1, 2]), Version([1, 2]))
		self.assertNotEqual(Version([1, 2]), Version([1, 3]))
		self.assertNotEqual(Version([1, 2]), "1.2")

	def testOrdering(self) -> None:
		self.assertLess(Version([1, 2]), Version([1, 10]))
		self.assertLess(Version([1, 2, 3]), Version([1, 2, 4]))
		self.assertLess(Version([1, 2]), Version([1, 2, 0]))
		self.assertLess(Version([1, 2, 0]), Version([1, 2, "b"]))
		self.assertLess(Version([1, 2, "b"]), Version([1, 2, "c"]))
		self.assertGreaterEqual(Version([2]), Version([1, 999]))
		self.assertGreater(Version([1, 2, "b"]), Version([1, 2]))

		with self.assertRaises(TypeError):
			_ = Version([1]) < "1"  # type: ignore[operator]

	def testSorting(self) -> None:
		self.assertEqual(
			[Version([1, 2, 0]), Version([1, 2, 1]), Version([1, 3])],
			sorted([Version([1, 3]), Version([1, 2, 1]), Version([1, 2, 0])]),
		)

	def testHash(self) -> None:
		self.assertEqual({Version([1, 2]), Version([1, 2])}, {Version([1, 2])})
		self.assertEqual(len({Version([1, 2]), Version([1, 3])}), 2)
		self.assertEqual({Version([1, 2]): "value"}[Version([1, 2])], "value")


if __name__ == "__main__":
	unittest.main()
