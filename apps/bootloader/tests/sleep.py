import argparse
import time

if __name__ == "__main__":
	parser = argparse.ArgumentParser(description="Sleep command.")
	parser.add_argument("timeS", type=float, help="Time in seconds.")
	args = parser.parse_args()

	time.sleep(args.timeS)
