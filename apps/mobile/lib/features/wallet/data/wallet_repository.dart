import 'package:jazla_api/jazla_api.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/features/payment/data/payment_repository.dart';

/// The customer wallet routes of WAL-API-1.
abstract interface class WalletRepository {
  /// `GET /v1/customer/wallet`: the balance in halalas.
  Future<int> balance();

  /// `GET /v1/customer/wallet/transactions`, newest first.
  Future<WalletTransactionPageResponseDto> history({String? cursor});
}

class ApiWalletRepository implements WalletRepository {
  ApiWalletRepository(JazlaApi api) : _api = api.getCustomerWalletApi();

  final CustomerWalletApi _api;

  Future<T> _call<T>(Future<T> Function() f) async {
    try {
      return await f();
    } on Object catch (e) {
      throw ApiError.from(e);
    }
  }

  @override
  Future<int> balance() => _call(() async => (await _api.customerGetWallet()).data!.balanceHalalas);

  @override
  Future<WalletTransactionPageResponseDto> history({String? cursor}) =>
      _call(() async => (await _api.customerListWalletTransactions(cursor: cursor)).data!);
}

/// The mock order server's wallet (USE_MOCKS and tests), with a short history ending at its balance.
class MockWalletRepository implements WalletRepository {
  MockWalletRepository(this.wallet);

  final MockWallet wallet;

  @override
  Future<int> balance() async => wallet.balance;

  @override
  Future<WalletTransactionPageResponseDto> history({String? cursor}) async {
    final now = DateTime.now().toUtc();
    WalletTransactionResponseDto tx(
      String id,
      WalletTransactionResponseDtoKindEnum kind,
      int amount,
      int after, {
      String? orderId,
      String? note,
      int daysAgo = 0,
    }) => WalletTransactionResponseDto(
      id: id,
      kind: kind,
      amountHalalas: amount,
      balanceAfterHalalas: after,
      orderId: orderId,
      note: note,
      createdAt: now.subtract(Duration(days: daysAgo)),
    );
    final b = wallet.balance;
    return WalletTransactionPageResponseDto(
      items: [
        tx('w3', WalletTransactionResponseDtoKindEnum.adminCredit, 2000, b, note: 'تعويض عن تأخير'),
        tx('w2', WalletTransactionResponseDtoKindEnum.orderPayment, -3000, b - 2000, orderId: 'o-past-8', daysAgo: 7),
        tx('w1', WalletTransactionResponseDtoKindEnum.orderRefund, 6000, b + 1000, orderId: 'o-past-9', daysAgo: 9),
      ],
      nextCursor: null,
    );
  }
}
