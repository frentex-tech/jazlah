import 'package:flutter/material.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/widgets/j_icons.dart';

/// Figma `upload tile`: 1px ink-2 dashed (6/4) r18 frame, camera 24 over a caption; 100 high.
/// Square 100 by default; pass `width: double.infinity` for the full-width document tile.
class JUploadTile extends StatelessWidget {
  const JUploadTile({required this.label, super.key, this.onTap, this.width = 100});

  final String label;
  final VoidCallback? onTap;
  final double width;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      label: label,
      excludeSemantics: true,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: onTap,
        child: CustomPaint(
          painter: const _DashedRRectPainter(),
          child: SizedBox(
            width: width,
            height: 100,
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                const Icon(JIcons.camera, size: 24, color: JColors.ink2),
                const SizedBox(height: JSpace.s4),
                Text(
                  label,
                  textAlign: TextAlign.center,
                  style: JText.caption.copyWith(color: JColors.ink2),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _DashedRRectPainter extends CustomPainter {
  const _DashedRRectPainter();

  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..color = JColors.ink2
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1;
    final rrect = RRect.fromRectAndRadius((Offset.zero & size).deflate(0.5), const Radius.circular(JRadius.md));
    for (final metric in (Path()..addRRect(rrect)).computeMetrics()) {
      for (var d = 0.0; d < metric.length; d += 10) {
        canvas.drawPath(metric.extractPath(d, d + 6), paint);
      }
    }
  }

  @override
  bool shouldRepaint(_DashedRRectPainter oldDelegate) => false;
}
