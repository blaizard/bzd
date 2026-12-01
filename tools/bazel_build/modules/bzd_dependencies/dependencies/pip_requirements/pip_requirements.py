import pathlib
import re
import shlex
import typing

from context.context import Context
from dependencies.interface import Dependencies

_PIN = re.compile(r"^([A-Za-z0-9][A-Za-z0-9._-]*)(?:\[[^\]]*\])?\s*==\s*(\S+)")
_LOCATION = re.compile(r"^(.*?):\d+:\d+: .*? (\S+)$")


class PipRequirements:
	"""Discover and upgrade the locks managed by compile_pip_requirements rules."""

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
		"""Upgrade every requirements lock by running the update target of its compile rule."""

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
		finally:
			# rules_python replaces os.replace with shutil.copy, which leaves pip-compile atomic writes behind.
			for _, _, lock in targets:
				for path in lock.parent.glob(".__atomic-write*"):
					path.unlink(missing_ok=True)

	def _getLock(self, lock: pathlib.Path) -> Dependencies:
		"""Get all pinned requirements of a lock file, one per occurrence."""

		dependencies = Dependencies()
		for line in lock.read_text(encoding="utf-8").splitlines():
			match = _PIN.match(line)
			if match is not None:
				dependencies.add(match.group(1), match.group(2), lock)
		return dependencies

	def _targets(self) -> typing.Iterator[tuple[str, pathlib.Path, pathlib.Path]]:
		"""Discover the update targets of the compile_pip_requirements rules."""

		repos = self.context.getLocalBzlmod()
		expression = " + ".join(["//...", *(f"@{repo}//..." for repo in repos)])
		result = self.context.localBazel(
			["query", f'kind(py_binary, attr(generator_function, "pip_compile", {expression}))', "--output=location"],
			timeoutS=None,
		)
		for line in sorted(result.getStdout().splitlines()):
			location = _LOCATION.match(line)
			if location is None:
				continue
			path, label = location.groups()
			name = label.rsplit(":", 1)[-1].removesuffix(".update")
			lock = (pathlib.Path(path).parent / f"{name}.txt").resolve()
			root = next((parent for parent in lock.parents if (parent / "MODULE.bazel").exists()), None)
			if root is None:
				raise RuntimeError(f"Cannot find the module root of '{lock}'.")
			yield label, root, lock

	def _runBazel(self, moduleRoot: pathlib.Path, label: str) -> None:
		"""Run the update target from the module root so rules_python writes to the right files."""

		self.context.localBazel(
			[
				"run",
				f"--run_under=env -C {shlex.quote(str(moduleRoot))} BUILD_WORKSPACE_DIRECTORY={shlex.quote(str(moduleRoot))}",
				label,
				"--",
				"--upgrade",
			],
			timeoutS=None,
		)
