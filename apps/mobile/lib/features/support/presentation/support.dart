import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:jazlah/core/features/feature_flags.dart';

/// `support` of the client settings (NOT-MOB-1 #105): the WhatsApp and phone numbers, each null when not offered.
@immutable
class SupportContact {
  const SupportContact({this.whatsapp, this.phone});

  final String? whatsapp;
  final String? phone;

  /// `wa.me` takes the number's digits only; [text] is prefilled (the order number).
  Uri? whatsappUri(String text) =>
      whatsapp == null ? null : Uri.https('wa.me', '/${whatsapp!.replaceAll(RegExp(r'\D'), '')}', {'text': text});

  Uri? get phoneUri => phone == null ? null : Uri(scheme: 'tel', path: phone);
}

/// Null while nothing is offered (or the settings fail): the app keeps build 4's support email.
final FutureProvider<SupportContact?> supportContactProvider = FutureProvider<SupportContact?>((ref) async {
  if (ref.watch(featureMocksProvider)) return const SupportContact(whatsapp: '+966500000004', phone: '+966112345678');
  final s = (await ref.watch(clientSettingsJsonProvider.future))['support'];
  if (s is! Map) return null;
  String? number(Object? v) => v is String && v.trim().isNotEmpty ? v.trim() : null;
  final c = SupportContact(whatsapp: number(s['whatsapp']), phone: number(s['phone']));
  return c.whatsapp == null && c.phone == null ? null : c;
});
