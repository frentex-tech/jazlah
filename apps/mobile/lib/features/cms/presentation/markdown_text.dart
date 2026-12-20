import 'package:flutter/material.dart';

import 'package:jazlah/app/theme/theme.dart';

/// The markdown the admin writes for a static page: `#`/`##`/`###` headings, `-`/`*` and `1.` lists, paragraphs
/// and `**bold**`; a `[text](url)` link shows its text.
/// shortcut: no tables, images, quotes or code blocks; add a markdown package if the pages need them.
class MarkdownText extends StatelessWidget {
  const MarkdownText(this.source, {super.key});

  final String source;

  @override
  Widget build(BuildContext context) {
    final blocks = <Widget>[];
    final paragraph = <String>[];
    void flush() {
      if (paragraph.isEmpty) return;
      blocks.add(_rich(paragraph.join(' '), JText.bodyM.copyWith(color: JColors.ink2)));
      paragraph.clear();
    }

    for (final raw in source.split('\n')) {
      final line = raw.trim();
      final heading = RegExp(r'^(#{1,3})\s+(.*)$').firstMatch(line);
      final bullet = RegExp(r'^[-*]\s+(.*)$').firstMatch(line);
      final numbered = RegExp(r'^(\d+)[.)]\s+(.*)$').firstMatch(line);
      if (line.isEmpty) {
        flush();
      } else if (heading != null) {
        flush();
        final style = switch (heading.group(1)!.length) {
          1 => JText.h1,
          2 => JText.h2,
          _ => JText.h3,
        };
        blocks.add(
          Padding(
            padding: const EdgeInsets.only(top: JSpace.s8),
            child: _rich(heading.group(2)!, style),
          ),
        );
      } else if (bullet != null || numbered != null) {
        flush();
        blocks.add(
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(bullet != null ? '•' : '${numbered!.group(1)}.', style: JText.bodyM.copyWith(color: JColors.ink2)),
              const SizedBox(width: JSpace.s8),
              Expanded(
                child: _rich(bullet?.group(1) ?? numbered!.group(2)!, JText.bodyM.copyWith(color: JColors.ink2)),
              ),
            ],
          ),
        );
      } else {
        paragraph.add(line);
      }
    }
    flush();
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        for (final (i, b) in blocks.indexed) ...[if (i > 0) const SizedBox(height: JSpace.s12), b],
      ],
    );
  }

  static Widget _rich(String text, TextStyle style) {
    final plain = text.replaceAllMapped(RegExp(r'\[([^\]]+)\]\([^)]*\)'), (m) => m.group(1)!);
    final parts = plain.split('**');
    return Text.rich(
      TextSpan(
        style: style,
        children: [
          for (final (i, p) in parts.indexed)
            TextSpan(
              text: p,
              style: i.isOdd ? const TextStyle(fontWeight: FontWeight.w700) : null,
            ),
        ],
      ),
    );
  }
}
