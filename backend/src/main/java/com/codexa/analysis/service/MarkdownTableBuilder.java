package com.codexa.analysis.service;

import java.util.ArrayList;
import java.util.List;

/**
 * Fluent builder for generating GitHub-flavored Markdown tables.
 */
public class MarkdownTableBuilder {

    private final List<String> headers = new ArrayList<>();
    private final List<List<String>> rows = new ArrayList<>();

    public MarkdownTableBuilder headers(String... colHeaders) {
        headers.addAll(List.of(colHeaders));
        return this;
    }

    private String escapeCell(String cell) {
        if (cell == null) return "";
        return cell.replace("|", "\\|").replace("\r\n", " ").replace("\n", " ");
    }

    public MarkdownTableBuilder addRow(String... cells) {
        List<String> sanitized = new ArrayList<>(cells.length);
        for (String c : cells) {
            sanitized.add(escapeCell(c));
        }
        rows.add(sanitized);
        return this;
    }

    public String build() {
        if (headers.isEmpty()) return "";

        StringBuilder sb = new StringBuilder();
        sb.append("| ").append(String.join(" | ", headers)).append(" |\n");
        sb.append("|");
        for (int i = 0; i < headers.size(); i++) {
            sb.append(" --- |");
        }
        sb.append("\n");

        for (List<String> row : rows) {
            sb.append("| ").append(String.join(" | ", row)).append(" |\n");
        }
        return sb.toString();
    }
}
