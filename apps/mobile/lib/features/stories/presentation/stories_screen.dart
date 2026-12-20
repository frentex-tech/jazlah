import 'package:flutter/material.dart';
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

/// قصص الاستلام (Figma 352-32934 default, 352-38725 loading, 352-38807 empty, 352-38867 error):
/// a staggered two-column wall of stories; a tap opens the viewer on that story.
/// Figma's points notice and «انشر قصتك» wait on loyalty points and story posting, which have no app task.
class StoriesScreen extends ConsumerWidget {
  const StoriesScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final stories = ref.watch(storiesProvider);
    return Scaffold(
      body: SafeArea(
        bottom: false,
        child: Column(
          children: [
            JAppHeader.page(title: l10n.storiesTitle, cartLabel: l10n.cart, onBack: () => context.pop()),
            Expanded(
              child: RefreshIndicator(
                color: JColors.ember,
                onRefresh: () => ref.refresh(storiesProvider.future).then((_) {}, onError: (Object _) {}),
                child: stories.when(
                  loading: () => _wall(context, null),
                  error: (error, _) => _centered(
                    CatalogErrorPanel(
                      error: error,
                      title: l10n.storiesErrorTitle,
                      body: l10n.storiesErrorBody,
                      onRetry: () => ref.invalidate(storiesProvider),
                    ),
                  ),
                  data: (list) => list.isEmpty
                      ? _centered(
                          JEmptyState(
                            kind: JEmptyStateKind.orders,
                            title: l10n.storiesEmptyTitle,
                            body: l10n.storiesEmptyBody,
                          ),
                        )
                      : _wall(context, list),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _centered(Widget child) => LayoutBuilder(
    builder: (context, box) => SingleChildScrollView(
      physics: const AlwaysScrollableScrollPhysics(),
      child: SizedBox(
        height: box.maxHeight,
        child: Center(
          child: Padding(padding: const EdgeInsets.all(JSpace.s16), child: child),
        ),
      ),
    ),
  );

  /// Two columns, the first starting tall and the second short, then alternating (Figma's wall).
  /// A null [stories] is the loading wall: the same shapes in sand.
  Widget _wall(BuildContext context, List<Story>? stories) {
    final l10n = AppLocalizations.of(context);
    final count = stories?.length ?? 6;
    Widget tile(int i) {
      final tall = (i ~/ 2).isEven == i.isEven; // 0 tall, 1 short, 2 short, 3 tall …
      return Padding(
        padding: const EdgeInsets.only(bottom: JSpace.s12),
        child: SizedBox(
          height: tall ? 248 : 160,
          child: stories == null
              ? DecoratedBox(
                  decoration: BoxDecoration(color: JColors.sand, borderRadius: BorderRadius.circular(JRadius.lg)),
                )
              : _StoryTile(story: stories[i], onTap: () => context.push(Routes.storyViewer(i))),
        ),
      );
    }

    return ListView(
      physics: const AlwaysScrollableScrollPhysics(),
      padding: const EdgeInsets.fromLTRB(JSpace.s16, JSpace.s8, JSpace.s16, JSpace.s24),
      children: [
        Container(
          padding: const EdgeInsets.all(JSpace.s16),
          decoration: BoxDecoration(color: JColors.goldBg, borderRadius: BorderRadius.circular(JRadius.md)),
          child: Row(
            children: [
              const Icon(JIcons.starFill, size: 20, color: JColors.goldText),
              const SizedBox(width: JSpace.s12),
              Expanded(child: Text(l10n.storiesNotice, style: JText.bodyM)),
            ],
          ),
        ),
        const SizedBox(height: JSpace.s16),
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Expanded(child: Column(children: [for (var i = 0; i < count; i += 2) tile(i)])),
            const SizedBox(width: JSpace.s12),
            Expanded(child: Column(children: [for (var i = 1; i < count; i += 2) tile(i)])),
          ],
        ),
      ],
    );
  }
}

class _StoryTile extends StatelessWidget {
  const _StoryTile({required this.story, required this.onTap});

  final Story story;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      label: [story.authorName, ?story.caption].join('، '),
      excludeSemantics: true,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: onTap,
        child: Container(
          clipBehavior: Clip.antiAlias,
          decoration: BoxDecoration(borderRadius: BorderRadius.circular(JRadius.lg)),
          child: Stack(
            fit: StackFit.expand,
            children: [
              StoryMedia(story),
              const DecoratedBox(
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    begin: Alignment.topCenter,
                    end: Alignment.bottomCenter,
                    colors: [Color(0x00240709), Color(0xCC240709)],
                    stops: [0.45, 1],
                  ),
                ),
              ),
              PositionedDirectional(
                start: JSpace.s12,
                end: JSpace.s12,
                bottom: JSpace.s12,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(story.authorName, style: JText.raw(15, FontWeight.w700, color: JColors.paper)),
                    if (story.caption != null)
                      Text(
                        story.caption!,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: JText.caption.copyWith(color: JColors.paper),
                      ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
