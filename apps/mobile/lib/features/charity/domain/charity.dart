import 'package:flutter/foundation.dart';
import 'package:jazlah/features/catalog/domain/catalog.dart';

/// Points a contribution earns before the server says (4 per 100 SAR: Figma's 520 SAR earns 20); shown only with
/// the `loyalty` flag, and the server's `pointsEarned` wins after paying.
const charityPointsPerHundredRiyals = 4;

/// What a customer contributes to (Figma 352-33831): a seventh of a camel or a calf, or a whole sheep.
enum CharityKind {
  camelShare('camel_share'),
  calfShare('calf_share'),
  wholeSheep('whole_sheep');

  const CharityKind(this.code);

  final String code;
}

/// Who the charity is for (Figma 352-33928).
enum CharityIntention {
  parents('parents'),
  deceased('deceased'),
  gift('gift'),
  self('self');

  const CharityIntention(this.code);

  final String code;
}

/// Where a contribution is: waiting for the batch to fill and be slaughtered, slaughtered, or distributed.
enum ContributionStatus {
  awaitingSlaughter('awaiting_slaughter'),
  slaughtered('slaughtered'),
  distributed('distributed');

  const ContributionStatus(this.code);

  final String code;
}

/// One kind on offer: its price per share, and the open batch it fills (null for a whole sheep).
@immutable
class CharityOption {
  const CharityOption({
    required this.kind,
    required this.name,
    required this.priceHalalas,
    required this.sharesPerAnimal,
    this.imageUrl,
    this.batch,
  });

  final CharityKind kind;
  final LocalizedText name;
  final int priceHalalas;

  /// 7 for a camel or a calf, 1 for a sheep.
  final int sharesPerAnimal;
  final String? imageUrl;
  final CharityBatch? batch;

  bool get shared => sharesPerAnimal > 1;
}

/// An animal being filled with shares (e.g. «حاشي صدقة · الدفعة 124»).
@immutable
class CharityBatch {
  const CharityBatch({
    required this.id,
    required this.number,
    required this.sharesTotal,
    required this.sharesTaken,
    required this.slaughterDate,
  });

  final String id;
  final int number;
  final int sharesTotal;
  final int sharesTaken;

  /// Riyadh `yyyy-MM-dd`; null until the batch is full.
  final String? slaughterDate;

  int get sharesLeft => sharesTotal - sharesTaken;
}

/// «سهم الخير» (Figma 352-33711): the featured batch, this month's impact and the options.
@immutable
class CharityHome {
  const CharityHome({
    required this.options,
    required this.animalsThisMonth,
    required this.familiesThisMonth,
    required this.mealsThisMonth,
    this.heroImageUrl,
  });

  final List<CharityOption> options;
  final int animalsThisMonth;
  final int familiesThisMonth;
  final int mealsThisMonth;
  final String? heroImageUrl;

  /// The first shared option with an open batch: the card on top.
  CharityOption? get featured => options.where((o) => o.batch != null).firstOrNull;
}

@immutable
class Contribution {
  const Contribution({
    required this.id,
    required this.kind,
    required this.name,
    required this.shares,
    required this.amountHalalas,
    required this.intention,
    required this.onBehalfOf,
    required this.status,
    required this.createdAt,
    this.batchNumber,
    this.sharesLeft,
    this.slaughterDate,
    this.wantsProof = false,
    this.videoUrl,
    this.thumbnailUrl,
    this.familiesServed,
    this.distributionArea,
    this.distributedAt,
    this.pointsEarned = 0,
  });

  final String id;
  final CharityKind kind;
  final LocalizedText name;
  final int shares;
  final int amountHalalas;
  final CharityIntention intention;

  /// The name the charity is for; null for oneself.
  final String? onBehalfOf;
  final ContributionStatus status;
  final DateTime createdAt;
  final int? batchNumber;

  /// Shares still missing in the batch while it waits.
  final int? sharesLeft;

  /// Riyadh `yyyy-MM-dd`, once known.
  final String? slaughterDate;
  final bool wantsProof;
  final String? videoUrl;
  final String? thumbnailUrl;
  final int? familiesServed;
  final LocalizedText? distributionArea;

  /// UTC.
  final DateTime? distributedAt;
  final int pointsEarned;
}

/// «صدقاتي» (Figma 352-34115): the totals and the contributions, newest first.
@immutable
class MyContributions {
  const MyContributions({required this.items, required this.totalHalalas, required this.familiesServed});

  final List<Contribution> items;
  final int totalHalalas;
  final int familiesServed;
}
