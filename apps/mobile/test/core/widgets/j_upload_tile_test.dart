import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/core/widgets/j_upload_tile.dart';

import '../../helpers/pump_app.dart';

void main() {
  testWidgets('paints square and full width, shows the label, taps call back', (tester) async {
    final handle = tester.ensureSemantics();
    var taps = 0;
    await tester.pumpApp(
      Column(
        children: [
          JUploadTile(label: 'أضف صورة', onTap: () => taps++),
          const JUploadTile(label: 'ارفع صورة أو ملف PDF', width: double.infinity),
        ],
      ),
    );
    expect(tester.takeException(), isNull);
    expect(find.text('أضف صورة'), findsOneWidget);
    expect(tester.getSize(find.byType(JUploadTile).first), const Size(100, 100));
    expect(tester.getSize(find.byType(JUploadTile).last).height, 100);
    expect(find.bySemanticsLabel('أضف صورة'), findsOneWidget);

    await tester.tap(find.byType(JUploadTile).first);
    expect(taps, 1);
    handle.dispose();
  });
}
