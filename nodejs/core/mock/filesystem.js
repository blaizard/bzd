import Path from "path";
import { Readable, Writable } from "stream";

import Pathlib from "#bzd/nodejs/utils/pathlib.js";
import ExceptionFactory from "#bzd/nodejs/core/exception.js";
import ClockDate from "#bzd/nodejs/core/clock/date.js";

const Exception = ExceptionFactory("filesystem");

class Entry {
	constructor(clock) {
		const timeS = clock.getTimeS();
		this.ctimeS = timeS;
		this.atimeS = timeS;
		this.mtimeS = timeS;
		this.read = true;
		this.write = true;
		this.exec = false;
	}
}

class File extends Entry {
	constructor(clock) {
		super(clock);
		this.content = "";
	}
}

class Symlink extends Entry {
	constructor(path, clock) {
		super(clock);
		this.path = path;
	}
}

class Directory extends Entry {
	constructor(clock) {
		super(clock);
		// List of children entries.
		this.children = {};
	}
}

class Dirent {
	constructor(name, entry) {
		this._name = name;
		this.entry = entry;
	}
	isBlockDevice() {
		return false;
	}
	isCharacterDevice() {
		return false;
	}
	isDirectory() {
		return this.entry instanceof Directory;
	}
	isFIFO() {
		return false;
	}
	isFile() {
		return this.entry instanceof File;
	}
	isSocket() {
		return false;
	}
	isSymbolicLink() {
		return this.entry instanceof Symlink;
	}
	get name() {
		return this._name;
	}
}

const mode = {
	S_IFMT: 61440, // bit mask for the file type bit fields
	S_IFSOCK: 49152, // socket
	S_IFLNK: 40960, // symbolic link
	S_IFREG: 32768, // regular file
	S_IFBLK: 24576, // block device
	S_IFDIR: 16384, // directory
	S_IFCHR: 8192, // character device
	S_IFIFO: 4096, // FIFO
	S_ISUID: 2048, // set UID bit
	S_ISGID: 1024, // set-group-ID bit (see below)
	S_ISVTX: 512, // sticky bit (see below)
	S_IRWXU: 448, // mask for file owner permissions
	S_IRUSR: 256, // owner has read permission
	S_IWUSR: 128, // owner has write permission
	S_IXUSR: 64, // owner has execute permission
	S_IRWXG: 56, // mask for group permissions
	S_IRGRP: 32, // group has read permission
	S_IWGRP: 16, // group has write permission
	S_IXGRP: 8, // group has execute permission
	S_IRWXO: 7, // mask for permissions for others (not in group)
	S_IROTH: 4, // others have read permission
	S_IWOTH: 2, // others have write permission
	S_IXOTH: 1, // others have execute permission
};

/// Mock for class fs.Stats
class Stats {
	constructor(entry) {
		this.entry = entry;
	}
	isBlockDevice() {
		return false;
	}
	isCharacterDevice() {
		return false;
	}
	isDirectory() {
		return this.entry instanceof Directory;
	}
	isFIFO() {
		return false;
	}
	isFile() {
		return this.entry instanceof File;
	}
	isSocket() {
		return false;
	}
	isSymbolicLink() {
		return this.entry instanceof Symlink;
	}
	get dev() {
		return 42;
	}
	get ino() {
		return 1337;
	}
	get mode() {
		let access = 0;
		if (this.isFile() || this.isSymbolicLink()) {
			access =
				(this.entry.read ? mode.S_IRUSR + mode.S_IRGRP + mode.S_IROTH : 0) +
				(this.entry.write ? mode.S_IWUSR + mode.S_IWGRP + mode.S_IWOTH : 0) +
				(this.entry.exec ? mode.S_IXUSR + mode.S_IXGRP + mode.S_IXOTH : 0);
		} else if (this.isDirectory()) {
			access = mode.S_IRUSR + mode.S_IRGRP + mode.S_IROTH;
		}
		return (
			(this.isSocket() ? mode.S_IFSOCK : 0) +
			(this.isSymbolicLink() ? mode.S_IFLNK : 0) +
			(this.isFile() ? mode.S_IFREG : 0) +
			(this.isBlockDevice() ? mode.S_IFBLK : 0) +
			(this.isDirectory() ? mode.S_IFDIR : 0) +
			(this.isCharacterDevice() ? mode.S_IFCHR : 0) +
			(this.isFIFO() ? mode.S_IFIFO : 0) +
			access
		);
	}
	get nlink() {
		return 0;
	}
	get uid() {
		return 132;
	}
	get gid() {
		return 434;
	}
	get rdev() {
		return 3;
	}
	get size() {
		return this.isFile() ? this.entry.content.length : 0;
	}
	get blksize() {
		return 1024;
	}
	get blocks() {
		return this.size / this.blksize + 1;
	}
	get atimeMs() {
		return this.entry.atimeS * 1000;
	}
	get mtimeMs() {
		return this.entry.mtimeS * 1000;
	}
	get ctimeMs() {
		return this.entry.ctimeS * 1000;
	}
	get atime() {
		return new Date(this.atimeMs);
	}
	get mtime() {
		return new Date(this.mtimeMs);
	}
	get ctime() {
		return new Date(this.ctimeMs);
	}
}

