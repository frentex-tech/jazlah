import 'package:flutter/material.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/widgets/j_button.dart';
import 'package:jazlah/core/widgets/j_icons.dart';

enum JNoticeTone { warning, danger }

/// Figma `notice`: tinted box, r18, pad 12/16, gap 12, 24 icon + Body/M ink text.
/// warning = `CatalogNotice` (warningBg, ink icon); danger = dangerBg, danger icon.
/// [actionLabel] sits outside the box as a secondary S button, as the listing's blocked bar draws it.
class JNotice extends StatelessWidget {
  const JNotice(
    this.text, {
    super.key,
    this.tone = JNoticeTone.danger,
    this.icon = JIcons.warning,
    this.actionLabel,
    this.onAction,
  });

  final String text;
  final JNoticeTone tone;
  final IconData icon;
  final String? actionLabel;
  final VoidCallback? onAction;

  @override
  Widget build(BuildContext context) {
    final danger = tone == JNoticeTone.danger;
    final box = Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(horizontal: JSpace.s16, vertical: JSpace.s12),
      decoration: BoxDecoration(
        color: danger ? JColors.dangerBg : JColors.warningBg,
        borderRadius: BorderRadius.circular(JRadius.md),
      ),
      child: Row(
        children: [
          Icon(icon, size: 24, color: danger ? JColors.danger : JColors.ink),
          const SizedBox(width: JSpace.s12),
          Expanded(child: Text(text, style: JText.bodyM)),
        ],
      ),
    );
    final label = actionLabel;
    if (label == null) return box;
    return Row(
      children: [
        Expanded(child: box),
        const SizedBox(width: JSpace.s12),
        JButton(label: label, onPressed: onAction, variant: JButtonVariant.secondary, size: JButtonSize.s),
      ],
    );
  }
}
