import re
import typing

from bzd_platforms.constraints_data import AL_CONSTRAINTS, ISA_CONSTRAINTS


def _inString(substring: str, string: str, wholeWord: bool) -> bool:
	"""Check if substring is in string and matches whole word if specified."""

	if not wholeWord:
		return substring in string
	pattern = rf"(?<![a-zA-Z0-9]){re.escape(substring)}(?![a-zA-Z0-9])"
	return re.search(pattern, string) is not None


def _matchConstraint(string: str, constraints: dict[str, dict[str, typing.Any]]) -> list[str]:
	"""Check if the given string matches any of the constraints."""

	matches = {}

	for wholeWord, weightFactor in [(True, 1), (False, 0.5)]:
		for name, constraint in constraints.items():
			if name not in matches:
				# Sort by weight factor to prioritize whole matches over partial matches.
				synonyms = sorted({name: 1, **constraint.get("synonyms", {})}.items(), key=lambda x: -x[1])
				if weight := next((weight for synonym, weight in synonyms if _inString(synonym, string, wholeWord)), None):
					matches[name] = weight * weightFactor * (0.5 if "children" in constraint else 1)

	# Sort by weight to prioritize whole matches over partial matches and children over parents.
	return sorted(matches.keys(), key=lambda x: -matches[x])


def getConstraintsFromString(string: str) -> tuple[str | None, str | None]:
	"""Get the constraints that match the given string."""

	string = string.lower()

	# Check for AL constraints first, then ISA constraints.
	also = _matchConstraint(string, AL_CONSTRAINTS)
	isas = _matchConstraint(string, ISA_CONSTRAINTS)

	if len(also) == 0 or len(isas) == 0:
		return also[0] if also else None, isas[0] if isas else None

	# Find the first AL constraint that has a matching ISA constraint.
	for al in also:
		for isa in isas:
			if isa in AL_CONSTRAINTS[al].get("isa", []):
				return al, isa

	return also[0], isas[0]
