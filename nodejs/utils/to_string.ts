import Format from "../core/format.js";
import ExceptionFactory from "#bzd/nodejs/core/exception.js";

const Exception = ExceptionFactory("to_string");

/// Formats a raw numeric value into a human-readable string using a hierarchical list of units.
///
/// \param unitList An array of unit definitions, ordered from smallest to largest.
/// \param value The raw numeric value to be converted.
/// \param startIndex The index in unitList corresponding to the input value's base unit.
/// \param maxNbUnits The maximum number of distinct unit components to include in the output string.
/// \param decimalPoints The number of decimal places to apply strictly to the final/smallest displayed unit.
///
/// \return {string} A space-separated, human-readable string representing the formatted value.
type UnitListEntry = [string, string, number];

interface UnitPreset {
    prefixes: Record<string, number>;
    unitList: UnitListEntry[];
    unit?: string;
}

function _unitsToString(
    unitList: UnitListEntry[],
    value: number,
    startIndex: number = 0,
    maxNbUnits: number = 1,
    decimalPoints: number = 1,
): string {
    let unitIndex = startIndex;

    // Scale UP
    while (Math.abs(value) > unitList[unitIndex][2]) {
        if (!unitList[unitIndex + 1]) {
            break;
        }
        value /= unitList[unitIndex][2];
        unitIndex++;
    }

    // Scale DOWN
    while (value !== 0 && Math.abs(value) < 1 && unitIndex > 0) {
        unitIndex--;
        value *= unitList[unitIndex][2];
    }

    let output: string[] = [];
    for (let i = maxNbUnits; i > 0 && unitIndex >= 0; --i) {
        output.push(
            value.toFixed(decimalPoints) + (value < 2 ? unitList[unitIndex][0] : unitList[unitIndex][1]),
        );
        value = (value - parseInt(String(value))) * unitList[unitIndex][2];
        unitIndex--;
    }

    return output.join(" ");
}

export class UnitToStringFactory {
    static presetUCUMMetrics: UnitPreset = {
        prefixes: {
            y: 0,
            z: 1,
            a: 2,
            f: 3,
            p: 4,
            n: 5,
            u: 6,
            m: 7,
            c: 8,
            d: 9,
            "": 10,
            da: 11,
            h: 12,
            k: 13,
            M: 14,
            G: 15,
            T: 16,
            P: 17,
            E: 18,
            Z: 19,
            Y: 20,
        },
        unitList: [
            ["y", "y", 1000],
            ["z", "z", 1000],
            ["a", "a", 1000],
            ["f", "f", 1000],
            ["p", "p", 1000],
            ["n", "n", 1000],
            ["μ", "μ", 1000],
            ["m", "m", 10],
            ["c", "c", 10],
            ["d", "d", 10],
            ["", "", 10],
            ["da", "da", 10],
            ["h", "h", 10],
            ["k", "k", 1000],
            ["M", "M", 1000],
            ["G", "G", 1000],
            ["T", "T", 1000],
            ["P", "P", 1000],
            ["E", "E", 1000],
            ["Z", "Z", 1000],
            ["Y", "Y", 1000],
        ],
    };
    static presetUCUMMetrics1000: UnitPreset = {
        prefixes: {
            y: 0,
            z: 1,
            a: 2,
            f: 3,
            p: 4,
            n: 5,
            u: 6,
            m: 7,
            "": 8,
            k: 9,
            M: 10,
            G: 11,
            T: 12,
            P: 13,
            E: 14,
            Z: 15,
            Y: 16,
        },
        unitList: [
            ["y", "y", 1000],
            ["z", "z", 1000],
            ["a", "a", 1000],
            ["f", "f", 1000],
            ["p", "p", 1000],
            ["n", "n", 1000],
            ["μ", "μ", 1000],
            ["m", "m", 1000],
            ["", "", 1000],
            ["k", "k", 1000],
            ["M", "M", 1000],
            ["G", "G", 1000],
            ["T", "T", 1000],
            ["P", "P", 1000],
            ["E", "E", 1000],
            ["Z", "Z", 1000],
            ["Y", "Y", 1000],
        ],
    };
    static presetUCUMBinary: UnitPreset = {
        prefixes: {
            "": 0,
            Ki: 1,
            Mi: 2,
            Gi: 3,
            Ti: 4,
        },
        unitList: [
            ["", "", 1024],
            ["Ki", "Ki", 1024],
            ["Mi", "Mi", 1024],
            ["Gi", "Gi", 1024],
            ["Ti", "Ti", 1024],
        ],
    };
    static makeFromPreset(value: number, prefix: string, unit: string, preset: UnitPreset, decimalPoints: number = 1): string {
        Exception.assert(prefix in preset.prefixes, "Invalid metric unit prefix '{}'.", prefix);
        const startIndex = preset.prefixes[prefix];
        return _unitsToString(preset.unitList, value, startIndex, /*maxNbUnits*/ 1, decimalPoints) + unit;
    }
    static makeFormatterDictionary(schema: [string, UnitListEntry][]): Record<string, (value: number, decimalPoints?: number) => string> {
        const unitList = schema.map(([_, display]) => display);
        return Object.fromEntries(
            schema.map(([unit, _], index) => [
                unit,
                (value: number, decimalPoints: number = 1) => _unitsToString(unitList, value, index, /*maxNbUnits*/ 1, decimalPoints),
            ]),
        ) as Record<string, (value: number, decimalPoints?: number) => string>;
    }
    static makePostFormatter(postProcess: (value: string) => string): (value: number, decimalPoints?: number) => string {
        return (value: number, decimalPoints: number = 1) => postProcess(value.toFixed(decimalPoints));
    }
    static makePreFormatter(preProcess: (value: number) => number): (value: number, decimalPoints?: number) => string {
        return (value: number, decimalPoints: number = 1) => preProcess(value).toFixed(decimalPoints);
    }
    static makeFormatter(preProcess: (value: number) => number, postProcess: (value: string) => string): (value: number, decimalPoints?: number) => string {
        return (value: number, decimalPoints: number = 1) => postProcess(preProcess(value).toFixed(decimalPoints));
    }
}