/// Policy to follow when navigating in the directory tree.
const _Policy = Object.freeze({
	mustExists: 0b00001,
	create: 0b00010,
	file: 0b00100,
	directory: 0b01000,
	touch: 0b10000,
});

export default class FileSystem {
	/// Create a mocked filesystem.
	///
	/// \param init dictionary to initialize the root folder, with keys corresponding to the path,
	///             and the value, the content of the file.
	constructor(init = {}, options = {}) {
		this.options = Object.assign(
			{
				wait: FileSystem._mockWait,
				clock: new ClockDate(),
			},
			options,
		);
		this.root = new Directory(this.options.clock);
		for (const [path, content] of Object.entries(init)) {
			const file = this._toEntry(path, _Policy.create | _Policy.file);
			file.content = content;
		}
	}

	static async _mockWait() {
		// Generates 0 or 1.
		const ms = Math.round(Math.random());
		return new Promise((resolve) => {
			setTimeout(resolve, ms);
		});
	}

	/// Return the entry at a given path.
	_toEntry(path, policy) {
		const parts = Pathlib.path(path).normalize.parts;
		let entry = this.root;

		for (const [index, segment] of parts.entries()) {
			const isLast = index == parts.length - 1;
			Exception.assert(
				entry instanceof Directory,
				"The entry must be a directory '{}' (directory '{}').",
				path,
				segment,
			);

			// If the entry does not exist.
			if (!(segment in entry.children)) {
				Exception.assert(policy & _Policy.create, "The path '{}' does not exists (directory '{}').", path, segment);
				if (isLast && policy & _Policy.file) {
					entry.children[segment] = new File(this.options.clock);
				} else {
					entry.children[segment] = new Directory(this.options.clock);
				}
			}
			entry = entry.children[segment];

			// Resolve symlinks.
			if (entry instanceof Symlink) {
				entry = this._toEntry(entry.path, _Policy.mustExists);
			}

			if (entry instanceof File) {
				Exception.assert(isLast, "A file exists in the path '{}'.", path);
				Exception.assert(!(policy & _Policy.directory), "The path '{}' points to a file.", path);
			} else if (entry instanceof Directory) {
				if (isLast) {
					Exception.assert(!(policy & _Policy.file), "The path '{}' points to a directory.", path);
				}
			} else {
				Exception.unreachable("Invalid entry type for path '{}' ({:?}).", path, entry);
			}
		}

		// Update the timestamps.
		const accessTimeS = this.options.clock.getTimeS();
		entry.atimeS = accessTimeS;
		if (policy & _Policy.touch) {
			entry.mtimeS = accessTimeS;
		}

		return entry;
	}

	async mkdir(path, { force = true } = {}) {
		await this.options.wait();
		this.mkdirSync(path, { force });
	}

	mkdirSync(path, { force = true } = {}) {
		// Check the non-existence of the entry, this must be done atomically to mimic file systems.
		if (!force) {
			const p = Pathlib.path(path);
			const directory = this._toEntry(p.parent, _Policy.mustExists | _Policy.directory);
			if (p.name in directory.children) {
				const exception = new Exception("Directory '{}' already exists.", p.asPosix());
				exception.code = "EEXIST";
				throw exception;
			}
		}

		this._toEntry(path, _Policy.create | _Policy.directory);
	}

	/// Remove a directory recursively
	async rmdir(path, { force = false } = {}) {
		await this.options.wait();
		const p = Pathlib.path(path);
		const parent = this._toEntry(p.parent, _Policy.mustExists | _Policy.directory);
		if (!(p.name in parent.children)) {
			Exception.assert(force, "The file '{}' doesn't exists.", p.asPosix());
			return;
		}
		Exception.assert(parent.children[p.name] instanceof Directory, "The entry '{}' must be a directory.", p.asPosix());
		delete parent.children[p.name];
	}

	/// Read the content of a directory
	async readdir(path, withFileTypes = false) {
		await this.options.wait();
		const dir = this._toEntry(path, _Policy.mustExists | _Policy.directory);
		if (withFileTypes) {
			return Object.entries(dir.children).map(([name, entry]) => new Dirent(name, entry));
		}
		return Object.keys(dir.children);
	}

	/// Append data to a file
	async appendFile(path, data) {
		await this.options.wait();
		const file = this._toEntry(path, _Policy.create | _Policy.file | _Policy.touch);
		file.content += data;
	}

	/// Get the stat object associated with a file
	async stat(path) {
		await this.options.wait();
		const entry = this._toEntry(path, _Policy.mustExists);
		return new Stats(entry);
	}

