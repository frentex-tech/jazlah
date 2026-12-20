import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import 'package:jazlah/app/providers.dart';
import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/config/site_links.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/catalog/presentation/catalog_widgets.dart';
import 'package:jazlah/features/cms/domain/cms.dart';
import 'package:jazlah/features/cms/presentation/cms_providers.dart';
import 'package:jazlah/features/cms/presentation/markdown_text.dart';
import 'package:jazlah/l10n/app_localizations.dart';

/// Whether `content` is on and the admin has written [slug] (loads it; false while loading or on any error).
bool cmsPageWritten(WidgetRef ref, PageSlug slug) =>
    ref.watch(featureOnProvider(Feature.content)) && ref.watch(cmsPageProvider(slug)).hasValue;

/// The pages the website also has; FAQ and about exist only as managed content.
const Set<PageSlug> _onWebsite = {PageSlug.terms, PageSlug.privacy};

/// Terms, privacy, FAQ or about: in the app while `content` is on, else on the website as before.
void openContentPage(BuildContext context, WidgetRef ref, PageSlug slug) {
  if (ref.read(featureOnProvider(Feature.content))) {
    unawaited(context.push(Routes.page(slug.name)));
  } else {
    unawaited(ref.read(urlLauncherProvider)(sitePage(slug.name, AppLocalizations.of(context).localeName)));
  }
}

/// A static page's markdown in the app's language. A page the admin has not written yet (NOT_FOUND), or `content`
/// turned off meanwhile, goes back (terms and privacy open the website page instead).
class ContentPageScreen extends ConsumerWidget {
  const ContentPageScreen({required this.slug, super.key});

  final PageSlug slug;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    ref.listen(cmsPageProvider(slug), (_, next) {
      final code = next.hasError ? ApiError.from(next.error!).code : null;
      if (code == 'NOT_FOUND' || code == 'FEATURE_DISABLED') {
        if (_onWebsite.contains(slug)) unawaited(ref.read(urlLauncherProvider)(sitePage(slug.name, l10n.localeName)));
        popOrHome(context);
      }
    });
    final page = ref.watch(cmsPageProvider(slug));
    final title = switch (slug) {
      PageSlug.terms => l10n.menuTerms,
      PageSlug.privacy => l10n.menuPrivacy,
      PageSlug.faq => l10n.cmsFaq,
      PageSlug.about => l10n.cmsAbout,
    };
    return Scaffold(
      body: SafeArea(
        bottom: false,
        child: Column(
          children: [
            JAppHeader.page(title: title, cartLabel: l10n.cart, onBack: () => popOrHome(context)),
            Expanded(
              child: switch (page) {
                AsyncData(:final value) => SingleChildScrollView(
                  padding: EdgeInsets.fromLTRB(
                    JSpace.s16,
                    JSpace.s16,
                    JSpace.s16,
                    JSpace.s16 + MediaQuery.paddingOf(context).bottom,
                  ),
                  child: MarkdownText(value.content.of(context.lang)),
                ),
                AsyncError(:final error) => Center(
                  child: CatalogErrorPanel(
                    error: error,
                    title: l10n.errorGeneric,
                    body: l10n.checkConnection,
                    onRetry: () => ref.invalidate(cmsPageProvider(slug)),
                  ),
                ),
                _ => const Center(child: CircularProgressIndicator(color: JColors.ember)),
              },
            ),
          ],
        ),
      ),
    );
  }
}
