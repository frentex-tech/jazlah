import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/time/relative_time.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/catalog/presentation/catalog_widgets.dart';
import 'package:jazlah/features/chat/domain/chat.dart';
import 'package:jazlah/features/chat/presentation/chat_providers.dart';
import 'package:jazlah/features/chat/presentation/chat_widgets.dart';
import 'package:jazlah/l10n/app_localizations.dart';

/// «المحادثات» (CHT-MOB-1 #156, Figma 131-43270; loading 131-43307, empty 131-43328, error 131-43349).
class ChatsScreen extends ConsumerWidget {
  const ChatsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final page = ref.watch(conversationsProvider);
    final list = page.value;
    final Widget body;
    if (list == null && page.hasError) {
      body = Center(
        child: SingleChildScrollView(
          child: CatalogErrorPanel(
            error: page.error!,
            title: l10n.chatListErrorTitle,
            body: l10n.chatListErrorBody,
            onRetry: () => ref.invalidate(conversationsProvider),
          ),
        ),
      );
    } else if (list == null) {
      body = ListView(
        padding: const EdgeInsets.all(JSpace.s16),
        physics: const NeverScrollableScrollPhysics(),
        children: [
          for (var i = 0; i < 5; i++) ...[
            if (i > 0) const SizedBox(height: JSpace.s16),
            const JSkeletonRow(thumb: 96, bars: [180, 140, 100], crossAxisAlignment: CrossAxisAlignment.start),
          ],
        ],
      );
    } else if (list.items.isEmpty) {
      body = Center(
        child: SingleChildScrollView(
          child: JEmptyState(
            kind: JEmptyStateKind.chats,
            title: l10n.chatEmptyTitle,
            body: l10n.chatEmptyBody,
            actionLabel: l10n.chatEmptyAction,
            onAction: () => context.go(Routes.feed),
          ),
        ),
      );
    } else {
      body = LoadMoreListener(
        onEnd: () => ref.read(conversationsProvider.notifier).loadMore(),
        child: RefreshIndicator(
          color: JColors.ember,
          onRefresh: () => quietly(ref.refresh(conversationsProvider.future)),
          child: ListView.separated(
            padding: const EdgeInsets.all(JSpace.s16),
            physics: const AlwaysScrollableScrollPhysics(),
            itemCount: list.items.length + 1,
            separatorBuilder: (_, _) => const SizedBox(height: JSpace.s16),
            itemBuilder: (_, i) => i < list.items.length
                ? _ConversationRow(list.items[i], key: ValueKey(list.items[i].id))
                : PagedFooter(
                    list: list,
                    onRetry: () => ref.read(conversationsProvider.notifier).loadMore(retry: true),
                  ),
          ),
        ),
      );
    }
    return Scaffold(
      body: SafeArea(
        bottom: false,
        child: Column(
          children: [
            JAppHeader.page(title: l10n.chatTitle, cartLabel: l10n.cart, onBack: () => popOrHome(context)),
            Expanded(child: body),
          ],
        ),
      ),
    );
  }
}

class _ConversationRow extends ConsumerWidget {
  const _ConversationRow(this.item, {super.key});

  final Conversation item;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final last = item.lastMessage;
    final caption = last?.body?.trim() ?? '';
    final unread = item.unreadCount > 0;
    final lastColor = unread ? JColors.ink : JColors.ink2;
    // Two lines for the name and the message: the app's font is wider than Figma's, so what fits there is cut here.
    Widget line(String text, TextStyle style, {int maxLines = 2}) => Text(
      text,
      maxLines: maxLines,
      overflow: TextOverflow.ellipsis,
      textDirection: writtenDirection(text),
      style: style,
    );
    return Semantics(
      button: true,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: () => unawaited(context.push(Routes.chat(item.id), extra: item.counterpartName)),
        child: Container(
          padding: const EdgeInsets.all(JSpace.s12),
          decoration: BoxDecoration(
            color: JColors.paper,
            borderRadius: BorderRadius.circular(JRadius.md),
            border: Border.all(color: JColors.line),
          ),
          child: Row(
            children: [
              ChatThumb(item.context.imageUrl, size: 56),
              const SizedBox(width: JSpace.s12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    line(chatName(l10n, item), JText.h3),
                    const SizedBox(height: JSpace.s4),
                    line(chatContextTitle(l10n, item.context), JText.bodyM.copyWith(color: JColors.ink2), maxLines: 1),
                    const SizedBox(height: JSpace.s4),
                    if (last?.type == ChatMessageType.image && caption.isEmpty)
                      Row(
                        children: [
                          Icon(JIcons.image, size: 16, color: lastColor),
                          const SizedBox(width: JSpace.s4),
                          Expanded(child: line(l10n.chatPhoto, JText.bodyM.copyWith(color: lastColor))),
                        ],
                      )
                    else
                      line(caption, JText.bodyM.copyWith(color: lastColor)),
                  ],
                ),
              ),
              const SizedBox(width: JSpace.s12),
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    conversationTime(l10n, item.lastMessageAt, now: ref.watch(chatClockProvider)()),
                    style: JText.caption.copyWith(color: JColors.ink2),
                  ),
                  if (unread) ...[
                    const SizedBox(height: JSpace.s8),
                    Semantics(
                      label: l10n.chatUnreadCount(item.unreadCount),
                      excludeSemantics: true,
                      child: JBadge(
                        label: item.unreadCount > 99 ? '99+' : '${item.unreadCount}',
                        type: JBadgeType.brand,
                        size: JBadgeSize.s,
                      ),
                    ),
                  ],
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}
