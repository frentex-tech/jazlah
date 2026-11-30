import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/catalog/presentation/catalog_widgets.dart';
import 'package:jazlah/features/stories/domain/story.dart';
import 'package:jazlah/features/stories/presentation/stories_providers.dart';
import 'package:jazlah/features/stories/presentation/story_widgets.dart';
import 'package:jazlah/l10n/app_localizations.dart';

/// عرض القصة (Figma 352-33025): full screen, one bar per story filling over [StoryViewerScreen.duration].
/// Tap the end side for the next story and the start side for the previous one; hold to pause;
/// swipe down to close. The last story closes when it ends. Figma's product card is the store card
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

  @override
  void dispose() {
    _progress.dispose();
    super.dispose();
  }

  void _show(int i) {
    if (i < 0) {
      unawaited(_progress.forward(from: 0));
      return;
    }
    if (i >= _stories.length) return _close();
    setState(() => _index = i);
    unawaited(_progress.forward(from: 0));
    _precache(i + 1);
  }

  void _next() => _show(_index + 1);

  void _close() {
    _progress.stop();
    if (mounted && context.canPop()) context.pop();
  }

  void _precache(int i) {
    final url = i < _stories.length ? _stories[i].mediaUrl : null;
    if (url == null || url.isEmpty || _stories[i].isVideo) return;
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
    final list = stories.value;
    if (list == null || list.isEmpty) {
      return Scaffold(
        backgroundColor: JColors.brandDeep,
        body: Center(
          child: stories.hasError
              ? JEmptyState(
                  kind: JEmptyStateKind.error,
                  title: l10n.storiesErrorTitle,
                  body: l10n.storiesErrorBody,
                  actionLabel: l10n.storiesClose,
                  onAction: _close,
                )
              : const CircularProgressIndicator(color: JColors.goldLight),
        ),
      );
    }
    if (!identical(list, _stories)) {
      _stories = list;
      _index = _index.clamp(0, list.length - 1);
      if (!_progress.isAnimating && _progress.value == 0) {
        WidgetsBinding.instance.addPostFrameCallback((_) {
          if (!mounted) return;
          unawaited(_progress.forward(from: 0));
          _precache(_index + 1);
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
          onLongPressStart: (_) => _progress.stop(),
          onLongPressEnd: (_) => unawaited(_progress.forward()),
          onVerticalDragStart: (_) => _progress.stop(),
          onVerticalDragUpdate: (d) => setState(() => _drag = (_drag + d.delta.dy).clamp(0, 400)),
          onVerticalDragEnd: (d) {
            if (_drag > 120 || (d.primaryVelocity ?? 0) > 700) return _close();
            setState(() => _drag = 0);
            unawaited(_progress.forward());
          },
          child: Transform.translate(
            offset: Offset(0, _drag),
            child: Opacity(
              opacity: (1 - _drag / 600).clamp(0.4, 1),
              child: Stack(
                fit: StackFit.expand,
                children: [
                  KeyedSubtree(key: ValueKey(story.id), child: StoryMedia(story)),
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
                        if (story.isVideo)
                          Text(l10n.storyVideoSoon, style: JText.caption.copyWith(color: JColors.goldLight)),
                        if (story.caption != null)
                          Text(story.caption!, style: JText.raw(16, FontWeight.w500, color: JColors.paper)),
                        if (story.vendorId != null) ...[const SizedBox(height: JSpace.s12), _storeCard(l10n, story)],
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  /// The bars run in reading order: the first story at the start edge.
  Widget _bars() => Row(
    children: [
      for (var i = 0; i < _stories.length; i++) ...[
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
              padding: EdgeInsets.all(JSpace.s8),
              child: Icon(Icons.close, color: JColors.paper, size: 26),
            ),
          ),
        ),
      ],
    );
  }

  Widget _storeCard(AppLocalizations l10n, Story story) {
    final name = story.vendorName!.of(context.lang);
    void open() {
      _progress.stop();
      unawaited(context.push(Routes.store(story.vendorId!), extra: name).then((_) => _progress.forward()));
    }

    return Semantics(
      button: true,
      label: '${l10n.storyVisitStore}: $name',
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
                child: JButton(label: l10n.storyVisitStore, onPressed: open, size: JButtonSize.s),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
