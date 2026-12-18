import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_riverpod/misc.dart' show FutureProviderFamily;
import 'package:jazlah/app/providers.dart';
import 'package:jazlah/features/checkout/data/order_repository.dart';
import 'package:jazlah/features/checkout/presentation/checkout_providers.dart';
import 'package:jazlah/features/complaints/data/complaints_repository.dart';
import 'package:jazlah/features/complaints/data/photo_picker.dart';
import 'package:jazlah/features/complaints/domain/complaint.dart';

/// The mock complaints next to the mock order server; pending on the API until CAN-API-1's contract.
final complaintsRepositoryProvider = Provider<ComplaintsRepository>((ref) {
  ref.watch(accountDataClearedProvider);
  final orders = ref.watch(orderRepositoryProvider);
  if (orders is! MockOrderRepository) return const PendingComplaintsRepository();
  return MockComplaintsRepository(
    orderNumber: (id) => orders.orders.where((o) => o.id == id).firstOrNull?.number ?? id,
  );
});

/// The device's camera and gallery; a seam for tests.
final photoPickerProvider = Provider<PickPhotos>((ref) => pickPhotos);

final FutureProvider<List<Complaint>> complaintsProvider = FutureProvider.autoDispose<List<Complaint>>(
  (ref) => ref.watch(complaintsRepositoryProvider).list(),
  retry: (_, _) => null,
);

final FutureProviderFamily<Complaint, String> complaintProvider = FutureProvider.autoDispose.family<Complaint, String>(
  (ref, id) => ref.watch(complaintsRepositoryProvider).get(id),
  retry: (_, _) => null,
);
