import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:jazlah/app/providers.dart';
import 'package:jazlah/core/config/env.dart';
import 'package:jazlah/features/stories/data/stories_repository.dart';
import 'package:jazlah/features/stories/domain/story.dart';

final storiesRepositoryProvider = Provider<StoriesRepository>(
  (ref) => Env.useMocks ? MockStoriesRepository() : ApiStoriesRepository(ref.watch(apiProvider)),
);

/// The newest stories: the home row, the stories screen and the viewer's sequence.
/// shortcut: one page of 30, no infinite scroll; page the screen when there are more stories (#374).
final FutureProvider<List<Story>> storiesProvider = FutureProvider.autoDispose<List<Story>>(
  (ref) async => (await ref.watch(storiesRepositoryProvider).list(limit: 30)).items,
  retry: (_, _) => null,
);
