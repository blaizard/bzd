"""Rules for Python Docker."""

load("@bzd_rules_oci//:defs.bzl", "bzd_oci_image_from_binary")
load("//private:python_hermetic_binary.bzl", "bzd_python_hermetic_launcher")

def bzd_python_oci(name, binary, env = None, **kwargs):
    """Rule for embedding a python application into Docker.

    Args:
        name: The name of the target.
        binary: The python binary.
        env: Environment variables to set in the container.
        **kwargs: Extra arguments common to all build rules.
    """

    bzd_python_hermetic_launcher(
        name = "{}.hermetic".format(name),
        binary = binary,
    )

    bzd_oci_image_from_binary(
        name = name,
        binary = "{}.hermetic".format(name),
        env = {
            "PYTHONUNBUFFERED": "1",  # Make sure Python output is unbuffered.
        } | (env or {}),
        **kwargs,
    )
