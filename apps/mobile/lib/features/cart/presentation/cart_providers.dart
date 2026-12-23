import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:jazlah/app/providers.dart';
import 'package:jazlah/core/config/env.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/features/adha/presentation/adha_providers.dart';
import 'package:jazlah/features/auth/presentation/session_controller.dart';
import 'package:jazlah/features/cart/data/api_cart_repository.dart';
import 'package:jazlah/features/cart/data/cart_repository.dart';
import 'package:jazlah/features/cart/domain/cart.dart';
import 'package:jazlah/features/checkout/data/api_checkout_repository.dart';
import 'package:jazlah/features/checkout/domain/fulfilment.dart';
import 'package:jazlah/features/product/presentation/product_providers.dart';

/// USE_MOCKS for the cart (a seam for tests, which build without the define).
final cartMocksProvider = Provider<bool>((ref) => Env.useMocks);

/// The account cart on the server (CRT-API-1): the API's, or the in-memory one with USE_MOCKS (demos and tests).
final cartRepositoryProvider = Provider<CartRepository>((ref) {
  // A new mock account cart after sign-out: the next account on the phone does not see this one's.
  ref.watch(accountDataClearedProvider);
  return ref.watch(cartMocksProvider)
      ? MockCartRepository(adhaOpen: () => adhaOpenNow(ref))
      : ApiCartRepository(ref.watch(apiProvider));
});

/// The public client settings' minimum order and delivery fee (`GET /v1/public/settings/client`), for the cart on
/// the device; the account cart carries its own. Fails while they cannot be read (NOT_IMPLEMENTED until SCH-API-1):
/// never invented: the device cart then prices without them, hides them and does not offer checkout.
final FutureProvider<CartSettings?> clientCartSettingsProvider = FutureProvider<CartSettings?>((ref) async {
  if (ref.watch(cartMocksProvider)) return MockCartRepository.opsSettings;
  return clientCartSettings(ref.watch(apiProvider));
}, retry: (_, _) => null);

/// The settings given to the device cart up front: the mock's with USE_MOCKS; in real builds none, and the device
/// cart reads [clientCartSettingsProvider] once it has a line to price.
final cartSettingsProvider = Provider<CartSettings?>(
  (ref) => ref.watch(cartMocksProvider) ? MockCartRepository.opsSettings : null,
);

final localCartProvider = Provider<LocalCartRepository>((ref) {
  final products = ref.watch(productRepositoryProvider);
  return LocalCartRepository(
    ref.watch(prefsProvider),
    (id) async {
      try {
        return await products.product(id);
      } on ApiError catch (e) {
        if (e.code == 'NOT_FOUND') return null; // a removed product: the line shows as unavailable
        rethrow;
      }
    },
    settings: ref.watch(cartSettingsProvider),
    // Only a success is kept: a failure (or 501) prices without them now and is read again next time.
    loadSettings: () async {
      try {
        return await ref.read(clientCartSettingsProvider.future);
      } on Object {
        ref.invalidate(clientCartSettingsProvider);
        return null;
      }
    },
  );
});

/// The cart on screen: the account cart once signed in (the guest cart is merged into it first), else the
/// cart on this device. Rebuilt on sign-in (it watches the session) and after sign-out cleared the account data.
final cartProvider = AsyncNotifierProvider<CartController, Cart>(CartController.new, retry: (_, _) => null);

/// The header badge.
final cartCountProvider = Provider<int>((ref) => ref.watch(cartProvider).value?.count ?? 0);

/// What the last sign-in merge changed, shown once on the cart.
final cartMergeNoticeProvider = NotifierProvider<CartMergeNotice, CartMergeResult?>(CartMergeNotice.new);

class CartMergeNotice extends Notifier<CartMergeResult?> {
  @override
  CartMergeResult? build() {
    ref.watch(accountDataClearedProvider); // gone with the account
    return null;
  }

  // ignore: use_setters_to_change_properties, read as an action by the cart.
  void set(CartMergeResult? value) => state = value;
}

/// Why the guest merge is held after a failure, so a rebuild does not POST it again; the explicit triggers (the
/// cart screen opened, a retry, the next sign-in) reset it to [none].
enum MergeHold { none, failed, paused, notImplemented }

final cartMergeHoldProvider = NotifierProvider<CartMergeHoldNotifier, MergeHold>(CartMergeHoldNotifier.new);

class CartMergeHoldNotifier extends Notifier<MergeHold> {
  @override
  MergeHold build() {
    ref
      ..watch(accountDataClearedProvider)
      ..watch(sessionProvider); // a new sign-in merges again
    return MergeHold.none;
  }

  // ignore: use_setters_to_change_properties, read as an action by the cart.
  void set(MergeHold value) => state = value;
}

/// A coupon the server dropped by itself (it stopped applying on a repricing), shown once on the cart. Kept here,
/// not on the screen, so a re-read that lands before the cart screen opens still shows it.
final cartDroppedCouponProvider = NotifierProvider<CartDroppedCoupon, String?>(CartDroppedCoupon.new);

