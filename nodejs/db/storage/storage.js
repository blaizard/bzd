import Fs from "fs";

import ExceptionFactory from "../../core/exception.js";
import pathlib from "../../utils/pathlib.js";
import { fromChunk, toBuffer, toString } from "../../core/stream.js";
import { AsyncInitialize, CollectionPaging } from "../utils.js";
import Permissions from "./permissions.js";

const Exception = ExceptionFactory("db", "storage");

/// Convert the given path (string, array of segments or Path) into a list of segments.
function toPathList(path) {
	if (path instanceof pathlib.PathType) {
		return path.parts.slice(path.isAbsolute() ? 1 : 0);
	}
	if (Array.isArray(path)) {
		return path;
		PathType;
	}
	return [path];
}

export class FileNotFoundError extends Error {}

/// File storage module.
/// Paths are addressed by a path list, as some implementations allow slashes as a name.
export class Storage extends AsyncInitialize {
	constructor(options = {}) {
		super();
		this.options = Object.assign(
			{
				/// Enable write access.
				write: false,
			},
			options,
		);
	}

	/// Check if the storage has write access.
	get writeAccess() {
		return Boolean(this.options.write) && typeof this._writeImpl == "function";
	}

	/// Whether the storage can serve file content.
	get readAccess() {
		return typeof this._readImpl == "function";
	}

	/// Tell whether a key exists or not
	async is(path) {
		return this._isImpl(toPathList(path));
	}

	/// List all files under this path at a given chunk size
	async list(path, maxOrPaging = 20, includeMetadata = false) {
		return this._listImpl(toPathList(path), maxOrPaging, includeMetadata);
	}

	/// List all files under this path
	async listAll(path, maxOrPaging = 100, includeMetadata = false) {
		let all = [];
		const pathAsArray = toPathList(path);
		for await (const [_, data] of CollectionPaging.makeIterator(async (maxOrPaging) => {
			return await this._listImpl(pathAsArray, maxOrPaging, includeMetadata);
		}, maxOrPaging)) {
			all.push(data);
		}
		return all;
	}

	/// Print all files/directories at a given path
	async *walk(path, maxOrPaging = 100, includeMetadata = false) {
		const pathAsArray = toPathList(path);
		for await (const [_, entry] of CollectionPaging.makeIterator(async (maxOrPaging) => {
			return await this._listImpl(pathAsArray, maxOrPaging, /*includeMetadata*/ true);
		}, maxOrPaging)) {
			yield [pathAsArray, includeMetadata ? entry : entry.name];
			if (Permissions.makeFromEntry(entry).isList()) {
				yield* this.walk([...pathAsArray, entry.name], maxOrPaging, includeMetadata);
			}
		}
	}

	/// Return a file read stream from a specific key
	async read(path) {
		return this._readImpl(toPathList(path));
	}

	/// Return the content of a file as a buffer.
	async readToBuffer(path) {
		const readStream = await this.read(path);
		return await toBuffer(readStream);
	}

	/// Return the content of a file as a string.
	async readToString(path) {
		const readStream = await this.read(path);
		return await toString(readStream);
	}

	/// Store a file to a specific path
	async writeFromFile(path, inputFilePath, mkdir = false) {
		Exception.assert(typeof inputFilePath == "string", "Path must be a string, {:?}", inputFilePath);
		const readStream = Fs.createReadStream(inputFilePath);
		return this.write(path, readStream, mkdir);
	}

	/// Store a file to a specific path
	async writeFromChunk(path, data, mkdir = false) {
		const readStream = fromChunk(data);
		return this.write(path, readStream, mkdir);
	}

	/// Store a file to a specific path
	async write(path, readStream, mkdir = false) {
		Exception.assert(this.writeAccess === true, "This storage doesn't have write access.");
		const pathList = toPathList(path);
		if (mkdir) {
			await this.mkdir(pathList.slice(0, -1));
		}
		return this._writeImpl(pathList, readStream);
	}

	/// Delete a file or directory from a path
	///
	/// \throws FileNotFoundError if the file or directory does not exist.
	async delete(path) {
		Exception.assert(this.writeAccess === true, "This storage doesn't have write access.");
		return this._deleteImpl(toPathList(path));
	}

	/// Try to delete a file or directory from a path, do nothing if the file does not exist.
	///
	/// \return true if the file was deleted, false if the file did not exist.
	async tryDelete(path) {
		try {
			await this.delete(path);
			return true;
		} catch (e) {
			if (e instanceof FileNotFoundError) {
				return false;
			}
			throw e;
		}
	}

	/// Copy a file to the given destination.
	async copy(source, destination, mkdir = false) {
		const readStream = await this.read(source);
		return this.write(destination, readStream, mkdir);
	}

	/// Move a file to the given destination.
	async move(source, destination, mkdir = false) {
		Exception.assert(this.writeAccess === true, "This storage doesn't have write access.");
		if (typeof this._moveImpl == "function") {
			return this._moveImpl(toPathList(source), toPathList(destination), mkdir);
		}
		await this.copy(source, destination, mkdir);
		return this.delete(source);
	}

	/// Create a directory at a given path.
	///
	/// If the parent directory also does not exist, create it as well.
	///
	/// \throws only if the path already exists AND is a file.
	async mkdir(path) {
		Exception.assert(this.writeAccess === true, "This storage doesn't have write access.");
		return this._mkdirImpl(toPathList(path));
	}

	/// Get metadata of a specific file
	///
	/// Metadata have special fields:
	/// - name: The name of the file.
	/// - size: The size in bytes of the file (number).
	/// - created: The creation date (Date type).
	/// - modified: The modification date (Date type).
	/// - permissions: The permissions of the file.
	async metadata(path) {
		const pathList = toPathList(path);
		if (typeof this._metadataImpl == "function") {
			return this._metadataImpl(pathList);
		}
		return {
			name: pathList[pathList.length - 1],
		};
	}

	/// Set the permissions of a file
	async setPermission(path, permissions) {
		Exception.assert(this.writeAccess === true, "This storage doesn't have write access.");
		return this._setPermissionImpl(toPathList(path), permissions);
	}

	/// Run a set of validation tests
	async runValidationTests(root = "validation_tests") {
		try {
			await this.mkdir([root]);

			// Write and read a file.
			const date = new Date().toUTCString();
			await this.writeFromChunk([root, "a.txt"], "content for a.txt: " + date);
			const content1 = await this.readToBuffer([root, "a.txt"]);
			Exception.assertEqual(
				content1.toString(),
				"content for a.txt: " + date,
				"Issue while writing or reading a file.",
			);

			// Overwrite and read a file.
			await this.writeFromChunk([root, "a.txt"], "a new content for a.txt: " + date);
			const content2 = await this.readToBuffer([root, "a.txt"]);
			Exception.assertEqual(content2.toString(), "a new content for a.txt: " + date, "Issue while overwriting a file.");

			// Create additional files/directories and list them.
			await this.writeFromChunk([root, "b.txt"], "content for b.txt: " + date);
			await this.writeFromChunk([root, "directory", "c.txt"], "content for c.txt: " + date, /*mkdir*/ true);
			const result1 = await this.list([root]);
			Exception.assertEqual(result1.data().sort(), ["a.txt", "b.txt", "directory"], "Issue while listing {}.", root);

			// List nested.
			const result2 = await this.list([root, "directory"]);
			Exception.assertEqual(result2.data().sort(), ["c.txt"], "Issue while listing {}/directory.", root);
		} finally {
			await this.delete(root);
		}
	}
}
