import 'package:flutter/material.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/widgets/j_icons.dart';

/// Figma `Stepper`: minus, count, plus; state default / min (minus off at [min]) / max.
/// Minus stays on the left in both languages, as drawn. Disabled when [onChanged] is null.
class JStepper extends StatelessWidget {
  const JStepper({
    required this.value,
    required this.onChanged,
    required this.decreaseLabel,
    required this.increaseLabel,
    required this.max,
    super.key,
    this.min = 1,
    this.onRemove,
    this.removeLabel,
    this.step = 1,
  });

  final int value;
  final ValueChanged<int>? onChanged;
  final String decreaseLabel;
  final String increaseLabel;
  final int min;
  final int max;

  /// How far one tap moves the value; [min] and [max] should be multiples of it.
  final int step;

  /// When set and [value] is at [min], the decrease button shows a trash icon and calls [onRemove].
  final VoidCallback? onRemove;
  final String? removeLabel;

  @override
  Widget build(BuildContext context) {
    Widget button(IconData icon, String label, VoidCallback? onTap) {
      final enabled = onTap != null && onChanged != null;
      final plus = icon == JIcons.plus;
      return Semantics(
        button: true,
        enabled: enabled,
        label: label,
        excludeSemantics: true,
        child: GestureDetector(
          behavior: HitTestBehavior.opaque,
          onTap: enabled ? onTap : null,
          child: Container(
            width: 44,
            height: 44,
            alignment: Alignment.center,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: !enabled ? JColors.sand : (plus ? JColors.ember : JColors.paper),
              border: enabled && !plus ? Border.all(color: JColors.ember, width: 2) : null,
            ),
            child: Icon(
              icon,
              size: 20,
              color: !enabled ? JColors.mutedSoft : (plus ? JColors.paper : JColors.ember),
            ),
          ),
        ),
      );
    }

    final removeAtMin = value <= min && onRemove != null;
    return Directionality(
      textDirection: TextDirection.ltr,
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          button(
            removeAtMin ? JIcons.trash : JIcons.minus,
            removeAtMin ? (removeLabel ?? decreaseLabel) : decreaseLabel,
            removeAtMin ? onRemove : (value > min ? () => onChanged!(value - step < min ? min : value - step) : null),
          ),
          const SizedBox(width: JSpace.s12),
          SizedBox(
            width: 40,
            child: Text(
              '$value',
              textAlign: TextAlign.center,
              style: JText.h2.copyWith(color: onChanged == null ? JColors.mutedSoft : null),
            ),
          ),
          const SizedBox(width: JSpace.s12),
          button(
            JIcons.plus,
            increaseLabel,
            value < max ? () => onChanged!(value + step > max ? max : value + step) : null,
          ),
        ],
      ),
    );
  }
}
