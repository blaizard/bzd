import os
import shlex
import subprocess
import threading
import typing
from contextlib import contextmanager

from apps.node_manager.private.client.command.lease_period import leasePeriod
from apps.node_manager.private.common import getHostPort
from bzd.http.client import HttpClient
from bzd.logging import Logger


@contextmanager
def leaseContext(
	name: str,
	server: str,
	ttl: int,
	logger: Logger,
	leaseId: str | None = None,
	httpClient: typing.Any = HttpClient,
) -> typing.Generator[threading.Event, None, None]:
	"""Register a workload, run a heartbeat and release the workload when completed."""

	host, port = getHostPort(server)
	baseUrl = f"http://{host}:{port}"
	stop = threading.Event()

	def registerLease() -> str:
		for attempt in range(3):
			try:
				return leasePeriod(baseUrl=baseUrl, name=name, ttl=ttl, httpClient=httpClient)
			except Exception:
				if attempt == 2:
					raise
				stop.wait(3)
		raise RuntimeError("Failed to register lease.")

	if leaseId is None:
		# Register the workload
		leaseId = registerLease()

	def heartbeatLoop() -> None:
		nonlocal leaseId
		consecutiveFailures = 0
		while not stop.is_set():
			# Sleep for half of the TTL to ensure we heartbeat in time,
			# but at most 10 seconds.
			# Also don't wait forever if we want to stop.
			if stop.wait(min(ttl / 2, 10)):
				break
			try:
				httpClient.post(f"{baseUrl}/workload/heartbeat", json={"id": leaseId, "ttl": ttl})
				consecutiveFailures = 0
			except Exception as e:  # noqa: BLE001
				logger.error(f"Heartbeat failed: {e}")
				try:
					leaseId = registerLease()
					logger.info(f"Lease re-registered: {leaseId}")
					consecutiveFailures = 0
				except Exception as e:  # noqa: BLE001
					logger.error(f"Lease re-registration failed: {e}")
					consecutiveFailures += 1
					if consecutiveFailures > 2:
						stop.set()

	heartbeatThread = threading.Thread(target=heartbeatLoop, daemon=True)
	heartbeatThread.start()

	try:
		yield stop

	finally:
		stop.set()
		try:
			httpClient.post(f"{baseUrl}/workload/release", json={"id": leaseId})
		except Exception as e:  # noqa: BLE001
			logger.error(f"Failed to release workload: {e}")


def commandLease(
	server: str,
	name: str,
	ttl: int,
	command: list[str],
	logger: Logger,
	leaseId: str | None = None,
	undefine: list[str] | None = None,
	httpClient: typing.Any = HttpClient,
) -> int:
	"""Register a workload, run a heartbeat and release the workload when completed."""

	with leaseContext(name=name, server=server, ttl=ttl, leaseId=leaseId, logger=logger, httpClient=httpClient) as stop:
		env = os.environ.copy()
		for nameToRemove in undefine or []:
			env.pop(nameToRemove, None)

		# Run the process in a shell, to mimic what a user would do when calling the script.
		# This is needed by some programs which need to think they are in an interactive shell.
		with subprocess.Popen(
			shlex.join(command), cwd=os.environ.get("BUILD_WORKSPACE_DIRECTORY", None), env=env, shell=True
		) as process:
			while not stop.is_set():
				try:
					process.wait(timeout=1.0)
					return process.returncode
				except subprocess.TimeoutExpired:
					continue
			process.terminate()
			logger.error("Aborting.")
			return 1