const UCUMToFormatter: Record<string, (value: number, decimalPoints?: number) => string> = Object.assign(
    {
        Cel: UnitToStringFactory.makePostFormatter((value) => value + "°C"),
        "%": UnitToStringFactory.makeFormatter(
            (value) => value * 100,
            (value) => value + "%",
        ),
    },
    UnitToStringFactory.makeFormatterDictionary([
        ["ys", ["ys", "ys", 1000]],
        ["zs", ["zs", "zs", 1000]],
        ["as", ["as", "as", 1000]],
        ["fs", ["fs", "fs", 1000]],
        ["ps", ["ps", "ps", 1000]],
        ["ns", ["ns", "ns", 1000]],
        ["us", ["μs", "μs", 1000]],
        ["ms", ["ms", "ms", 1000]],
        ["s", ["s", "s", 60]],
        ["min", ["min", "min", 60]],
        ["h", ["h", "h", 24]],
        ["d", [" day", " days", 1]],
    ]),
);
const UCUMToPresets: Record<string, UnitPreset> = {
    Hz: UnitToStringFactory.presetUCUMMetrics1000,
    By: Object.assign({ unit: "B" }, UnitToStringFactory.presetUCUMBinary),
    g: UnitToStringFactory.presetUCUMMetrics,
    A: UnitToStringFactory.presetUCUMMetrics1000,
    V: UnitToStringFactory.presetUCUMMetrics1000,
    W: UnitToStringFactory.presetUCUMMetrics1000,
};
const maxUCUMToPresetsLength = Math.max(...Object.keys(UCUMToPresets).map((unit) => unit.length));

/// Convert a value using the UCUM format units.
export function UCUMToString(value: number, unit: string, defaultValue: string | undefined = undefined, decimalPoints: number = 1): string | undefined {
    if (unit in UCUMToFormatter) {
        return UCUMToFormatter[unit](value, decimalPoints);
    }

    const [baseUnitWithPrefix, ...rest] = unit.split("/");
    const postfix = rest.length ? "/" + rest.join("/") : "";

    // Determine which unit it is.
    for (let nbChars = 1; nbChars <= Math.min(maxUCUMToPresetsLength, baseUnitWithPrefix.length); ++nbChars) {
        const potentialUnit = baseUnitWithPrefix.slice(-nbChars);
        if (potentialUnit in UCUMToPresets) {
            const potentialPrefix = baseUnitWithPrefix.slice(0, -nbChars);
            const preset = UCUMToPresets[potentialUnit];
            if (potentialPrefix in preset.prefixes) {
                return (
                    UnitToStringFactory.makeFromPreset(
                        value,
                        potentialPrefix,
                        preset.unit ?? potentialUnit,
                        preset,
                        decimalPoints,
                    ) + postfix
                );
            }
        }
    }

    return defaultValue;
}

export function frequencyToString(value: number, decimalPoints: number = 1): string {
    return UnitToStringFactory.makeFromPreset(value, "", "Hz", UCUMToPresets["Hz"], decimalPoints);
}

export function bytesToString(value: number, decimalPoints: number = 1): string {
    return UnitToStringFactory.makeFromPreset(value, "", "B", UCUMToPresets["By"], decimalPoints);
}

/// Convert a time in seconds into a string.
export function timeToString(value: number, decimalPoints: number = 1): string {
    return UCUMToFormatter["s"](value, decimalPoints);
}

export function dateToString(format: string, timestamp: number): string {
    const date = new Date(timestamp);
    return Format(format, {
        ms: date.getMilliseconds(),
        s: date.getSeconds(),
        min: date.getMinutes(),
        h: date.getHours(),
        d: date.getDate(),
        m: date.getMonth() + 1,
        y: date.getFullYear(),
    });
}

export function dateToDefaultString(timestamp: number): string {
    return dateToString("{y:04}-{m:02}-{d:02} {h:02}:{min:02}:{s:02}.{ms}", timestamp);
}

export function capitalize(string: string): string {
    return string.charAt(0).toUpperCase() + string.slice(1);
}