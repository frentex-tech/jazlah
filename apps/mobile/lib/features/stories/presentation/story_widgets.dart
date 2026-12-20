import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/catalog/presentation/catalog_widgets.dart';
import 'package:jazlah/features/stories/domain/story.dart';
import 'package:jazlah/features/stories/presentation/stories_providers.dart';
import 'package:jazlah/l10n/app_localizations.dart';
import 'package:video_player/video_player.dart';

/// «قبل ساعتين»: how long ago a story was shared.
String storyAgo(AppLocalizations l10n, DateTime at, {DateTime? now}) {
  final d = (now ?? DateTime.now()).difference(at);
  if (d.inHours < 1) return l10n.storyAgoMinutes(d.inMinutes.clamp(0, 59));
  if (d.inDays < 1) return l10n.storyAgoHours(d.inHours);
  return l10n.storyAgoDays(d.inDays);
}

/// The story's photo, or its [video] once it can play; otherwise a video shows a play mark on the brand ground.
class StoryMedia extends StatelessWidget {
  const StoryMedia(this.story, {super.key, this.fit = BoxFit.cover, this.video});

  final Story story;
  final BoxFit fit;
  final VideoPlayerController? video;

  @override
  Widget build(BuildContext context) {
    if (story.isVideo) {
      final v = video;
      if (v != null && v.value.isInitialized) {
        return FittedBox(
          fit: fit,
          clipBehavior: Clip.hardEdge,
          child: SizedBox(width: v.value.size.width, height: v.value.size.height, child: VideoPlayer(v)),
        );
      }
      return const ColoredBox(
        color: JColors.brandDeep,
        child: Center(child: Icon(Icons.play_circle_outline, size: 56, color: JColors.goldLight)),
      );
    }
    return CatalogImage(story.mediaUrl);
  }
}

/// Home's story row: a ring per story (gold gradient, like a fresh story), the author under it.
/// Hidden while loading fails or there is nothing to show, so home never waits on it.
class StoryRow extends ConsumerWidget {
  const StoryRow({super.key});

  static const double _ring = 68;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final stories = ref.watch(storiesProvider).value ?? const <Story>[];
    if (stories.isEmpty) return const SizedBox.shrink();
    // One circle per author (`vendorStories`), showing its newest story and opening its first; build 4: one per story.
    final starts = [
      for (var i = 0; i < stories.length; i++)
        if (stories[i].group == null || i == 0 || stories[i - 1].group != stories[i].group) i,
    ];
    int newest(int start) {
      var i = start;
      while (stories[i].group != null && i + 1 < stories.length && stories[i + 1].group == stories[i].group) {
        i++;
      }
      return i;
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        JSectionHeader(
          title: l10n.storiesTitle,
          actionLabel: l10n.seeAll,
          onAction: () => context.push(Routes.stories),
        ),
        const SizedBox(height: JSpace.s12),
        SizedBox(
          height: _ring + JSpace.s8 + 20,
          child: OverflowBox(
            maxWidth: MediaQuery.sizeOf(context).width,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(horizontal: JSpace.s16),
              itemCount: starts.length,
              separatorBuilder: (_, _) => const SizedBox(width: JSpace.s12),
              itemBuilder: (_, i) => _StoryBubble(
                story: stories[newest(starts[i])],
                onTap: () => context.push(Routes.storyViewer(starts[i])),
              ),
            ),
          ),
        ),
      ],
    );
  }
}

class _StoryBubble extends StatelessWidget {
  const _StoryBubble({required this.story, required this.onTap});

  final Story story;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      label: story.authorName,
      excludeSemantics: true,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: onTap,
        child: SizedBox(
          width: StoryRow._ring,
          child: Column(
            children: [
              Container(
                width: StoryRow._ring,
                height: StoryRow._ring,
                padding: const EdgeInsets.all(2.5),
                decoration: const BoxDecoration(
                  shape: BoxShape.circle,
                  gradient: LinearGradient(
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                    colors: JColors.goldGradient,
                  ),
                ),
                child: Container(
                  padding: const EdgeInsets.all(2),
                  decoration: const BoxDecoration(color: JColors.bg, shape: BoxShape.circle),
                  child: ClipOval(child: StoryMedia(story)),
                ),
              ),
              const SizedBox(height: JSpace.s8),
              Text(
                story.authorName,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: JText.caption.copyWith(color: JColors.ink),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
