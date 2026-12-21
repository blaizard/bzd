import argparse
import json
import pathlib
import tempfile
import typing
from dataclasses import dataclass

from bzd.utils.run import localBazelBinary
from bzd.utils.semver import Semver, SemverMatcher

Requirements = dict[str, str | None]
Json = dict[str, typing.Any]


def parseRequirements(requirements: str) -> Requirements:
	"""Parse a requirements file."""

	result: Requirements = {}
	for requirement in requirements.split("\n"):
		requirementSplit = requirement.strip().split("=")
		if len(requirementSplit) == 1:
			[name] = requirementSplit
			if name:
				result[name.strip()] = None
		elif len(requirementSplit) == 2:
			[name, version] = requirementSplit
			result[name.strip()] = version.strip()
		else:
			raise RuntimeError(f"The requirement file is malformed: '{requirement}'")
	return result


def makePackageJson(requirements: Requirements) -> str:
	"""Generate the content of a package.json file from the requirements."""

	content = {
		"name": "bzd",
		"version": "1.0.0",
		"private": True,
		"dependencies": {
			name: "latest" if maybeVersion is None else maybeVersion for name, maybeVersion in requirements.items()
		},
	}
	return json.dumps(content, indent=4)


@dataclass
class Package:
	"""Description of a package."""

	name: str
	version: Semver
	integrity: str
	dependencies: set["Package"]
	os: list[str] | None = None
	cpu: list[str] | None = None
	alias: str | None = None

	def makeAlias(self, alias: str) -> "Package":
		"""Create a clone of this package that is an alias."""

		return Package(
			name=self.name,
			version=self.version,
			integrity=self.integrity,
			dependencies=self.dependencies,
			alias=alias,
		)

	@property
	def package(self) -> str:
		if self.alias:
			return f"{self.alias}@npm:{self.name}@{self.version!s}"
		return f"{self.name}@{self.version!s}"

	def __str__(self) -> str:
		return self.package

	# Overloads needed for set __hash__, __eq__ and __ne__

	def __hash__(self) -> int:
		return hash(str(self))

	def __eq__(self, other: object) -> bool:
		if not isinstance(other, Package):
			return NotImplemented
		return str(self) == str(other)

	def __ne__(self, other: object) -> bool:
		return self != other

	def __repr__(self) -> str:
		return f"<Package {self!s}>"


class Packages:
	"""Data structure to access packages."""

	def __init__(self) -> None:
		self.packages: dict[str, Package] = {}
		self.packagesByName: dict[str, dict[Semver, Package]] = {}

	def add(self, package: Package) -> None:
		assert package.package not in self.packages, f"Package '{package.package}' is already added to the dictionary."
		self.packages[package.package] = package
		self.packagesByName.setdefault(package.name, {})
		self.packagesByName[package.name][package.version] = package

	def get(self, package: str) -> Package:
		return self.packages[package]

	def getMatching(self, name: str, constraints: str) -> Package:
		matcher = SemverMatcher("*" if constraints == "latest" else constraints)
		possibleVersions = self.packagesByName[name].keys()
		maybeVersion = matcher.matchLatest(possibleVersions)
		assert maybeVersion is not None, f"Couldn't find a matching version for {name} with {matcher} and {possibleVersions}."
		return self.packagesByName[name][maybeVersion]


