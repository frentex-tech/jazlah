import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/features/feature_flags.dart';

/// Every feed route: [child] while `feed` is on, a spinner while the flags load, else home (a deep link, a stale
/// push, the flag flipped while open), so nothing of the feature is fetched.
class FeedGate extends ConsumerWidget {
  const FeedGate({required this.child, super.key});

  final Widget child;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final flags = ref.watch(featureFlagsProvider);
    if (flags.value?.contains(Feature.feed) ?? false) return child;
    if (flags.isLoading) {
      return const Scaffold(
        body: Center(child: CircularProgressIndicator(color: JColors.ember)),
      );
    }
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (context.mounted) context.go(Routes.home);
    });
    return const Scaffold();
  }
}
