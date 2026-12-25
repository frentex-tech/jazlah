//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// The areas they may open; every area for an owner. Hide the others; their routes answer PERMISSION_DENIED.
enum AdminArea {
          /// The areas they may open; every area for an owner. Hide the others; their routes answer PERMISSION_DENIED.
      @JsonValue(r'overview')
      overview(r'overview'),
          /// The areas they may open; every area for an owner. Hide the others; their routes answer PERMISSION_DENIED.
      @JsonValue(r'orders')
      orders(r'orders'),
          /// The areas they may open; every area for an owner. Hide the others; their routes answer PERMISSION_DENIED.
      @JsonValue(r'vendors')
      vendors(r'vendors'),
          /// The areas they may open; every area for an owner. Hide the others; their routes answer PERMISSION_DENIED.
      @JsonValue(r'catalog')
      catalog(r'catalog'),
          /// The areas they may open; every area for an owner. Hide the others; their routes answer PERMISSION_DENIED.
      @JsonValue(r'customers')
      customers(r'customers'),
          /// The areas they may open; every area for an owner. Hide the others; their routes answer PERMISSION_DENIED.
      @JsonValue(r'complaints')
      complaints(r'complaints'),
          /// The areas they may open; every area for an owner. Hide the others; their routes answer PERMISSION_DENIED.
      @JsonValue(r'delivery')
      delivery(r'delivery'),
          /// The areas they may open; every area for an owner. Hide the others; their routes answer PERMISSION_DENIED.
      @JsonValue(r'kitchens')
      kitchens(r'kitchens'),
          /// The areas they may open; every area for an owner. Hide the others; their routes answer PERMISSION_DENIED.
      @JsonValue(r'finance')
      finance(r'finance'),
          /// The areas they may open; every area for an owner. Hide the others; their routes answer PERMISSION_DENIED.
      @JsonValue(r'stories')
      stories(r'stories'),
          /// The areas they may open; every area for an owner. Hide the others; their routes answer PERMISSION_DENIED.
      @JsonValue(r'ratings')
      ratings(r'ratings'),
          /// The areas they may open; every area for an owner. Hide the others; their routes answer PERMISSION_DENIED.
      @JsonValue(r'loyalty')
      loyalty(r'loyalty'),
          /// The areas they may open; every area for an owner. Hide the others; their routes answer PERMISSION_DENIED.
      @JsonValue(r'charity')
      charity(r'charity'),
          /// The areas they may open; every area for an owner. Hide the others; their routes answer PERMISSION_DENIED.
      @JsonValue(r'feed')
      feed(r'feed'),
          /// The areas they may open; every area for an owner. Hide the others; their routes answer PERMISSION_DENIED.
      @JsonValue(r'marketing')
      marketing(r'marketing'),
          /// The areas they may open; every area for an owner. Hide the others; their routes answer PERMISSION_DENIED.
      @JsonValue(r'staff')
      staff(r'staff'),
          /// The areas they may open; every area for an owner. Hide the others; their routes answer PERMISSION_DENIED.
      @JsonValue(r'audit')
      audit(r'audit'),
          /// The areas they may open; every area for an owner. Hide the others; their routes answer PERMISSION_DENIED.
      @JsonValue(r'settings')
      settings(r'settings'),
          /// The areas they may open; every area for an owner. Hide the others; their routes answer PERMISSION_DENIED.
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const AdminArea(this.value);

  final String value;

  @override
  String toString() => value;
}
