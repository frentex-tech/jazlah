import 'package:flutter/material.dart';

import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/adha/domain/adha.dart';
import 'package:jazlah/features/checkout/domain/fulfilment.dart' show calendarDate;
import 'package:jazlah/features/checkout/presentation/checkout_widgets.dart' show dayText;

/// «الأحد 16 مايو 2027» for a Riyadh `yyyy-MM-dd`.
String adhaDateText(BuildContext context, String date) {
  final d = calendarDate(date);
  return '${dayText(context, d)} ${d.year}';
}

/// The Riyadh day of a UTC instant, as [adhaDateText].
String adhaInstantText(BuildContext context, DateTime instant) => adhaDateText(context, riyadhDay(instant));

enum AdhaNoteKind { success, info, warning }

/// The Figma `note` banner: an icon, a title and an optional body; success and info sit on sand.
class AdhaNote extends StatelessWidget {
  const AdhaNote({required this.kind, required this.title, super.key, this.body});

  final AdhaNoteKind kind;
  final String title;
  final String? body;

  @override
  Widget build(BuildContext context) {
    final (IconData icon, Color fg, Color bg) = switch (kind) {
      AdhaNoteKind.success => (JIcons.checkCircleFill, JColors.success, JColors.sand),
      AdhaNoteKind.info => (JIcons.infoFill, JColors.info, JColors.sand),
      AdhaNoteKind.warning => (JIcons.warningFill, JColors.warning, JColors.warningBg),
    };
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: JSpace.s16, vertical: JSpace.s12),
      decoration: BoxDecoration(color: bg, borderRadius: BorderRadius.circular(JRadius.md)),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon, size: 24, color: fg),
          const SizedBox(width: JSpace.s12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(title, style: JText.labelM),
                if (body != null) ...[
                  const SizedBox(height: JSpace.s4),
                  Text(body!, style: JText.bodyM.copyWith(color: JColors.ink2)),
                ],
              ],
            ),
          ),
        ],
      ),
    );
  }
}

/// The Figma `option` card: an icon, a title and a subtitle; ember border when [selected], sand and inert when
/// [onTap] is null.
class AdhaOption extends StatelessWidget {
  const AdhaOption({
    required this.icon,
    required this.title,
    required this.onTap,
    super.key,
    this.subtitle,
    this.selected = false,
  });

  final IconData icon;
  final String title;
  final String? subtitle;
  final bool selected;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final off = onTap == null;
    return Semantics(
      button: true,
      selected: selected,
      enabled: !off,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: onTap,
        child: Container(
          constraints: const BoxConstraints(minHeight: 56),
          padding: const EdgeInsets.symmetric(horizontal: JSpace.s16, vertical: JSpace.s12),
          decoration: BoxDecoration(
            color: off ? JColors.sand : JColors.paper,
            borderRadius: BorderRadius.circular(JRadius.md),
            border: Border.all(color: selected ? JColors.ember : JColors.line, width: selected ? 2 : 1),
          ),
          child: Row(
            children: [
              Icon(
                selected ? JIcons.checkCircleFill : icon,
                size: 24,
                color: selected ? JColors.ember : JColors.ink2,
              ),
              const SizedBox(width: JSpace.s12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(title, style: JText.labelM.copyWith(color: off ? JColors.ink2 : JColors.ink)),
                    if (subtitle != null) ...[
                      const SizedBox(height: 2),
                      Text(subtitle!, style: JText.bodyM.copyWith(color: JColors.ink2)),
                    ],
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
