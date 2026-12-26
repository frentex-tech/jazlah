import 'dart:async';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/catalog/presentation/catalog_providers.dart' show PagedList;
import 'package:jazlah/features/catalog/presentation/catalog_widgets.dart';
import 'package:jazlah/features/chat/data/chat_repository.dart' show maxChatBody;
import 'package:jazlah/features/chat/domain/chat.dart';
import 'package:jazlah/features/chat/presentation/chat_bubbles.dart';
import 'package:jazlah/features/chat/presentation/chat_providers.dart';
import 'package:jazlah/features/chat/presentation/chat_widgets.dart';
import 'package:jazlah/features/chat/report/report_sheet.dart';
import 'package:jazlah/features/complaints/presentation/complaints_providers.dart' show photoPickerProvider;
import 'package:jazlah/l10n/app_localizations.dart';

/// One conversation (CHT-MOB-1 #156, Figma 131-43526; sending -43546, failed -43566, blocked -43586, listing removed
/// -43606, loading -43626, empty -43646, error -43666, options -43965, block -44519).
class ChatScreen extends ConsumerStatefulWidget {
  const ChatScreen({required this.id, super.key, this.name});

  final String id;

  /// The other user's name when the caller knows it, for the header while the chat loads.
  final String? name;

  @override
  ConsumerState<ChatScreen> createState() => _ChatScreenState();
}

enum _Option { report, block, unblock }

class _ChatScreenState extends ConsumerState<ChatScreen> {
  final _scroll = ScrollController();
  final _text = TextEditingController();
  final _focus = FocusNode();
  late final AppLifecycleListener _life;

  /// The photo to send with the next message; its text becomes the caption.
  String? _photo;
  bool _blocking = false;

  ChatController get _chat => ref.read(chatProvider(widget.id).notifier);

  @override
  void initState() {
    super.initState();
    _life = AppLifecycleListener(onResume: _look);
    _scroll.addListener(_look);
  }

  @override
  void dispose() {
    _life.dispose();
    _scroll.dispose();
    _text.dispose();
    _focus.dispose();
    super.dispose();
  }

  /// Marks the messages read while the customer really sees the newest one: this page on top, the app in front, and
  /// the list at its end.
  void _look() {
    if (!mounted || !(ModalRoute.of(context)?.isCurrent ?? true)) return;
    final app = WidgetsBinding.instance.lifecycleState;
    if (app != null && app != AppLifecycleState.resumed) return;
    if (_scroll.hasClients && _scroll.offset > 120) return;
    unawaited(_chat.markSeen());
  }

  /// Counted as the server may count at most (UTF-16), so an accepted text is never refused for its length: Flutter's own
  /// formatter takes a letter with its tashkeel, or a joined emoji, as one.
  static TextEditingValue _limit(TextEditingValue old, TextEditingValue now) {
    if (now.text.length <= maxChatBody) return now;
    final kept = StringBuffer();
    for (final c in now.text.characters) {
      if (kept.length + c.length > maxChatBody) break;
      kept.write(c);
    }
    return TextEditingValue(
      text: '$kept',
      selection: TextSelection.collapsed(offset: kept.length),
    );
  }

  void _send() {
    final text = _text.text.trim();
    if (text.isEmpty && _photo == null) return;
    ref.read(chatOutboxProvider.notifier).add(widget.id, body: text.isEmpty ? null : text, photoPath: _photo);
    _text.clear();
    setState(() => _photo = null);
    if (_scroll.hasClients) _scroll.jumpTo(0);
  }

