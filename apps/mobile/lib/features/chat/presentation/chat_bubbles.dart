import 'dart:async';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/errors/error_text.dart';
import 'package:jazlah/core/time/relative_time.dart';
import 'package:jazlah/core/time/time_range.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/chat/domain/chat.dart';
import 'package:jazlah/features/chat/presentation/chat_providers.dart';
import 'package:jazlah/features/chat/presentation/chat_widgets.dart';
import 'package:jazlah/l10n/app_localizations.dart';

DateTime _riyadh(DateTime t) => t.toUtc().add(const Duration(hours: 3));

/// Whether both fall on one Riyadh day (one day separator).
bool sameChatDay(DateTime a, DateTime b) {
  final (x, y) = (_riyadh(a), _riyadh(b));
  return x.year == y.year && x.month == y.month && x.day == y.day;
}

/// «اليوم» between two days of messages.
class ChatDay extends ConsumerWidget {
  const ChatDay(this.at, {super.key});

  final DateTime at;

  @override
  Widget build(BuildContext context, WidgetRef ref) => Text(
    daySeparator(AppLocalizations.of(context), at, now: ref.watch(chatClockProvider)()),
    textAlign: TextAlign.center,
    style: JText.caption.copyWith(color: JColors.ink2),
  );
}

/// A stored message (131-43526): mine at the end on the brand colour with its read tick, theirs at the start on paper.
class MessageBubble extends StatelessWidget {
  const MessageBubble(this.message, {super.key});

  final ChatMessage message;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final at = _riyadh(message.createdAt);
    final read = message.readAt != null;
    return _Bubble(
      mine: message.sentByMe,
      body: message.body,
      photo: message.image == null ? null : _StoredPhoto(message),
      foot: clock12(l10n, '${at.hour}:${at.minute.toString().padLeft(2, '0')}'),
      tick: message.sentByMe
          ? Icon(
              read ? JIcons.checks : JIcons.check,
              size: 16,
              color: JColors.paper,
              semanticLabel: read ? l10n.chatStatusRead : l10n.chatStatusSent,
            )
          : null,
    );
  }
}

/// A message the server doesn't have yet: on its way (131-43546), failed (131-43566, a tap sends it again), or refused
/// for good (the server's reason in the same place, no Figma frame).
class OutboxBubble extends ConsumerWidget {
  const OutboxBubble(this.message, {required this.canSend, super.key});

  final OutboxMessage message;

  /// The conversation takes messages now.
  final bool canSend;

