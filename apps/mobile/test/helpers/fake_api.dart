import 'dart:convert';

import 'package:dio/dio.dart';
import 'package:flutter_riverpod/misc.dart' show Override;
import 'package:jazla_api/jazla_api.dart';
import 'package:jazlah/app/providers.dart';

/// An answer with another status than 200 (an error body, a 201…).
class HttpAnswer {
  const HttpAnswer(this.status, this.body);

  final int status;
  final Object body;
}

/// The error body of the API (`ErrorResponseDto`).
/// [withMessage] false: no translated `message`, so the app's own text shows.
HttpAnswer apiError(int status, String code, {Object? details, bool withMessage = true}) => HttpAnswer(status, {
  'code': code,
  if (withMessage) 'message': code,
  'details': ?details,
  'requestId': 'r',
});

/// NOT_IMPLEMENTED (501): a Sprint 3 route before its task lands.
HttpAnswer notImplemented(String task) => apiError(501, 'NOT_IMPLEMENTED', details: {'task': task});

/// The HTTP layer under the real Api* repositories: each request is answered by [handler] with an
/// openapi-shaped body, an [HttpAnswer], or null (404 NOT_FOUND). The app's own repository providers stay as they are (no
/// USE_MOCKS in tests), so the screens run on the real API wiring; only the network is fake.
class FakeHttp implements HttpClientAdapter {
  FakeHttp(this.handler);

  final Object? Function(RequestOptions request) handler;
  final List<RequestOptions> requests = [];

  @override
  Future<ResponseBody> fetch(RequestOptions o, Stream<List<int>>? body, Future<void>? cancel) async {
    requests.add(o);
    final answer = handler(o);
    final (status, json) = switch (answer) {
      null => (404, {'code': 'NOT_FOUND', 'message': 'not found', 'requestId': 'r'}),
      HttpAnswer(:final status, :final body) => (status, body),
      _ => (200, answer),
    };
    return ResponseBody.fromString(
      jsonEncode(json),
      status,
      headers: {
        Headers.contentTypeHeader: [Headers.jsonContentType],
      },
    );
  }

  /// The requests sent to [path].
  List<RequestOptions> to(String path) => [
    for (final r in requests)
      if (r.path == path) r,
  ];

  @override
  void close({bool force = false}) {}
}

/// The JSON body of a request (Dio has already encoded it when the adapter sees it).
Map<String, dynamic> jsonBody(RequestOptions r) =>
    (r.data is String ? jsonDecode(r.data as String) : r.data) as Map<String, dynamic>;

/// The generated client on [http], for a repository tested on its own.
JazlaApi apiFor(FakeHttp http) => JazlaApi(dio: Dio(BaseOptions(baseUrl: 'http://api.test'))..httpClientAdapter = http);

/// Overrides the generated client with one on [http].
Override apiOn(FakeHttp http) => apiProvider.overrideWithValue(apiFor(http));

Map<String, Object?> ar(String ar, [String? en]) => {'ar': ar, 'en': en ?? ar};

/// openapi: ReferenceItemResponseDto (a category).
Map<String, Object?> categoryJson(String id, String name) => {
  'id': id,
  'name': ar(name),
  'isActive': true,
  'sortOrder': 0,
  'imageUrl': null,
  'createdAt': '2026-11-01T06:00:00.000Z',
};

/// openapi: PublicVendorResponseDto.
Map<String, Object?> vendorJson(String id, String name) => {
  'id': id,
  'name': ar(name),
  'description': {'ar': null, 'en': null},
  'logoUrl': null,
  'coverUrl': null,
  'city': 'الرياض',
};

/// openapi: ProductDishResponseDto (`dish` on a cooked product, `cook` on a line: the same `{id, name}`).
Map<String, Object?> dishJson(String id, String name) => {'id': id, 'name': ar(name)};

/// The KIT (#126 §5.4–§5.5) fields of a card or detail: a ready-meat product unless [dish] is set (a cooked one).
Map<String, Object?> _kitchenFields(Map<String, Object?>? dish, int? servesPeople, int? readyInMinutes) => {
  'orderType': dish == null ? 'ready_meat' : 'cooked',
  'dishId': dish?['id'],
  'dish': dish,
  'servesPeople': servesPeople,
  'cookReadyDate': readyInMinutes == null ? null : '2026-12-24',
  'readyInMinutes': readyInMinutes,
};