	/// Rename/move a file from one path to another.
	async move(pathFrom, pathTo) {
		await this.options.wait();
		const from = Pathlib.path(pathFrom);
		const to = Pathlib.path(pathTo);
		const fromParent = this._toEntry(from.parent, _Policy.mustExists | _Policy.directory);
		Exception.assert(from.name in fromParent.children, "The file '{}' doesn't exists.", pathFrom);
		const toParent = this._toEntry(to.parent, _Policy.mustExists | _Policy.directory);
		toParent.children[to.name] = fromParent.children[from.name];
		delete fromParent.children[from.name];
	}

	/// Delete a file
	async unlink(path) {
		await this.options.wait();
		const p = Pathlib.path(path);
		const dir = this._toEntry(p.parent, _Policy.mustExists | _Policy.directory);
		Exception.assert(p.name in dir.children, "The file '{}' doesn't exists.", p.asPosix());
		delete dir.children[p.name];
	}

	/// Touch a file (create it if it does not exist) and
	/// updates its last modification date.
	async touch(path) {
		await this.options.wait();
		this._toEntry(path, _Policy.create | _Policy.file | _Policy.touch);
	}

	/// Change the file system timestamps of the object referenced by path.
	async utimes(path, atimeS, mtimeS) {
		await this.options.wait();
		const entry = this._toEntry(path, _Policy.mustExists);
		entry.atimeS = atimeS;
		entry.mtimeS = mtimeS;
	}

	/// Read the content of a file
	async readFile(path, options = "utf8") {
		await this.options.wait();
		const file = this._toEntry(path, _Policy.mustExists | _Policy.file);
		return file.content;
	}

	/// Read the content of a binary file
	async readBinary(path) {
		await this.options.wait();
		const file = this._toEntry(path, _Policy.mustExists | _Policy.file);
		return Buffer.from(file.content);
	}

	/// Write the content of a file
	async writeBinary(path, data) {
		await this.options.wait();
		const file = this._toEntry(path, _Policy.create | _Policy.file | _Policy.touch);
		file.content = data;
	}

	/// Check if a file or directory exists
	async exists(path) {
		await this.options.wait();
		const p = Pathlib.path(path);
		try {
			const parent = this._toEntry(p.parent, _Policy.mustExists | _Policy.directory);
			return p.name in parent.children;
		} catch (e) {
			return false;
		}
	}

	/// Resolve the real path of the given path, resolving any symlink.
	async realpath(path) {
		await this.options.wait();
		return this._resolvePath(path);
	}

	/// Resolve the real path of the given path, resolving any symlink.
	///
	/// \return the canonical path if it can be resolved within the tree, otherwise the
	///         symlink target joined with the remaining segments (escaping the tree).
	_resolvePath(path) {
		const parts = Pathlib.path(path).normalize.parts;
		let entry = this.root;
		const canonical = [];
		for (const [index, segment] of parts.entries()) {
			if (!(segment in entry.children)) {
				const exception = new Exception("The path '{}' does not exists.", path);
				exception.code = "ENOENT";
				throw exception;
			}
			let child = entry.children[segment];
			if (child instanceof Symlink) {
				// Try to resolve the symlink within the tree.
				try {
					const targetParts = Pathlib.path(this._resolvePath(child.path)).normalize.parts;
					entry = this._toEntry(child.path, _Policy.mustExists);
					canonical.length = 0;
					canonical.push(...targetParts);
				} catch (e) {
					// The target escapes the tree: return it joined with the remaining segments.
					return Path.join(child.path, ...parts.slice(index + 1));
				}
			} else {
				entry = child;
				canonical.push(segment);
			}
		}
		return Path.join(...canonical);
	}

	/// Change the permissions of a file.
	async chmod(path, mode) {
		await this.options.wait();
		const entry = this._toEntry(path, _Policy.mustExists);
		entry.read = Boolean(mode & 0o400);
		entry.write = Boolean(mode & 0o200);
		entry.exec = Boolean(mode & 0o100);
	}

	/// Create a symbolic link at a given path pointing to the given target.
	async symlink(target, path) {
		await this.options.wait();
		const p = Pathlib.path(path);
		const parent = this._toEntry(p.parent, _Policy.mustExists | _Policy.directory);
		Exception.assert(!(p.name in parent.children), "The entry '{}' already exists.", p.asPosix());
		parent.children[p.name] = new Symlink(target, this.options.clock);
	}

	/// Return a readable stream to read the content of a file.
	createReadStream(path) {
		const file = this._toEntry(path, _Policy.mustExists | _Policy.file);
		const content = Buffer.isBuffer(file.content) ? file.content : Buffer.from(file.content);
		return Readable.from([content]);
	}

	/// Return a writable stream to write the content of a file.
	createWriteStream(path) {
		const chunks = [];
		return new Writable({
			write: (chunk, encoding, callback) => {
				chunks.push(chunk);
				callback();
			},
			final: async (callback) => {
				try {
					await this.writeBinary(path, Buffer.concat(chunks));
					callback();
				} catch (e) {
					callback(e);
				}
			},
		});
	}
}
