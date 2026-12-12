import argparse
import base64
import json
import pathlib
import re
import typing

from bzd.http.client import HttpClient
from bzd.utils.version import Version
from bzd_platforms.constraints import getConstraintsFromString


def githubDigestToIntegrity(digest: str) -> str:
	"""Convert a GitHub digest to an integrity hash."""

	if digest.startswith("sha256:"):
		digest = digest[len("sha256:") :]
		return f"sha256-{base64.b64encode(bytes.fromhex(digest)).decode('utf-8')}"

	raise ValueError(f"Invalid GitHub digest: {digest}")


def github(requirement: dict[str, typing.Any]) -> dict[str, typing.Any]:
	assert "repository" in requirement, "Missing repository for GitHub requirement."
	assert "platforms" in requirement, "Missing platforms for GitHub requirement."
	assert requirement["platforms"], "Empty platforms for GitHub requirement."

	result = HttpClient().get(f"https://api.github.com/repos/{requirement['repository']}/releases/latest")
	data = result.json

	requirementPlatforms = (
		requirement["platforms"]
		if isinstance(requirement["platforms"], dict)
		else {platform: None for platform in requirement["platforms"]}
	)
	artifacts = {}
	logs = []
	for asset in sorted(data["assets"], key=lambda x: x["browser_download_url"]):
		url = asset["browser_download_url"]
		name = url.split("/")[-1]
		platform: str | None = None

		# Check if the asset name matches any of the required platforms.
		for platformMatch, pattern in requirementPlatforms.items():
			if pattern is not None and not re.fullmatch(pattern, name):
				platform = platformMatch
				break

		# Else try to get the platform from the asset name using constraints.
		if platform is None:
			# Skip platform that don't match (if set).
			if "match" in requirement and not re.fullmatch(requirement["match"], name):
				logs.append(f" - Skipping {name} (does not match {requirement['match']}).")
				continue

			# Auto discover the platform from the file name only if pattern is None
			platform = "-".join([constraint for constraint in getConstraintsFromString(name) if constraint is not None])
			if requirementPlatforms.get(platform) is not None:
				continue

		if platform in requirementPlatforms:
			logs.append(f" - Adding {name} for {platform}.")
			assert platform not in artifacts, f"Duplicate platform {platform} for {name}:\n{'\n'.join(logs)}"
			artifacts[platform] = {
				"url": url,
				"integrity": githubDigestToIntegrity(asset["digest"]),
			}

	# Check that all required platforms have been found.
	if set(requirementPlatforms) != set(artifacts):
		missing = set(requirementPlatforms) - set(artifacts)
		raise RuntimeError(f"Missing artifacts for {requirement['repository']}:\n{', '.join(missing)}\n{'\n'.join(logs)}")

	tag = data.get("tag_name", "unknown")
	version = Version.fromString(tag)

	return {
		"tag": tag,
		"version": list(version.components) if version is not None else None,
		"artifacts": artifacts,
	}


_UPSTREAMS = {"github": github}

if __name__ == "__main__":
	parser = argparse.ArgumentParser(description="Compile requirements into a json format.")
	parser.add_argument("--output", required=True, type=pathlib.Path, help="The output json file.")
	parser.add_argument("requirements", type=pathlib.Path, help="The input requirements file.")
	args = parser.parse_args()

	result = {}
	requiments = json.loads(args.requirements.read_text())
	previous = json.loads(args.output.read_text()) if args.output.exists() else {}

	for name, requirements in sorted(requiments.items()):
		assert "type" in requirements, f"Missing upstream type for '{name}'."
		upstreamType = requirements["type"]
		assert upstreamType in _UPSTREAMS, f"Unsupported upstream type: '{upstreamType}'."

		try:
			current = _UPSTREAMS[upstreamType](requirements)

			# Only update the requirements if the version is greater than the previous one.
			previousHasVersion = name in previous and previous[name].get("version") is not None
			currentHasVersion = current.get("version") is not None
			if previousHasVersion and currentHasVersion:
				previousVersion = Version(previous[name]["version"])
				currentVersion = Version(current["version"])
				if currentVersion < previousVersion:
					current = previous[name]

			result[name] = current

		except Exception as e:
			raise RuntimeError(f"Failed to process {upstreamType}:{name}: {e}") from e

	args.output.write_text(json.dumps(result, indent=4))