/// openapi: ProductCardResponseDto.
Map<String, Object?> cardJson(
  String id,
  String name, {
  String vendorId = 'v1',
  String vendor = 'ملحمة النخبة',
  Map<String, Object?>? dish,
  int? servesPeople,
  int? readyInMinutes,
}) => {
  'id': id,
  'vendor': {'id': vendorId, 'name': ar(vendor)},
  'name': ar(name),
  'categoryId': 'c1',
  'meatTypeId': null,
  'status': 'published',
  'isAvailable': true,
  'minPriceHalalas': 6500,
  'coverUrl': null,
  'createdAt': '2026-11-01T06:00:00.000Z',
  ..._kitchenFields(dish, servesPeople, readyInMinutes),
};

/// openapi: PublicProductResponseDto.
Map<String, Object?> productJson(
  String id, {
  List<Map<String, Object?>> cuttings = const [],
  List<Map<String, Object?>> packagings = const [],
  List<Map<String, Object?>> incompatiblePairs = const [],
  bool isAvailable = true,
  String vendorId = 'v1',
  List<Map<String, Object?>> cookOptions = const [],
  Map<String, Object?>? cookAvailability,
  Map<String, Object?>? dish,
  int? servesPeople,
  int? readyInMinutes,
}) => {
  'id': id,
  'vendor': {'id': vendorId, 'name': ar(vendorId == 'v1' ? 'ملحمة النخبة' : 'ملحمة الفلاح')},
  'name': ar('ذبيحة نعيمي', 'Naimi lamb'),
  'description': {'ar': null, 'en': null},
  'category': {'id': 'c1', 'name': ar('ذبائح كاملة')},
  'meatType': null,
  'fulfilment': 'both',
  'isAvailable': isAvailable,
  'images': <Object>[],
  'sizes': [
    {'id': 'sz-1', 'approxWeightGrams': 9000, 'priceHalalas': 145000, 'tag': null, 'isAvailable': true},
  ],
  'defaultSizeId': 'sz-1',
  'cuttings': cuttings,
  'packagings': packagings,
  'exclusions': <Object>[],
  'incompatiblePairs': incompatiblePairs,
  'minPriceHalalas': 145000,
  ..._kitchenFields(dish, servesPeople, readyInMinutes),
  'cookOptions': cookOptions,
  'cookAvailability': cookAvailability,
};

// ---- Sprint 3 contract bodies (openapi: CartResponseDto, OrderResponseDto, …) ----

/// openapi: CartLineResponseDto.
Map<String, Object?> cartLineJson(
  String id, {
  String productId = 'p1',
  String name = 'ريب آي',
  int quantity = 1,
  int unitPrice = 8900,
  bool isAvailable = true,
  Map<String, Object?>? cook,
}) => {
  'id': id,
  'productId': productId,
  'name': ar(name),
  'imageUrl': null,
  'size': {'id': 'sz-1kg', 'approxWeightGrams': 1000, 'tag': null},
  'cutting': {'id': 'cut-slices', 'name': ar('شرائح')},
  'packaging': 'trays',
  'exclusions': <Object>[],
  'notes': null,
  'quantity': quantity,
  'unitPriceHalalas': unitPrice,
  'totalHalalas': unitPrice * quantity,
  'isAvailable': isAvailable,
  'cook': cook,
  'orderType': cook == null ? 'ready_meat' : 'cooked',
};

/// openapi: CartResponseDto. The totals are the server's, given as is.
Map<String, Object?> cartJson({
  List<Map<String, Object?>> lines = const [],
  int minOrder = 10000,
  int? minOrderRemaining,
  bool? canCheckout,
  Map<String, Object?>? fulfilment,
  int deliveryFee = 0,
  String? coupon,
  int discount = 0,
}) {
  final subtotal = lines.fold<int>(0, (s, l) => s + (l['totalHalalas']! as int));
  final remaining = minOrderRemaining ?? (minOrder - subtotal).clamp(0, minOrder);
  final total = subtotal - discount + deliveryFee;
  return {
    'orderType': lines.isEmpty ? null : lines.first['orderType'],
    'vendor': lines.isEmpty ? null : {'id': 'v1', 'name': ar('ملحمة النخبة')},
    'lines': lines,
    'coupon': coupon == null ? null : {'code': coupon, 'discountHalalas': discount},
    'fulfilment': fulfilment,
    'subtotalHalalas': subtotal,
    'discountHalalas': discount,
    'deliveryFeeHalalas': deliveryFee,
    'totalHalalas': total,
    'vatHalalas': (total * 15 + 57) ~/ 115,
    'minOrderHalalas': minOrder,
    'minOrderRemainingHalalas': remaining,
    'issues': <Object>[],
    'canCheckout': canCheckout ?? (lines.isNotEmpty && remaining == 0),
  };
}

