import pathlib
import re
import shlex
import typing

from context.context import Context
from dependencies.interface import Dependencies
from dependencies.targets import findMacroTargets

_PIN = re.compile(r"^([A-Za-z0-9][A-Za-z0-9._-]*)(?:\[[^\]]*\])?\s*==\s*(\S+)")
_LOCATION = re.compile(r"^(.*):\d+:\d+$")


class PipRequirements:
	"""Discover and upgrade the locks managed by uv lock rules."""

	def __init__(self, context: Context) -> None:
		self.context = context

	def get(self) -> dict[str, Dependencies]:
		"""Get all pinned requirements, grouped by update target, in discovery order."""

		dependencies: dict[str, Dependencies] = {}
		for label, _, lock in self._targets():
			cluster = self._getLock(lock)
			if cluster:
				dependencies[label] = cluster
		return dependencies

	def upgrade(self, dependencies: dict[str, Dependencies]) -> typing.Iterator[tuple[str, Dependencies]]:
		"""Upgrade every requirements lock by running its uv run target."""

		targets = [target for target in self._targets() if target[0] in dependencies]
		snapshots = {lock: lock.read_bytes() for _, _, lock in targets}
		try:
			for label, root, lock in targets:
				self._runBazel(root, label)
				yield label, self._getLock(lock)
		except BaseException:
			for path, content in snapshots.items():
				path.write_bytes(content)
			raise

	def _getLock(self, lock: pathlib.Path) -> Dependencies:
		"""Get all pinned requirements of a lock file, one per occurrence."""

		dependencies = Dependencies()
		for line in lock.read_text(encoding="utf-8").splitlines():
			match = _PIN.match(line)
			if match is not None:
				dependencies.add(match.group(1), match.group(2), lock)
		return dependencies

	def _targets(self) -> typing.Iterator[tuple[str, pathlib.Path, pathlib.Path]]:
		"""Discover the lock targets and their requirements files."""

		targets = []
		for rule in findMacroTargets(self.context, "lock"):
			if rule.get("ruleClass") != "_pip_compile":
				continue
			attributes = {attribute["name"]: attribute for attribute in rule["attribute"]}
			output = attributes.get("output", {}).get("stringValue")
			location = _LOCATION.match(rule["location"])
			if output is None or location is None:
				raise RuntimeError(f"Cannot find the requirements output of '{rule['name']}'.")
			lock = (pathlib.Path(location.group(1)).parent / output).resolve()
			root = next((parent for parent in lock.parents if (parent / "MODULE.bazel").exists()), None)
			if root is None:
				raise RuntimeError(f"Cannot find the module root of '{lock}'.")
			targets.append((rule["name"], root, lock))
		yield from sorted(targets)

	def _runBazel(self, moduleRoot: pathlib.Path, label: str) -> None:
		"""Run the uv lock target so it writes to the module's source tree."""

		self.context.localBazel(
			[
				"run",
				f"--run_under=env BUILD_WORKSPACE_DIRECTORY={shlex.quote(str(moduleRoot))}",
				f"{label}.run",
				"--",
				"--upgrade",
			],
			timeoutS=None,
		)
