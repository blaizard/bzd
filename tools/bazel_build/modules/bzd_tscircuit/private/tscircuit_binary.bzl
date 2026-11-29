"""Rules for tscircuit."""

load("@bzd_lib//:sh_binary_wrapper.bzl", "sh_binary_wrapper", "sh_binary_wrapper_impl")
load("//private:provider.bzl", "BzdTscircuitInfo")

def _rlocation_path(ctx, file):
    """Path of a file within the runfiles tree."""

    short_path = file.short_path
    if short_path.startswith("../"):
        return short_path[3:]
    return ctx.workspace_name + "/" + short_path

def _bzd_tscircuit_project_impl(ctx):
    sources = ctx.files.srcs + [ctx.file.main]
    for dep in ctx.attr.deps:
        sources.extend(dep[BzdTscircuitInfo].files.to_list())

    # Only the sources are exposed, in a dedicated directory of the runfiles, so that
    # the tscircuit CLI does not try to serve the whole runfiles tree.
    root_symlinks = {
        "project/" + _rlocation_path(ctx, file): file
        for file in sources
    }

    return [sh_binary_wrapper_impl(
        ctx = ctx,
        binary = ctx.attr._tsci,
        command = "cd {root}/project && {binary} \"$@\"",
        output = ctx.outputs.executable,
        extra_runfiles = [ctx.runfiles(root_symlinks = root_symlinks)],
    )]

_bzd_tscircuit_project = rule(
    doc = """Expose the sources of a tscircuit project and run the tscircuit CLI in its directory.""",
    implementation = _bzd_tscircuit_project_impl,
    attrs = {
        "deps": attr.label_list(
            doc = "Libraries this project depends on.",
            providers = [BzdTscircuitInfo],
        ),
        "main": attr.label(
            mandatory = True,
            allow_single_file = True,
            doc = "The tscircuit file to be evaluated.",
        ),
        "srcs": attr.label_list(
            allow_files = True,
            doc = "Source files of the circuit.",
        ),
        "_tsci": attr.label(
            default = Label("//private:tsci"),
            executable = True,
            cfg = "exec",
            doc = "The tscircuit CLI.",
        ),
    },
    executable = True,
)

def bzd_tscircuit_binary(name, srcs, main, deps = [], visibility = None, tags = None):
    """Run a tscircuit project.

    The target `name` runs the tscircuit CLI with arbitrary arguments, `name.dev`
    starts the development server, `name.svg` and `name.json` generate the schematic
    and the circuit JSON, the output path is the first argument.

    Args:
        name: The name of the target.
        srcs: The source files of the circuit, `main` must be part of it.
        main: The tscircuit file to be evaluated.
        deps: The tscircuit libraries this project depends on.
        visibility: The visibility of the target.
        tags: Additional tags for the target.
    """

    _bzd_tscircuit_project(
        name = name,
        srcs = srcs,
        main = main,
        deps = deps,
        visibility = visibility,
        tags = ["tscircuit"] + (tags or []),
    )

    sh_binary_wrapper(
        name = name + ".dev",
        binary = name,
        args = ["dev", "$(rlocationpath {})".format(main)],
        data = [main],
        visibility = visibility,
        tags = ["tscircuit"] + (tags or []),
    )

    for suffix, format in ((".svg", "schematic-svg"), (".json", "circuit-json")):
        sh_binary_wrapper(
            name = name + suffix,
            binary = name,
            args = ["export", "$(rlocationpath {})".format(main), "--format", format, "--output"],
            data = [main],
            visibility = visibility,
            tags = ["tscircuit"] + (tags or []),
        )