/// openapi: CustomerAddressResponseDto.
Map<String, Object?> addressJson(String id, {String label = 'المنزل', bool covered = true, bool isDefault = true}) => {
  'id': id,
  'label': label,
  'location': {'latitude': 24.8, 'longitude': 46.6},
  'city': 'الرياض',
  'district': 'حي الملقا',
  'street': null,
  'building': null,
  'shortNationalAddress': null,
  'driverInstructions': null,
  'isDefault': isDefault,
  'isCovered': covered,
  'isLocked': false,
  'createdAt': '2026-11-01T06:00:00.000Z',
  'updatedAt': '2026-11-01T06:00:00.000Z',
};

/// openapi: CheckoutDayResponseDto.
Map<String, Object?> dayJson(String date, {String? reason}) => {
  'date': date,
  'isAvailable': reason == null,
  'reason': reason,
  'window': {'start': '16:00', 'end': '22:00'},
  'label': null,
  'hijriDay': null,
  'slots': null,
};

/// openapi: ClientSettingsResponseDto.
Map<String, Object?> clientSettingsJson({bool paused = false}) => {
  'deliveryWindow': {'start': '16:00', 'end': '22:00'},
  'bookingHorizonDays': 14,
  'minOrderHalalas': 10000,
  'deliveryFeeHalalas': 1500,
  'codEnabled': true,
  'codMaxOrderHalalas': null,
  'paused': {'isPaused': paused, 'messageAr': null, 'messageEn': null},
  'features': {
    'wallet': false,
    'complaints': false,
    'charity': false,
    'loyalty': false,
    'campaigns': false,
    'staffRoles': false,
    'vendorStories': false,
    'cancellation': false,
    'ratings': false,
    'finance': false,
    'content': false,
    'occasions': false,
    'kitchens': false,
    'adha': false,
    'feed': false,
    'chat': false,
    'visits': false,
  },
  'support': {'whatsapp': null, 'phone': null},
};

/// openapi: PaymentMethodListResponseDto.
Map<String, Object?> paymentMethodsJson({int walletBalance = 0, int total = 12300}) => {
  'items': [
    {'method': 'mada', 'isAvailable': true, 'reason': null},
    {'method': 'applepay', 'isAvailable': true, 'reason': null},
    {
      'method': 'wallet',
      'isAvailable': walletBalance >= total,
      'reason': walletBalance >= total ? null : 'INSUFFICIENT_BALANCE',
    },
    {'method': 'cod', 'isAvailable': true, 'reason': null},
  ],
  'walletBalanceHalalas': walletBalance,
  'totalHalalas': total,
};

