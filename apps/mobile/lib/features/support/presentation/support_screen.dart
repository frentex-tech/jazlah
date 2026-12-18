import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:jazlah/app/providers.dart';
import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/config/site_links.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/cart/presentation/cart_screen.dart';
import 'package:jazlah/features/support/presentation/support.dart';
import 'package:jazlah/l10n/app_localizations.dart';

/// Opens support: the «الدعم والمساعدة» screen when the admin set a WhatsApp or phone number, else build 4's
/// email. [orderNumber] (from an order) is prefilled in the WhatsApp message and the email subject.
Future<void> openSupport(BuildContext context, WidgetRef ref, {String? orderNumber}) async {
  final contact = await ref.read(supportContactProvider.future);
  if (!context.mounted) return;
  if (contact == null) {
    final l10n = AppLocalizations.of(context);
    await ref.read(urlLauncherProvider)(
      orderNumber == null
          ? supportEmail
          : supportEmail.replace(queryParameters: {'subject': l10n.ordersNumber(orderNumber)}),
    );
    return;
  }
  await context.push(Routes.support, extra: orderNumber);
}

/// «الدعم والمساعدة» (NOT-MOB-1 #105, Figma 135-66390): WhatsApp, phone and email, then the order help links.
class SupportScreen extends ConsumerWidget {
  const SupportScreen({super.key, this.orderNumber});

  final String? orderNumber;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final contact = ref.watch(supportContactProvider).value;
    final open = ref.read(urlLauncherProvider);
    final message = orderNumber == null ? l10n.supportMessage : l10n.supportMessageOrder(orderNumber!);
    final email = orderNumber == null
        ? supportEmail
        : supportEmail.replace(queryParameters: {'subject': l10n.ordersNumber(orderNumber!)});
    final cancel = ref.watch(featureOnProvider(Feature.cancellation));
    final complaints = ref.watch(featureOnProvider(Feature.complaints));

    Widget channel(String title, String body, Uri uri, {TextDirection? direction}) => Semantics(
      button: true,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: () async {
          if (!await open(uri) && context.mounted) {
            showJToast(context, message: l10n.supportOpenFailed, kind: JToastKind.error);
          }
        },
        // 48 is the smallest tap target on Android.
        child: ConstrainedBox(
          constraints: const BoxConstraints(minHeight: 48, minWidth: double.infinity),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(title, style: JText.labelM),
              const SizedBox(height: JSpace.s4),
              Text(
                body,
                style: JText.bodyM.copyWith(color: JColors.ink2),
                textDirection: direction,
              ),
            ],
          ),
        ),
      ),
    );

    Widget link(IconData icon, String label, VoidCallback onTap) => Semantics(
      button: true,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: onTap,
        child: SizedBox(
          height: 48,
          child: Row(
            children: [
              Icon(icon, size: 20, color: JColors.ink),
              const SizedBox(width: JSpace.s12),
              Expanded(child: Text(label, style: JText.bodyM)),
              Icon(
                Directionality.of(context) == TextDirection.rtl ? JIcons.caretLeft : JIcons.caretRight,
                size: 16,
                color: JColors.muted,
              ),
            ],
          ),
        ),
      ),
    );

    return Scaffold(
      body: SafeArea(
        child: Column(
          children: [
            JAppHeader.page(title: l10n.supportTitle, cartLabel: l10n.cart, onBack: () => popOrHome(context)),
            Expanded(
              child: ListView(
                padding: const EdgeInsets.all(JSpace.s16),
                children: [
                  Text(l10n.supportHeading, style: JText.h2),
                  const SizedBox(height: JSpace.s16),
                  CartCard(
                    gap: JSpace.s20,
                    padding: JSpace.s16,
                    children: [
                      if (contact?.whatsappUri(message) case final wa?)
                        channel(l10n.supportWhatsapp, l10n.supportWhatsappBody, wa),
                      if (contact?.phoneUri case final tel?)
                        channel(l10n.supportPhone, contact!.phone!, tel, direction: TextDirection.ltr),
                      channel(l10n.supportEmail, email.path, email, direction: TextDirection.ltr),
                    ],
                  ),
                  if (cancel || complaints) ...[
                    const SizedBox(height: JSpace.s12),
                    CartCard(
                      gap: 0,
                      padding: JSpace.s16,
                      children: [
                        if (cancel) link(JIcons.xCircle, l10n.supportCancelHelp, () => context.go(Routes.orders)),
                        if (complaints)
                          link(JIcons.chatCircleText, l10n.supportComplaintHelp, () => context.go(Routes.orders)),
                      ],
                    ),
                  ],
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
