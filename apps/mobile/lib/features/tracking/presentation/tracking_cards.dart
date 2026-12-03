import 'dart:async';
import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:jazlah/app/providers.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/cart/domain/cart.dart';
import 'package:jazlah/features/cart/presentation/cart_screen.dart';
import 'package:jazlah/features/checkout/domain/fulfilment.dart';
import 'package:jazlah/features/checkout/domain/order.dart';
import 'package:jazlah/features/orders/presentation/order_widgets.dart';
import 'package:jazlah/features/tracking/domain/order_tracking.dart';
import 'package:jazlah/l10n/app_localizations.dart';
import 'package:url_launcher/url_launcher.dart';
import 'package:webview_flutter/webview_flutter.dart';
import 'package:webview_flutter_wkwebview/webview_flutter_wkwebview.dart';

final trackingLinkProvider = Provider<Future<bool> Function(Uri)>(
  (ref) =>
      (uri) => launchUrl(uri, mode: LaunchMode.inAppBrowserView),
);
final inlineFreshnessVideoProvider = Provider<Widget Function(Uri)>(
  (ref) =>
      (uri) => InlineFreshnessVideo(uri: uri),
);

class TrackingCard extends ConsumerWidget {
  const TrackingCard({required this.detail, super.key});
  final OrderDetail detail;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final data = detail.tracking;
    const shipped = {
      OrderStatus.pickedUp,
      OrderStatus.outForDelivery,
      OrderStatus.delivered,
      OrderStatus.deliveryFailed,
      OrderStatus.returned,
    };
    final visible = shipped.contains(detail.order.status) || detail.history.any((h) => shipped.contains(h.to));
    if (data == null || detail.order.fulfilment != Fulfilment.delivery || !visible) return const SizedBox.shrink();
    final l10n = AppLocalizations.of(context);
    final phone = data.courierPhone?.replaceAll(RegExp('[ ()-]'), '');
    final uri = data.trackingUrl;
    final hasPhone = phone != null && RegExp(r'^\+?[0-9]{8,15}$').hasMatch(phone);
    final hasLink = uri != null && safeTrackingUrl(uri);
    if ((data.courierName?.isEmpty ?? true) && !hasPhone && !hasLink) return const SizedBox.shrink();
    Future<void> open(Future<bool> Function() action) async {
      try {
        if (await action()) return;
      } on Object {
        /* A missing platform handler uses the same feedback. */
      }
      if (context.mounted) showJToast(context, message: l10n.trackingOpenFailed, kind: JToastKind.error);
    }

    return CartCard(
      padding: JSpace.s16,
      gap: JSpace.s12,
      children: [
        Text(l10n.orderTrackingTitle, style: JText.h3),
        if (data.courierName case final name? when name.isNotEmpty) Text(name, style: JText.bodyM),
        if (hasPhone)
          JButton(
            label: l10n.trackingCallCourier,
            variant: JButtonVariant.secondary,
            onPressed: () => open(() => ref.read(urlLauncherProvider)(Uri(scheme: 'tel', path: phone))),
          ),
        if (hasLink)
          JButton(label: l10n.trackingOpen, onPressed: () => open(() => ref.read(trackingLinkProvider)(uri))),
      ],
    );
  }
}

class FreshnessCard extends ConsumerWidget {
  const FreshnessCard({required this.record, super.key});
  final FreshnessRecord? record;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final data = record;
    if (data == null) return const SizedBox.shrink();
    final l10n = AppLocalizations.of(context);
    Widget image(Uri uri) =>
        Image.network(uri.toString(), fit: BoxFit.contain, errorBuilder: (_, _, _) => Text(l10n.freshnessMediaError));
    Widget photo(Uri uri) => InkWell(
      onTap: () => showDialog<void>(
        context: context,
        builder: (context) => Dialog(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Flexible(child: InteractiveViewer(child: image(uri))),
              TextButton(onPressed: () => Navigator.of(context).pop(), child: Text(l10n.storiesClose)),
            ],
          ),
        ),
      ),
      child: Semantics(
        button: true,
        label: l10n.freshnessViewPhoto,
        child: SizedBox(height: 180, child: image(uri)),
      ),
    );
    return CartCard(
      padding: JSpace.s16,
      gap: JSpace.s12,
      children: [
        Text(l10n.orderFreshnessTitle, style: JText.h3),
        Text(l10n.freshnessSlaughteredAt(orderTimestamp(l10n, data.slaughteredAt)), style: JText.bodyM),
        if (data.vetName case final name? when name.isNotEmpty) Text(l10n.freshnessVet(name), style: JText.bodyM),
        for (final id in data.mediaIds)
          if (data.assets[id] case final asset? when safeTrackingUrl(asset.url))
            if (asset.isVideo) ref.watch(inlineFreshnessVideoProvider)(asset.url) else photo(asset.url),
        if (data.assets[data.vetStampMediaId] case final stamp? when !stamp.isVideo && safeTrackingUrl(stamp.url))
          photo(stamp.url),
      ],
    );
  }
}

/// Native WebView with HTML5 video controls; playback stays inside the card.
/// Only the supplied HTTPS media is loaded, and navigation away is refused.
class InlineFreshnessVideo extends StatefulWidget {
  const InlineFreshnessVideo({required this.uri, super.key});
  final Uri uri;
  @override
  State<InlineFreshnessVideo> createState() => _InlineFreshnessVideoState();
}

class _InlineFreshnessVideoState extends State<InlineFreshnessVideo> {
  WebViewController? _controller;
  bool _failed = false;
  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void didUpdateWidget(InlineFreshnessVideo oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.uri != widget.uri) _load();
  }

  void _load() {
    _failed = false;
    _controller = null;
    if (!safeTrackingUrl(widget.uri)) {
      _failed = true;
      return;
    }
    final source = const HtmlEscape().convert(widget.uri.toString());
    try {
      final params = WebViewPlatform.instance is WebKitWebViewPlatform
          ? WebKitWebViewControllerCreationParams(allowsInlineMediaPlayback: true)
          : const PlatformWebViewControllerCreationParams();
      final controller = WebViewController.fromPlatformCreationParams(params);
      _controller = controller;
      unawaited(_initialize(controller, source));
    } on Object {
      _failed = true;
    }
  }

  Future<void> _initialize(WebViewController controller, String source) async {
    try {
      await controller.setJavaScriptMode(JavaScriptMode.disabled);
      await controller.setNavigationDelegate(
        NavigationDelegate(
          onNavigationRequest: (request) =>
              request.url == 'about:blank' ? NavigationDecision.navigate : NavigationDecision.prevent,
          onWebResourceError: (_) {
            if (mounted && identical(_controller, controller)) setState(() => _failed = true);
          },
        ),
      );
      await controller.loadHtmlString(
        '<html><meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0;background:#000"><video controls playsinline preload="metadata" style="width:100%;height:100%" src="$source"></video></body></html>',
      );
    } on Object {
      if (mounted && identical(_controller, controller)) setState(() => _failed = true);
    }
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    if (_failed) {
      return Column(
        children: [
          Text(l10n.freshnessMediaError),
          TextButton(onPressed: () => setState(_load), child: Text(l10n.retry)),
        ],
      );
    }
    return Semantics(
      label: l10n.freshnessVideo,
      child: SizedBox(height: 220, child: WebViewWidget(controller: _controller!)),
    );
  }
}
