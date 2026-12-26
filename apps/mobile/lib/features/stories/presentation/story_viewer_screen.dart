import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/catalog/presentation/catalog_widgets.dart';
import 'package:jazlah/features/stories/domain/story.dart';
import 'package:jazlah/features/stories/presentation/stories_providers.dart';
import 'package:jazlah/features/stories/presentation/story_widgets.dart';
import 'package:jazlah/l10n/app_localizations.dart';
import 'package:video_player/video_player.dart';

/// عرض القصة (Figma 352-33025): full screen, one bar per story filling over [StoryViewerScreen.duration].
/// Tap the end side for the next story and the start side for the previous one; hold to pause;
/// swipe down to close. The last story closes when it ends. With `vendorStories` on, a video plays for its own
/// length (at most 30 s) and the next video loads while the current story shows. Figma's product card is the store card
/// here: a story names its store, not a product (and likes, share and report have no API).
class StoryViewerScreen extends ConsumerStatefulWidget {
  const StoryViewerScreen({required this.initial, super.key});

  final int initial;

  static const duration = Duration(seconds: 5);

  @override
  ConsumerState<StoryViewerScreen> createState() => _StoryViewerScreenState();
}

class _StoryViewerScreenState extends ConsumerState<StoryViewerScreen> with SingleTickerProviderStateMixin {
  late final AnimationController _progress = AnimationController(vsync: this, duration: StoryViewerScreen.duration)
    ..addStatusListener((s) {
      if (s == AnimationStatus.completed) _next();
    });
  late int _index = widget.initial;
  List<Story> _stories = const [];
  double _drag = 0;

  /// The story on screen's video, and the next story's, loaded ahead (`vendorStories` only).
  VideoPlayerController? _video;
  ({String id, VideoPlayerController c})? _ahead;

  @override
  void dispose() {
    _progress.dispose();
    unawaited(_video?.dispose());
    unawaited(_ahead?.c.dispose());
    super.dispose();
  }

  bool get _plays => ref.read(featureOnProvider(Feature.vendorStories));

  /// The story on screen's author: its stories' first index and how many (build 4: the whole list).
  (int, int) get _run {
    final key = _stories[_index].group;
    if (key == null) return (0, _stories.length);
    var start = _index;
    while (start > 0 && _stories[start - 1].group == key) {
      start--;
    }
    var end = _index + 1;
    while (end < _stories.length && _stories[end].group == key) {
      end++;
    }
    return (start, end - start);
  }

  final _viewed = <String>{};

  void _show(int i) {
    if (i < 0) return _play(from: 0);
    if (i >= _stories.length) return _close();
    setState(() => _index = i);
    _start();
  }

  /// Runs the story on screen from its start: a playable video waits for its file, then runs for its length.
  /// Counts one open of a grouped story, once per open of the viewer; a failed count is not the customer's concern.
  void _count(Story story) {
    if (story.group == null || !_viewed.add(story.id)) return;
    unawaited(ref.read(storiesRepositoryProvider).view(story.id).catchError((Object _) {}));
  }

  void _start() {
    final story = _stories[_index];
    _count(story);
    final old = _video;
    _video = null;
    unawaited(old?.dispose());
    final url = story.mediaUrl;
    if (!story.isVideo || !_plays || url == null || url.isEmpty) {
      _progress.duration = StoryViewerScreen.duration;
      _play(from: 0);
    } else {
      final ahead = _ahead;
      final c = ahead != null && ahead.id == story.id ? ahead.c : VideoPlayerController.networkUrl(Uri.parse(url));
      if (identical(c, ahead?.c)) _ahead = null;
      _video = c;
      _progress
        ..stop()
        ..value = 0;
      unawaited(
        (c.value.isInitialized ? Future<void>.value() : c.initialize()).then(
          (_) {
            if (!mounted || !identical(_video, c)) return;
            final length = c.value.duration;
            _progress.duration = length < const Duration(seconds: 1) || length > maxVideo ? maxVideo : length;
            setState(() {});
            _play(from: 0);
          },
          onError: (Object _) {
            if (!mounted || !identical(_video, c)) return;
            // A file that won't play shows the video mark for the usual time.
            setState(() => _video = null);
            unawaited(c.dispose());
            _progress.duration = StoryViewerScreen.duration;
            _play(from: 0);
          },
        ),
      );
    }
    _precache(_index + 1);
  }

  static const maxVideo = Duration(seconds: 30);

  void _next() => _show(_index + 1);

  void _close() {
    _pause();
    if (!mounted) return;
    // A deep link can open the viewer alone: closing then goes home instead of doing nothing.
    context.canPop() ? context.pop() : context.go(Routes.home);
  }

  /// Screen reader: no auto-advance (WCAG 2.2.2); next and previous come as semantics actions.
  bool get _still => MediaQuery.accessibleNavigationOf(context);

