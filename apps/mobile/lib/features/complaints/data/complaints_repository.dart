import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/features/complaints/domain/complaint.dart';

/// CAN-API-1's customer complaints. Not in `openapi.json` yet: the mock serves `USE_MOCKS` and tests, the real
/// build answers NOT_IMPLEMENTED (its orders never say `canComplain` until the routes land).
abstract interface class ComplaintsRepository {
  /// Newest first.
  Future<List<Complaint>> list();

  Future<Complaint> get(String id);

  /// [photos]: local image files (at most [maxComplaintPhotos]), uploaded with the complaint.
  Future<Complaint> create({
    required String orderId,
    required ComplaintType type,
    required String description,
    required List<String> photos,
  });
}

/// The most photos a complaint carries (#94).
const maxComplaintPhotos = 5;

/// Until CAN-API-1's contract merges.
class PendingComplaintsRepository implements ComplaintsRepository {
  const PendingComplaintsRepository();

  static const _pending = ApiError(code: 'NOT_IMPLEMENTED');

  @override
  Future<List<Complaint>> list() => Future.error(_pending);

  @override
  Future<Complaint> get(String id) => Future.error(_pending);

  @override
  Future<Complaint> create({
    required String orderId,
    required ComplaintType type,
    required String description,
    required List<String> photos,
  }) => Future.error(_pending);
}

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