class RequirementsFactory:
	def __init__(self, packageLock: Json) -> None:
		self.packageLock = packageLock
		self.packages = self.packagesParser()

	def packagesParser(self) -> Packages:
		return self.packagesParserV3(self.packageLock)

	@staticmethod
	def packagesParserV3(packageLock: Json) -> Packages:
		"""Parse v3 of packages-lock.json."""

		packagesByName: dict[str, dict[Package, list[dict[str, typing.Any]]]] = {}
		for path, data in packageLock["packages"].items():
			name = path.split("node_modules/")[-1]
			if not name:
				continue
			packagesByName.setdefault(name, {})
			package = Package(
				name=name,
				version=Semver.fromString(data["version"]),
				integrity=data["integrity"],
				os=data.get("os"),
				cpu=data.get("cpu"),
				dependencies=set(),
			)
			packagesByName[name][package] = []
			# We take optional dependencies because of `rollup` which declares some of the things as optional.
			# It is fine, but we should filter everything by platform/cpu as well.
			dependencies = (
				data.get("dependencies", {}) | data.get("optionalDependencies", {}) | (data.get("peerDependencies") or {})
			)
			for alias, matchData in dependencies.items():
				# Packages may have aliases in the form: case-1.5.3@npm:case@1.5.3
				if matchData.startswith("npm:"):
					packageName, constraint = matchData[4:].rsplit("@", maxsplit=1)
					packagesByName[name][package].append(
						{
							"alias": alias,
							"name": packageName,
							"matcher": SemverMatcher(constraint),
							"isPeer": alias in (data.get("peerDependencies") or {}),
						}
					)
				else:
					packagesByName[name][package].append(
						{
							"alias": None,
							"name": alias,
							"matcher": SemverMatcher(matchData),
							"isPeer": alias in (data.get("peerDependencies") or {}),
						}
					)

		# Resolve the dependencies.
		packages = Packages()
		for name, packageVersions in packagesByName.items():
			for package, dependencies in packageVersions.items():
				for dependency in dependencies:
					if dependency["name"] not in packagesByName:
						if dependency.get("isPeer"):
							print(
								f"WARNING: Peer dependency '{dependency['name']}' from package '{package}' is not found in the lockfile. Skipping."
							)
							continue
						assert False, f"The dependency '{dependency['name']}' from package '{package}' is not found."
					versionsPackages = {p.version: p for p in packagesByName[dependency["name"]]}
					maybeVersion = dependency["matcher"].matchLatest(versionsPackages.keys())
					if maybeVersion is None:
						# A peer dependency may be overridden by the package manager, in which case the
						# lockfile contains a version that does not satisfy it. This edge is only an
						# optimization, the dependency can still be resolved at runtime.
						if dependency.get("isPeer"):
							print(
								f"WARNING: Peer dependency '{dependency['name']}' from package '{package}' cannot be satisfied with {versionsPackages.keys()}. Skipping."
							)
							continue
						assert False, (
							f"Couldn't find a matching version for '{dependency['name']}' with {dependency['matcher']} and {versionsPackages.keys()}."
						)
					resolved = versionsPackages[maybeVersion]
					# Skip peer dependency edges that would create a cycle (e.g., browserslist <-> update-browserslist-db)
					visited: set[Package] = set()
					queue = list(resolved.dependencies)
					while queue:
						current = queue.pop()
						if current in visited:
							continue
						visited.add(current)
						queue += list(current.dependencies)
					if package in visited:
						continue
					if dependency["alias"]:
						package.dependencies.add(resolved.makeAlias(alias=dependency["alias"]))
					else:
						package.dependencies.add(resolved)
				packages.add(package)

		return packages

	@property
	def version(self) -> int:
		return int(self.packageLock["lockfileVersion"])

	@staticmethod
	def getDependencies(package: Package) -> set[Package]:
		"""Get all dependencies of a package (including self)."""

		output = set()
		queue = [package]
		while len(queue) > 0:
			current = queue.pop()
			if current in output:
				continue
			output.add(current)
			queue += current.dependencies
		return output

	def make(self, requirements: Requirements) -> dict[str, typing.Any]:
		"""Build the content of the requirements file.

		Format is as follows:
				"top_level": {
					"express-minify": "express-minify@1.0.0"
				},
		        "packages": {
		            "express-minify@1.0.0": {
		                "integrity": "sha512-xxx",
		                "dependencies": ["clean-css@4.2.4"], // optional
		            }
		            "clean-css@4.2.4": {
		                "integrity": "sha512-xxx",
		                "os": ["linux"], // optional
		                "cpu": ["arm64"] // optional
		            }
		        },
		"""

		topLevel: dict[str, str] = {}
		allPackages: dict[str, Package] = {}

		for name, maybeConstraints in requirements.items():
			package = self.packages.getMatching(
				name=name,
				constraints=maybeConstraints if maybeConstraints else "latest",
			)
			topLevel[name] = package.package
			for dependency in self.getDependencies(package):
				if dependency.package not in allPackages:
					allPackages[dependency.package] = dependency

		packages: dict[str, typing.Any] = {}
		for key, pkg in allPackages.items():
			packages[key] = {
				"integrity": pkg.integrity,
			}
			if pkg.dependencies:
				packages[key]["dependencies"] = sorted([dependency.package for dependency in pkg.dependencies])
			if pkg.os:
				packages[key]["os"] = pkg.os
			if pkg.cpu:
				packages[key]["cpu"] = pkg.cpu
		return {
			"top_level": topLevel,
			"packages": packages,
		}


if __name__ == "__main__":
	parser = argparse.ArgumentParser(description="Compile requiments into a deps lock file.")
	parser.add_argument("--output", type=pathlib.Path, help="The output path for the generated file.")
	parser.add_argument("--npm", type=pathlib.Path, help="The path of the pnpm tool.", required=True)
	parser.add_argument("srcs", type=pathlib.Path, nargs="+", help="Requirement inputs.")

	args = parser.parse_args()

	# Read and parse all requirements.
	requirements = {k: v for path in args.srcs for k, v in parseRequirements(path.read_text()).items()}

	# Generate the package.json file.
	packageJson = makePackageJson(requirements)

	with tempfile.TemporaryDirectory() as tmpDirname:
		(pathlib.Path(tmpDirname) / "package.json").write_text(packageJson)

		# Run npm to generate the dependency lock file.
		localBazelBinary(
			str(args.npm),
			# --silent seems to make the command hang sometimes.
			[
				"install",
				"--package-lock-only",
				"--include=optional",
				"--prefix",
				tmpDirname,
				tmpDirname,
			],
			stdout=True,
			stderr=True,
			timeoutS=1800,
		)
		packageLock = (pathlib.Path(tmpDirname) / "package-lock.json").read_text()

	requimentsJson = RequirementsFactory(json.loads(packageLock))
	result = requimentsJson.make(requirements)
	serialized = json.dumps(result, sort_keys=True, indent=4)

	if args.output:
		output = pathlib.Path(args.output).resolve(strict=True)
		output.write_text(serialized)
	else:
		print(serialized)
