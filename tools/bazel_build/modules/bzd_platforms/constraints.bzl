"""Constraints."""

AL_CONSTRAINTS = {
    "esp32": {
        "isa": ["xtensa_lx6"],
    },
    "esp32s3": {
        "isa": ["xtensa_lx7"],
    },
    "linux": {
        "alias": Label("@platforms//os:linux"),
        "isa": ["arm64", "x86_64"],
    },
    "osx": {
        "alias": Label("@platforms//os:osx"),
        "isa": ["arm64"],
        "synonyms": {"darwin": 1, "macos": 1},
    },
    "posix": {
        "children": ["linux", "osx"],
        "isa": [],
    },
}

ISA_CONSTRAINTS = {
    "arm64": {
        "alias": Label("@platforms//cpu:arm64"),
        "synonyms": {"aarch64": 1},
    },
    "x86_64": {
        "alias": Label("@platforms//cpu:x86_64"),
        "synonyms": {"amd64": 1, "x64": 0.6, "x86-64": 1},
    },
    "xtensa": {
        "children": ["xtensa_lx6", "xtensa_lx7"],
    },
    "xtensa_lx6": {},
    "xtensa_lx7": {},
}
