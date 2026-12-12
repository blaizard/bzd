import argparse
import os
import pathlib
import sys
import time

from context.context import Context
from dependencies.bazel_dep.bazel_dep import BazelDep
from dependencies.dependencies_requirements.dependencies_requirements import DependenciesRequirements
from dependencies.interface import DependencyInterface
from dependencies.nodejs_requirements.nodejs_requirements import NodejsRequirements
from dependencies.pip_requirements.pip_requirements import PipRequirements

AllDependencies: dict[str, type[DependencyInterface]] = {
	"bazel_dep": BazelDep,
	"dependencies_requirements": DependenciesRequirements,
	"nodejs_requirements": NodejsRequirements,
	"pip_requirements": PipRequirements,
}


if __name__ == "__main__":
	parser = argparse.ArgumentParser(description="Workspace dependencies updater.")
	parser.add_argument(
		"--use",
		type=str,
		action="append",
		choices=list(AllDependencies),
		default=[],
		metavar="<dependency>",
		help="The type of dependency to use, all are used by default.",
	)
	parser.add_argument(
		"--upgrade",
		action="store_true",
		help="Upgrade the dependencies.",
	)
	parser.add_argument(
		"--workspace",
		type=pathlib.Path,
		default=os.environ.get("BUILD_WORKSPACE_DIRECTORY", "."),
		help="The path of the workspace.",
	)
	args = parser.parse_args()

	success = True
	context = Context(args.workspace)
	for name in args.use if args.use else AllDependencies.keys():
		print(f"==== {name} ====", flush=True)
		startTime = time.monotonic()
		try:
			dependency = AllDependencies[name](context)
			dependencies = dependency.get()
			if not any(dependencies.values()):
				raise RuntimeError(f"No dependencies found for '{name}'.")
			if args.upgrade:
				previousTime = time.monotonic()
				for cluster, upgraded in dependency.upgrade(dependencies):
					currentTime = time.monotonic()
					changes = dependencies[cluster].diff(upgraded)
					status = "UPGRADED" if changes else "up to date"
					print(f"{cluster}: {status} ({currentTime - previousTime:.1f}s)", flush=True)
					for change in changes:
						print(f"   {change}", flush=True)
					previousTime = currentTime
			else:
				for cluster, clusterDependencies in dependencies.items():
					print(f"{cluster}:", flush=True)
					for line in str(clusterDependencies).splitlines():
						print(f"   {line}", flush=True)
			passed = True
		except Exception as error:  # noqa: BLE001
			print(str(error), flush=True)
			passed = False

		success = success and passed

	sys.exit(0 if success else 1)
