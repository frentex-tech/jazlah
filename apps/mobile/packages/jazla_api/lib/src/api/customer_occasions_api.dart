//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

import 'dart:async';

// ignore: unused_import
import 'dart:convert';
import 'package:jazla_api/src/deserialize.dart';
import 'package:dio/dio.dart';

import 'package:jazla_api/src/model/cancel_occasion_request_dto.dart';
import 'package:jazla_api/src/model/create_occasion_request_dto.dart';
import 'package:jazla_api/src/model/error_response_dto.dart';
import 'package:jazla_api/src/model/estimate_occasion_dto.dart';
import 'package:jazla_api/src/model/occasion_availability_response_dto.dart';
import 'package:jazla_api/src/model/occasion_estimate_response_dto.dart';
import 'package:jazla_api/src/model/occasion_fulfilment.dart';
import 'package:jazla_api/src/model/occasion_page_response_dto.dart';
import 'package:jazla_api/src/model/occasion_products_response_dto.dart';
import 'package:jazla_api/src/model/occasion_response_dto.dart';
import 'package:jazla_api/src/model/occasion_with_payment_response_dto.dart';
import 'package:jazla_api/src/model/pay_occasion_dto.dart';
import 'package:jazla_api/src/model/request_occasion_change_dto.dart';

class CustomerOccasionsApi {

  final Dio _dio;

  const CustomerOccasionsApi(this._dio);

  /// Accept the quote
  /// Customer app, «قبول العرض»: &#x60;quoted&#x60; → &#x60;accepted&#x60;; then pay before &#x60;quoteExpiresAt&#x60;. OCCASION_QUOTE_EXPIRED once the quote ran out (exactly at &#x60;quoteExpiresAt&#x60; too; the request then reads &#x60;expired&#x60;); OCCASION_ACTION_NOT_ALLOWED from any other status. NOT_FOUND for another customer’s. Refused with FEATURE_DISABLED while the &#x60;occasions&#x60; flag is off.
  ///
  /// Parameters:
  /// * [id] - The id (a UUID) of the item the path names; another value is VALIDATION_FAILED on `id`.
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [OccasionResponseDto] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<OccasionResponseDto>> customerAcceptOccasionQuote({ 
    required String id,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/customer/occasions/{id}/accept-quote'.replaceAll('{' r'id' '}', id.toString());
    final _options = Options(
      method: r'POST',
      headers: <String, dynamic>{
        ...?headers,
      },
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {
            'type': 'http',
            'scheme': 'bearer',
            'name': 'bearer',
          },
        ],
        ...?extra,
      },
      validateStatus: validateStatus,
    );

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    OccasionResponseDto? _responseData;

