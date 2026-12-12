"""Module extension for dependencies."""

load("@bzd_lib//:defs.bzl", "bzd_repository_maker")

def _dependencies_impl(module_ctx):
    # Gather all the requirements.
    for mod in module_ctx.modules:
        for parse in mod.tags.parse:
            dependencies = ""
            requirements = json.decode(module_ctx.read(parse.requirements))

            for name, data in requirements.items():
                dependencies += "{} = {}\n".format(name, repr(data["artifacts"]))

            bzd_repository_maker(
                name = parse.name,
                files_content = {
                    "dependencies.bzl": dependencies,
                },
                build_file_content = "# Auto-generated build file for dependency",
            )

dependencies = module_extension(
    implementation = _dependencies_impl,
    tag_classes = {
        "parse": tag_class(
            attrs = {
                "name": attr.string(mandatory = True),
                "requirements": attr.label(mandatory = True),
            },
        ),
    },
)
