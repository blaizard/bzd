import asyncio
import os

from bzd.http.server import RESTServerContext


async def handlerSuspend(context: RESTServerContext | None = None) -> None:
	print("Suspending...")
	await asyncio.to_thread(os.system, "systemctl suspend")


async def handlerShutdown(context: RESTServerContext | None = None) -> None:
	print("Shutting down...")
	await asyncio.to_thread(os.system, "systemctl poweroff")
