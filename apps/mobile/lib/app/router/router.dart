import 'package:flutter/widgets.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:jazlah/app/providers.dart';
import 'package:jazlah/app/shell/main_shell.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/core/geo/geo_point.dart';
import 'package:jazlah/core/widgets/gallery/gallery_screen.dart';
import 'package:jazlah/features/addresses/domain/address.dart';
import 'package:jazlah/features/addresses/presentation/address_form_screen.dart';
import 'package:jazlah/features/addresses/presentation/addresses_screen.dart';
import 'package:jazlah/features/adha/presentation/adha_day_screen.dart';
import 'package:jazlah/features/adha/presentation/adha_gate.dart';
import 'package:jazlah/features/adha/presentation/adha_landing_screen.dart';
import 'package:jazlah/features/animals/presentation/animal_detail_screen.dart';
import 'package:jazlah/features/animals/presentation/animal_schedule_screen.dart';
import 'package:jazlah/features/animals/presentation/animals_gate.dart';
import 'package:jazlah/features/animals/presentation/animals_list_screen.dart';
import 'package:jazlah/features/auth/domain/otp_challenge.dart';
import 'package:jazlah/features/auth/presentation/complete_profile_screen.dart';
import 'package:jazlah/features/auth/presentation/onboarding_controller.dart';
import 'package:jazlah/features/auth/presentation/onboarding_screen.dart';
import 'package:jazlah/features/auth/presentation/otp_screen.dart';
import 'package:jazlah/features/auth/presentation/phone_screen.dart';
import 'package:jazlah/features/auth/presentation/session_controller.dart';
import 'package:jazlah/features/cart/presentation/cart_screen.dart';
import 'package:jazlah/features/charity/domain/charity.dart';
import 'package:jazlah/features/charity/presentation/charity_screens.dart';
import 'package:jazlah/features/chat/presentation/chat_screen.dart';
import 'package:jazlah/features/chat/presentation/chat_widgets.dart';
import 'package:jazlah/features/chat/presentation/chats_screen.dart';
import 'package:jazlah/features/checkout/domain/order.dart';
import 'package:jazlah/features/checkout/presentation/checkout_screen.dart';
import 'package:jazlah/features/checkout/presentation/order_placed_screen.dart';
import 'package:jazlah/features/checkout/presentation/review_screen.dart';
import 'package:jazlah/features/cms/domain/cms.dart';
import 'package:jazlah/features/cms/presentation/content_page_screen.dart';
import 'package:jazlah/features/complaints/presentation/complaints_screen.dart';
import 'package:jazlah/features/complaints/presentation/new_complaint_screen.dart';
import 'package:jazlah/features/cooking/presentation/cooked_dishes_screen.dart';
import 'package:jazlah/features/feed/presentation/browse/feed_home_screen.dart';
import 'package:jazlah/features/feed/presentation/feed_gate.dart';
import 'package:jazlah/features/feed/presentation/listing/listing_detail_screen.dart';
import 'package:jazlah/features/feed/presentation/requests/buy_request_form_screen.dart';
import 'package:jazlah/features/feed/presentation/requests/buy_requests_screen.dart';
import 'package:jazlah/features/feed/presentation/requests/my_buy_requests_screen.dart';
import 'package:jazlah/features/feed/presentation/seller/my_listings_screen.dart';
import 'package:jazlah/features/feed/presentation/seller/post_listing_screen.dart';
import 'package:jazlah/features/feed/presentation/seller/seller_apply_screen.dart';
import 'package:jazlah/features/home/presentation/categories_screen.dart';
import 'package:jazlah/features/home/presentation/home_screen.dart';
import 'package:jazlah/features/home/presentation/stores_screen.dart';
import 'package:jazlah/features/location/presentation/map_picker_screen.dart';
import 'package:jazlah/features/location/presentation/out_of_coverage_screen.dart';
import 'package:jazlah/features/loyalty/presentation/points_screens.dart';
import 'package:jazlah/features/notifications/presentation/notifications_screen.dart';
import 'package:jazlah/features/occasions/presentation/occasion_detail_screen.dart';
import 'package:jazlah/features/occasions/presentation/occasion_wizard_screen.dart';
import 'package:jazlah/features/occasions/presentation/occasions_gate.dart';
import 'package:jazlah/features/occasions/presentation/occasions_list_screen.dart';
import 'package:jazlah/features/orders/presentation/cancel_order_screen.dart';
import 'package:jazlah/features/orders/presentation/order_detail_screen.dart';
import 'package:jazlah/features/orders/presentation/orders_screen.dart';
import 'package:jazlah/features/payment/presentation/payment_screen.dart';
import 'package:jazlah/features/product/presentation/product_screen.dart';
import 'package:jazlah/features/profile/presentation/account_screen.dart';
import 'package:jazlah/features/profile/presentation/settings_screen.dart';
import 'package:jazlah/features/search/presentation/search_screen.dart';
import 'package:jazlah/features/store/presentation/category_screen.dart';
import 'package:jazlah/features/store/presentation/store_screen.dart';
import 'package:jazlah/features/stories/presentation/stories_screen.dart';
import 'package:jazlah/features/stories/presentation/story_post_screens.dart';
import 'package:jazlah/features/stories/presentation/story_viewer_screen.dart';
import 'package:jazlah/features/support/presentation/support_screen.dart';
import 'package:jazlah/features/visits/presentation/my_visits_screen.dart';
import 'package:jazlah/features/visits/presentation/visit_booking_screen.dart';
import 'package:jazlah/features/visits/presentation/visit_detail_screen.dart';
import 'package:jazlah/features/visits/presentation/visit_vendors_screen.dart';
import 'package:jazlah/features/visits/presentation/visits_gate.dart';
import 'package:jazlah/features/wallet/presentation/wallet_screen.dart';

