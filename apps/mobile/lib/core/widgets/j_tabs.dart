import 'package:flutter/material.dart';
import 'package:jazlah/app/theme/theme.dart';

/// Figma `Tabs`: hugging tabs packed at the start (right in RTL); scrolls sideways when they don't fit.
class JTabs extends StatelessWidget {
  const JTabs({required this.labels, required this.selected, required this.onSelected, super.key});

  /// Shown as given (the caller adds counts, e.g. «منشورة (3)»).
  final List<String> labels;
  final int selected;
  final ValueChanged<int> onSelected;

  @override
  Widget build(BuildContext context) {
    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      child: Row(
        spacing: JSpace.s4,
        children: [
          for (var i = 0; i < labels.length; i++)
            Semantics(
              button: true,
              selected: i == selected,
              child: GestureDetector(
                behavior: HitTestBehavior.opaque,
                onTap: () => onSelected(i),
                child: Container(
                  height: 48,
                  padding: const EdgeInsetsDirectional.symmetric(horizontal: JSpace.s16),
                  child: IntrinsicWidth(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          labels[i],
                          maxLines: 1,
                          textAlign: TextAlign.center,
                          style: JText.labelM.copyWith(color: i == selected ? JColors.ember : JColors.ink2),
                        ),
                        ColoredBox(
                          color: i == selected ? JColors.ember : JColors.line,
                          child: SizedBox(height: i == selected ? 3 : 1),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }
}
