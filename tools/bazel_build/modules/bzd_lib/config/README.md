# Config

Configuration build settings are used as follows.

```py
bzd_config_default(
    name = "config",
    srcs = ["config.json"],
)
```

or

```py
bzd_config_default(
    name = "config",
    values = {
      "hello": "world",
      "nested.key": "1" # This notation expands the '.' as `{nested: {key: 1}}`
    },
)
```

## Key escaping

A key element is a segment of the dotted path, separated by '.' (e.g. `nested.key` has the elements `nested` and `key`). To represent a literal '.' or '\' within a single key element, escape it with a backslash (e.g. `a\.b` is the single element `a.b`). Since '\.' is not a valid escape sequence in Starlark string literals, BUILD files must double the backslash: `"a\\.b"`.

```py
bzd_config_default(
    name = "config",
    values = {
      "a\\.b": "1" # The single key `a.b`.
    },
)
```

To update the configuration from a file, use the following syntax:

```sh
bazel build --//path:config.override=//somepath:new_config.json ...
```

The file must have the following syntax:

```json
{
  "<key>": {
    "config": true,
    "nested": {
      "a": 1,
      "b": 2
    }
  }
}
```

Where `<key>` is the dotted path of the configuration item to set.

or

```sh
bazel build --//path:config.set=key1=value1 --//path:config.set=key2=value2 ...
```

Additionally, the configuration can be applied to a rule with `bzd_config_apply` or its variants, as follows for example.

```py
bzd_config_apply(
  name = "my_target_with_config",
  configs = {
    "//path:my_config": ":config.json",
    "//other/path:my_config": ":config2.json",
  },
  target = "//:my_target"
)
```

## Adding data to a configuration

Configuration can be associated with runtime data that will be added to the runfiles.
For example:

```py
bzd_config_default(
    name = "config",
    values = {
      "path": "$(location //my/target)",
    },
    data = [
      "//my/target"
    ]
)

*_binary(
  ...
  srcs = [
    ":config.json" # To access the config value with:`from config import path`.
  ],
  data = [
    ":config" # To access the files associated with the target at runtime.
  ]
)
```

## Workspace status

Values from the workspace status can be embedded in a configuration with `include_workspace_status`:

```py
bzd_config(
    name = "config",
    include_workspace_status = ["STABLE_VERSION"],
)
```

Stamping is opt-in.

## Visualization

The configuration can be visualized running the target appended with '.view'.

## Design Decisions

The overwrite mechanism directly updates the specific label_flag that is registered through the extensions.

This design is different from the original design, which was creating a dictionary with keys equal to config default targets and values equal to config values.
This dictionary was then passed to a global label flag, which all config defaults were depending on. This had the advantage to not needing the extensions, which is somewhat redundant. The big drawback is that every default config would depend on every config overwrite, which may lead to dependency loops in some cases.