abstract final class Routes {
  static const splash = '/splash';
  static const onboarding = '/onboarding';
  static const phone = '/login';
  static const otp = '/login/otp';
  static const completeProfile = '/login/profile';
  static const home = '/home';
  static const categories = '/home/categories';
  static const stores = '/home/stores';
  static String category(String id) => '/home/category/$id';
  static String store(String id) => '/home/store/$id';
  static const stories = '/stories';
  static String storyViewer(int index) => '/stories/view/$index';
  static String postStory(String orderId) => '/orders/$orderId/story';
  static const storyPosted = '/stories/posted';
  static String product(String id) => '/product/$id';
  static const search = '/search';
  static const notifications = '/notifications';
  static const support = '/support';
  static const cart = '/cart';
  static const checkout = '/checkout';
  static const checkoutReview = '/checkout/review';
  static const orderPlaced = '/checkout/placed';
  static String payment(String orderId) => '/checkout/pay/$orderId';
  static String order(String id) => '/orders/$id';
  static String cancelOrder(String id) => '/orders/$id/cancel';
  static String newComplaint(String orderId) => '/orders/$orderId/complaint';
  static const complaints = '/account/complaints';
  static String complaint(String id) => '/account/complaints/$id';
  static const orders = '/orders';
  static const services = '/services';
  static const cookedDishes = '/services/cooked-dishes';

  /// Occasions (OCC-MOB-1 #124): the wizard, «مناسباتي» and one request.
  static const occasionNew = '/services/occasions/new';
  static const occasions = '/occasions';
  static String occasion(String id) => '/occasions/$id';

  /// The chat (CHT-MOB-1 #156): the list, under the Services tab, and one conversation, full screen.
  static const chats = '/services/chats';
  static String chat(String id) => '$chats/$id';
  static String requestChats(String requestId) => Uri(path: chats, queryParameters: {'request': requestId}).toString();
  static const adha = '/services/adha';
  // Farm visits (the `visits` flag, visits.md): the farms, a farm's booking, a booking, «زياراتي».
  static const visits = '/services/visits';
  static String visitBook(String vendorId) => '/services/visits/$vendorId';
  static String visit(String id) => '/visits/$id';
  static const myVisits = '/account/visits';
  static const adhaDays = '/services/adha/days';

  /// The day picker of [vendorId]'s Adha offers, of [productId] when known, for [quantity] carcasses.
  static String adhaDaysOf(String vendorId, {String? productId, int? quantity}) => Uri(
    path: adhaDays,
    queryParameters: {'vendorId': vendorId, 'productId': ?productId, 'quantity': ?quantity?.toString()},
  ).toString();

