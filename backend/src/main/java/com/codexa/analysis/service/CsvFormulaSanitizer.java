package com.codexa.analysis.service;

/**
 * Sanitizes CSV field values to prevent CSV Formula Injection (CWE-1236) in spreadsheet tools.
 */
public final class CsvFormulaSanitizer {

    private CsvFormulaSanitizer() {}

    private static final String DANGEROUS_CHARS = "=+-@\t\r";

    public static String sanitize(String input) {
        if (input == null || input.isEmpty()) {
            return "";
        }
        String cleaned = input.replace("\0", "").trim();
        if (cleaned.isEmpty()) {
            return "";
        }
        char firstChar = cleaned.charAt(0);
        if (DANGEROUS_CHARS.indexOf(firstChar) >= 0) {
            return "'" + cleaned;
        }
        return cleaned;
    }

    /**
     * Sanitizes formula prefixes and applies RFC-4180 CSV quoting when required.
     */
    public static String escapeCsvField(String input) {
        String safe = sanitize(input);
        if (safe.contains("\"") || safe.contains(",") || safe.contains("\n") || safe.contains("\r")) {
            return "\"" + safe.replace("\"", "\"\"") + "\"";
        }
        return safe;
    }
}