  /// A refused message would fail on every retry: a long press removes it (no Figma frame for it).
  Future<void> _discard(BuildContext context, WidgetRef ref) async {
    final outbox = ref.read(chatOutboxProvider.notifier);
    final sure = await showJBottomSheet<bool>(
      context,
      builder: (context) => JButton(
        label: AppLocalizations.of(context).delete,
        variant: JButtonVariant.secondary,
        expand: true,
        onPressed: () => Navigator.pop(context, true),
      ),
    );
    if (sure ?? false) outbox.discard(message.id);
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final failed = message.status == OutboxStatus.failed;
    // Behind another one that is going out, it isn't waiting for the connection.
    final waiting =
        message.status == OutboxStatus.queued &&
        !ref.watch(chatOutboxProvider.select((all) => all.any((m) => m.status == OutboxStatus.sending)));
    final at = _riyadh(message.createdAt);
    final bubble = _Bubble(
      mine: true,
      body: message.body,
      photo: message.photoPath == null
          ? null
          : Image.file(
              File(message.photoPath!),
              fit: BoxFit.cover,
              semanticLabel: l10n.chatImageLabel,
              cacheWidth: _photoPixels(context),
              errorBuilder: (_, _, _) => const _PhotoPlaceholder(),
            ),
      foot: failed
          ? clock12(l10n, '${at.hour}:${at.minute.toString().padLeft(2, '0')}')
          : waiting
          ? l10n.chatWaiting
          : message.photoPath == null
          ? l10n.chatSending
          : l10n.chatUploading,
    );
    if (!failed) return bubble;
    final refusal = canSend ? null : message.refusal; // over once the chat takes messages again
    return Semantics(
      button: refusal == null,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onLongPress: () => unawaited(_discard(context, ref)),
        onTap: refusal != null
            ? null
            : () {
                if (!ref.read(chatOutboxProvider.notifier).retry(message.id)) {
                  showJToast(context, message: l10n.chatPhotoGone, kind: JToastKind.error);
                }
              },
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            bubble,
            const SizedBox(height: JSpace.s16),
            Row(
              mainAxisAlignment: MainAxisAlignment.end,
              children: [
                const Icon(JIcons.warning, size: 20, color: JColors.danger),
                const SizedBox(width: JSpace.s8),
                Flexible(
                  child: Text(
                    refusal == null ? l10n.chatFailed : errorText(context, refusal),
                    style: JText.bodyM.copyWith(color: JColors.danger),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

const _photoWidth = 212.0;
const _photoHeight = 150.0;

int _photoPixels(BuildContext context) => (_photoWidth * MediaQuery.devicePixelRatioOf(context)).round();

class _Bubble extends StatelessWidget {
  const _Bubble({required this.mine, required this.body, required this.foot, this.photo, this.tick});

  final bool mine;
  final String? body;
  final Widget? photo;

  /// The time, or what is happening to the message.
  final String foot;
  final Widget? tick;

  @override
  Widget build(BuildContext context) {
    final color = mine ? JColors.paper : JColors.ink;
    final text = body == null
        ? null
        : Text(
            body!,
            textDirection: writtenDirection(body!),
            style: JText.bodyM.copyWith(color: color),
          );
    final time = Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Flexible(
          child: Text(foot, style: JText.caption.copyWith(color: mine ? JColors.paper : JColors.ink2)),
        ),
        if (tick != null) ...[const SizedBox(width: JSpace.s4), tick!],
      ],
    );
    return Align(
      alignment: mine ? AlignmentDirectional.centerEnd : AlignmentDirectional.centerStart,
      child: Container(
        constraints: const BoxConstraints(maxWidth: 262),
        padding: EdgeInsets.all(photo == null ? JSpace.s12 : JSpace.s4),
        decoration: BoxDecoration(
          color: mine ? JColors.brand : JColors.paper,
          borderRadius: BorderRadius.circular(JRadius.md),
          border: mine ? null : Border.all(color: JColors.line),
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: photo == null
              ? [?text, const SizedBox(height: JSpace.s4), time]
              : [
                  ClipRRect(
                    borderRadius: BorderRadius.circular(JRadius.sm),
                    child: SizedBox(width: _photoWidth, height: _photoHeight, child: photo),
                  ),
                  const SizedBox(height: JSpace.s4),
                  Padding(
                    padding: const EdgeInsets.symmetric(horizontal: JSpace.s8),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        if (text != null) ...[
                          Flexible(child: SizedBox(width: 150, child: text)),
                          const SizedBox(width: JSpace.s8),
                        ],
                        time,
                      ],
                    ),
                  ),
                ],
        ),
      ),
    );
  }
}

class _PhotoPlaceholder extends StatelessWidget {
  const _PhotoPlaceholder({this.onRetry});

  final VoidCallback? onRetry;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return Semantics(
      button: onRetry != null,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: onRetry,
        child: ColoredBox(
          color: JColors.sand,
          child: Center(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                const Icon(JIcons.image, size: 32, color: JColors.ink2),
                Text(
                  l10n.chatImageFailed,
                  textAlign: TextAlign.center,
                  style: JText.caption.copyWith(color: JColors.ink2),
                ),
                if (onRetry != null) Text(l10n.retry, style: JText.caption.copyWith(color: JColors.ember)),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

/// A private photo: its link expires after minutes (chat.md §8), so a failed load asks for a fresh one, once by
/// itself and then on a tap.
class _StoredPhoto extends ConsumerStatefulWidget {
  const _StoredPhoto(this.message);

  final ChatMessage message;

  @override
  ConsumerState<_StoredPhoto> createState() => _StoredPhotoState();
}

class _StoredPhotoState extends ConsumerState<_StoredPhoto> {
  /// Counts the fresh links; a new one makes a new [Image], since the provider is the same.
  int _attempt = 0;
  bool _refreshing = false;
  bool _failed = false;

  Future<void> _refresh() async {
    if (_refreshing) return;
    _refreshing = true;
    final m = widget.message;
    var ok = true;
    try {
      await ref.read(chatProvider(m.conversationId).notifier).refreshImage(m.id);
    } on Object {
      ok = false;
    }
    _refreshing = false;
    if (mounted) {
      setState(() {
        _attempt++;
        _failed = !ok;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_failed) return _PhotoPlaceholder(onRetry: () => unawaited(_refresh()));
    final url = widget.message.image!.url;
    // USE_MOCKS keeps the picked file's path.
    final source = url.startsWith('http') ? _ChatPhoto(widget.message.id, url) : FileImage(File(url)) as ImageProvider;
    return Image(
      key: ValueKey(_attempt),
      image: ResizeImage(source, width: _photoPixels(context), policy: ResizeImagePolicy.fit),
      fit: BoxFit.cover,
      gaplessPlayback: true,
      semanticLabel: AppLocalizations.of(context).chatImageLabel,
      frameBuilder: (_, child, frame, sync) =>
          frame == null && !sync ? const ColoredBox(color: JColors.sand, child: SizedBox.expand()) : child,
      errorBuilder: (_, _, _) {
        if (_attempt > 0) return _PhotoPlaceholder(onRetry: () => unawaited(_refresh()));
        WidgetsBinding.instance.addPostFrameCallback((_) {
          if (mounted && _attempt == 0) unawaited(_refresh());
        });
        return const ColoredBox(color: JColors.sand, child: SizedBox.expand());
      },
    );
  }
}

/// Cached by the message, not by its link, which changes on every read (chat.md §8).
@immutable
class _ChatPhoto extends ImageProvider<_ChatPhoto> {
  const _ChatPhoto(this.messageId, this.url);

  final String messageId;
  final String url;

  @override
  Future<_ChatPhoto> obtainKey(ImageConfiguration configuration) => Future.value(this);

  @override
  ImageStreamCompleter loadImage(_ChatPhoto key, ImageDecoderCallback decode) {
    final network = NetworkImage(key.url);
    return network.loadImage(network, decode);
  }

  @override
  bool operator ==(Object other) => other is _ChatPhoto && other.messageId == messageId;

  @override
  int get hashCode => messageId.hashCode;
}
