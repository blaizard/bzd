"""Generate a python file containing the constraints."""

load("//:constraints.bzl", "AL_CONSTRAINTS", "ISA_CONSTRAINTS")

def _sanitize(constraints):
    """Convert constraints into json-serializable format."""

    def _add(output, data, key):
        if key in data:
            output[key] = data[key]

    output = {}
    for name, data in constraints.items():
        output[name] = {}
        _add(output[name], data, "isa")
        _add(output[name], data, "synonyms")
        _add(output[name], data, "children")

    return output

def _py_constraints_impl(ctx):
    """Generate a python file containing the constraints."""

    al_json = json.encode(_sanitize(AL_CONSTRAINTS))
    isa_json = json.encode(_sanitize(ISA_CONSTRAINTS))

    content = """# GENERATED FILE - DO NOT EDIT
import json

AL_CONSTRAINTS = json.loads({al_json})
ISA_CONSTRAINTS = json.loads({isa_json})
""".format(al_json = repr(al_json), isa_json = repr(isa_json))

    ctx.actions.write(
        output = ctx.outputs.out,
        content = content,
    )
    return DefaultInfo(files = depset([ctx.outputs.out]))

py_constraints = rule(
    implementation = _py_constraints_impl,
    attrs = {
        "out": attr.output(mandatory = True),
    },
)
