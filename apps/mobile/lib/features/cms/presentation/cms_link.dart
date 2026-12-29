import 'dart:async';

import 'package:flutter/widgets.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/features/cms/domain/cms.dart';
import 'package:jazlah/features/cms/presentation/cms_providers.dart';

/// Opens what a banner or pop-up button points at. A removed product, category or store shows its usual
/// not-found screen; a web page opens only over https.
void openCmsLink(BuildContext context, WidgetRef ref, CmsLink link) {
  switch (link.kind) {
    case CmsLinkKind.product when link.id != null:
      unawaited(context.push(Routes.product(link.id!)));
    case CmsLinkKind.category when link.id != null:
      unawaited(context.push(Routes.category(link.id!)));
    case CmsLinkKind.store when link.id != null:
      unawaited(context.push(Routes.store(link.id!)));
    case CmsLinkKind.url:
      final uri = Uri.tryParse(link.url ?? '');
      if (uri != null && uri.scheme == 'https') unawaited(ref.read(webPageOpenerProvider)(uri));
    // The occasions link is inert while `occasions` is off (contract §2: no entry point).
    case CmsLinkKind.occasions when ref.read(featureOnProvider(Feature.occasions)):
      unawaited(context.push(Routes.occasionNew));
    // The visits link opens the farms (visits.md §1); inert while `visits` is off.
    case CmsLinkKind.visits when ref.read(featureOnProvider(Feature.visits)):
      unawaited(context.push(Routes.visits));
    // shortcut: the feed has no CMS link target yet (FED-MOB-1); the tap does nothing.
    case _:
  }
}