  /// The feed marketplace (FED-MOB-1 #152): browse, the board and a listing in the shell; posting full screen.
  static const feed = '/services/feed';
  static const feedRequests = '/services/feed/requests';
  static String feedListing(String id) => '/services/feed/listings/$id';
  static const myFeedListings = '/account/feed-listings';

  /// «إعلاناتي» for one listing (a notice about it).
  static String myFeedListingOf(String id) => Uri(path: myFeedListings, queryParameters: {'listing': id}).toString();
  static const myFeedRequests = '/account/feed-requests';
  static const feedPost = '/feed/post';
  static String feedEdit(String id) => '/feed/listings/$id/edit';
  static const feedRequestNew = '/feed/requests/new';
  static const feedSellerApply = '/feed/seller-apply';

  /// «مواشيّ» and one reserved animal (the `visits` flag).
  static const animals = '/account/animals';
  static String animal(String id) => '$animals/$id';
  static String animalSchedule(String id, {String? date}) =>
      Uri(path: '$animals/$id/schedule', queryParameters: date == null ? null : {'date': date}).toString();
  static const charity = '/charity';
  static const charityChoose = '/charity/choose';
  static const charityIntention = '/charity/intention';
  static const charityDone = '/charity/done';
  static const myCharity = '/account/charity';
  static String myCharitySacrifice(String sacrificeId) =>
      '$myCharity?sacrifice=${Uri.encodeQueryComponent(sacrificeId)}';
  static const account = '/account';
  static const editProfile = '/account/edit';
  static const settings = '/account/settings';
  static const reauth = '/account/settings/verify';
  static const addresses = '/account/addresses';
  static const wallet = '/account/wallet';
  static const points = '/account/points';
  static const pointsHistory = '/account/points/history';
  static const addressNew = '/account/addresses/new';
  static const addressEdit = '/account/addresses/edit';
  static const addAddressMap = '/account/addresses/map';
  static const pickLocation = '/location';
  static const outOfCoverage = '/location/outside';
  static const gallery = '/gallery';

  /// A static page (`terms`, `privacy`, `faq`, `about`), behind `content`.
  static String page(String slug) => '/pages/$slug';
}

