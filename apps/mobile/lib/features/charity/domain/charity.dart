import 'package:flutter/foundation.dart';
import 'package:jazlah/features/catalog/domain/catalog.dart';

// Sahm Al-Khair, shaped like CHR-API (#497): `CharitySacrificeResponseDto` and `CharityContributionResponseDto`.
// Prices, shares and limits all come from the API; the app fixes none of them.

enum CharityAnimal {
  camel('camel'),
  cow('cow'),
  sheep('sheep');

  const CharityAnimal(this.code);

  final String code;
}

/// `open` takes shares, `full` waits to be slaughtered, `executed` has its proof.
enum SacrificeStatus {
  open('open'),
  full('full'),
  executed('executed');

  const SacrificeStatus(this.code);

  final String code;
}

/// `self`, or `on_behalf` of the person in `onBehalfOf`.
enum CharityIntention {
  self('self'),
  onBehalf('on_behalf');

  const CharityIntention(this.code);

  final String code;
}

/// Where the contribution's payment is; whether the animal is slaughtered is the sacrifice's status.
enum ContributionStatus {
  pendingPayment('pending_payment'),
  paid('paid'),
  failed('failed');

  const ContributionStatus(this.code);

  final String code;
}

@immutable
class CharityProof {
  const CharityProof({required this.isVideo, required this.url});

  final bool isVideo;
  final String url;
}

/// «أثركم هذا الشهر»: the current Riyadh month so far.
typedef CharityStats = ({int shares, int sacrificesExecuted, int familiesServed});

/// One animal split into shares: «حاشي صدقة · الدفعة 124».
@immutable
class CharitySacrifice {
  const CharitySacrifice({
    required this.id,
    required this.number,
    required this.animal,
    required this.status,
    required this.totalShares,
    required this.remainingShares,
    required this.priceHalalasPerShare,
    required this.createdAt,
    this.maxSharesPerContribution,
    this.executedAt,
    this.slaughteredOn,
    this.distributionArea,
    this.familiesServed,
    this.proof = const [],
  });

  final String id;
  final int number;
  final CharityAnimal animal;
  final SacrificeStatus status;
  final int totalShares;
  final int remainingShares;
  final int priceHalalasPerShare;
  final DateTime createdAt;

  /// The most shares one contribution may buy (an admin setting); null for no limit beyond what is left.
  final int? maxSharesPerContribution;

  /// UTC; null before.
  final DateTime? executedAt;

  /// The Riyadh day of the slaughter (`yyyy-MM-dd`); these three are null before execution or when left out.
  final String? slaughteredOn;
  final LocalizedText? distributionArea;
  final int? familiesServed;
  final List<CharityProof> proof;

  /// What the share picker allows now.
  int get shareCap => switch (maxSharesPerContribution) {
    final m? when m > 0 && m < remainingShares => m,
    _ => remainingShares,
  };

  int get takenShares => totalShares - remainingShares;
  bool get shared => totalShares > 1;
  bool get available => status == SacrificeStatus.open && remainingShares > 0;
}

@immutable
class Contribution {
  const Contribution({
    required this.id,
    required this.sacrifice,
    required this.shares,
    required this.amountHalalas,
    required this.intention,
    required this.onBehalfOf,
    required this.status,
    required this.createdAt,
    this.paidAt,
  });

  final String id;
  final CharitySacrifice sacrifice;
  final int shares;
  final int amountHalalas;
  final CharityIntention intention;

  /// Whom it is for; null with `self`.
  final String? onBehalfOf;
  final ContributionStatus status;
  final DateTime createdAt;
  final DateTime? paidAt;
}
