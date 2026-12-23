import 'package:flutter/material.dart';

/// «يوم الذبح» (Figma Adha/DayPicker) for a vendor, and its product when known, behind `adha`.
// shortcut: a stub for the ADH-MOB-1 foundation; the UI slice builds the screen.
class AdhaDayScreen extends StatelessWidget {
  const AdhaDayScreen({required this.vendorId, super.key, this.productId});

  final String vendorId;
  final String? productId;

  @override
  Widget build(BuildContext context) => const Scaffold(body: SizedBox.shrink());
}