/// Routes. Deep links `jazlah://<path>` open the same paths (Info.plist URL type, Android intent filter).
/// Universal links: placeholder host in the Android manifest; iOS needs the Associated Domains
/// entitlement once the domain and the signing team exist.
final routerProvider = Provider<GoRouter>((ref) {
  final env = ref.watch(envProvider);
  final refresh = ValueNotifier(0);
  ref
    ..listen(sessionProvider, (_, _) => refresh.value++)
    ..listen(onboardingSeenProvider, (_, _) => refresh.value++)
    ..onDispose(refresh.dispose);

  return GoRouter(
    initialLocation: env.initialRoute == '/' ? Routes.home : env.initialRoute,
    refreshListenable: refresh,
    redirect: (context, state) => authRedirect(
      uri: state.uri,
      session: ref.read(sessionProvider),
      onboardingSeen: ref.read(onboardingSeenProvider),
      pendingPayment: ref.read(prefsProvider).pendingPayment,
    ),
    routes: [
      GoRoute(path: '/', redirect: (_, _) => Routes.home),
      GoRoute(path: Routes.splash, builder: (_, _) => const OnboardingScreen(loading: true)),
      GoRoute(path: Routes.onboarding, builder: (_, _) => const OnboardingScreen()),
      GoRoute(path: Routes.phone, builder: (_, _) => const PhoneScreen()),
      GoRoute(
        path: Routes.otp,
        redirect: (_, state) => state.extra is OtpChallenge ? null : Routes.phone,
        builder: (_, state) =>
            OtpScreen(challenge: state.extra! as OtpChallenge, next: safeNext(state.uri.queryParameters['from'])),
      ),
      GoRoute(path: Routes.completeProfile, builder: (_, _) => const CompleteProfileScreen()),
      GoRoute(path: Routes.editProfile, builder: (_, _) => const CompleteProfileScreen(editing: true)),
      GoRoute(
        path: Routes.reauth,
        redirect: (_, state) => state.extra is OtpChallenge ? null : Routes.settings,
        builder: (_, state) => OtpScreen(challenge: state.extra! as OtpChallenge, reauth: true),
      ),
      GoRoute(path: Routes.pickLocation, builder: (_, _) => const MapPickerScreen()),
      // Saving an address accepts a point outside coverage; it is flagged, not refused.
      GoRoute(
        path: Routes.addAddressMap,
        builder: (_, state) => MapPickerScreen(initial: state.extra as GeoPoint?, allowOutOfCoverage: true),
      ),
      GoRoute(
        path: Routes.addressNew,
        redirect: (_, state) => state.extra is PickedPlace ? null : Routes.addresses,
        builder: (_, state) => AddressFormScreen.add(place: state.extra! as PickedPlace),
      ),
      GoRoute(
        path: Routes.addressEdit,
        redirect: (_, state) => state.extra is Address ? null : Routes.addresses,
        builder: (_, state) => AddressFormScreen.edit(address: state.extra! as Address),
      ),
      GoRoute(
        path: Routes.outOfCoverage,
        redirect: (_, state) => state.extra is GeoPoint ? null : Routes.pickLocation,
        builder: (_, state) => OutOfCoverageScreen(point: state.extra! as GeoPoint),
      ),
      // Full screen like Figma (no tab bar). The name, when the caller knows it, titles the loading state.
      GoRoute(
        path: '/home/store/:id',
        builder: (_, state) => StoreScreen(id: state.pathParameters['id']!, name: state.extra as String?),
      ),
      // Only when the admin set a support number (`support` in the client settings); the order number comes as extra.
      GoRoute(
        path: Routes.support,
        builder: (_, state) => SupportScreen(orderNumber: state.extra as String?),
      ),
      GoRoute(
        path: Routes.notifications,
        builder: (context, _) => const NotificationsScreen(),
      ),
      GoRoute(path: Routes.cart, builder: (_, _) => const CartScreen()),
      GoRoute(path: Routes.checkout, builder: (_, _) => const CheckoutScreen()),
      GoRoute(path: Routes.checkoutReview, builder: (_, _) => const ReviewScreen()),
      GoRoute(
        path: Routes.orderPlaced,
        redirect: (_, state) => state.extra is OrderPlacedArgs ? null : Routes.home,
        builder: (_, state) => OrderPlacedScreen(args: state.extra! as OrderPlacedArgs),
      ),
      // The placement's answer comes as extra; opened again (no extra), the screen reads the order's status.
      GoRoute(
        path: '/checkout/pay/:orderId',
        builder: (_, state) =>
            PaymentScreen(orderId: state.pathParameters['orderId']!, placed: state.extra as PlacedOrder?),
      ),
      // Full screen like Figma (no tab bar).
      // Full screen (no tab bar); behind the `wallet` flag, reached only from the account menu.
      GoRoute(path: Routes.wallet, builder: (_, _) => const WalletScreen()),
      // Behind the `loyalty` flag, reached only from the account menu.
      GoRoute(path: Routes.points, builder: (_, _) => const PointsScreen()),
      GoRoute(path: Routes.pointsHistory, builder: (_, _) => const PointsHistoryScreen()),
      // «الأطباق الجاهزة» (the `kitchens` flag): from the Services tab. Full screen.
      GoRoute(path: Routes.cookedDishes, builder: (_, _) => const CookedDishesScreen()),
      // Occasions (the `occasions` flag): from the Services tab, home, the account menu, CMS links and pushes.
      // Full screen; a link while the flag is off shows "service unavailable".
      GoRoute(
        path: Routes.occasionNew,
        builder: (_, _) => const OccasionsGate(child: OccasionWizardScreen()),
      ),
      GoRoute(
        path: Routes.occasions,
        builder: (_, _) => const OccasionsGate(child: OccasionsListScreen()),
      ),
      GoRoute(
        path: '/occasions/:id',
        builder: (_, state) => OccasionsGate(child: OccasionDetailScreen(id: state.pathParameters['id']!)),
      ),
      // A reserved animal (the `visits` flag), full screen; its list is in the tab shell. A guest is sent to the account
      // tab, like every /account/ page.
      GoRoute(
        path: '/account/animals/:id',
        builder: (_, state) => AnimalsGate(child: AnimalDetailScreen(id: state.pathParameters['id']!)),
      ),
      GoRoute(
        path: '/account/animals/:id/schedule',
        builder: (_, state) => AnimalsGate(
          child: AnimalScheduleScreen(
            id: state.pathParameters['id']!,
            date: state.uri.queryParameters['date'],
          ),
        ),
      ),
      // The Adha season (the `adha` flag, ADH #133): from the Services tab and the home banner. Full screen.
      GoRoute(
        path: Routes.adha,
        builder: (_, _) => const AdhaGate(child: AdhaLandingScreen()),
      ),
      GoRoute(
        path: Routes.adhaDays,
        redirect: (_, state) => state.uri.queryParameters['vendorId'] == null ? Routes.adha : null,
        builder: (_, state) => AdhaGate(
          child: AdhaDayScreen(
            vendorId: state.uri.queryParameters['vendorId']!,
            productId: state.uri.queryParameters['productId'],
            quantity: int.tryParse(state.uri.queryParameters['quantity'] ?? '') ?? 1,
          ),
        ),
      ),
      // A farm's booking and a booking (the `visits` flag): full screen, signed in only; flag off: home first.
      GoRoute(
        path: '/services/visits/:vendorId',
        redirect: (_, state) => visitsSignedInOnly(ref, state),
        builder: (_, state) => VisitsGate(child: VisitBookingScreen(vendorId: state.pathParameters['vendorId']!)),
      ),
      GoRoute(
        path: '/visits/:id',
        redirect: (_, state) => visitsSignedInOnly(ref, state),
        builder: (_, state) => VisitsGate(child: VisitDetailScreen(id: state.pathParameters['id']!)),
      ),
      // The feed's forms (the `feed` flag): full screen, signed in only (a guest goes to sign-in and comes back);
      // with the flag off, home first.
      GoRoute(
        path: Routes.feedPost,
        redirect: (_, state) => feedSignedInOnly(ref, state),
        builder: (_, _) => const FeedGate(child: PostListingScreen()),
      ),
      GoRoute(
        path: '/feed/listings/:id/edit',
        redirect: (_, state) => feedSignedInOnly(ref, state),
        builder: (_, state) => FeedGate(child: PostListingScreen(editId: state.pathParameters['id'])),
      ),
      GoRoute(
        path: Routes.feedRequestNew,
        redirect: (_, state) => feedSignedInOnly(ref, state),
        builder: (_, _) => const FeedGate(child: BuyRequestFormScreen()),
      ),
      GoRoute(
        path: Routes.feedSellerApply,
        redirect: (_, state) => feedSignedInOnly(ref, state),
        builder: (_, state) => FeedGate(child: SellerApplyScreen(edit: state.uri.queryParameters['edit'] == '1')),
      ),
      // Sahm Al-Khair (the `charity` flag): from the Services tab and the account menu. Full screen.
      GoRoute(path: Routes.charity, builder: (_, _) => const CharityScreen()),
      GoRoute(path: Routes.charityChoose, builder: (_, _) => const CharityChooseScreen()),
      GoRoute(
        path: Routes.charityIntention,
        redirect: (_, state) => state.extra is CharityChoice ? null : Routes.charity,
        builder: (_, state) => CharityIntentionScreen(choice: state.extra! as CharityChoice),
      ),
      GoRoute(
        path: Routes.charityDone,
        redirect: (_, state) => state.extra is Contribution ? null : Routes.myCharity,
        builder: (_, state) => CharityDoneScreen(contribution: state.extra! as Contribution),
      ),
      GoRoute(
        path: Routes.myCharity,
        builder: (_, state) => MyCharityScreen(sacrificeId: state.uri.queryParameters['sacrifice']),
      ),
      GoRoute(
        path: '/orders/:id',
        builder: (_, state) => OrderDetailScreen(id: state.pathParameters['id']!),
      ),
      // Reached only from the order's «إلغاء الطلب» (the `cancellation` flag and `canCancel`).
      GoRoute(
        path: '/orders/:id/cancel',
        builder: (_, state) => CancelOrderScreen(id: state.pathParameters['id']!),
      ),
      // Complaints (the `complaints` flag): from a received order's «الإبلاغ عن مشكلة» and the account menu.
      GoRoute(
        path: '/orders/:id/complaint',
        builder: (_, state) => NewComplaintScreen(orderId: state.pathParameters['id']!),
      ),
      GoRoute(path: Routes.complaints, builder: (_, _) => const ComplaintsScreen()),
      // Posting a story (the `vendorStories` flag): from a received order's «شارك قصتك».
      GoRoute(
        path: '/orders/:id/story',
        builder: (_, state) => StoryCaptureScreen(orderId: state.pathParameters['id']!),
      ),
      GoRoute(
        path: Routes.storyPosted,
        builder: (_, state) => StoryPostedScreen(posted: state.extra! as StoryPosted),
      ),
      GoRoute(
        path: '/account/complaints/:id',
        builder: (_, state) => ComplaintScreen(id: state.pathParameters['id']!),
      ),
      GoRoute(
        path: '/product/:id',
        builder: (_, state) => productPage(state.pathParameters['id']!),
      ),
      // Stories and their viewer: full screen (Figma 352-32934, 352-33025).
      GoRoute(path: Routes.stories, builder: (_, _) => const StoriesScreen()),
      GoRoute(
        path: '/stories/view/:index',
        pageBuilder: (_, state) => CustomTransitionPage(
          key: state.pageKey,
          opaque: false,
          child: StoryViewerScreen(initial: int.tryParse(state.pathParameters['index']!) ?? 0),
          transitionsBuilder: (_, animation, _, child) => FadeTransition(opacity: animation, child: child),
        ),
      ),
      GoRoute(
        path: '/pages/:slug',
        redirect: (_, state) =>
            PageSlug.values.asNameMap().containsKey(state.pathParameters['slug']) ? null : Routes.home,
        builder: (_, state) => ContentPageScreen(slug: PageSlug.values.byName(state.pathParameters['slug']!)),
      ),
      // Full screen like Figma (no tab bar).
      GoRoute(path: Routes.search, builder: (_, _) => const SearchScreen()),
      GoRoute(
        path: '${Routes.chats}/:id',
        builder: (_, state) => ChatGate(
          location: state.uri.toString(),
          child: ChatScreen(
            key: ValueKey(state.pathParameters['id']),
            id: state.pathParameters['id']!,
            name: state.extra as String?,
          ),
        ),
      ),
      ShellRoute(
        builder: (_, state, child) => MainShell(location: state.matchedLocation, child: child),
        routes: [
          GoRoute(path: Routes.home, builder: (_, _) => const HomeScreen()),
          GoRoute(path: Routes.categories, builder: (_, _) => const CategoriesScreen()),
          GoRoute(path: Routes.stores, builder: (_, _) => const StoresScreen()),
          GoRoute(
            path: '/home/category/:id',
            builder: (_, state) => CategoryScreen(id: state.pathParameters['id']!, name: state.extra as String?),
          ),
          GoRoute(
            path: Routes.services,
            builder: (_, _) => const ServicesTab(),
          ),
          // The feed (the `feed` flag): with the tab bar, Services active. Guests browse.
          GoRoute(
            path: Routes.feed,
            builder: (_, _) => const FeedGate(child: FeedHomeScreen()),
          ),
          GoRoute(
            path: Routes.feedRequests,
            builder: (_, _) => const FeedGate(child: BuyRequestsScreen()),
          ),
          GoRoute(
            path: '/services/feed/listings/:id',
            builder: (_, state) => FeedGate(child: ListingDetailScreen(id: state.pathParameters['id']!)),
          ),
          // A guest is sent to the account tab, like every /account/ page.
          GoRoute(
            path: Routes.myFeedListings,
            builder: (_, state) =>
                FeedGate(child: MyListingsScreen(focusListingId: state.uri.queryParameters['listing'])),
          ),
          GoRoute(
            path: Routes.myFeedRequests,
            builder: (_, _) => const FeedGate(child: MyBuyRequestsScreen()),
          ),
          // The farms offering visits (the `visits` flag): with the tab bar, Services active. Guests browse.
          GoRoute(
            path: Routes.visits,
            builder: (_, _) => const VisitsGate(child: VisitVendorsScreen()),
          ),
          GoRoute(
            path: Routes.myVisits,
            builder: (_, _) => const VisitsGate(child: MyVisitsScreen()),
          ),
          GoRoute(
            path: Routes.chats,
            builder: (_, state) => ChatGate(
              location: state.uri.toString(),
              child: ChatsScreen(requestId: state.uri.queryParameters['request']),
            ),
          ),
          GoRoute(
            path: Routes.animals,
            builder: (_, _) => const AnimalsGate(child: AnimalsListScreen()),
          ),
          GoRoute(path: Routes.orders, builder: (_, _) => const OrdersScreen()),
          GoRoute(path: Routes.account, builder: (_, _) => const AccountScreen()),
          GoRoute(path: Routes.settings, builder: (_, _) => const SettingsScreen()),
          GoRoute(path: Routes.addresses, builder: (_, _) => const AddressesScreen()),
        ],
      ),
      if (env.showGallery) GoRoute(path: Routes.gallery, builder: (_, _) => const GalleryScreen()),
    ],
  );
});

