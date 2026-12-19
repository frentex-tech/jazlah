import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:jazlah/app/providers.dart';
import 'package:jazlah/core/config/env.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/features/stories/data/stories_repository.dart';
import 'package:jazlah/features/stories/data/story_picker.dart';
import 'package:jazlah/features/stories/domain/story.dart';

final storiesRepositoryProvider = Provider<StoriesRepository>(
  (ref) => Env.useMocks ? MockStoriesRepository() : ApiStoriesRepository(ref.watch(apiProvider)),
);

/// The stories of the home row, the stories screen and the viewer's sequence: with `vendorStories`, every
/// author's live stories in the bar's order (grouped); otherwise build 4's newest customer stories.
/// shortcut: one page of 30, no infinite scroll; page the screen when there are more stories (#374).
final FutureProvider<List<Story>> storiesProvider = FutureProvider.autoDispose<List<Story>>((ref) async {
  final repo = ref.watch(storiesRepositoryProvider);
  if (ref.watch(featureOnProvider(Feature.vendorStories))) return repo.groups();
  return (await repo.list(limit: 30)).items;
}, retry: (_, _) => null);

/// The orders the customer already shared a story of: their «شارك قصتك» stays hidden.
final FutureProvider<Set<String>> postedStoryOrdersProvider = FutureProvider.autoDispose<Set<String>>((ref) {
  ref.watch(accountDataClearedProvider);
  return ref.watch(storiesRepositoryProvider).postedOrderIds();
}, retry: (_, _) => null);

/// The system camera and gallery (a seam for tests).
final storyPickerProvider = Provider<PickStory>((ref) => pickStory);