class CartDroppedCoupon extends Notifier<String?> {
  @override
  String? build() {
    ref.watch(accountDataClearedProvider);
    return null;
  }

  // ignore: use_setters_to_change_properties, read as an action by the cart.
  void set(String? value) => state = value;
}

class CartController extends AsyncNotifier<Cart> {
  late CartRepository _repo;

  /// [next] replaced a cart that had a coupon and has none, not by «إزالة»: the server dropped it.
  void _noteDropped(String? before, Cart next) {
    if (before != null && next.couponCode == null && next.lines.isNotEmpty) {
      ref.read(cartDroppedCouponProvider.notifier).set(before);
    }
  }

  @override
  Future<Cart> build() async {
    final before = state.value?.couponCode; // the cart shown before this re-read
    final cart = await _load();
    _noteDropped(before, cart);
    return cart;
  }

  Future<Cart> _load() async {
    ref.watch(accountDataClearedProvider); // sign-out cleared the device cart
    final local = ref.watch(localCartProvider);
    final server = ref.watch(cartRepositoryProvider);
    final hold = ref.read(cartMergeHoldProvider.notifier);
    if (ref.watch(sessionProvider) != SessionStatus.signedIn) {
      _repo = local;
      return local.get();
    }
    _repo = server;
    final guest = local.items;
    if (guest.isEmpty) return server.get();
    final notice = ref.read(cartMergeNoticeProvider.notifier);
    var error = ref.read(cartMergeNoticeProvider)?.error;
    if (hold.state == MergeHold.none) {
      try {
        final merged = await server.merge(guest, mergeId: local.mergeId);
        await local.clear(); // only after a 2xx
        notice.set(merged.replacedPreviousCart || merged.skipped > 0 ? merged : null);
        return merged.cart;
      } on Object catch (e) {
        final err = ApiError.from(e);
        hold.set(switch (err) {
          _ when err.isNotImplemented => MergeHold.notImplemented,
          _ when err.code == FulfilmentError.orderingPaused => MergeHold.paused, // retried after ordering resumes
          _ => MergeHold.failed,
        });
        error = e;
      }
    }
    // Held: the device cart stays the cart, so lines added meanwhile join the guest lines and merge with them
    // (the account cart is not shown: a later merge from another store would replace it). Before CRT-API-1 lands
    // (501) without a notice.
    _repo = local;
    final cart = await local.get();
    if (hold.state != MergeHold.notImplemented) notice.set(CartMergeResult(cart: cart, pending: true, error: error));
    return cart;
  }

  /// An explicit merge retry (the cart screen opened, «إعادة المحاولة», checkout): the same merge id is sent again.
  /// Queued behind the changes on their way, so an add's answer cannot overwrite the merged cart.
  Future<void> retryMerge() => _reload(onlyHeld: true);

  /// The error panel's «إعادة المحاولة»: reads the cart again (and tries a held merge again).
  Future<void> retry() => _reload(onlyHeld: false);

  Future<void> _reload({required bool onlyHeld}) {
    final done = _tail.then((_) async {
      if (!ref.mounted) return;
      final held = ref.read(cartMergeHoldProvider) != MergeHold.none;
      if (onlyHeld && !held) return;
      if (held) ref.read(cartMergeHoldProvider.notifier).set(MergeHold.none);
      ref.invalidateSelf();
      await future;
    });
    _tail = done.then((_) {}, onError: (_) {});
    return done;
  }

  /// The end of the queue of changes. Each repository call reads, waits and writes the whole cart, so
  /// changes run one after another: a quick double «+» or edits on two lines never overwrite each other.
  Future<void> _tail = Future.value();

  Future<void> _run(Future<Cart> Function(CartRepository repo) call, {bool removesCoupon = false}) {
    final done = _tail.then((_) async {
      await future; // the cart (and the repository it came from) is known
      final cart = await call(_repo);
      if (!ref.mounted) return;
      if (!removesCoupon) _noteDropped(state.value?.couponCode, cart);
      state = AsyncData(cart);
    });
    _tail = done.then((_) {}, onError: (_) {}); // a failure reaches the caller, not the next change
    return done;
  }

  /// Throws [CartError.vendorMismatch] (ApiError) when the cart is another store's and not [replace].
  Future<void> add(CartItemInput item, {bool replace = false}) => _run((r) => r.add(item, replace: replace));
  Future<void> setQuantity(String lineId, int quantity) => _run((r) => r.update(lineId, quantity));

  /// The stepper: [delta] applies to the quantity the line has when the change runs, not when tapped.
  Future<void> changeQuantity(String lineId, int delta) => _run((r) async {
    final line = state.value?.lines.where((l) => l.id == lineId).firstOrNull;
    if (line == null) return r.get(); // removed meanwhile
    return r.update(lineId, line.item.quantity + delta);
  });
  Future<void> remove(String lineId) => _run((r) => r.remove(lineId));
  Future<void> clear() => _run((r) => r.clear(), removesCoupon: true);
  Future<void> applyCoupon(String code) => _run((r) => r.applyCoupon(code));
  Future<void> removeCoupon() => _run((r) => r.removeCoupon(), removesCoupon: true);
}