/// A product page keyed by its id: another product in the same place opens fresh (gallery page 1, at the top, its
/// own default size) instead of keeping the previous one's state.
Widget productPage(String id) => ProductScreen(key: ValueKey(id), id: id);

/// The header cart button (its badge is `cartCountProvider`).
void openCart(BuildContext context) => context.push(Routes.cart);

/// Back to the previous page, or home when the page was opened by a link.
void popOrHome(BuildContext context) => context.canPop() ? context.pop() : context.go(Routes.home);

/// Back to the previous page (the cart, below checkout), or the cart when the page was opened by a link.
void popOrCart(BuildContext context) => context.canPop() ? context.pop() : context.go(Routes.cart);

/// A route only a signed-in customer opens: anyone else goes to sign-in and comes back to it.
String? signedInOnly(Ref ref, GoRouterState state) => ref.read(sessionProvider) == SessionStatus.signedIn
    ? null
    : '${Routes.phone}?from=${Uri.encodeComponent(state.uri.toString())}';

/// [signedInOnly] for the feed's forms: with `feed` known off, home first (no sign-in for a hidden feature). While
/// the flags load, the sign-in rule alone; FeedGate then waits for them.
String? feedSignedInOnly(Ref ref, GoRouterState state) =>
    ref.read(featureFlagsProvider).value?.contains(Feature.feed) == false ? Routes.home : signedInOnly(ref, state);

