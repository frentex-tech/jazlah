import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_riverpod/misc.dart' show FutureProviderFamily;
import 'package:jazlah/app/providers.dart';
import 'package:jazlah/core/config/env.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/features/cms/data/cms_repository.dart';
import 'package:jazlah/features/cms/domain/cms.dart';
import 'package:url_launcher/url_launcher.dart';

final cmsRepositoryProvider = Provider<CmsRepository>(
  (ref) => Env.useMocks ? MockCmsRepository() : ApiCmsRepository(ref.watch(apiProvider)),
);

/// Drops the banners and pop-ups that link to occasions while `occasions` is off (contract §2: no entry point).
List<T> withoutOffLinks<T>(List<T> items, CmsLink? Function(T) link, {required bool occasions}) => occasions
    ? items
    : [
        for (final i in items)
          if (link(i)?.kind != CmsLinkKind.occasions) i,
      ];

/// The home banners; null while `content` is off, loading or failed (the home shows the brand promos then).
final FutureProvider<List<CmsBanner>?> cmsBannersProvider = FutureProvider.autoDispose<List<CmsBanner>?>((ref) async {
  if (!ref.watch(featureOnProvider(Feature.content))) return null;
  final occasions = ref.watch(featureOnProvider(Feature.occasions));
  try {
    return withoutOffLinks(await ref.watch(cmsRepositoryProvider).banners(), (b) => b.link, occasions: occasions);
  } on Object {
    return null;
  }
}, retry: (_, _) => null);

final FutureProviderFamily<CmsPage, PageSlug> cmsPageProvider = FutureProvider.autoDispose.family<CmsPage, PageSlug>(
  (ref, slug) => ref.watch(cmsRepositoryProvider).page(slug),
  retry: (_, _) => null,
);

/// A banner's or pop-up's web page, in the in-app browser.
final webPageOpenerProvider = Provider<Future<bool> Function(Uri)>(
  (ref) =>
      (uri) => launchUrl(uri, mode: LaunchMode.inAppBrowserView),
);
