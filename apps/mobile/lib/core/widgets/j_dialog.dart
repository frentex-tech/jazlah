import 'package:flutter/material.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/widgets/j_button.dart';

/// `destructiveText`: the Settings delete-account dialog, whose confirm is a red text button
/// (ghost S, 52 high, Medium 13 in `danger`) instead of the filled danger button.
enum JDialogType { normal, destructive, destructiveText }

/// Figma `Dialog`: title, body and two actions (confirm at the start, cancel at the end);
/// type default (primary confirm) / destructive (danger confirm).
class JDialog extends StatelessWidget {
  const JDialog({
    required this.title,
    required this.body,
    required this.confirmLabel,
    required this.cancelLabel,
    super.key,
    this.type = JDialogType.normal,
    this.onConfirm,
    this.onCancel,
  });

  final String title;
  final String body;
  final String confirmLabel;
  final String cancelLabel;
  final JDialogType type;
  final VoidCallback? onConfirm;
  final VoidCallback? onCancel;

  @override
  Widget build(BuildContext context) {
    return Material(
      type: MaterialType.transparency,
      child: Container(
        width: 320,
        padding: const EdgeInsets.all(JSpace.s24),
        decoration: BoxDecoration(
          color: JColors.paper,
          borderRadius: BorderRadius.circular(JRadius.lg),
          border: Border.all(color: JColors.line),
          boxShadow: JShadows.card,
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(title, style: JText.h2),
            const SizedBox(height: JSpace.s16),
            Text(body, style: JText.bodyM.copyWith(color: JColors.ink2)),
            const SizedBox(height: JSpace.s16),
            LayoutBuilder(
              builder: (context, box) {
                final confirm = type == JDialogType.destructiveText
                    ? _TextConfirm(label: confirmLabel, onPressed: onConfirm)
                    : JButton(
                        label: confirmLabel,
                        onPressed: onConfirm,
                        expand: true,
                        variant: type == JDialogType.destructive ? JButtonVariant.danger : JButtonVariant.primary,
                      );
                final cancel = JButton(
                  label: cancelLabel,
                  onPressed: onCancel,
                  expand: true,
                  variant: JButtonVariant.secondary,
                );
                // Side by side (Figma) while both labels fit half the width; stacked, confirm first, when one
                // would be cut (a longer language or a larger text size).
                final half = (box.maxWidth - JSpace.s12) / 2;
                final scaler = MediaQuery.textScalerOf(context);
                bool fits(String label, TextStyle style, double padding) {
                  final text = TextPainter(
                    text: TextSpan(text: label, style: style),
                    textDirection: Directionality.of(context),
                    textScaler: scaler,
                    maxLines: 1,
                  )..layout();
                  final ok = text.width <= half - 2 * padding;
                  text.dispose();
                  return ok;
                }

                final side =
                    fits(cancelLabel, JText.h3, JSpace.s24) &&
                    (type == JDialogType.destructiveText
                        ? fits(confirmLabel, _TextConfirm.style, JSpace.s16)
                        : fits(confirmLabel, JText.h3, JSpace.s24));
                if (!side) {
                  return Column(spacing: JSpace.s12, children: [confirm, cancel]);
                }
                return Row(
                  children: [
                    Expanded(child: confirm),
                    const SizedBox(width: JSpace.s12),
                    Expanded(child: cancel),
                  ],
                );
              },
            ),
          ],
        ),
      ),
    );
  }
}

/// Shows a [JDialog] over the 55% scrim. Resolves to true on confirm, false on cancel, null when dismissed.
Future<bool?> showJDialog(
  BuildContext context, {
  required String title,
  required String body,
  required String confirmLabel,
  required String cancelLabel,
  JDialogType type = JDialogType.normal,
}) {
  final direction = Directionality.of(context);
  return showDialog<bool>(
    context: context,
    barrierColor: JColors.scrim.withValues(alpha: 0.55),
    useSafeArea: false,
    builder: (context) => Directionality(
      textDirection: direction,
      // Figma: y 300 of 844 for a 208-high dialog, slightly above centre.
      child: Align(
        alignment: const Alignment(0, -0.06),
        child: JDialog(
          title: title,
          body: body,
          confirmLabel: confirmLabel,
          cancelLabel: cancelLabel,
          type: type,
          onConfirm: () => Navigator.of(context).pop(true),
          onCancel: () => Navigator.of(context).pop(false),
        ),
      ),
    ),
  );
}

class _TextConfirm extends StatelessWidget {
  const _TextConfirm({required this.label, required this.onPressed});

  final String label;
  final VoidCallback? onPressed;

  static final TextStyle style = JText.raw(13, FontWeight.w500, color: JColors.danger).copyWith(height: 1.5);

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: onPressed,
        child: Container(
          height: 52,
          padding: const EdgeInsetsDirectional.symmetric(horizontal: JSpace.s16),
          decoration: BoxDecoration(borderRadius: BorderRadius.circular(JRadius.sm)),
          alignment: Alignment.center,
          child: Text(
            label,
            style: style,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
          ),
        ),
      ),
    );
  }
}
