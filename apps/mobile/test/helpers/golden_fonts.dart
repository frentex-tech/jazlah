import 'package:flutter/services.dart';

/// The bundled fonts, so Arabic and the icons never fall back to the machine's fonts.
Future<void> loadGoldenFonts() async {
  Future<void> load(String family, List<String> assets) async {
    final loader = FontLoader(family);
    for (final a in assets) {
      loader.addFont(rootBundle.load(a));
    }
    await loader.load();
  }

  await load('ReadexPro', [
    'assets/fonts/ReadexPro-Regular.ttf',
    'assets/fonts/ReadexPro-Medium.ttf',
    'assets/fonts/ReadexPro-Bold.ttf',
  ]);
  await load('ElMessiri', ['assets/fonts/ElMessiri-Bold.ttf']);
  await load('packages/phosphor_flutter/PhosphorRegular', ['packages/phosphor_flutter/lib/fonts/Phosphor.ttf']);
  await load('packages/phosphor_flutter/PhosphorFill', ['packages/phosphor_flutter/lib/fonts/Phosphor-Fill.ttf']);
}
