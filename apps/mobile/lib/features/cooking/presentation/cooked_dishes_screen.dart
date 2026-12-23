import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/cart/presentation/cart_providers.dart';
import 'package:jazlah/features/catalog/domain/catalog.dart';
import 'package:jazlah/features/catalog/presentation/catalog_providers.dart';
import 'package:jazlah/features/catalog/presentation/catalog_widgets.dart';
import 'package:jazlah/features/cooking/presentation/cooking_providers.dart';
import 'package:jazlah/l10n/app_localizations.dart';

/// «الأطباق الجاهزة» (KIT-MOB-1 #129, Figma 62-OCC-DES-1 "1. cooked dishes"): the dish chips and the cooked
/// products, behind `kitchens`, from the Services tab. Full screen.
class CookedDishesScreen extends ConsumerStatefulWidget {
  const CookedDishesScreen({super.key});

  @override
  ConsumerState<CookedDishesScreen> createState() => _CookedDishesScreenState();
}

class _CookedDishesScreenState extends ConsumerState<CookedDishesScreen> {
  String? _dishId;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final query = (categoryId: null, vendorId: null, sort: ProductSort.popular, orderType: 'cooked', dishId: _dishId);
    final on = ref.watch(featureOnProvider(Feature.kitchens));
    final dishes = on ? ref.watch(dishesProvider) : null; // nothing is fetched while `kitchens` is off
    return Scaffold(
      body: SafeArea(
        bottom: false,
        child: Column(
          children: [
            JAppHeader.page(
              title: l10n.cookedDishes,
              cartLabel: l10n.cart,
              onCart: () => openCart(context),
              cartCount: ref.watch(cartCountProvider),
              onBack: () => popOrHome(context),
            ),
            Expanded(
              // `kitchens` turned off (a deep link, or the flag flipped while open): no list, the way a
              // FEATURE_DISABLED answer reads.
              child: !on
                  ? Center(
                      child: JEmptyState(
                        kind: JEmptyStateKind.denied,
                        title: l10n.featureUnavailable,
                        body: l10n.featureUnavailableBody,
                        actionLabel: l10n.back,
                        onAction: () => popOrHome(context),
                      ),
                    )
                  : LoadMoreListener(
                      onEnd: () => ref.read(productPagesProvider(query).notifier).loadMore(),
                      child: RefreshIndicator(
                        color: JColors.ember,
                        onRefresh: () => quietly(
                          Future.wait([
                            ref.refresh(dishesProvider.future),
                            ref.refresh(productPagesProvider(query).future),
                          ]),
                        ),
                        child: CustomScrollView(
                          physics: const AlwaysScrollableScrollPhysics(),
                          slivers: [
                            const SliverToBoxAdapter(child: SizedBox(height: JSpace.s16)),
                            ...dishes!.when(
                              loading: () => [
                                const SliverToBoxAdapter(
                                  child: Padding(padding: ProductGrid.padding, child: ProductSkeletonRow()),
                                ),
                              ],
                              error: (e, _) => [
                                SliverToBoxAdapter(
                                  child: CatalogErrorPanel(
                                    error: e,
                                    title: l10n.cookedDishesError,
                                    body: l10n.productsErrorBody,
                                    onRetry: () => ref.invalidate(dishesProvider),
                                  ),
                                ),
                              ],
                              data: (list) => [
                                if (list.isNotEmpty) ...[
                                  SliverToBoxAdapter(
                                    child: SizedBox(
                                      height: 40,
                                      child: ListView(
                                        scrollDirection: Axis.horizontal,
                                        padding: const EdgeInsets.symmetric(horizontal: JSpace.s16),
                                        children: [
                                          JChip(
                                            label: l10n.cookedDishesAll,
                                            selected: _dishId == null,
                                            onTap: () => setState(() => _dishId = null),
                                          ),
                                          for (final d in list) ...[
                                            const SizedBox(width: JSpace.s8),
                                            JChip(
                                              label: d.name.of(context.lang),
                                              selected: _dishId == d.id,
                                              onTap: () => setState(() => _dishId = d.id),
                                            ),
                                          ],
                                        ],
                                      ),
                                    ),
                                  ),
                                  const SliverToBoxAdapter(child: SizedBox(height: JSpace.s12)),
                                ],
                                ...productSlivers(
                                  context,
                                  ref,
                                  query,
                                  errorTitle: l10n.cookedDishesError,
                                  // No «تنبيهي عند التوفر»: no endpoint for it (not-built-yet.md).
                                  empty: JEmptyState(
                                    kind: JEmptyStateKind.search,
                                    title: l10n.cookedDishesEmptyTitle,
                                    body: l10n.cookedDishesEmptyBody,
                                  ),
                                ),
                              ],
                            ),
                          ],
                        ),
                      ),
                    ),
            ),
          ],
        ),
      ),
    );
  }
}
