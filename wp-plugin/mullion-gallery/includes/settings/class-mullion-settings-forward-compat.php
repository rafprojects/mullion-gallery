<?php
/**
 * P81-G: a save keeps what this build does not know.
 *
 * The designer's rule (2026-11-08) and the user's choice the same day: a value this build cannot read, such as a newer
 * version's theme or adapter, a new option value, an extra breakpoint or key, is kept when the save leaves it as
 * stored, that is when the request does not send it or sends it back unchanged. A request that sets a known value
 * still wins, and a request cannot introduce a value this build does not know. Rendering falls back to the default
 * for anything it cannot read; storage loses nothing. Only what this build retires on purpose goes (see `retired()`).
 *
 * @package MullionGallery
 */

if (!defined('ABSPATH')) {
    exit;
}

class Mullion_Settings_Forward_Compat {

    /** Settings stored as a JSON string, walked as the structure they encode. */
    private const JSON_FIELDS = ['typography_overrides'];

    /**
     * Restore, into a sanitized save, each stored value this build cannot read that the request left as stored.
     *
     * @param array $sanitized The sanitizer's result for the request merged over the stored option.
     * @param array $request   The request as sent, before that merge.
     * @param array $stored    The stored option as it is.
     * @param array $as_seen   The sanitizer's result for the stored option alone: what this build reads of it.
     * @param array $defaults  Registered defaults, for the gallery config's own retired keys.
     * @return array
     */
    public static function keep_unknown(array $sanitized, array $request, array $stored, array $as_seen, array $defaults): array {
        foreach (self::JSON_FIELDS as $field) {
            if (!isset($stored[$field])) {
                continue;
            }
            $decoded = [
                'stored'    => self::decode($stored[$field]),
                'seen'      => self::decode($as_seen[$field] ?? null),
                'sanitized' => self::decode($sanitized[$field] ?? null),
            ];
            if (!is_array($decoded['stored']) || !is_array($decoded['sanitized'])) {
                continue;
            }
            $request_value = array_key_exists($field, $request) ? self::decode($request[$field]) : $decoded['stored'];
            $kept = self::walk($decoded['sanitized'], $request_value, $decoded['stored'], $decoded['seen'] ?? [], [$field], $defaults);
            $sanitized[$field] = wp_json_encode($kept);
            unset($stored[$field]);
        }

        return self::walk($sanitized, $request, $stored, $as_seen, [], $defaults);
    }

    /**
     * @param mixed $sanitized What the save holds at this path.
     * @param mixed $request   What the request holds at this path; the stored value where it sent nothing.
     * @param array $stored    What is stored at this path.
     * @param mixed $seen      What this build reads of the stored value at this path.
     * @param array $path      Keys from the option's root.
     * @param array $defaults  Registered defaults.
     * @return mixed
     */
    private static function walk($sanitized, $request, array $stored, $seen, array $path, array $defaults) {
        $sanitized = is_array($sanitized) ? $sanitized : [];
        $seen      = is_array($seen) ? $seen : [];

        foreach ($stored as $key => $stored_value) {
            $here = array_merge($path, [$key]);
            if (self::retired($here, $defaults)) {
                continue;
            }

            $sent          = is_array($request) && array_key_exists($key, $request);
            $request_value = $sent ? $request[$key] : $stored_value;
            $seen_has      = array_key_exists($key, $seen);

            // An object: go in, unless the request replaced it with something that is not one.
            if (self::is_object($stored_value)) {
                if (!self::is_object($request_value) && $request_value !== []) {
                    continue;
                }
                $child = self::walk(
                    $sanitized[$key] ?? [],
                    $request_value,
                    $stored_value,
                    $seen_has ? $seen[$key] : [],
                    $here,
                    $defaults
                );
                if ($child !== [] || array_key_exists($key, $sanitized)) {
                    $sanitized[$key] = $child;
                }
                continue;
            }

            // A leaf, or a list such as a gradient's stops: this build reads it as stored, so the sanitizer has it.
            if ($seen_has && self::same($seen[$key], $stored_value)) {
                continue;
            }
            // The request changed it, so the request's value stands, as the sanitizer already decided.
            if ($sent && !self::same($request_value, $stored_value)) {
                continue;
            }
            $safe = self::safe($stored_value);
            if ($safe !== null) {
                $sanitized[$key] = $safe;
            }
        }

        return $sanitized;
    }

    /** What this build retires on purpose, which goes on the next save rather than being kept. */
    private static function retired(array $path, array $defaults): bool {
        $depth = count($path);
        if ($depth === 1) {
            return in_array($path[0], Mullion_Settings::RETIRED_KEYS, true)
                || in_array($path[0], Mullion_Settings_Sanitizer::get_nested_only_gallery_setting_keys(), true);
        }
        // card_config's desktop layer is folded into the flat settings on every read.
        if ($path === ['card_config', 'breakpoints', 'desktop']) {
            return true;
        }
        // A gallery config key that names a registered flat setting outside its scope's map is a legacy key.
        if ($depth === 6 && $path[0] === 'gallery_config' && $path[1] === 'breakpoints' && is_string($path[5])) {
            return Mullion_Settings_Sanitizer::is_retired_nested_gallery_key($path[5], (string) $path[3], (string) $path[4], $defaults);
        }
        return false;
    }

    /** Equal as this build would read them: "9" is 9, true is "1", but "pattern" is not "solid". */
    private static function same($a, $b): bool {
        if (is_array($a) || is_array($b)) {
            return $a === $b;
        }
        if (is_scalar($a) && is_scalar($b)) {
            return $a == $b;
        }
        return $a === $b;
    }

    /**
     * The stored value if every part of it is safe to keep: numbers, booleans, and text that plain-text sanitizing
     * leaves as it is, under keys of letters, digits, `-` and `_`. Anything else is not carried through.
     *
     * @param mixed $value
     * @return mixed|null
     */
    private static function safe($value) {
        if (is_int($value) || is_float($value) || is_bool($value)) {
            return $value;
        }
        if (is_string($value)) {
            return sanitize_text_field($value) === $value ? $value : null;
        }
        if (is_array($value)) {
            $out = [];
            foreach ($value as $key => $item) {
                if (is_string($key) && !preg_match('/^[A-Za-z0-9_-]+$/', $key)) {
                    continue;
                }
                $kept = self::safe($item);
                if ($kept !== null) {
                    $out[$key] = $kept;
                }
            }
            return $out;
        }
        return null;
    }

    /** An associative array, the shape of a settings object; a list is a leaf. */
    private static function is_object($value): bool {
        return is_array($value) && $value !== [] && array_keys($value) !== range(0, count($value) - 1);
    }

    /** @param mixed $value */
    private static function decode($value) {
        if (is_string($value)) {
            $decoded = json_decode($value, true);
            return is_array($decoded) ? $decoded : null;
        }
        return is_array($value) ? $value : null;
    }
}