  Future<void> _attach() async {
    final l10n = AppLocalizations.of(context);
    // The same choice as the complaint's photos (no Figma frame for it).
    final camera = await showJBottomSheet<bool>(
      context,
      title: l10n.chatAttach,
      builder: (context) => Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          for (final (label, value) in [(l10n.complaintFromCamera, true), (l10n.complaintFromGallery, false)]) ...[
            if (!value) const SizedBox(height: JSpace.s12),
            JButton(
              label: label,
              variant: JButtonVariant.secondary,
              onPressed: () => Navigator.pop(context, value),
            ),
          ],
        ],
      ),
    );
    if (camera == null || !mounted) return;
    try {
      final picked = await ref.read(photoPickerProvider)(camera: camera, max: 1);
      if (mounted && picked.isNotEmpty) setState(() => _photo = picked.first);
    } on Object {
      if (mounted) showJToast(context, message: l10n.complaintPhotoFailed, kind: JToastKind.error);
    }
  }

  Future<void> _options(Conversation c) async {
    final l10n = AppLocalizations.of(context);
    final option = await showJBottomSheet<_Option>(
      context,
      title: l10n.chatOptions,
      builder: (context) => Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          for (final (i, (option, icon, color, label)) in [
            (_Option.report, JIcons.flag, JColors.ink, l10n.chatReportOption),
            if (c.blockedByMe)
              (_Option.unblock, JIcons.prohibit, JColors.ink, l10n.chatUnblock)
            else
              (_Option.block, JIcons.prohibit, JColors.danger, l10n.chatBlockOption),
          ].indexed) ...[
            if (i > 0) const SizedBox(height: JSpace.s12),
            Semantics(
              button: true,
              child: GestureDetector(
                behavior: HitTestBehavior.opaque,
                onTap: () => Navigator.pop(context, option),
                child: ConstrainedBox(
                  constraints: const BoxConstraints(minHeight: 56),
                  child: Row(
                    children: [
                      Icon(icon, size: 24, color: color),
                      const SizedBox(width: JSpace.s12),
                      Expanded(child: Text(label, style: JText.bodyL)),
                    ],
                  ),
                ),
              ),
            ),
          ],
          const SizedBox(height: JSpace.s16),
          JButton(label: l10n.cancel, expand: true, onPressed: () => Navigator.pop(context)),
        ],
      ),
    );
    if (!mounted) return;
    switch (option) {
      case _Option.report:
        await showReportSheet(context, ref, targetType: 'conversation', targetId: widget.id);
      case _Option.block:
        final sure = await showJDialog(
          context,
          title: l10n.chatBlockTitle,
          body: l10n.chatBlockBody,
          confirmLabel: l10n.chatBlockConfirm,
          cancelLabel: l10n.cancel,
          type: JDialogType.destructive,
        );
        if ((sure ?? false) && mounted) await _setBlocked(blocked: true);
      case _Option.unblock:
        await _setBlocked(blocked: false);
      case null:
        break;
    }
  }

  Future<void> _setBlocked({required bool blocked}) async {
    if (_blocking) return;
    _blocking = true;
    try {
      await _chat.setBlocked(blocked: blocked);
    } on Object {
      if (!mounted) return;
      final l10n = AppLocalizations.of(context);
      showJToast(context, message: blocked ? l10n.chatBlockFailed : l10n.chatUnblockFailed, kind: JToastKind.error);
    } finally {
      _blocking = false;
    }
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final state = ref.watch(chatProvider(widget.id));
    final chat = state.value;
    ModalRoute.isCurrentOf(context); // rebuilds when a page above closes, so what arrived meanwhile is seen
    if (chat != null) WidgetsBinding.instance.addPostFrameCallback((_) => _look());

    final Widget body;
    if (chat != null) {
      body = _loaded(l10n, chat);
    } else if (state.hasError) {
      body = Center(
        child: SingleChildScrollView(
          child: ApiError.from(state.error!).code == 'NOT_FOUND'
              ? JEmptyState(
                  kind: JEmptyStateKind.removed,
                  title: l10n.chatNotFoundTitle,
                  body: l10n.chatNotFoundBody,
                  actionLabel: l10n.back,
                  onAction: () => popOrHome(context),
                )
              : CatalogErrorPanel(
                  error: state.error!,
                  title: l10n.chatErrorTitle,
                  body: l10n.chatErrorBody,
                  onRetry: () => ref.invalidate(chatProvider(widget.id)),
                ),
        ),
      );
    } else {
      body = ListView(
        padding: const EdgeInsets.all(JSpace.s16),
        physics: const NeverScrollableScrollPhysics(),
        children: [
          for (final (mine, width) in const [(true, 220.0), (false, 260.0), (false, 180.0), (true, 240.0)])
            Padding(
              padding: const EdgeInsets.only(bottom: JSpace.s16),
              child: Align(
                alignment: mine ? AlignmentDirectional.centerEnd : AlignmentDirectional.centerStart,
                child: Container(
                  width: width,
                  height: 48,
                  decoration: BoxDecoration(color: JColors.sand, borderRadius: BorderRadius.circular(JRadius.md)),
                ),
              ),
            ),
        ],
      );
    }
    return Scaffold(
      body: SafeArea(
        bottom: false,
        child: Column(
          children: [
            JAppHeader.page(
              title: chat == null ? widget.name ?? l10n.chatTitle : chatName(l10n, chat.conversation),
              cartLabel: l10n.cart,
              onBack: () => popOrHome(context),
            ),
            Expanded(child: body),
          ],
        ),
      ),
    );
  }

  Widget _loaded(AppLocalizations l10n, ChatState chat) {
    final c = chat.conversation;
    final stored = {
      for (final m in chat.messages)
        if (m.sentByMe) m.clientMessageId,
    };
    final waiting = [
      for (final m in ref.watch(chatOutboxProvider).reversed)
        if (m.conversationId == widget.id && !stored.contains(m.id)) m,
    ];
    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(JSpace.s16, JSpace.s16, JSpace.s16, 0),
          child: _ContextCard(c, onOptions: () => unawaited(_options(c))),
        ),
        Expanded(
          child: waiting.isEmpty && chat.messages.isEmpty
              ? _empty(l10n, c)
              // The gap stays while the list scrolls, so no bubble is cut against the card's edge.
              : Padding(
                  padding: const EdgeInsets.only(top: JSpace.s16),
                  child: _messages(chat, waiting),
                ),
        ),
        _bottomBar(l10n, c),
      ],
    );
  }

  Widget _empty(AppLocalizations l10n, Conversation c) {
    // Only the seller opens a chat about a buy request.
    final request = c.context.type == ChatContextType.buyRequest;
    return Center(
      child: SingleChildScrollView(
        child: JEmptyState(
          kind: JEmptyStateKind.chat,
          title: l10n.chatStartTitle,
          body: request ? l10n.chatStartBodyRequest : l10n.chatStartBody,
          actionLabel: request || !c.canSend ? null : l10n.chatStartAction,
          onAction: () {
            _text.text = l10n.chatStartMessage;
            _focus.requestFocus();
          },
        ),
      ),
    );
  }

  Widget _messages(ChatState chat, List<OutboxMessage> waiting) {
    final messages = chat.messages;
    final count = waiting.length + messages.length;
    DateTime at(int i) => i < waiting.length ? waiting[i].createdAt : messages[i - waiting.length].createdAt;
    final footer = chat.loadingMore || chat.moreError != null;
    return Align(
      alignment: Alignment.topCenter,
      child: LoadMoreListener(
        onEnd: _chat.loadMore,
        // Newest first from the bottom; a short chat still starts under the card, as in Figma.
        child: ListView.builder(
          controller: _scroll,
          reverse: true,
          shrinkWrap: true,
          keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
          padding: const EdgeInsets.symmetric(horizontal: JSpace.s16),
          itemCount: count + (footer ? 1 : 0),
          itemBuilder: (_, i) {
            if (i == count) {
              return PagedFooter(
                list: PagedList(messages, chat.nextCursor, loadingMore: chat.loadingMore, moreError: chat.moreError),
                onRetry: () => _chat.loadMore(retry: true),
              );
            }
            final first = i == count - 1 || !sameChatDay(at(i), at(i + 1));
            return Padding(
              // The same key while waiting and once stored, so the bubble isn't rebuilt from scratch.
              key: ValueKey(i < waiting.length ? waiting[i].id : _keyOf(messages[i - waiting.length])),
              padding: const EdgeInsets.only(bottom: JSpace.s16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  if (first) ...[ChatDay(at(i)), const SizedBox(height: JSpace.s16)],
                  if (i < waiting.length)
                    OutboxBubble(waiting[i], canSend: chat.conversation.canSend)
                  else
                    MessageBubble(messages[i - waiting.length]),
                ],
              ),
            );
          },
        ),
      ),
    );
  }

  static String _keyOf(ChatMessage m) => m.sentByMe ? m.clientMessageId : m.id;

  Widget _bottomBar(AppLocalizations l10n, Conversation c) {
    final content = switch (c.readOnly) {
      null => _composer(l10n),
      ChatReadOnly.blockedByMe => JNotice(
        l10n.chatBlockedByMe,
        actionLabel: l10n.chatUnblock,
        onAction: () => unawaited(_setBlocked(blocked: false)),
      ),
      ChatReadOnly.banned => JNotice(l10n.feedErrBanned, tone: JNoticeTone.warning),
      ChatReadOnly.contextUnavailable => JNotice(
        c.context.type == ChatContextType.listing ? l10n.chatListingGone : l10n.chatRequestGone,
        tone: JNoticeTone.warning,
        icon: JIcons.clock,
      ),
      ChatReadOnly.counterpartDeactivated => JNotice(l10n.chatAccountGone, tone: JNoticeTone.warning),
      ChatReadOnly.blockedMe || ChatReadOnly.other => JNotice(l10n.chatBlockedMe, tone: JNoticeTone.warning),
    };
    return Container(
      width: double.infinity,
      // 0 under an open keyboard.
      padding: const EdgeInsets.all(JSpace.s12) + EdgeInsets.only(bottom: MediaQuery.paddingOf(context).bottom),
      decoration: const BoxDecoration(
        color: JColors.paper,
        border: Border(top: BorderSide(color: JColors.line)),
      ),
      child: content,
    );
  }

  Widget _composer(AppLocalizations l10n) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.end,
      children: [
        if (_photo case final photo?)
          Semantics(
            button: true,
            label: '${l10n.chatImageLabel}, ${l10n.delete}',
            excludeSemantics: true,
            child: GestureDetector(
              onTap: () => setState(() => _photo = null),
              child: ClipRRect(
                borderRadius: BorderRadius.circular(JRadius.sm),
                child: SizedBox.square(
                  dimension: 44,
                  child: Stack(
                    fit: StackFit.expand,
                    children: [
                      Image.file(
                        File(photo),
                        fit: BoxFit.cover,
                        cacheWidth: 132,
                        errorBuilder: (_, _, _) => const ColoredBox(color: JColors.sand),
                      ),
                      ColoredBox(
                        color: JColors.scrim.withValues(alpha: 0.4),
                        child: const Icon(JIcons.x, size: 20, color: JColors.paper),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          )
        else
          Semantics(
            button: true,
            label: l10n.chatAttach,
            child: GestureDetector(
              behavior: HitTestBehavior.opaque,
              onTap: () => unawaited(_attach()),
              child: const SizedBox.square(dimension: 44, child: Icon(JIcons.image, size: 24, color: JColors.ink)),
            ),
          ),
        const SizedBox(width: JSpace.s8),
        Expanded(
          child: Container(
            constraints: const BoxConstraints(minHeight: 44),
            alignment: AlignmentDirectional.centerStart,
            padding: const EdgeInsets.symmetric(horizontal: JSpace.s16, vertical: 10),
            decoration: BoxDecoration(
              color: JColors.bg,
              // Figma's pill at one line; a longer text keeps the same corners.
              borderRadius: BorderRadius.circular(22),
              border: Border.all(color: JColors.line),
            ),
            child: TextField(
              controller: _text,
              focusNode: _focus,
              minLines: 1,
              maxLines: 5,
              textCapitalization: TextCapitalization.sentences,
              inputFormatters: const [TextInputFormatter.withFunction(_limit)],
              style: JText.bodyM,
              decoration: InputDecoration.collapsed(
                hintText: l10n.chatPlaceholder,
                hintStyle: JText.bodyM.copyWith(color: JColors.muted),
              ),
            ),
          ),
        ),
        const SizedBox(width: JSpace.s8),
        Semantics(
          button: true,
          label: l10n.chatSend,
          child: GestureDetector(
            behavior: HitTestBehavior.opaque,
            onTap: _send,
            child: Container(
              width: 44,
              height: 44,
              alignment: Alignment.center,
              decoration: const BoxDecoration(color: JColors.brand, shape: BoxShape.circle),
              child: const Icon(JIcons.paperPlaneTiltFill, size: 20, color: JColors.paper),
            ),
          ),
        ),
      ],
    );
  }
}

/// What the chat is about, with the options menu.
class _ContextCard extends StatelessWidget {
  const _ContextCard(this.conversation, {required this.onOptions});

  final Conversation conversation;
  final VoidCallback onOptions;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final title = chatContextTitle(l10n, conversation.context);
    final price = chatContextPrice(l10n, conversation.context);
    return Container(
      padding: const EdgeInsets.all(JSpace.s12),
      decoration: BoxDecoration(
        color: JColors.paper,
        borderRadius: BorderRadius.circular(JRadius.md),
        border: Border.all(color: JColors.line),
      ),
      child: Row(
        children: [
          ChatThumb(conversation.context.imageUrl, size: 48),
          const SizedBox(width: JSpace.s12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  maxLines: 1,
                  textDirection: writtenDirection(title),
                  overflow: TextOverflow.ellipsis,
                  style: JText.labelM,
                ),
                if (price != null) ...[
                  const SizedBox(height: JSpace.s4),
                  Text(price, style: JText.bodyM.copyWith(color: JColors.ink2)),
                ],
              ],
            ),
          ),
          const SizedBox(width: JSpace.s12),
          Semantics(
            button: true,
            label: l10n.chatOptions,
            child: GestureDetector(
              behavior: HitTestBehavior.opaque,
              onTap: onOptions,
              child: const SizedBox.square(
                dimension: 44,
                child: Icon(JIcons.dotsThreeVertical, size: 24, color: JColors.ink),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
