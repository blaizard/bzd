import functools
import re
import typing

_VERSION_PATTERN = re.compile(r"\d+(?:[._+-][0-9A-Za-z]+)*")


@functools.total_ordering
class Version:
	"""Version extracted from an arbitrary string, such as a release tag."""

	def __init__(self, components: typing.Iterable[int | str]) -> None:
		self.components: tuple[int | str, ...] = tuple(components)

	@staticmethod
	def fromString(value: str) -> typing.Optional["Version"]:
		"""Extract the first version-like substring of an arbitrary string.

		For example, 'esp v1.2-322_b hello' becomes (1, 2, 322, 'b').

		Args:
			value: The string to extract the version from.

		Returns:
			The extracted version, or None if the string does not contain one.
		"""

		match = _VERSION_PATTERN.search(value)
		if match is None:
			return None
		return Version(
			int(component) if component.isdigit() else component for component in re.split(r"[._+-]", match.group(0))
		)

	def __eq__(self, other: object) -> bool:
		if not isinstance(other, Version):
			return NotImplemented
		return self._comparisonKey() == other._comparisonKey()

	def __lt__(self, other: "Version") -> bool:
		if not isinstance(other, Version):
			return NotImplemented
		return self._comparisonKey() < other._comparisonKey()

	def __hash__(self) -> int:
		return hash(self._comparisonKey())

	def _comparisonKey(self) -> tuple[typing.Any, ...]:
		# Numbers sort before strings when compared at the same position.
		return tuple((0, component, "") if isinstance(component, int) else (1, 0, component) for component in self.components)

	def __str__(self) -> str:
		return ".".join(str(component) for component in self.components)

	def __repr__(self) -> str:
		return f"<Version {self!s}>"
