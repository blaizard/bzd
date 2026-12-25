import asyncio
import json
import os
import time
import typing

import psutil
from apps.node_manager.private.server.config import Config
from apps.node_manager.private.server.nvidia import Nvidia
from apps.node_manager.private.server.ups import UPS
from apps.node_manager.private.server.workload import Workload
from bzd.http.server import RESTServerContext

# Virtual or transient filesystems. They do not represent persistent storage,
# and their mount points often change with containers.
IGNORED_FSTYPES = {
	"autofs",
	"binfmt_misc",
	"bpf",
	"cgroup",
	"cgroup2",
	"configfs",
	"debugfs",
	"devpts",
	"devtmpfs",
	"efivarfs",
	"fusectl",
	"hugetlbfs",
	"mqueue",
	"nsfs",
	"overlay",
	"proc",
	"pstore",
	"ramfs",
	"rpc_pipefs",
	"securityfs",
	"squashfs",
	"sysfs",
	"tmpfs",
	"tracefs",
}


def getNetworkInterfaces() -> set[str]:
	"""Return the network interfaces to report."""

	interfaces = {
		name
		for name, stats in psutil.net_if_stats().items()  # type: ignore
		if stats.isup and "loopback" not in stats.flags.lower()
	}
	# Prefer physical interfaces
	physical = {name for name in interfaces if os.path.exists(os.path.join("/sys/class/net", name, "device"))}
	return physical or interfaces


def getBlockDevices() -> set[str]:
	"""Return the block devices to report."""

	devices = set((psutil.disk_io_counters(perdisk=True, nowrap=True) or {}).keys())  # type: ignore
	# Prefer physical, device-mapper and software RAID devices.
	stable = {
		name
		for name in devices
		if any(os.path.exists(os.path.join("/sys/block", name, entry)) for entry in ("device", "dm", "md"))
	}
	return stable or devices


