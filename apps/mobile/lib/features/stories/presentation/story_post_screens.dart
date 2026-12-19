import 'dart:async';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/loyalty/presentation/loyalty_providers.dart';
import 'package:jazlah/features/orders/presentation/orders_providers.dart';
import 'package:jazlah/features/stories/data/story_picker.dart';
import 'package:jazlah/features/stories/presentation/stories_providers.dart';
import 'package:jazlah/l10n/app_localizations.dart';
import 'package:video_player/video_player.dart';

/// What «تم نشر القصة» shows: the file just posted, whether it is public yet, and the points it earns.
typedef StoryPosted = ({String path, bool isVideo, bool published, int points});

/// «تصوير القصة» (Figma 352-33121): the system camera or gallery fills the screen, a caption chip, then publish.
class StoryCaptureScreen extends ConsumerStatefulWidget {
  const StoryCaptureScreen({required this.orderId, super.key});

  final String orderId;

  @override
  ConsumerState<StoryCaptureScreen> createState() => _StoryCaptureScreenState();
}

class _StoryCaptureScreenState extends ConsumerState<StoryCaptureScreen> {
  PickedStory? _media;
  String? _caption;
  bool _busy = false;

  Future<void> _pick(StorySource source) async {
    final l10n = AppLocalizations.of(context);
    final PickedStory? p;
    try {
      p = await ref.read(storyPickerProvider)(source);
    } on Object {
      if (mounted) showJToast(context, message: l10n.storyPickFailed, kind: JToastKind.error);
      return;
    }
    if (p == null || !mounted) return;
    final refusal = refuseStory(p);
    if (refusal != null) {
      showJToast(
        context,
        message: switch (refusal) {
          StoryRefusal.videoTooLong => l10n.storyVideoTooLong,
          StoryRefusal.videoType => l10n.storyVideoType,
          StoryRefusal.tooBig => l10n.storyFileTooBig,
        },
        kind: JToastKind.error,
      );
      return;
    }
    setState(() => _media = p);
  }