/// openapi: OrderResponseDto (a delivery order of one line).
Map<String, Object?> orderJson(
  String id, {
  String status = 'pending_payment',
  String paymentMethod = 'mada',
  String? paymentStatus,
  String? paymentId,
  int walletRestored = 0,
  List<Map<String, Object?>> history = const [],
  Map<String, Object?>? cook,
}) => {
  'id': id,
  'number': 'JZ-261110-0007',
  'status': status,
  'orderType': 'ready_meat',
  'fulfilment': 'delivery',
  'fulfilmentDate': '2026-11-11',
  'vendor': {
    'id': 'v1',
    'name': ar('ملحمة النخبة'),
    'phone': '+966500000001',
    'location': {'latitude': 24.7, 'longitude': 46.7},
    'city': 'الرياض',
  },
  'customer': {'id': 'u1', 'name': 'سارة', 'phone': '+966500000002'},
  'paymentMethod': paymentMethod,
  'totalHalalas': 12300,
  'createdAt': '2026-11-10T10:00:00.000Z',
  'items': [
    {
      'id': 'i1',
      'productId': 'p1',
      'name': ar('كباب لحم غنم'),
      'imageUrl': null,
      'size': {'id': 'sz-500g', 'approxWeightGrams': 500, 'tag': null},
      'cutting': null,
      'packaging': 'trays',
      'exclusions': <Object>[],
      'cook': cook,
      'notes': null,
      'quantity': 3,
      'unitPriceHalalas': 3600,
      'totalHalalas': 10800,
    },
  ],
  'address': {
    'label': 'المنزل',
    'location': {'latitude': 24.8, 'longitude': 46.6},
    'city': 'الرياض',
    'district': 'حي الملقا',
    'street': null,
    'building': null,
    'shortNationalAddress': null,
    'driverInstructions': null,
  },
  'pickupPoint': null,
  'window': {'start': '16:00', 'end': '22:00'},
  'subtotalHalalas': 10800,
  'discountHalalas': 0,
  'pointsDiscountHalalas': 0,
  'deliveryFeeHalalas': 1500,
  'vatHalalas': 1604,
  'couponCode': null,
  'notes': null,
  'cancelReason': null,
  'expiresAt': status == 'pending_payment' ? '2026-11-10T10:15:00.000Z' : null,
  'payment': {
    'method': paymentMethod,
    'status': paymentStatus,
    'paymentId': paymentId,
    'walletHalalas': 0,
    'walletRestoredHalalas': walletRestored,
    'walletPaidHalalas': 0,
    'cardOrCashPaidHalalas': 0,
    'walletGivenBackHalalas': 0,
    'cardLast4': null,
  },
  'refunds': <Object>[],
  'history': history,
  'allowedTransitions': <Object>[],
  'canCancel': false,
  'canComplain': false,
  'courier': null,
  'refundableHalalas': 0,
  'refundableCardHalalas': 0,
  'internalNote': null,
  'timeline': <Object>[],
  'adha': null,
  'occasionRequestId': null,
  'serviceFeeHalalas': 0,
  'paidHalalas': 0,
  'cashToCollectHalalas': 0,
};

/// openapi: PaymentResponseDto with a redirect next action.
Map<String, Object?> paymentJson(String id, {String method = 'mada', int amount = 12300}) => {
  'id': id,
  'method': method,
  'status': 'initiated',
  'amountHalalas': amount,
  'nextAction': {
    'type': 'redirect',
    'redirectUrl': 'https://pay.fake.test/hosted/$id',
    'returnUrl': 'jazlah://checkout/pay/return',
  },
  'createdAt': '2026-11-10T10:00:00.000Z',
};

/// openapi: ConversationResponseDto.
Map<String, Object?> conversationJson(
  String id, {
  Map<String, Object?>? context,
  Map<String, Object?>? lastMessage,
  int unread = 0,
  String? name = 'مؤسسة وادي الخير للأعلاف',
  String? readUpTo,
  String? readOnlyReason,
}) => {
  'id': id,
  'context':
      context ??
      {
        'type': 'feed_listing',
        'id': 'l1',
        'title': 'برسيم حجازي درجة أولى',
        'typeName': ar('برسيم', 'Alfalfa'),
        'quantity': 120,
        'imageUrl': null,
        'status': 'active',
        'available': true,
        'priceHalalasPerUnit': 3800,
        'unit': 'bale',
        'unitWeightKg': 20,
      },
  'myRole': 'buyer',
  'counterpart': {'userId': 'u2', 'name': name},
  'lastMessage': lastMessage,
  'unreadCount': unread,
  'counterpartReadUpToMessageId': readUpTo,
  'blockedByMe': readOnlyReason == 'blocked_by_me',
  'blockedMe': readOnlyReason == 'blocked_me',
  'canSend': readOnlyReason == null,
  'readOnlyReason': readOnlyReason,
  'lastMessageAt': '2026-12-27T07:42:00.000Z',
  'createdAt': '2026-12-27T07:30:00.000Z',
};

/// openapi: ChatMessageResponseDto, also the `chat.message` push's `message`.
Map<String, Object?> chatMessageJson(
  String id, {
  String conversationId = 'c1',
  String? clientMessageId,
  bool mine = false,
  String? body = 'هل التوصيل متاح؟',
  String? imageUrl,
  String? readAt,
  String createdAt = '2026-12-27T07:42:00.000Z',
}) => {
  'id': id,
  'conversationId': conversationId,
  'clientMessageId': clientMessageId ?? 'client-$id',
  'senderId': mine ? 'u1' : 'u2',
  'sentByMe': mine,
  'type': imageUrl == null ? 'text' : 'image',
  'body': body,
  'image': imageUrl == null
      ? null
      : {'url': imageUrl, 'expiresAt': '2026-12-27T07:47:00.000Z', 'contentType': 'image/jpeg'},
  'readAt': readAt,
  'createdAt': createdAt,
};