class Monitor:
	"""Data format output:

	```json
	{
	        "temperature": {
	                "cpu": [60, 56],
	                "gpu": [67, 63, 57, 59]
	        },
	        "cpu": {
	                "main": [12.1, 0, 4, 34.5]
	        }
	}
	```

	Temperatures are in Celsius.
	CPU loads are in percent.
	"""

	def __init__(self, config: Config, workload: Workload | None) -> None:
		self.config = config
		self.workload = workload
		self.nvidia = Nvidia()
		self.ups = UPS(config=config)
		self.networkPrevious: dict[str, typing.Any] = {}
		self.ioPrevious: dict[str, typing.Any] = {}

	def temperatures(self) -> typing.Any:
		data = {}
		temperatures = psutil.sensors_temperatures()  # type: ignore
		for name, group in temperatures.items():
			data[name] = [item.current for item in group]
		data.update(self.nvidia.temperatures())
		return data

	def cpus(self) -> typing.Any:
		return {
			"main": [cpu / 100.0 for cpu in psutil.cpu_percent(interval=1, percpu=True)]  # type: ignore
		}

	def cpu_freqs(self) -> typing.Any:
		return {
			"main": [freq.current * 1000000 for freq in psutil.cpu_freq(percpu=True)]  # type: ignore
		}

	def gpus(self) -> typing.Any:
		data = {}
		data.update(self.nvidia.gpus())
		return data

	def batteries(self) -> typing.Any:
		try:
			maybeBattery = psutil.sensors_battery()  # type: ignore
			if maybeBattery is None:
				return None
		except FileNotFoundError:
			# On Synology for example, /sys/class/power_supply does not exist and it makes the application crash.
			return None
		return {"main": [maybeBattery[0] / 100.0]}

	def memories(self) -> typing.Any:
		virtual = psutil.virtual_memory()  # type: ignore
		swap = psutil.swap_memory()  # type: ignore
		memories = {}
		if virtual.total:
			# Using virtual.used doesn't give the same result as reported by the OS.
			memories["ram"] = {
				"used": (virtual.total - virtual.available),
				"total": virtual.total,
			}
		if swap.total:
			memories["swap"] = {"used": swap.used, "total": swap.total}
		memories.update(self.nvidia.memories())
		return memories

	def disks(self) -> typing.Any:
		ignoreWithOps = {
			"ro"  # Ignore read-only.
		}
		disks = {}
		for partition in psutil.disk_partitions():  # type: ignore
			# Do some filtering as some cloud vps mount a lot of devices.
			if any(opt in ignoreWithOps for opt in partition.opts.split(",")):
				continue
			if partition.fstype in IGNORED_FSTYPES:
				continue
			# Keep one entry per device, extra bind mounts must not add keys.
			if partition.device not in disks:
				usage = psutil.disk_usage(partition.mountpoint)  # type: ignore
				disks[partition.device] = {
					"path": partition.mountpoint,
					"data": {"used": usage.used, "total": usage.total},
				}

		dictionary = {data["path"]: data["data"] for data in disks.values()}
		return self.config.disksMappings(dictionary)

	def network(self) -> typing.Any:

		# Calculate the time diff in seconds from the previous run.
		timestampS = time.time()
		timestampDiffS = timestampS - self.networkPrevious.get("_timestampS", timestampS)
		self.networkPrevious["_timestampS"] = timestampS

		validInterfaces = getNetworkInterfaces()

		# Get the stats
		netStat = psutil.net_io_counters(pernic=True, nowrap=True)  # type: ignore
		network = {}
		for name, snetio in netStat.items():
			if name in validInterfaces:
				self.networkPrevious.setdefault(name, {})
				diffIn = max(
					snetio.bytes_recv - self.networkPrevious[name].get("in", snetio.bytes_recv),
					0,
				)
				diffOut = max(
					snetio.bytes_sent - self.networkPrevious[name].get("out", snetio.bytes_sent),
					0,
				)
				self.networkPrevious[name] = {
					"in": snetio.bytes_recv,
					"out": snetio.bytes_sent,
				}
				network[name] = {
					"in": (diffIn / timestampDiffS) if timestampDiffS > 0.01 else 0,
					"out": (diffOut / timestampDiffS) if timestampDiffS > 0.01 else 0,
				}
		return network

	def io(self) -> typing.Any:

		# Calculate the time diff in seconds from the previous run.
		timestampS = time.time()
		timestampDiffS = timestampS - self.ioPrevious.get("_timestampS", timestampS)
		self.ioPrevious["_timestampS"] = timestampS

		ioStat = psutil.disk_io_counters(perdisk=True, nowrap=True)  # type: ignore
		validDevices = getBlockDevices()
		io = {}
		for name, sdiskio in ioStat.items():
			if name not in validDevices:
				continue
			self.ioPrevious.setdefault(name, {})
			diffIn = max(
				sdiskio.write_bytes - self.ioPrevious[name].get("in", sdiskio.write_bytes),
				0,
			)
			diffOut = max(
				sdiskio.read_bytes - self.ioPrevious[name].get("out", sdiskio.read_bytes),
				0,
			)
			diffUsage = max(
				sdiskio.busy_time - self.ioPrevious[name].get("usage", sdiskio.busy_time),
				0,
			)
			self.ioPrevious[name] = {
				"in": sdiskio.write_bytes,
				"out": sdiskio.read_bytes,
				"usage": sdiskio.busy_time,
			}
			io[name] = {
				"in": (diffIn / timestampDiffS) if timestampDiffS > 0.01 else 0,
				"out": (diffOut / timestampDiffS) if timestampDiffS > 0.01 else 0,
				"usage": min(1.0, diffUsage / timestampDiffS / 1000.0) if timestampDiffS > 0.01 else 0,
			}
		return io

	def upTime(self) -> float:
		return time.time() - psutil.boot_time()  # type: ignore

	def all(self) -> typing.Any:

		content = {}

		def assignIfSet(key: str, value: typing.Any) -> None:
			if value:
				content[key] = value

		def mergeDictIfSet(key: str, value: typing.Any) -> None:
			if value:
				content.setdefault(key, {})
				content[key].update(value)

		mergeDictIfSet("cpu", self.cpus())
		mergeDictIfSet("cpu_frequency", self.cpu_freqs())
		mergeDictIfSet("gpu", self.gpus())
		mergeDictIfSet("temperature", self.temperatures())
		mergeDictIfSet("battery", self.batteries())
		ups = self.ups.read()
		mergeDictIfSet("battery", ups["battery"])
		mergeDictIfSet("voltage", ups["voltage"])
		mergeDictIfSet("power", ups["power"])
		mergeDictIfSet("memory", self.memories())
		mergeDictIfSet("network", self.network())
		mergeDictIfSet("io", self.io())
		mergeDictIfSet("disk", self.disks())
		assignIfSet("uptime", self.upTime())
		if self.workload is not None:
			assignIfSet("downtime", self.workload.plannedDownTime())
			mergeDictIfSet("leases", self.workload.getActiveLeases())

		return content

	async def handlerMonitor(self, context: RESTServerContext) -> None:
		data = await asyncio.to_thread(self.all)
		context.header("Content-type", "application/json")
		context.write(json.dumps(data))
