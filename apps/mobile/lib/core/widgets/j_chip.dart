import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:jazlah/app/theme/theme.dart';

/// Figma `Chip`: default / selected / disabled (disabled when [onTap] is null).
class JChip extends StatelessWidget {
  const JChip({required this.label, required this.onTap, super.key, this.selected = false});

  final String label;
  final bool selected;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final disabled = onTap == null;
    final (Color bg, Color fg) = disabled
        ? (JColors.sand, JColors.mutedSoft)
        : selected
        ? (JColors.brand, JColors.paper)
        : (JColors.paper, JColors.ink);
    return _MinTapTarget(
      child: Semantics(
        button: true,
        selected: selected,
        enabled: !disabled,
        child: GestureDetector(
          behavior: HitTestBehavior.opaque,
          onTap: onTap,
          child: Container(
            height: 40,
            padding: const EdgeInsetsDirectional.symmetric(horizontal: JSpace.s16),
            decoration: BoxDecoration(
              color: bg,
              borderRadius: BorderRadius.circular(JRadius.pill),
              border: !disabled && !selected ? Border.all(color: JColors.line) : null,
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              mainAxisAlignment: MainAxisAlignment.center, // centred when stretched (checkout method toggle)
              children: [
                Flexible(
                  child: Text(
                    label,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: JText.labelM.copyWith(color: fg),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

/// Figma's chip is 40 px tall; the tap target is 48 (Android's minimum) without changing the layout: touches up to
/// 4 px outside the chip land on it, and its semantics rect is 48 tall. Touches outside the chip's parent (the edge
/// of a single-row Wrap) can't reach it, since every parent checks its own bounds first.
class _MinTapTarget extends SingleChildRenderObjectWidget {
  const _MinTapTarget({required super.child});

  @override
  RenderObject createRenderObject(BuildContext context) => _RenderMinTapTarget();
}

class _RenderMinTapTarget extends RenderProxyBox {
  static const double _min = 48;

  Rect get _area {
    final dx = math.max(0, (_min - size.width) / 2).toDouble();
    final dy = math.max(0, (_min - size.height) / 2).toDouble();
    return Rect.fromLTRB(-dx, -dy, size.width + dx, size.height + dy);
  }

  @override
  Rect get semanticBounds => _area;

  @override
  void describeSemanticsConfiguration(SemanticsConfiguration config) {
    super.describeSemanticsConfiguration(config);
    config.isSemanticBoundary = true; // the chip's label and tap merge into this node, with the 48 px rect
  }

  @override
  bool hitTest(BoxHitTestResult result, {required Offset position}) {
    if (child == null || !_area.contains(position)) return false;
    // Like Material's tap target padding: a touch in the margin lands on the chip.
    final inside = Offset(position.dx.clamp(0, size.width - 0.5), position.dy.clamp(0, size.height - 0.5));
    if (!child!.hitTest(result, position: inside)) return false;
    result.add(BoxHitTestEntry(this, position));
    return true;
  }
}
