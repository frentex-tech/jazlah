import 'package:dio/dio.dart';
import 'package:jazla_api/jazla_api.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/features/checkout/data/order_repository.dart' show newIdempotencyKey;
import 'package:jazlah/features/complaints/domain/complaint.dart';

/// CAN-API-1's customer complaints (#516): the API's in real builds, in memory with `USE_MOCKS` and in tests.
/// Orders say `canComplain` once the routes are built.
abstract interface class ComplaintsRepository {
  /// Newest first.
  Future<List<Complaint>> list();

  Future<Complaint> get(String id);

  /// [photos]: local image files (at most [maxComplaintPhotos]), uploaded with the complaint. Retrying with the
  /// same [idempotencyKey] files it once.
  Future<Complaint> create({
    required String orderId,
    required ComplaintType type,
    required String description,
    required List<String> photos,
    String? idempotencyKey,
  });
}

/// The most photos a complaint carries (#94).
const maxComplaintPhotos = 5;

/// The customer complaints routes of CAN-API-1 (#516).
class ApiComplaintsRepository implements ComplaintsRepository {
  ApiComplaintsRepository(JazlaApi api)
    : _api = api.getCustomerComplaintsApi(),
      _media = api.getCustomerMediaApi(),
      // The storage gets the file with its signed fields only: no API token goes there.
      _storage = Dio()..httpClientAdapter = api.dio.httpClientAdapter;

  final CustomerComplaintsApi _api;
  final CustomerMediaApi _media;
  final Dio _storage;

  /// Local file → confirmed media id, so a retry with the same key sends the same photos without uploading twice.
  final Map<String, String> _uploaded = {};

  /// `complaint.photo`: request a ticket, POST the file to the storage, confirm it.
  Future<String> _upload(String path) async {
    if (_uploaded[path] case final id?) return id;
    final name = path.split('/').last;
    final type = photoContentType(name);
    final ticket = (await _media.customerRequestMediaUpload(
      requestCustomerUploadDto: RequestCustomerUploadDto(
        contentType: type,
        fileName: name,
        purpose: RequestCustomerUploadDtoPurposeEnum.complaintPeriodPhoto,
      ),
    )).data!;
    await _storage.post<void>(
      ticket.url,
      data: FormData.fromMap({
        ...ticket.fields,
        // S3 reads every field before the file, so the file goes last.
        'file': await MultipartFile.fromFile(path, filename: name, contentType: DioMediaType.parse(type)),
      }),
    );
    await _media.customerConfirmMediaUpload(id: ticket.mediaId);
    return _uploaded[path] = ticket.mediaId;
  }

  Future<T> _call<T>(Future<T> Function() f) async {
    try {
      return await f();
    } on Object catch (e) {
      throw ApiError.from(e);
    }
  }

  @override
  Future<List<Complaint>> list() => _call(() async {
    // shortcut: every page is read up front (a customer has few complaints); page on scroll if lists grow long.
    final items = <Complaint>[];
    String? cursor;
    // A repeated cursor or more than 10 pages stops the loop, so a bad server answer can't page forever.
    for (var page = 0; page < 10; page++) {
      final res = (await _api.customerListComplaints(cursor: cursor)).data!;
      items.addAll(res.items.map(complaintFrom));
      if (res.nextCursor == null || res.nextCursor == cursor) break;
      cursor = res.nextCursor;
    }
    return items;
  });

  @override
  Future<Complaint> get(String id) => _call(() async => complaintFrom((await _api.customerGetComplaint(id: id)).data!));

  @override
  Future<Complaint> create({
    required String orderId,
    required ComplaintType type,
    required String description,
    required List<String> photos,
    String? idempotencyKey,
  }) => _call(() async {
    final mediaIds = [for (final p in photos.take(maxComplaintPhotos)) await _upload(p)];
    final res = await _api.customerCreateComplaint(
      id: orderId,
      idempotencyKey: idempotencyKey ?? newIdempotencyKey(),
      createComplaintDto: CreateComplaintDto(
        type: CreateComplaintDtoTypeEnum.values.firstWhere(
          (t) => t.value == type.code,
          orElse: () => CreateComplaintDtoTypeEnum.other,
        ),
        description: description.trim(),
        mediaIds: mediaIds,
      ),
    );
    return complaintFrom(res.data!);
  });
}

/// The type `complaint.photo` takes for a picked file; the picker's re-encoded output is JPEG unless it kept the
/// original's PNG, WebP or HEIC.
String photoContentType(String name) => switch (name.split('.').last.toLowerCase()) {
  'png' => 'image/png',
  'webp' => 'image/webp',
  'heic' || 'heif' => 'image/heic',
  _ => 'image/jpeg',
};

Complaint complaintFrom(ComplaintResponseDto c) => Complaint(
  id: c.id,
  number: c.number,
  orderId: c.orderId,
  orderNumber: c.orderNumber,
  type: ComplaintType.values.firstWhere((t) => t.code == c.type.value, orElse: () => ComplaintType.other),
  status: ComplaintStatus.values.firstWhere((s) => s.code == c.status.value, orElse: () => ComplaintStatus.inReview),
  description: c.description,
  photos: c.photoUrls,
  createdAt: c.createdAt.toUtc(),
  resolution: c.adminReply,
  refundHalalas: c.refundHalalas > 0 ? c.refundHalalas : null,
);

/// Complaints in memory (USE_MOCKS and tests): one resolved complaint seeded, new ones start in review.
class MockComplaintsRepository implements ComplaintsRepository {
  MockComplaintsRepository({this.orderNumber, DateTime Function()? now, this.delay = const Duration(milliseconds: 400)})
    : now = now ?? DateTime.now {
    _items.add(
      Complaint(
        id: 'c-1987',
        number: 'C-1987',
        orderId: 'o-1',
        orderNumber: '10390',
        type: ComplaintType.missing,
        status: ComplaintStatus.resolved,
        description: 'نقص صنف من الطلب',
        photos: const [],
        createdAt: this.now().toUtc().subtract(const Duration(days: 50)),
        resolution: 'أعدنا قيمة الصنف إلى محفظتك.',
        refundHalalas: 4500,
      ),
    );
  }

  /// The order number of an order id (the mock order server's), for new complaints.
  final String Function(String orderId)? orderNumber;
  final DateTime Function() now;
  final Duration delay;
  final _items = <Complaint>[];
  var _next = 2031;

  Future<void> _wait() => delay > Duration.zero ? Future<void>.delayed(delay) : Future.value();

  @override
  Future<List<Complaint>> list() async {
    await _wait();
    return [..._items]..sort((a, b) => b.createdAt.compareTo(a.createdAt));
  }

  @override
  Future<Complaint> get(String id) async {
    await _wait();
    return _items.firstWhere((c) => c.id == id, orElse: () => throw const ApiError(code: 'NOT_FOUND'));
  }

  @override
  Future<Complaint> create({
    required String orderId,
    required ComplaintType type,
    required String description,
    required List<String> photos,
    String? idempotencyKey,
  }) async {
    await _wait();
    if (description.trim().isEmpty || photos.length > maxComplaintPhotos) {
      throw const ApiError(code: 'VALIDATION_FAILED');
    }
    final n = _next++;
    final c = Complaint(
      id: 'c-$n',
      number: 'C-$n',
      orderId: orderId,
      orderNumber: orderNumber?.call(orderId) ?? orderId,
      type: type,
      status: ComplaintStatus.inReview,
      description: description.trim(),
      photos: List.unmodifiable(photos),
      createdAt: now().toUtc(),
    );
    _items.add(c);
    return c;
  }
}
