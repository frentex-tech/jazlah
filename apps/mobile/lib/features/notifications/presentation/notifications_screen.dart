import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/auth/presentation/session_controller.dart';
import 'package:jazlah/features/notifications/domain/app_notification.dart';
import 'package:jazlah/features/notifications/presentation/notifications_providers.dart';
import 'package:jazlah/features/notifications/presentation/push_routing.dart';
import 'package:jazlah/l10n/app_localizations.dart';

class NotificationsScreen extends ConsumerStatefulWidget {
  const NotificationsScreen({super.key});
  @override
  ConsumerState<NotificationsScreen> createState() => _NotificationsScreenState();
}

class _NotificationsScreenState extends ConsumerState<NotificationsScreen> {
  final List<String?> _cursors = [null];
  bool _busy = false;

  /// Items this screen marked read: they show read at once, whatever the re-read answers or how long it takes
  /// (client, #959: «تحديد الكل كمقروء» left the «غير مقروء» marker).
  final Set<String> _readIds = {};

  bool _unread(AppNotification item) => item.readAt == null && !_readIds.contains(item.id);
  late final AppLifecycleListener _life;

  @override
  void initState() {
    super.initState();
    _life = AppLifecycleListener(onResume: _refresh);
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) ref.invalidate(unreadNotificationsProvider);
    });
  }

  @override
  void dispose() {
    _life.dispose();
    super.dispose();
  }

  void _refresh() {
    for (final cursor in _cursors) {
      ref.invalidate(notificationPageProvider(cursor));
    }
    ref.invalidate(unreadNotificationsProvider);
    setState(() => _cursors.removeRange(1, _cursors.length));
  }

  Future<void> _read({AppNotification? item}) async {
    if (_busy) return;
    setState(() => _busy = true);
    try {
      final repository = ref.read(notificationsRepositoryProvider);
      if (item == null) {
        await repository.readAll();
        if (mounted) {
          setState(
            () => _readIds.addAll([
              for (final cursor in _cursors)
                ...?ref.read(notificationPageProvider(cursor)).value?.items.map((i) => i.id),
            ]),
          );
        }
      } else if (item.readAt == null) {
        await repository.read(item.id);
        if (mounted) setState(() => _readIds.add(item.id));
      }
      if (!mounted || ref.read(sessionProvider) != SessionStatus.signedIn) return;
      for (final cursor in _cursors) {
        ref.invalidate(notificationPageProvider(cursor));
      }
      ref.invalidate(unreadNotificationsProvider);
      if (item != null) {
        final location = notificationLocation(item.route, item.targetId, conversationId: item.conversationId);
        if (location != null) unawaited(context.push(location));
      }
    } on Object {
      if (mounted) {
        showJToast(context, message: AppLocalizations.of(context).errorGeneric, kind: JToastKind.error);
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final session = ref.watch(sessionProvider);
    final signedIn = session == SessionStatus.signedIn;
    final pages = [for (final cursor in _cursors) ref.watch(notificationPageProvider(cursor))];
    final ar = Localizations.localeOf(context).languageCode == 'ar';
    final unread = ref.watch(unreadNotificationsProvider).value;
    final hasUnread = (unread ?? 0) > 0 || pages.any((page) => page.value?.items.any(_unread) ?? false);
    return Scaffold(
      body: SafeArea(
        child: Column(
          children: [
            JAppHeader.page(title: l10n.menuNotifications, cartLabel: l10n.cart, onBack: () => popOrHome(context)),
            if (signedIn)
              Align(
                alignment: AlignmentDirectional.centerEnd,
                child: TextButton(
                  onPressed: _busy || !hasUnread ? null : _read,
                  child: Text(l10n.notificationsReadAll),
                ),
              ),
            Expanded(
              child: session == SessionStatus.unknown
                  ? ListView(
                      padding: const EdgeInsets.all(JSpace.s16),
                      physics: const NeverScrollableScrollPhysics(),
                      children: const [JSkeletonRow(), JSkeletonRow(), JSkeletonRow()],
                    )
                  : !signedIn
                  ? Center(
                      child: JEmptyState(
                        kind: JEmptyStateKind.denied,
                        title: l10n.notificationsSignInTitle,
                        body: l10n.notificationsSignInBody,
                        actionLabel: l10n.signIn,
                        onAction: () =>
                            context.push('${Routes.phone}?from=${Uri.encodeComponent(Routes.notifications)}'),
                      ),
                    )
                  : RefreshIndicator(
                      onRefresh: () async {
                        _refresh();
                        try {
                          await ref.read(notificationPageProvider(null).future);
                        } on Object {
                          // Error state renders from the provider.
                        }
                      },
                      child: ListView(
                        padding: const EdgeInsets.all(JSpace.s16),
                        physics: const AlwaysScrollableScrollPhysics(),
                        children: [
                          for (var p = 0; p < pages.length; p++) ...[
                            if (pages[p].isLoading && !pages[p].hasValue)
                              const JSkeletonRow()
                            else if (pages[p].hasError)
                              JEmptyState(
                                kind: JEmptyStateKind.error,
                                title: l10n.errorGeneric,
                                body: l10n.notificationsError,
                                actionLabel: l10n.retry,
                                onAction: () => ref.invalidate(notificationPageProvider(_cursors[p])),
                              )
                            else if (p == 0 && pages[p].value!.items.isEmpty)
                              JEmptyState(
                                kind: JEmptyStateKind.orders,
                                title: l10n.notificationsEmpty,
                                body: l10n.notificationsEmptyBody,
                              )
                            else
                              for (final item in pages[p].value!.items)
                                Card(
                                  child: ListTile(
                                    enabled: !_busy,
                                    leading: Icon(
                                      _unread(item) ? Icons.mark_email_unread_outlined : Icons.drafts_outlined,
                                    ),
                                    title: Text(
                                      ar ? item.titleAr : item.titleEn,
                                      style: _unread(item) ? JText.h3 : JText.bodyM,
                                    ),
                                    subtitle: Text(ar ? item.bodyAr : item.bodyEn),
                                    trailing: _unread(item) ? Text(l10n.notificationsUnread) : null,
                                    onTap: () => _read(item: item),
                                  ),
                                ),
                          ],
                          if (pages.last.value?.nextCursor case final cursor?)
                            TextButton(
                              onPressed: () => setState(() => _cursors.add(cursor)),
                              child: Text(l10n.notificationsMore),
                            ),
                        ],
                      ),
                    ),
            ),
          ],
        ),
      ),
    );
  }
}