    try {
final rawData = _response.data;
_responseData = rawData == null ? null : deserialize<OccasionResponseDto, OccasionResponseDto>(rawData, 'OccasionResponseDto', growable: true);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<OccasionResponseDto>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// Cancel an occasion request
  /// Customer app, «إلغاء الطلب»: to &#x60;cancelled&#x60;. Before any payment (&#x60;needs_quote&#x60;, &#x60;quoted&#x60;, &#x60;accepted&#x60;, &#x60;expired&#x60;) nothing is refunded, and an order still waiting for its first payment is cancelled with it. After a payment, while the order is &#x60;new&#x60; or &#x60;confirmed&#x60;, the order is cancelled and everything paid is refunded (&#x60;refundTo&#x60;: &#x60;card&#x60; by default, newest payment first, any rest to the wallet; &#x60;wallet&#x60;: all to the wallet); &#x60;refundOnCancelHalalas&#x60; in the detail says how much. Once the order is &#x60;preparing&#x60; or later: CANCEL_NOT_ALLOWED. Any other status: OCCASION_ACTION_NOT_ALLOWED. Needs only the &#x60;occasions&#x60; flag, not &#x60;cancellation&#x60;. A retry with the same &#x60;Idempotency-Key&#x60; and body answers the first result and refunds once. NOT_FOUND for another customer’s. Refused with FEATURE_DISABLED while the &#x60;occasions&#x60; flag is off.
  ///
  /// Parameters:
  /// * [id] - The id (a UUID) of the item the path names; another value is VALIDATION_FAILED on `id`.
  /// * [idempotencyKey] - A UUID made once per attempt and sent again on a retry of it: the same key with the same body answers the first result and refunds once. A different body gives IDEMPOTENCY_KEY_REUSED. Missing or not a UUID: VALIDATION_FAILED on `Idempotency-Key`.
  /// * [cancelOccasionRequestDto] 
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [OccasionResponseDto] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<OccasionResponseDto>> customerCancelOccasionRequest({ 
    required String id,
    required String idempotencyKey,
    required CancelOccasionRequestDto cancelOccasionRequestDto,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/customer/occasions/{id}/cancel'.replaceAll('{' r'id' '}', id.toString());
    final _options = Options(
      method: r'POST',
      headers: <String, dynamic>{
        r'Idempotency-Key': idempotencyKey,
        ...?headers,
      },
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {
            'type': 'http',
            'scheme': 'bearer',
            'name': 'bearer',
          },
        ],
        ...?extra,
      },
      contentType: 'application/json',
      validateStatus: validateStatus,
    );

    dynamic _bodyData;

    try {
_bodyData=jsonEncode(cancelOccasionRequestDto);
    } catch(error, stackTrace) {
      throw DioException(
         requestOptions: _options.compose(
          _dio.options,
          _path,
        ),
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    final _response = await _dio.request<Object>(
      _path,
      data: _bodyData,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    OccasionResponseDto? _responseData;

    try {
final rawData = _response.data;
_responseData = rawData == null ? null : deserialize<OccasionResponseDto, OccasionResponseDto>(rawData, 'OccasionResponseDto', growable: true);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<OccasionResponseDto>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// Pay the balance of an occasion request in cash
  /// Customer app, «ادفع الباقي كاش عند الاستلام»: from &#x60;deposit_paid&#x60;, the balance is collected in cash at delivery or pickup; the request becomes &#x60;scheduled&#x60; with &#x60;balanceMethod: cod&#x60;. Offered only while cash on delivery is on for occasions and the balance is within its cap (&#x60;paymentMethods&#x60; holds &#x60;cod&#x60;), else PAYMENT_METHOD_NOT_AVAILABLE. A card attempt of the balance under 10 minutes old is PAYMENT_IN_PROGRESS (&#x60;details.paymentId&#x60;); an older one is cancelled first, and a capture of it that still arrives is refunded whole. Another status: OCCASION_ACTION_NOT_ALLOWED. NOT_FOUND for another customer’s. Refused with FEATURE_DISABLED while the &#x60;occasions&#x60; flag is off.
  ///
  /// Parameters:
  /// * [id] - The id (a UUID) of the item the path names; another value is VALIDATION_FAILED on `id`.
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [OccasionResponseDto] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<OccasionResponseDto>> customerChooseOccasionCodBalance({ 
    required String id,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/customer/occasions/{id}/balance-cod'.replaceAll('{' r'id' '}', id.toString());
    final _options = Options(
      method: r'POST',
      headers: <String, dynamic>{
        ...?headers,
      },
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {
            'type': 'http',
            'scheme': 'bearer',
            'name': 'bearer',
          },
        ],
        ...?extra,
      },
      validateStatus: validateStatus,
    );

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    OccasionResponseDto? _responseData;

    try {
final rawData = _response.data;
_responseData = rawData == null ? null : deserialize<OccasionResponseDto, OccasionResponseDto>(rawData, 'OccasionResponseDto', growable: true);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<OccasionResponseDto>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// Send an occasion request
  /// Customer app, «إرسال الطلب»: checked and priced as the estimate. Under the review thresholds and without notes it is &#x60;quoted&#x60; at once at the estimate (accept it before &#x60;quoteExpiresAt&#x60;); otherwise &#x60;needs_quote&#x60; until an admin prices it («سيتم مراجعة طلبك وتسعيره»). The day’s capacity is checked, not held (held at the first payment). A retry with the same &#x60;Idempotency-Key&#x60; answers the first request. Refused with FEATURE_DISABLED while the &#x60;occasions&#x60; flag is off.
  ///
  /// Parameters:
  /// * [idempotencyKey] - A UUID the app makes once per attempt and sends again on a retry of the same attempt: the same key and body answer the first request again, the same key with another body is IDEMPOTENCY_KEY_REUSED; a refusal is not kept. Missing or not a UUID: VALIDATION_FAILED on `Idempotency-Key`.
  /// * [createOccasionRequestDto] 
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [OccasionResponseDto] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<OccasionResponseDto>> customerCreateOccasionRequest({ 
    required String idempotencyKey,
    required CreateOccasionRequestDto createOccasionRequestDto,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/customer/occasions';
    final _options = Options(
      method: r'POST',
      headers: <String, dynamic>{
        r'Idempotency-Key': idempotencyKey,
        ...?headers,
      },
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {
            'type': 'http',
            'scheme': 'bearer',
            'name': 'bearer',
          },
        ],
        ...?extra,
      },
      contentType: 'application/json',
      validateStatus: validateStatus,
    );

    dynamic _bodyData;

    try {
_bodyData=jsonEncode(createOccasionRequestDto);
    } catch(error, stackTrace) {
      throw DioException(
         requestOptions: _options.compose(
          _dio.options,
          _path,
        ),
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    final _response = await _dio.request<Object>(
      _path,
      data: _bodyData,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    OccasionResponseDto? _responseData;

    try {
final rawData = _response.data;
_responseData = rawData == null ? null : deserialize<OccasionResponseDto, OccasionResponseDto>(rawData, 'OccasionResponseDto', growable: true);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<OccasionResponseDto>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// Price an occasion request
  /// Customer app, «ملخص الطلب» before sending: the lines priced (a missing cut or packaging is the product’s first), delivery, the VAT inside, the deposit and balance, and whether sending it would wait for an admin quote. Nothing is stored. Only &#x60;lines&#x60; is required, so it can be priced before the day and place are picked; every other field is checked as sending checks it, only when sent. Refused with FEATURE_DISABLED while the &#x60;occasions&#x60; flag is off.
  ///
  /// Parameters:
  /// * [estimateOccasionDto] 
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [OccasionEstimateResponseDto] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<OccasionEstimateResponseDto>> customerEstimateOccasion({ 
    required EstimateOccasionDto estimateOccasionDto,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/customer/occasions/estimate';
    final _options = Options(
      method: r'POST',
      headers: <String, dynamic>{
        ...?headers,
      },
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {
            'type': 'http',
            'scheme': 'bearer',
            'name': 'bearer',
          },
        ],
        ...?extra,
      },
      contentType: 'application/json',
      validateStatus: validateStatus,
    );

    dynamic _bodyData;

    try {
_bodyData=jsonEncode(estimateOccasionDto);
    } catch(error, stackTrace) {
      throw DioException(
         requestOptions: _options.compose(
          _dio.options,
          _path,
        ),
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    final _response = await _dio.request<Object>(
      _path,
      data: _bodyData,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    OccasionEstimateResponseDto? _responseData;

    try {
final rawData = _response.data;
_responseData = rawData == null ? null : deserialize<OccasionEstimateResponseDto, OccasionEstimateResponseDto>(rawData, 'OccasionEstimateResponseDto', growable: true);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<OccasionEstimateResponseDto>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// Occasion days and windows
  /// Customer app, «الموعد»: the event days from the earliest (today + the lead days, one more after today’s cut-off) to the booking horizon, each &#x60;available&#x60;, &#x60;full&#x60; or &#x60;closed&#x60; with the carcasses left, the arrival windows, and for pickup the pickup point. Outside every zone &#x60;covered&#x60; is false and there are no days. NOT_FOUND for another customer’s address. Refused with FEATURE_DISABLED while the &#x60;occasions&#x60; flag is off.
  ///
  /// Parameters:
  /// * [fulfilment] - `delivery` or `pickup`.
  /// * [addressId] - One of the customer’s saved addresses; required for delivery (NOT_FOUND for another’s), ignored for pickup.
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [OccasionAvailabilityResponseDto] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<OccasionAvailabilityResponseDto>> customerGetOccasionAvailability({ 
    required OccasionFulfilment fulfilment,
    String? addressId,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/customer/occasions/availability';
    final _options = Options(
      method: r'GET',
      headers: <String, dynamic>{
        ...?headers,
      },
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {
            'type': 'http',
            'scheme': 'bearer',
            'name': 'bearer',
          },
        ],
        ...?extra,
      },
      validateStatus: validateStatus,
    );

    final _queryParameters = <String, dynamic>{
      r'fulfilment': fulfilment,
      if (addressId != null) r'addressId': addressId,
    };

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      queryParameters: _queryParameters,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    OccasionAvailabilityResponseDto? _responseData;

    try {
final rawData = _response.data;
_responseData = rawData == null ? null : deserialize<OccasionAvailabilityResponseDto, OccasionAvailabilityResponseDto>(rawData, 'OccasionAvailabilityResponseDto', growable: true);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<OccasionAvailabilityResponseDto>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// An occasion request
  /// Customer app, «تفاصيل طلب المناسبة»: the lines, price, quote, payments, what can be done now (&#x60;allowedActions&#x60;) and the timeline. A quote that ran out is expired on this read. NOT_FOUND for an unknown id or another customer’s. Refused with FEATURE_DISABLED while the &#x60;occasions&#x60; flag is off.
  ///
  /// Parameters:
  /// * [id] - The id (a UUID) of the item the path names; another value is VALIDATION_FAILED on `id`.
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [OccasionResponseDto] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<OccasionResponseDto>> customerGetOccasionRequest({ 
    required String id,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/customer/occasions/{id}'.replaceAll('{' r'id' '}', id.toString());
    final _options = Options(
      method: r'GET',
      headers: <String, dynamic>{
        ...?headers,
      },
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {
            'type': 'http',
            'scheme': 'bearer',
            'name': 'bearer',
          },
        ],
        ...?extra,
      },
      validateStatus: validateStatus,
    );

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    OccasionResponseDto? _responseData;

    try {
final rawData = _response.data;
_responseData = rawData == null ? null : deserialize<OccasionResponseDto, OccasionResponseDto>(rawData, 'OccasionResponseDto', growable: true);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<OccasionResponseDto>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// Products for an occasion
  /// Customer app, «اختر الذبيحة»: the products a request can ask for, in the admin’s order, in the public product shape (sizes, cuts, packagings, exclusions): build the animal chips from it. Empty while none is offered. Refused with FEATURE_DISABLED while the &#x60;occasions&#x60; flag is off.
  ///
  /// Parameters:
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [OccasionProductsResponseDto] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<OccasionProductsResponseDto>> customerListOccasionProducts({ 
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/customer/occasions/products';
    final _options = Options(
      method: r'GET',
      headers: <String, dynamic>{
        ...?headers,
      },
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {
            'type': 'http',
            'scheme': 'bearer',
            'name': 'bearer',
          },
        ],
        ...?extra,
      },
      validateStatus: validateStatus,
    );

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    OccasionProductsResponseDto? _responseData;

    try {
final rawData = _response.data;
_responseData = rawData == null ? null : deserialize<OccasionProductsResponseDto, OccasionProductsResponseDto>(rawData, 'OccasionProductsResponseDto', growable: true);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<OccasionProductsResponseDto>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// My occasion requests
  /// Customer app, «طلبات المناسبات»: newest first, each with its total and next action. A quote that ran out shows &#x60;expired&#x60;. Refused with FEATURE_DISABLED while the &#x60;occasions&#x60; flag is off.
  ///
  /// Parameters:
  /// * [cursor] - The `nextCursor` of the previous page; omit it for the first page. Opaque: never build or change it.
  /// * [limit] - How many items to return, 1 to 50.
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [OccasionPageResponseDto] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<OccasionPageResponseDto>> customerListOccasionRequests({ 
    String? cursor,
    num? limit = 20,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/customer/occasions';
    final _options = Options(
      method: r'GET',
      headers: <String, dynamic>{
        ...?headers,
      },
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {
            'type': 'http',
            'scheme': 'bearer',
            'name': 'bearer',
          },
        ],
        ...?extra,
      },
      validateStatus: validateStatus,
    );

    final _queryParameters = <String, dynamic>{
      if (cursor != null) r'cursor': cursor,
      if (limit != null) r'limit': limit,
    };

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      queryParameters: _queryParameters,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    OccasionPageResponseDto? _responseData;

    try {
final rawData = _response.data;
_responseData = rawData == null ? null : deserialize<OccasionPageResponseDto, OccasionPageResponseDto>(rawData, 'OccasionPageResponseDto', growable: true);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<OccasionPageResponseDto>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// Pay a part of an occasion request
  /// Customer app, «ادفع العربون» / «ادفع كامل المبلغ» / «ادفع الباقي»: starts an online payment of the part (contract §5.1, §6.1). The first payment (&#x60;deposit&#x60; or &#x60;full&#x60;, from &#x60;accepted&#x60; before &#x60;quoteExpiresAt&#x60;) holds the carcasses on the event day (DAY_FULL when they no longer fit, nothing charged) and makes the order; &#x60;balance&#x60; is paid after the deposit (&#x60;deposit_paid&#x60;). Open &#x60;payment.nextAction.redirectUrl&#x60;; after the return, re-read GET …/:id. The part is not payable now: OCCASION_ACTION_NOT_ALLOWED (&#x60;details.action&#x60;); a first payment at or after &#x60;quoteExpiresAt&#x60;: OCCASION_QUOTE_EXPIRED; another attempt of the deposit or full payment (or of the balance) under 10 minutes old: PAYMENT_IN_PROGRESS (&#x60;details.paymentId&#x60;), while the same part and method again answers that attempt; an attempt 10 minutes old, asked of the provider first, is cancelled and a new one starts; an order cancelled meanwhile: OCCASION_ACTION_NOT_ALLOWED; no online payments: PAYMENT_METHOD_NOT_AVAILABLE. A retry with the same &#x60;Idempotency-Key&#x60; and body answers the same payment. NOT_FOUND for another customer’s. Refused with FEATURE_DISABLED while the &#x60;occasions&#x60; flag is off.
  ///
  /// Parameters:
  /// * [id] - The id (a UUID) of the item the path names; another value is VALIDATION_FAILED on `id`.
  /// * [idempotencyKey] - A UUID made once per attempt and sent again on a retry of it: the same key with the same body answers the same payment. A different body gives IDEMPOTENCY_KEY_REUSED. Missing or not a UUID: VALIDATION_FAILED on `Idempotency-Key`.
  /// * [payOccasionDto] 
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [OccasionWithPaymentResponseDto] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<OccasionWithPaymentResponseDto>> customerPayOccasionRequest({ 
    required String id,
    required String idempotencyKey,
    required PayOccasionDto payOccasionDto,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/customer/occasions/{id}/pay'.replaceAll('{' r'id' '}', id.toString());
    final _options = Options(
      method: r'POST',
      headers: <String, dynamic>{
        r'Idempotency-Key': idempotencyKey,
        ...?headers,
      },
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {
            'type': 'http',
            'scheme': 'bearer',
            'name': 'bearer',
          },
        ],
        ...?extra,
      },
      contentType: 'application/json',
      validateStatus: validateStatus,
    );

    dynamic _bodyData;

    try {
_bodyData=jsonEncode(payOccasionDto);
    } catch(error, stackTrace) {
      throw DioException(
         requestOptions: _options.compose(
          _dio.options,
          _path,
        ),
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    final _response = await _dio.request<Object>(
      _path,
      data: _bodyData,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    OccasionWithPaymentResponseDto? _responseData;

    try {
final rawData = _response.data;
_responseData = rawData == null ? null : deserialize<OccasionWithPaymentResponseDto, OccasionWithPaymentResponseDto>(rawData, 'OccasionWithPaymentResponseDto', growable: true);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<OccasionWithPaymentResponseDto>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

  /// Ask for another quote
  /// Customer app, «طلب تعديل»: from &#x60;quoted&#x60; or &#x60;expired&#x60; back to &#x60;needs_quote&#x60; with the note (&#x60;reviewReason: change_request&#x60;); the old quote is cleared and stays in the timeline. OCCASION_ACTION_NOT_ALLOWED from any other status; OCCASION_COOKING_MIXED (&#x60;details.lineIndex&#x60;) for a request mixing cooked and raw lines (made before that rule). NOT_FOUND for another customer’s. Refused with FEATURE_DISABLED while the &#x60;occasions&#x60; flag is off.
  ///
  /// Parameters:
  /// * [id] - The id (a UUID) of the item the path names; another value is VALIDATION_FAILED on `id`.
  /// * [requestOccasionChangeDto] 
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [OccasionResponseDto] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<OccasionResponseDto>> customerRequestOccasionChange({ 
    required String id,
    required RequestOccasionChangeDto requestOccasionChangeDto,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/customer/occasions/{id}/request-change'.replaceAll('{' r'id' '}', id.toString());
    final _options = Options(
      method: r'POST',
      headers: <String, dynamic>{
        ...?headers,
      },
      extra: <String, dynamic>{
        'secure': <Map<String, String>>[
          {
            'type': 'http',
            'scheme': 'bearer',
            'name': 'bearer',
          },
        ],
        ...?extra,
      },
      contentType: 'application/json',
      validateStatus: validateStatus,
    );

    dynamic _bodyData;

    try {
_bodyData=jsonEncode(requestOccasionChangeDto);
    } catch(error, stackTrace) {
      throw DioException(
         requestOptions: _options.compose(
          _dio.options,
          _path,
        ),
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    final _response = await _dio.request<Object>(
      _path,
      data: _bodyData,
      options: _options,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    OccasionResponseDto? _responseData;

    try {
final rawData = _response.data;
_responseData = rawData == null ? null : deserialize<OccasionResponseDto, OccasionResponseDto>(rawData, 'OccasionResponseDto', growable: true);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<OccasionResponseDto>(
      data: _responseData,
      headers: _response.headers,
      isRedirect: _response.isRedirect,
      requestOptions: _response.requestOptions,
      redirects: _response.redirects,
      statusCode: _response.statusCode,
      statusMessage: _response.statusMessage,
      extra: _response.extra,
    );
  }

}
