import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart' show Bidi;
import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/auth/presentation/session_controller.dart';
import 'package:jazlah/features/catalog/presentation/catalog_widgets.dart';
import 'package:jazlah/features/chat/domain/chat.dart';
import 'package:jazlah/l10n/app_localizations.dart';

/// The chat routes behind the `chat` flag and the sign-in: off (a deep link, a stale push, the flag flipped while
/// open) shows "service unavailable", a guest sees the sign-in panel; nothing of the feature is fetched.
class ChatGate extends ConsumerWidget {
  const ChatGate({required this.location, required this.child, super.key});

  /// Where to come back to after signing in.
  final String location;
  final Widget child;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final session = ref.watch(sessionProvider);
    final Widget panel;
    if (!ref.watch(featureOnProvider(Feature.chat))) {
      panel = JEmptyState(
        kind: JEmptyStateKind.denied,
        title: l10n.featureUnavailable,
        body: l10n.featureUnavailableBody,
        actionLabel: l10n.back,
        onAction: () => popOrHome(context),
      );
    } else if (session != SessionStatus.signedIn && session != SessionStatus.unknown) {
      panel = JEmptyState(
        kind: JEmptyStateKind.chats,
        title: l10n.chatSignInTitle,
        body: l10n.chatSignInBody,
        actionLabel: l10n.signIn,
        onAction: () => context.push('${Routes.phone}?from=${Uri.encodeComponent(location)}'),
      );
    } else {
      return child;
    }
    return Scaffold(
      body: SafeArea(
        bottom: false,
        child: Column(
          children: [
            JAppHeader.page(title: l10n.chatTitle, cartLabel: l10n.cart, onBack: () => popOrHome(context)),
            Expanded(
              child: Center(child: SingleChildScrollView(child: panel)),
            ),
          ],
        ),
      ),
    );
  }
}

/// The other user's name, or «مستخدم جزلة».
String chatName(AppLocalizations l10n, Conversation c) => switch (c.counterpartName?.trim()) {
  final String name when name.isNotEmpty => name,
  _ => l10n.chatUnknownUser,
};

/// What a user wrote reads in its own language's direction, not the app's (so «…» comes at its end).
TextDirection writtenDirection(String text) =>
    Bidi.detectRtlDirectionality(text) ? TextDirection.rtl : TextDirection.ltr;

/// The card's title: the listing's own, «مطلوب 5 أطنان برسيم» for a buy request, or that it was removed.
String chatContextTitle(AppLocalizations l10n, ChatContext c) {
  if (c.title case final title? when title.trim().isNotEmpty) return title;
  final type = c.typeName?[l10n.localeName] ?? c.typeName?['ar'];
  final quantity = c.quantity;
  if (type != null && quantity != null) {
    final amount = switch (c.unit) {
      'bale' => l10n.chatQuantityBale(quantity),
      'bag' => l10n.chatQuantityBag(quantity),
      'ton' => l10n.chatQuantityTon(quantity),
      'kg' => l10n.chatQuantityKg(quantity),
      _ => '$quantity',
    };
    return l10n.chatWanted(amount, l10n.localeName == 'en' ? type.toLowerCase() : type);
  }
  return c.type == ChatContextType.listing ? l10n.chatListingRemoved : l10n.chatRequestRemoved;
}

/// «38.00 ر.س / بالة 20 كجم»; null without a price.
String? chatContextPrice(AppLocalizations l10n, ChatContext c) {
  final price = c.priceHalalas;
  if (price == null) return null;
  final amount = l10n.productPrice(formatHalalas(price));
  final unit = switch (c.unit) {
    'bale' => l10n.chatUnitBale,
    'bag' => l10n.chatUnitBag,
    'ton' => l10n.chatUnitTon,
    'kg' => l10n.chatUnitKg,
    _ => null,
  };
  if (unit == null) return amount;
  final weight = c.unitWeightKg;
  return l10n.chatPricePerUnit(amount, weight == null ? unit : l10n.chatUnitWeight(unit, weight));
}

/// The listing's photo, rounded by `radius/sm`; without one (every buy request) the context's icon on sand.
class ChatThumb extends StatelessWidget {
  const ChatThumb(this.chatContext, {required this.size, super.key});

  final ChatContext chatContext;
  final double size;

  @override
  Widget build(BuildContext context) => ClipRRect(
    borderRadius: BorderRadius.circular(JRadius.sm),
    child: SizedBox.square(
      dimension: size,
      child: chatContext.imageUrl?.isNotEmpty ?? false
          ? CatalogImage(chatContext.imageUrl)
          : ColoredBox(
              color: JColors.sand,
              child: Icon(
                chatContext.type == ChatContextType.buyRequest ? JIcons.shoppingCartSimple : JIcons.grains,
                size: 24,
                color: JColors.ink2,
              ),
            ),
    ),
  );
}