  void _play({double? from}) {
    final video = _video;
    if (video != null) {
      // Waiting for the file: the bar starts once it can play.
      if (!video.value.isInitialized) return;
      if (from != null) unawaited(video.seekTo(Duration.zero));
      if (!_still) unawaited(video.play());
    }
    if (_still) return;
    unawaited(_progress.forward(from: from));
  }

  void _pause() {
    _progress.stop();
    unawaited(_video?.pause());
  }

  void _precache(int i) {
    final url = i < _stories.length ? _stories[i].mediaUrl : null;
    if (url == null || url.isEmpty) return;
    if (_stories[i].isVideo) {
      if (!_plays || _ahead?.id == _stories[i].id) return;
      unawaited(_ahead?.c.dispose());
      final c = VideoPlayerController.networkUrl(Uri.parse(url));
      _ahead = (id: _stories[i].id, c: c);
      unawaited(c.initialize().catchError((Object _) {}));
      return;
    }
    final image = url.startsWith('assets/') ? AssetImage(url) as ImageProvider : NetworkImage(url);
    unawaited(precacheImage(image, context, onError: (_, _) {}));
  }

  void _tap(TapUpDetails d) {
    final width = MediaQuery.sizeOf(context).width;
    final startSide = Directionality.of(context) == TextDirection.rtl
        ? d.localPosition.dx > width * 0.7
        : d.localPosition.dx < width * 0.3;
    startSide ? _show(_index - 1) : _next();
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final stories = ref.watch(storiesProvider);
    // Read here so the flags are loaded by the time a story starts (`_plays`).
    ref.watch(featureOnProvider(Feature.vendorStories));
    final list = stories.value;
    if (list == null || list.isEmpty) {
      return AnnotatedRegion<SystemUiOverlayStyle>(
        value: SystemUiOverlayStyle.light,
        child: Scaffold(
          backgroundColor: JColors.brandDeep,
          body: Center(
            child: list == null && !stories.hasError
                ? const CircularProgressIndicator(color: JColors.goldLight)
                : Padding(
                    padding: const EdgeInsets.all(JSpace.s16),
                    child: JEmptyState(
                      kind: stories.hasError ? JEmptyStateKind.error : JEmptyStateKind.orders,
                      title: stories.hasError ? l10n.storiesErrorTitle : l10n.storiesEmptyTitle,
                      body: stories.hasError ? l10n.storiesErrorBody : l10n.storiesEmptyBody,
                      actionLabel: l10n.storiesClose,
                      onAction: _close,
                    ),
                  ),
          ),
        ),
      );
    }
    if (!identical(list, _stories)) {
      // A refreshed list keeps the story on screen by its id, not its position.
      final current = _stories.isEmpty ? null : _stories[_index].id;
      _stories = list;
      final kept = current == null ? -1 : list.indexWhere((s) => s.id == current);
      _index = kept >= 0 ? kept : _index.clamp(0, list.length - 1);
      // The groups can arrive after the story started (the flags load late): it counts then.
      if (_progress.isAnimating || _progress.value > 0) _count(list[_index]);
      if (!_progress.isAnimating && _progress.value == 0) {
        WidgetsBinding.instance.addPostFrameCallback((_) {
          if (mounted) _start();
        });
      }
    }
    final story = _stories[_index];
    final top = MediaQuery.paddingOf(context).top;
    final bottom = MediaQuery.paddingOf(context).bottom;
    return AnnotatedRegion<SystemUiOverlayStyle>(
      value: SystemUiOverlayStyle.light,
      child: Scaffold(
        backgroundColor: Colors.black,
        body: GestureDetector(
          behavior: HitTestBehavior.opaque,
          onTapUp: _tap,
          onLongPressStart: (_) => _pause(),
          onLongPressEnd: (_) => _play(),
          onVerticalDragStart: (_) => _pause(),
          onVerticalDragUpdate: (d) => setState(() => _drag = (_drag + d.delta.dy).clamp(0, 400)),
          onVerticalDragEnd: (d) {
            if (_drag > 120 || (d.primaryVelocity ?? 0) > 700) return _close();
            setState(() => _drag = 0);
            _play();
          },
          child: Semantics(
            label: l10n.storyOf(story.authorName, _index - _run.$1 + 1, _run.$2),
            onIncrease: _index < _stories.length - 1 ? _next : null,
            onDecrease: _index > 0 ? () => _show(_index - 1) : null,
            child: Transform.translate(
              offset: Offset(0, _drag),
              child: Opacity(
                opacity: (1 - _drag / 600).clamp(0.4, 1),
                child: Stack(
                  fit: StackFit.expand,
                  children: [
                    KeyedSubtree(
                      key: ValueKey(story.id),
                      child: StoryMedia(story, video: _video),
                    ),
                    const DecoratedBox(
                      decoration: BoxDecoration(
                        gradient: LinearGradient(
                          begin: Alignment.topCenter,
                          end: Alignment.bottomCenter,
                          colors: [Color(0x99000000), Color(0x00000000), Color(0x00000000), Color(0xB3000000)],
                          stops: [0, 0.22, 0.6, 1],
                        ),
                      ),
                    ),
                    Positioned(
                      top: top + JSpace.s8,
                      left: JSpace.s16,
                      right: JSpace.s16,
                      child: Column(
                        children: [
                          _bars(),
                          const SizedBox(height: JSpace.s12),
                          _header(l10n, story),
                        ],
                      ),
                    ),
                    Positioned(
                      left: JSpace.s16,
                      right: JSpace.s16,
                      bottom: bottom + JSpace.s16,
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          if (story.isVideo && !_plays)
                            Text(l10n.storyVideoSoon, style: JText.caption.copyWith(color: JColors.goldLight)),
                          if (story.caption != null)
                            Text(story.caption!, style: JText.raw(16, FontWeight.w500, color: JColors.paper)),
                          if (story.vendorId != null || story.link != null) ...[
                            const SizedBox(height: JSpace.s12),
                            _storeCard(l10n, story),
                          ],
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }

  /// The author's stories only, in reading order: the first story at the start edge.
  Widget _bars() {
    final (start, count) = _run;
    return Row(
      children: [
        for (var i = start; i < start + count; i++) ...[
          if (i > 0) const SizedBox(width: 4),
          Expanded(
            child: ClipRRect(
              borderRadius: BorderRadius.circular(2),
              child: SizedBox(
                height: 3,
                child: AnimatedBuilder(
                  animation: _progress,
                  builder: (_, _) => LinearProgressIndicator(
                    value: i < _index ? 1 : (i == _index ? _progress.value : 0),
                    backgroundColor: const Color(0x59FFFFFF),
                    color: JColors.paper,
                  ),
                ),
              ),
            ),
          ),
        ],
      ],
    );
  }

  Widget _header(AppLocalizations l10n, Story story) {
    final vendor = story.vendorName?.of(context.lang);
    return Row(
      children: [
        Container(
          width: 40,
          height: 40,
          alignment: Alignment.center,
          decoration: const BoxDecoration(color: JColors.goldLight, shape: BoxShape.circle),
          child: Text(story.initials, style: JText.raw(14, FontWeight.w700, color: JColors.brandDeep)),
        ),
        const SizedBox(width: JSpace.s8),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(story.authorName, style: JText.raw(15, FontWeight.w700, color: JColors.paper)),
              Text(
                [storyAgo(l10n, story.createdAt), ?vendor].join(' · '),
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: JText.caption.copyWith(color: const Color(0xD9FFFFFF)),
              ),
            ],
          ),
        ),
        Semantics(
          button: true,
          label: l10n.storiesClose,
          excludeSemantics: true,
          child: GestureDetector(
            behavior: HitTestBehavior.opaque,
            onTap: _close,
            child: const Padding(
              padding: EdgeInsets.all(11), // a 48 px target
              child: Icon(Icons.close, color: JColors.paper, size: 26),
            ),
          ),
        ),
      ],
    );
  }

  /// The story's link (`vendorStories`): a product or a store; otherwise the store it came from.
  Widget _storeCard(AppLocalizations l10n, Story story) {
    final name = story.vendorName?.of(context.lang) ?? story.authorName;
    final link = story.link;
    final product = link?.product ?? false;
    final action = product ? l10n.storyViewProduct : l10n.storyVisitStore;
    void open() {
      _pause();
      final to = switch (link) {
        (product: true, :final id) => context.push(Routes.product(id)),
        (product: false, :final id) => context.push(Routes.store(id), extra: name),
        null => context.push(Routes.store(story.vendorId!), extra: name),
      };
      unawaited(
        to.then((_) {
          if (mounted) _play();
        }),
      );
    }

    return Semantics(
      button: true,
      label: '$action: $name',
      excludeSemantics: true,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: open,
        child: Container(
          padding: const EdgeInsets.all(JSpace.s12),
          decoration: BoxDecoration(color: JColors.paper, borderRadius: BorderRadius.circular(JRadius.md)),
          child: Row(
            children: [
              Container(
                width: 48,
                height: 48,
                clipBehavior: Clip.antiAlias,
                decoration: BoxDecoration(
                  color: JColors.sand,
                  borderRadius: BorderRadius.circular(JRadius.sm),
                ),
                child: CatalogImage(story.vendorLogoUrl),
              ),
              const SizedBox(width: JSpace.s12),
              Expanded(
                child: Text(name, maxLines: 1, overflow: TextOverflow.ellipsis, style: JText.labelM),
              ),
              const SizedBox(width: JSpace.s8),
              IgnorePointer(
                child: JButton(label: action, onPressed: open, size: JButtonSize.s),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
