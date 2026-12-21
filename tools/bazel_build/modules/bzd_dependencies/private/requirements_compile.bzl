"""Compile requirements into a json format."""

load("@rules_python//python:defs.bzl", "py_binary")

def _bzd_dependencies_requirements_compile_impl(name, input, output, **kwargs):
    compile_py = Label("//private:requirements_compile.py")

    py_binary(
        name = name,
        main = compile_py,
        srcs = [compile_py],
        data = [input, output],
        args = [
            "--output",
            "$(rootpath {})".format(output),
            "$(rootpath {})".format(input),
        ],
        deps = [
            "@bzd_python//bzd/http:client",
            "@bzd_python//bzd/utils:version",
            "@bzd_platforms//python/bzd_platforms:constraints",
        ],
        **kwargs,
    )

bzd_dependencies_requirements_compile = macro(
    doc = "Compile requirements into a json format.",
    inherit_attrs = "common",
    attrs = {
        "input": attr.label(allow_single_file = True, mandatory = True, configurable = False, doc = "The input requirements file."),
        "output": attr.label(mandatory = True, configurable = False, doc = "The output json file."),
    },
    implementation = _bzd_dependencies_requirements_compile_impl,
)
