import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/animals/animals_entry.dart';
import 'package:jazlah/features/animals/domain/animal.dart';
import 'package:jazlah/features/animals/presentation/animals_providers.dart';
import 'package:jazlah/features/animals/presentation/animals_widgets.dart';
import 'package:jazlah/features/cart/presentation/cart_screen.dart' show CartCard;
import 'package:jazlah/features/catalog/presentation/catalog_widgets.dart';
import 'package:jazlah/l10n/app_localizations.dart';

/// «مواشيّ» (Figma 131-73517, loading 131-73587, empty 131-73643, error 131-73698): the customer's reserved animals,
/// newest first.
class AnimalsListScreen extends ConsumerWidget {
  const AnimalsListScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final page = ref.watch(animalsListProvider);
    final list = page.value;
    void retry() => ref.invalidate(animalsListProvider);

    if (list == null) {
      if (page.isLoading) {
        return AnimalPage(
          tabBar: true,
          title: l10n.menuAnimals,
          onBack: () => popOrHome(context),
          button: JButton(label: l10n.animalsBookVisit, expand: true, onPressed: null),
          children: const [JSkeletonRow(), JSkeletonRow(), JSkeletonRow()],
        );
      }
      // Off or not on the server yet: its own panel, never a retry that can only fail again.
      final e = ApiError.from(page.error!);
      final refused = e.isNotImplemented || e.code == 'FEATURE_DISABLED';
      return AnimalPage(
        tabBar: true,
        title: l10n.menuAnimals,
        onBack: () => popOrHome(context),
        button: refused ? null : JButton(label: l10n.retry, expand: true, onPressed: retry),
        children: [
          if (refused)
            CatalogErrorPanel(error: e, title: l10n.animalsLoadError, body: l10n.animalCheckConnection, onRetry: retry)
          else
            AnimalBanner.error(title: l10n.animalsLoadError, body: l10n.animalCheckConnection),
        ],
      );
    }
    return LoadMoreListener(
      onEnd: () => ref.read(animalsListProvider.notifier).loadMore(),
      child: AnimalPage(
        tabBar: true,
        title: l10n.menuAnimals,
        onBack: () => popOrHome(context),
        onRefresh: () => quietly(ref.refresh(animalsListProvider.future)),
        children: list.items.isEmpty
            ? [
                JEmptyState(
                  kind: JEmptyStateKind.animals,
                  title: l10n.animalsEmptyTitle,
                  body: l10n.animalsEmptyBody,
                  actionLabel: l10n.animalsBookVisitEmpty,
                  onAction: () => context.push(Routes.visits),
                ),
              ]
            : [
                for (final a in list.items) _AnimalCard(animal: a),
                PagedFooter(list: list, onRetry: () => ref.read(animalsListProvider.notifier).loadMore(retry: true)),
              ],
      ),
    );
  }
}

class _AnimalCard extends StatelessWidget {
  const _AnimalCard({required this.animal});

  final Animal animal;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final a = animal;
    final facts = [
      if (a.weightKg case final kg?) animalWeight(l10n, kg),
      if (a.ageMonths case final m?) l10n.animalAged(m),
    ].join(' · ');
    final due = a.status == AnimalStatus.reserved;
    return Semantics(
      button: true,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: () => openAnimal(context, a.id),
        child: CartCard(
          gap: 0,
          padding: JSpace.s16,
          children: [
            Row(
              children: [
                ClipRRect(
                  borderRadius: BorderRadius.circular(JRadius.md),
                  child: SizedBox(width: 72, height: 72, child: CatalogImage(a.imageUrl)),
                ),
                const SizedBox(width: JSpace.s12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(animalTitle(context, a), style: JText.labelM),
                      if (facts.isNotEmpty) ...[
                        const SizedBox(height: JSpace.s4),
                        Text(facts, style: JText.bodyM.copyWith(color: JColors.ink2)),
                      ],
                      const SizedBox(height: JSpace.s4),
                      Text(l10n.productPrice(formatHalalas(a.agreedPrice)), style: JText.labelM),
                      const SizedBox(height: JSpace.s4),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: JSpace.s12, vertical: JSpace.s4),
                        decoration: BoxDecoration(
                          color: due ? JColors.warningBg : JColors.sand,
                          borderRadius: BorderRadius.circular(JRadius.pill),
                        ),
                        child: Text(
                          animalStatusLabel(context, a.status, day: a.order?.fulfilmentDate),
                          style: JText.labelM.copyWith(color: due ? JColors.warning : JColors.ink),
                        ),
                      ),
                    ],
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
