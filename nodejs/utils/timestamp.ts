// Anchor the monotonic clock to the wall clock once, at initialization time, so that
// timestampUs() stays monotonic while remaining aligned with Date.now().
const timeOriginUs = Date.now() * 1000 - performance.now() * 1000;

export function timestampMs(): number {
    return Date.now();
}

export function timestampUs(): number {
    return Math.round(timeOriginUs + performance.now() * 1000);
}

export function timestampS(): number {
    return Date.now() / 1000;
}