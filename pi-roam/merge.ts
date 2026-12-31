// Changing a recipe by its parts: objects are gone into, `null` takes a field away, anything else takes its place.

const isObject = (value: unknown): value is Record<string, unknown> =>
	typeof value === "object" && value !== null && !Array.isArray(value);

const FORBIDDEN = new Set(["__proto__", "constructor", "prototype"]);

export function merge(now: unknown, patch: unknown): unknown {
	if (!isObject(patch)) return patch;
	const out: Record<string, unknown> = isObject(now) ? { ...now } : {};
	for (const [key, value] of Object.entries(patch)) {
		if (FORBIDDEN.has(key)) continue;
		if (value === null) delete out[key];
		else out[key] = isObject(value) ? merge(out[key], value) : value;
	}
	return out;
}