/// [signedInOnly], with home first while `visits` is known off.
String? visitsSignedInOnly(Ref ref, GoRouterState state) =>
    ref.read(featureFlagsProvider).value?.contains(Feature.visits) == false ? Routes.home : signedInOnly(ref, state);

/// Only in-app paths may be a redirect target (no `//host` or scheme).
String? safeNext(String? from) => from != null && from.startsWith('/') && !from.startsWith('//') ? from : null;

/// Where a location goes for a session state; null keeps it. A deep link opened while the session is
/// loading or signed out travels in `?from=` and is opened once the user may see it.
@visibleForTesting
String? authRedirect({
  required Uri uri,
  required SessionStatus session,
  required bool onboardingSeen,
  String? pendingPayment,
}) {
  final location = uri.path;
  if (location == Routes.gallery) return null;
  final from = safeNext(uri.queryParameters['from']);
  final gate = location == Routes.splash || location == Routes.onboarding;
  // Only a link opened at start-up travels: the splash records it, the gates pass it on.
  // (After signing out or deleting the account, the page the user was on is not carried.)
  final target = gate ? from : (session == SessionStatus.unknown && location != Routes.home ? uri.toString() : null);
  String withFrom(String path) => target == null ? path : '$path?from=${Uri.encodeComponent(target)}';

  if (session == SessionStatus.unknown) return location == Routes.splash ? null : withFrom(Routes.splash);
  final inLogin = location == Routes.phone || location == Routes.otp;
  if (!onboardingSeen && session != SessionStatus.signedIn) {
    return location == Routes.onboarding ? null : withFrom(Routes.onboarding);
  }
  return switch (session) {
    SessionStatus.signedOut => inLogin ? null : withFrom(Routes.phone),
    SessionStatus.guest =>
      gate
          ? (from ?? Routes.home)
          : location.startsWith('${Routes.account}/')
          ? Routes.account
          : null,
    // A payment left mid-way (the app was killed during 3DS) reopens at start: its screen reads the outcome.
    SessionStatus.signedIn =>
      gate && from == null && pendingPayment != null
          ? Routes.payment(pendingPayment)
          : inLogin || gate
          ? (from ?? Routes.home)
          : null,
    SessionStatus.unknown => null,
  };
}
