"""Create a docker image from multiple binary targets.

This rule does not overwrite the entry point.
"""

load("@bzd_bundle//:defs.bzl", "bzd_bundle_tar")
load("//:private/oci_image.bzl", "bzd_oci_image")

def bzd_oci_image_from_binaries(name, binaries, base = Label("@oci_minimal"), layers = None, extra_tars = None, **kwargs):
    bzd_bundle_tar(
        name = "{}.package".format(name),
        output = "{}.package.tgz".format(name),
        compression = "gz",
        root_symlinks = binaries,
        include_runfiles = True,
        srcs = binaries.values(),
        layers = layers or [],
        tags = ["manual"],
    )

    bzd_oci_image(
        name = name,
        tars = (extra_tars or []) + [
            "{}.package".format(name),
        ],
        base = base,
        **kwargs,
    )