  Future<void> _publish(PickedStory media) async {
    final l10n = AppLocalizations.of(context);
    setState(() => _busy = true);
    try {
      final published = await ref
          .read(storiesRepositoryProvider)
          .post(orderId: widget.orderId, path: media.path, caption: _caption);
      ref.invalidate(postedStoryOrdersProvider);
      if (published) ref.invalidate(storiesProvider);
      if (!mounted) return;
      final points = ref.read(featureOnProvider(Feature.loyalty))
          ? ref.read(pointsProvider).value?.bonuses['story_published'] ?? 0
          : 0;
      context.pushReplacement(
        Routes.storyPosted,
        extra: (path: media.path, isVideo: media.isVideo, published: published, points: points),
      );
    } on Object catch (e) {
      if (!mounted) return;
      final code = ApiError.from(e).code;
      if (code == 'STORY_ALREADY_EXISTS') ref.invalidate(postedStoryOrdersProvider);
      showJToast(
        context,
        message: switch (code) {
          'STORY_ALREADY_EXISTS' => l10n.storyAlreadyPosted,
          'STORY_ORDER_NOT_DELIVERED' => l10n.storyOrderNotDelivered,
          _ => l10n.storyPostFailed,
        },
        kind: JToastKind.error,
      );
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final lang = Localizations.localeOf(context).languageCode;
    final order = ref.watch(orderDetailProvider(widget.orderId)).value?.order;
    final media = _media;
    final pad = MediaQuery.paddingOf(context);
    return AnnotatedRegion<SystemUiOverlayStyle>(
      value: SystemUiOverlayStyle.light,
      child: Scaffold(
        backgroundColor: Colors.black,
        body: Stack(
          fit: StackFit.expand,
          children: [
            if (media != null)
              media.isVideo
                  ? _VideoPreview(path: media.path, key: ValueKey(media.path))
                  : Image.file(File(media.path), fit: BoxFit.cover, errorBuilder: _noFile),
            const DecoratedBox(
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.topCenter,
                  end: Alignment.bottomCenter,
                  colors: [Color(0x80000000), Color(0x00000000), Color(0x00000000), Color(0x99000000)],
                  stops: [0, 0.2, 0.65, 1],
                ),
              ),
            ),
            // Figma 352-33121: the close at the start side, the order at the end side.
            PositionedDirectional(
              top: pad.top + JSpace.s8,
              start: JSpace.s8,
              end: JSpace.s16,
              child: Row(
                children: [
                  IconButton(
                    tooltip: l10n.storiesClose,
                    onPressed: _busy ? null : () => context.pop(),
                    icon: const Icon(JIcons.x, color: JColors.paper),
                  ),
                  const SizedBox(width: JSpace.s8),
                  Expanded(
                    child: Text(
                      [
                        if (order != null) l10n.storyOrderLabel(order.number),
                        if (order?.items.firstOrNull case final item?) item.name.of(lang),
                      ].join(' · '),
                      textAlign: TextAlign.end,
                      style: JText.labelM.copyWith(color: JColors.paper),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ),
                ],
              ),
            ),
            PositionedDirectional(
              start: JSpace.s16,
              end: JSpace.s16,
              bottom: pad.bottom + JSpace.s12,
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Wrap(
                    alignment: WrapAlignment.center,
                    spacing: JSpace.s8,
                    runSpacing: JSpace.s8,
                    children: [
                      for (final c in [l10n.storyChipFresh, l10n.storyChipToday, l10n.storyChipFriday])
                        JChip(
                          label: c,
                          selected: _caption == c,
                          onTap: _busy ? null : () => setState(() => _caption = _caption == c ? null : c),
                        ),
                    ],
                  ),
                  const SizedBox(height: JSpace.s16),
                  Row(
                    children: [
                      _Round(
                        label: l10n.storyFromGallery,
                        onTap: _busy ? null : () => _pick(StorySource.gallery),
                        child: const Icon(JIcons.image, color: JColors.paper),
                      ),
                      Expanded(
                        child: Center(
                          child: Semantics(
                            button: true,
                            label: l10n.storyTakePhoto,
                            child: GestureDetector(
                              onTap: _busy ? null : () => _pick(StorySource.photo),
                              child: Container(
                                width: 76,
                                height: 76,
                                padding: const EdgeInsets.all(5),
                                decoration: BoxDecoration(
                                  shape: BoxShape.circle,
                                  border: Border.all(color: JColors.paper, width: 4),
                                ),
                                child: const DecoratedBox(
                                  decoration: BoxDecoration(color: JColors.brand2, shape: BoxShape.circle),
                                ),
                              ),
                            ),
                          ),
                        ),
                      ),
                      _Round(
                        label: l10n.storyRecordVideo,
                        onTap: _busy ? null : () => _pick(StorySource.video),
                        child: const Icon(JIcons.videoCamera, color: JColors.paper),
                      ),
                    ],
                  ),
                  const SizedBox(height: JSpace.s12),
                  if (media == null)
                    Text(
                      l10n.storyCaptureHint,
                      textAlign: TextAlign.center,
                      style: JText.bodyM.copyWith(color: JColors.paper),
                    )
                  else
                    JButton(
                      label: l10n.storyPublish,
                      expand: true,
                      loading: _busy,
                      onPressed: _busy ? null : () => _publish(media),
                    ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// A file that went away (the system cleared its picker cache) shows the brand ground.
Widget _noFile(BuildContext context, Object error, StackTrace? stack) => const ColoredBox(color: JColors.brandDeep);

/// A 52 px glass disc (the frame's gallery and camera-flip buttons), 48 px or more to tap.
class _Round extends StatelessWidget {
  const _Round({required this.label, required this.onTap, required this.child});

  final String label;
  final VoidCallback? onTap;
  final Widget child;

  @override
  Widget build(BuildContext context) => Semantics(
    button: true,
    label: label,
    excludeSemantics: true,
    child: InkResponse(
      onTap: onTap,
      radius: 28,
      child: Container(
        width: 52,
        height: 52,
        decoration: BoxDecoration(
          shape: BoxShape.circle,
          color: const Color(0x33FFFFFF),
          border: Border.all(color: const Color(0x66FFFFFF)),
        ),
        child: child,
      ),
    ),
  );
}

/// The picked video, muted and looping, under the controls.
class _VideoPreview extends StatefulWidget {
  const _VideoPreview({required this.path, super.key});

  final String path;

  @override
  State<_VideoPreview> createState() => _VideoPreviewState();
}

class _VideoPreviewState extends State<_VideoPreview> {
  late final VideoPlayerController _c = VideoPlayerController.file(File(widget.path));

  @override
  void initState() {
    super.initState();
    unawaited(
      _c.initialize().then((_) async {
        if (!mounted) return;
        await _c.setVolume(0);
        await _c.setLooping(true);
        await _c.play();
        setState(() {});
      }),
    );
  }

  @override
  void dispose() {
    unawaited(_c.dispose());
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => _c.value.isInitialized
      ? FittedBox(
          fit: BoxFit.cover,
          clipBehavior: Clip.hardEdge,
          child: SizedBox(width: _c.value.size.width, height: _c.value.size.height, child: VideoPlayer(_c)),
        )
      : const SizedBox.shrink();
}

/// «تم نشر القصة» (Figma 352-33202): the story card, its points, and whether it shows now or after review.
class StoryPostedScreen extends StatelessWidget {
  const StoryPostedScreen({required this.posted, super.key});

  final StoryPosted posted;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final p = posted;
    return AnnotatedRegion<SystemUiOverlayStyle>(
      value: SystemUiOverlayStyle.light,
      child: Scaffold(
        backgroundColor: JColors.ink,
        body: SafeArea(
          child: Padding(
            padding: const EdgeInsets.all(JSpace.s16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Expanded(
                  child: SingleChildScrollView(
                    child: Column(
                      children: [
                        const SizedBox(height: JSpace.s24),
                        Stack(
                          clipBehavior: Clip.none,
                          alignment: Alignment.bottomCenter,
                          children: [
                            Transform.rotate(
                              angle: -0.06,
                              child: ClipRRect(
                                borderRadius: BorderRadius.circular(20),
                                child: SizedBox(
                                  width: 210,
                                  height: 300,
                                  child: p.isVideo
                                      ? _VideoPreview(path: p.path)
                                      : Image.file(File(p.path), fit: BoxFit.cover, errorBuilder: _noFile),
                                ),
                              ),
                            ),
                            if (p.points > 0)
                              Positioned(
                                bottom: -18,
                                child: Container(
                                  padding: const EdgeInsets.symmetric(horizontal: JSpace.s16, vertical: JSpace.s8),
                                  decoration: BoxDecoration(
                                    color: JColors.gold,
                                    borderRadius: BorderRadius.circular(12),
                                  ),
                                  child: Text(
                                    p.published ? l10n.pointsPlusUnit(p.points) : l10n.storyPointsOnPublish(p.points),
                                    style: JText.labelM.copyWith(color: JColors.ink),
                                  ),
                                ),
                              ),
                          ],
                        ),
                        const SizedBox(height: JSpace.s48),
                        Text(
                          p.published ? l10n.storyPostedTitle : l10n.storySentTitle,
                          textAlign: TextAlign.center,
                          style: JText.displayL.copyWith(color: JColors.paper),
                        ),
                        const SizedBox(height: JSpace.s12),
                        Text(
                          p.published ? l10n.storyPostedBody : l10n.storySentBody,
                          textAlign: TextAlign.center,
                          style: JText.bodyL.copyWith(color: JColors.paper),
                        ),
                      ],
                    ),
                  ),
                ),
                // The frame's «شاركها خارج التطبيق» (Snapchat, Instagram, WhatsApp) is deferred:
                // docs/frontend/not-built-yet.md.
                SizedBox(
                  height: 56,
                  child: OutlinedButton(
                    style: OutlinedButton.styleFrom(
                      foregroundColor: JColors.paper,
                      side: const BorderSide(color: Color(0x66FFFFFF)),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                      textStyle: JText.labelM,
                    ),
                    onPressed: () => context.go(Routes.stories),
                    child: Text(l10n.storySeeStories),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
