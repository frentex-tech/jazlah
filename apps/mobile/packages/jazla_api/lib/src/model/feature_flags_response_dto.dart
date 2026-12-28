//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'feature_flags_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class FeatureFlagsResponseDto {
  /// Returns a new [FeatureFlagsResponseDto] instance.
  FeatureFlagsResponseDto({

    required  this.wallet,

    required  this.complaints,

    required  this.charity,

    required  this.loyalty,

    required  this.campaigns,

    required  this.staffRoles,

    required  this.vendorStories,

    required  this.cancellation,

    required  this.ratings,

    required  this.finance,

    required  this.content,

    required  this.occasions,

    required  this.kitchens,

    required  this.adha,

    required  this.feed,

    required  this.chat,

    required  this.visits,
  });

      /// The customer wallet: balance, history, paying with it (WAL-API-1).
  @JsonKey(
    
    name: r'wallet',
    required: true,
    includeIfNull: false,
  )


  final bool wallet;



      /// Complaints about received orders (CAN-API-1); cancelling is `cancellation`.
  @JsonKey(
    
    name: r'complaints',
    required: true,
    includeIfNull: false,
  )


  final bool complaints;



      /// Sahm Al-Khair, giving through Jazlah.
  @JsonKey(
    
    name: r'charity',
    required: true,
    includeIfNull: false,
  )


  final bool charity;



      /// Loyalty points.
  @JsonKey(
    
    name: r'loyalty',
    required: true,
    includeIfNull: false,
  )


  final bool loyalty;



      /// Marketing push campaigns (NOT-API-1).
  @JsonKey(
    
    name: r'campaigns',
    required: true,
    includeIfNull: false,
  )


  final bool campaigns;



      /// The dashboard’s staff, roles and audit log pages (ADM-API-1). Off hides the pages only: permission checks apply either way.
  @JsonKey(
    
    name: r'staffRoles',
    required: true,
    includeIfNull: false,
  )


  final bool staffRoles;



      /// Vendor and Jazlah stories: the vendor stories routes, the admin’s new Jazlah story, and vendors’ and Jazlah’s stories in the app’s stories bar and row.
  @JsonKey(
    
    name: r'vendorStories',
    required: true,
    includeIfNull: false,
  )


  final bool vendorStories;



      /// Cancelling an order from the app with a refund (CAN-API-1).
  @JsonKey(
    
    name: r'cancellation',
    required: true,
    includeIfNull: false,
  )


  final bool cancellation;



      /// Rating received orders and the store and product reviews (RAT-API-1).
  @JsonKey(
    
    name: r'ratings',
    required: true,
    includeIfNull: false,
  )


  final bool ratings;



      /// Vendor commissions, earnings, weekly payouts and the finance reports (FIN-API-1, FIN-API-2).
  @JsonKey(
    
    name: r'finance',
    required: true,
    includeIfNull: false,
  )


  final bool finance;



      /// Home banners, pop-ups and the static pages (terms, privacy, FAQ, about) managed from the dashboard (CMS-API-1).
  @JsonKey(
    
    name: r'content',
    required: true,
    includeIfNull: false,
  )


  final bool content;



      /// Occasion requests (weddings, aqiqah and gatherings): quote, deposit and balance (OCC-API-1, OCC-API-2).
  @JsonKey(
    
    name: r'occasions',
    required: true,
    includeIfNull: false,
  )


  final bool occasions;



      /// Cooked orders: partner kitchens, dishes and cooking jobs (KIT-API-1, KIT-API-2).
  @JsonKey(
    
    name: r'kitchens',
    required: true,
    includeIfNull: false,
  )


  final bool kitchens;



      /// The Eid al-Adha season: sacrifice orders on the Adha days (ADH-API-1).
  @JsonKey(
    
    name: r'adha',
    required: true,
    includeIfNull: false,
  )


  final bool adha;



      /// The feed marketplace: feed sellers' listings and buyers' requests, agreed off the platform (FED-API-1, FED-API-2).
  @JsonKey(
    
    name: r'feed',
    required: true,
    includeIfNull: false,
  )


  final bool feed;



      /// In-app chat between a feed buyer and seller: text, images and read receipts (CHT-API-1).
  @JsonKey(
    
    name: r'chat',
    required: true,
    includeIfNull: false,
  )


  final bool chat;



      /// Farm visits: booking a slot at a vendor's farm, with an optional visit fee (VIS-API-1).
  @JsonKey(
    
    name: r'visits',
    required: true,
    includeIfNull: false,
  )


  final bool visits;





    @override
    bool operator ==(Object other) => identical(this, other) || other is FeatureFlagsResponseDto &&
      other.wallet == wallet &&
      other.complaints == complaints &&
      other.charity == charity &&
      other.loyalty == loyalty &&
      other.campaigns == campaigns &&
      other.staffRoles == staffRoles &&
      other.vendorStories == vendorStories &&
      other.cancellation == cancellation &&
      other.ratings == ratings &&
      other.finance == finance &&
      other.content == content &&
      other.occasions == occasions &&
      other.kitchens == kitchens &&
      other.adha == adha &&
      other.feed == feed &&
      other.chat == chat &&
      other.visits == visits;

    @override
    int get hashCode =>
        wallet.hashCode +
        complaints.hashCode +
        charity.hashCode +
        loyalty.hashCode +
        campaigns.hashCode +
        staffRoles.hashCode +
        vendorStories.hashCode +
        cancellation.hashCode +
        ratings.hashCode +
        finance.hashCode +
        content.hashCode +
        occasions.hashCode +
        kitchens.hashCode +
        adha.hashCode +
        feed.hashCode +
        chat.hashCode +
        visits.hashCode;

  factory FeatureFlagsResponseDto.fromJson(Map<String, dynamic> json) => _$FeatureFlagsResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$FeatureFlagsResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

