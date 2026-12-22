//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

import 'dart:async';

// ignore: unused_import
import 'dart:convert';
import 'package:jazla_api/src/deserialize.dart';
import 'package:dio/dio.dart';

import 'package:jazla_api/src/model/cod_report_response_dto.dart';
import 'package:jazla_api/src/model/create_vendor_adjustment_dto.dart';
import 'package:jazla_api/src/model/error_response_dto.dart';
import 'package:jazla_api/src/model/finance_export_response_dto.dart';
import 'package:jazla_api/src/model/finance_settings_response_dto.dart';
import 'package:jazla_api/src/model/finance_summary_response_dto.dart';
import 'package:jazla_api/src/model/ledger_entry_page_response_dto.dart';
import 'package:jazla_api/src/model/ledger_entry_response_dto.dart';
import 'package:jazla_api/src/model/mark_payout_paid_dto.dart';
import 'package:jazla_api/src/model/payout_page_response_dto.dart';
import 'package:jazla_api/src/model/payout_response_dto.dart';
import 'package:jazla_api/src/model/sales_report_response_dto.dart';
import 'package:jazla_api/src/model/update_finance_settings_dto.dart';
import 'package:jazla_api/src/model/vat_report_response_dto.dart';
import 'package:jazla_api/src/model/vendor_balance_page_response_dto.dart';

class AdminFinanceApi {

  final Dio _dio;

  const AdminFinanceApi(this._dio);

  /// Post a manual credit or debit adjustment to a store ledger
  /// Admin dashboard, store ledger: adds an audited adjustment entry (credit or debit) with a required reason and Idempotency-Key. Included in the store statement and weekly payouts. FEATURE_DISABLED while &#x60;features.finance&#x60; is off.
  ///
  /// Parameters:
  /// * [id] - The id (a UUID) of the item the path names; another value is VALIDATION_FAILED on `id`.
  /// * [idempotencyKey] - A UUID made once per attempt and reused on retry: same key and body return the first entry without duplicating; a different body returns IDEMPOTENCY_KEY_REUSED.
  /// * [createVendorAdjustmentDto] 
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [LedgerEntryResponseDto] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<LedgerEntryResponseDto>> adminCreateVendorLedgerAdjustment({ 
    required String id,
    required String idempotencyKey,
    required CreateVendorAdjustmentDto createVendorAdjustmentDto,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/admin/finance/vendors/{id}/adjustments'.replaceAll('{' r'id' '}', id.toString());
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
_bodyData=jsonEncode(createVendorAdjustmentDto);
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

    LedgerEntryResponseDto? _responseData;

    try {
final rawData = _response.data;
_responseData = rawData == null ? null : deserialize<LedgerEntryResponseDto, LedgerEntryResponseDto>(rawData, 'LedgerEntryResponseDto', growable: true);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<LedgerEntryResponseDto>(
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

  /// Export payouts as CSV
  /// Admin dashboard, finance «التحويلات» «تصدير»: the payouts whose period ends in the Riyadh days (at most 31, both included), optionally by status or store, oldest period first, with the store’s name in &#x60;lang&#x60; and Riyadh times, as CSV text to save: UTF-8 with a BOM (Excel shows Arabic), a header row and words in &#x60;lang&#x60; (Arabic by default), amounts in SAR with 2 decimals, CRLF line ends; a cell starting with &#x60;&#x3D;&#x60;, &#x60;+&#x60;, &#x60;-&#x60; or &#x60;@&#x60; is prefixed with &#x60;&#39;&#x60; unless it is a plain number. FEATURE_DISABLED while &#x60;features.finance&#x60; is off.
  ///
  /// Parameters:
  /// * [from] - The first day, Riyadh, `yyyy-MM-dd`.
  /// * [to] - The last day, included, Riyadh, `yyyy-MM-dd`; `from` or later (`minRange`) and the range at most 31 days, both included (`maxRange`: 1 to 31 December passes, 1 December to 1 January fails), both VALIDATION_FAILED on `to`.
  /// * [lang] - The language of the headers, statuses, methods and store names (QA U-16); `ar` when absent. Amounts are SAR with 2 decimals, times Riyadh.
  /// * [status] - Only payouts in this status.
  /// * [vendorId] - Only this store’s payouts (UUID).
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [FinanceExportResponseDto] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<FinanceExportResponseDto>> adminExportPayouts({ 
    required DateTime from,
    required DateTime to,
    String? lang = 'ar',
    String? status,
    String? vendorId,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/admin/payouts/export';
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
      r'from': from,
      r'to': to,
      if (lang != null) r'lang': lang,
      if (status != null) r'status': status,
      if (vendorId != null) r'vendorId': vendorId,
    };

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      queryParameters: _queryParameters,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    FinanceExportResponseDto? _responseData;

    try {
final rawData = _response.data;
_responseData = rawData == null ? null : deserialize<FinanceExportResponseDto, FinanceExportResponseDto>(rawData, 'FinanceExportResponseDto', growable: true);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<FinanceExportResponseDto>(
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

  /// Export the sales report as CSV
  /// Admin dashboard, «التقارير» sales «تصدير»: the sales report of the Riyadh days (at most 31, both included) as &#x60;GET reports/sales&#x60; gives it, a row per day or store, then the total row, as CSV text to save: UTF-8 with a BOM (Excel shows Arabic), a header row and words in &#x60;lang&#x60; (Arabic by default), amounts in SAR with 2 decimals, CRLF line ends; a cell starting with &#x60;&#x3D;&#x60;, &#x60;+&#x60;, &#x60;-&#x60; or &#x60;@&#x60; is prefixed with &#x60;&#39;&#x60; unless it is a plain number. FEATURE_DISABLED while &#x60;features.finance&#x60; is off.
  ///
  /// Parameters:
  /// * [from] - The first day, Riyadh, `yyyy-MM-dd`.
  /// * [to] - The last day, included, Riyadh, `yyyy-MM-dd`; `from` or later (`minRange`) and the range at most 31 days, both included (`maxRange`: 1 to 31 December passes, 1 December to 1 January fails), both VALIDATION_FAILED on `to`.
  /// * [groupBy] - One row per Riyadh day, or per store.
  /// * [lang] - The language of the headers, statuses, methods and store names (QA U-16); `ar` when absent. Amounts are SAR with 2 decimals, times Riyadh.
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [FinanceExportResponseDto] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<FinanceExportResponseDto>> adminExportSalesReport({ 
    required DateTime from,
    required DateTime to,
    required String groupBy,
    String? lang = 'ar',
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/admin/reports/sales/export';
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
      r'from': from,
      r'to': to,
      if (lang != null) r'lang': lang,
      r'groupBy': groupBy,
    };

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      queryParameters: _queryParameters,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    FinanceExportResponseDto? _responseData;

    try {
final rawData = _response.data;
_responseData = rawData == null ? null : deserialize<FinanceExportResponseDto, FinanceExportResponseDto>(rawData, 'FinanceExportResponseDto', growable: true);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<FinanceExportResponseDto>(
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

  /// Export the output VAT report as CSV
  /// Admin dashboard, «التقارير» VAT «تصدير»: the output VAT of the Riyadh days (at most 31, both included) as &#x60;GET reports/vat&#x60; gives it (refunds and net VAT included), a row per day, then the total row, as CSV text to save: UTF-8 with a BOM (Excel shows Arabic), a header row and words in &#x60;lang&#x60; (Arabic by default), amounts in SAR with 2 decimals, CRLF line ends; a cell starting with &#x60;&#x3D;&#x60;, &#x60;+&#x60;, &#x60;-&#x60; or &#x60;@&#x60; is prefixed with &#x60;&#39;&#x60; unless it is a plain number. FEATURE_DISABLED while &#x60;features.finance&#x60; is off.
  ///
  /// Parameters:
  /// * [from] - The first day, Riyadh, `yyyy-MM-dd`.
  /// * [to] - The last day, included, Riyadh, `yyyy-MM-dd`; `from` or later (`minRange`) and the range at most 31 days, both included (`maxRange`: 1 to 31 December passes, 1 December to 1 January fails), both VALIDATION_FAILED on `to`.
  /// * [lang] - The language of the headers, statuses, methods and store names (QA U-16); `ar` when absent. Amounts are SAR with 2 decimals, times Riyadh.
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [FinanceExportResponseDto] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<FinanceExportResponseDto>> adminExportVatReport({ 
    required DateTime from,
    required DateTime to,
    String? lang = 'ar',
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/admin/reports/vat/export';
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
      r'from': from,
      r'to': to,
      if (lang != null) r'lang': lang,
    };

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      queryParameters: _queryParameters,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    FinanceExportResponseDto? _responseData;

    try {
final rawData = _response.data;
_responseData = rawData == null ? null : deserialize<FinanceExportResponseDto, FinanceExportResponseDto>(rawData, 'FinanceExportResponseDto', growable: true);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<FinanceExportResponseDto>(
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

  /// Cash on delivery report
  /// Admin dashboard, «التقارير» cash on delivery: cash couriers collected in the Riyadh days of the range, the part the delivery company has settled, and what is still pending. FEATURE_DISABLED while &#x60;features.finance&#x60; is off.
  ///
  /// Parameters:
  /// * [from] - The first day, Riyadh, `yyyy-MM-dd`.
  /// * [to] - The last day, included, Riyadh, `yyyy-MM-dd`; at most 366 days counting `from` and `to` (VALIDATION_FAILED `maxRange` on `to`).
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [CodReportResponseDto] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<CodReportResponseDto>> adminGetCodReport({ 
    required DateTime from,
    required DateTime to,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/admin/reports/cod';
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
      r'from': from,
      r'to': to,
    };

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      queryParameters: _queryParameters,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    CodReportResponseDto? _responseData;

    try {
final rawData = _response.data;
_responseData = rawData == null ? null : deserialize<CodReportResponseDto, CodReportResponseDto>(rawData, 'CodReportResponseDto', growable: true);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<CodReportResponseDto>(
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

  /// Finance settings
  /// Admin dashboard, finance settings: the commission proposed for new stores and the payout day. Readable while the &#x60;finance&#x60; flag is off, so they can be set before launch.
  ///
  /// Parameters:
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [FinanceSettingsResponseDto] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<FinanceSettingsResponseDto>> adminGetFinanceSettings({ 
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/admin/finance/settings';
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

    FinanceSettingsResponseDto? _responseData;

    try {
final rawData = _response.data;
_responseData = rawData == null ? null : deserialize<FinanceSettingsResponseDto, FinanceSettingsResponseDto>(rawData, 'FinanceSettingsResponseDto', growable: true);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<FinanceSettingsResponseDto>(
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

  /// Finance totals of a range of days
  /// Admin dashboard, finance «الأرصدة» cards: the stores’ sales and Jazlah’s commission in the range against as many days before it, what is owed to active stores and what is on hold now. FEATURE_DISABLED while &#x60;features.finance&#x60; is off.
  ///
  /// Parameters:
  /// * [from] - The first day, Riyadh, `yyyy-MM-dd`.
  /// * [to] - The last day, included, Riyadh, `yyyy-MM-dd`; at most 366 days counting `from` and `to` (VALIDATION_FAILED `maxRange` on `to`).
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [FinanceSummaryResponseDto] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<FinanceSummaryResponseDto>> adminGetFinanceSummary({ 
    required DateTime from,
    required DateTime to,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/admin/finance/summary';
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
      r'from': from,
      r'to': to,
    };

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      queryParameters: _queryParameters,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    FinanceSummaryResponseDto? _responseData;

    try {
final rawData = _response.data;
_responseData = rawData == null ? null : deserialize<FinanceSummaryResponseDto, FinanceSummaryResponseDto>(rawData, 'FinanceSummaryResponseDto', growable: true);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<FinanceSummaryResponseDto>(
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

  /// Sales report
  /// Admin dashboard, «التقارير» sales: the stores’ sales without VAT net of refunds, and Jazlah’s commission, one row per Riyadh day (every day of the range) or per store (most sales first), with the total. The platform’s own store is not in it. FEATURE_DISABLED while &#x60;features.finance&#x60; is off.
  ///
  /// Parameters:
  /// * [from] - The first day, Riyadh, `yyyy-MM-dd`.
  /// * [to] - The last day, included, Riyadh, `yyyy-MM-dd`; at most 366 days counting `from` and `to` (VALIDATION_FAILED `maxRange` on `to`).
  /// * [groupBy] - One row per Riyadh day, or per store.
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [SalesReportResponseDto] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<SalesReportResponseDto>> adminGetSalesReport({ 
    required DateTime from,
    required DateTime to,
    required String groupBy,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/admin/reports/sales';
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
      r'from': from,
      r'to': to,
      r'groupBy': groupBy,
    };

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      queryParameters: _queryParameters,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    SalesReportResponseDto? _responseData;

    try {
final rawData = _response.data;
_responseData = rawData == null ? null : deserialize<SalesReportResponseDto, SalesReportResponseDto>(rawData, 'SalesReportResponseDto', growable: true);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<SalesReportResponseDto>(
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

  /// Output VAT summary
  /// Admin dashboard, «التقارير» VAT: orders delivered or collected each Riyadh day of the range, their totals with VAT and the VAT in them, the refunds made that day of orders delivered or collected with the VAT they give back, the net VAT, and the range’s totals. A summary only: no e-invoices. FEATURE_DISABLED while &#x60;features.finance&#x60; is off.
  ///
  /// Parameters:
  /// * [from] - The first day, Riyadh, `yyyy-MM-dd`.
  /// * [to] - The last day, included, Riyadh, `yyyy-MM-dd`; at most 366 days counting `from` and `to` (VALIDATION_FAILED `maxRange` on `to`).
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [VatReportResponseDto] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<VatReportResponseDto>> adminGetVatReport({ 
    required DateTime from,
    required DateTime to,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/admin/reports/vat';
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
      r'from': from,
      r'to': to,
    };

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      queryParameters: _queryParameters,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    VatReportResponseDto? _responseData;

    try {
final rawData = _response.data;
_responseData = rawData == null ? null : deserialize<VatReportResponseDto, VatReportResponseDto>(rawData, 'VatReportResponseDto', growable: true);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<VatReportResponseDto>(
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

  /// Weekly payouts
  /// Admin dashboard, finance «التحويلات» table: payouts newest first, optionally by status, store, or the Riyadh days their period ends in. Scheduled on the payout day for each store with a positive balance as at the end of the week before (entries from the payout day on wait for next week); on hold while the store is suspended. A payout not paid yet follows the balance: when a refund leaves less than it, the hourly run lowers it (or removes it when nothing is left), audited as &#x60;finance.payout.capped&#x60;. FEATURE_DISABLED while &#x60;features.finance&#x60; is off.
  ///
  /// Parameters:
  /// * [cursor] - The `nextCursor` of the previous page; omit it for the first page. Opaque: never build or change it.
  /// * [limit] - How many items to return, 1 to 50.
  /// * [status] - Only payouts in this status.
  /// * [vendorId] - Only this store’s payouts (UUID).
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [PayoutPageResponseDto] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<PayoutPageResponseDto>> adminListPayouts({ 
    String? cursor,
    num? limit = 20,
    String? status,
    String? vendorId,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/admin/payouts';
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
      if (status != null) r'status': status,
      if (vendorId != null) r'vendorId': vendorId,
    };

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      queryParameters: _queryParameters,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    PayoutPageResponseDto? _responseData;

    try {
final rawData = _response.data;
_responseData = rawData == null ? null : deserialize<PayoutPageResponseDto, PayoutPageResponseDto>(rawData, 'PayoutPageResponseDto', growable: true);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<PayoutPageResponseDto>(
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

  /// Every store’s balance
  /// Admin dashboard, finance «الأرصدة» table: each store with a ledger, its sales and commission so far and its balance now, newest account first. FEATURE_DISABLED while &#x60;features.finance&#x60; is off.
  ///
  /// Parameters:
  /// * [cursor] - The `nextCursor` of the previous page; omit it for the first page. Opaque: never build or change it.
  /// * [limit] - How many items to return, 1 to 50.
  /// * [status] - Only balances in this state.
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [VendorBalancePageResponseDto] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<VendorBalancePageResponseDto>> adminListVendorBalances({ 
    String? cursor,
    num? limit = 20,
    String? status,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/admin/finance/balances';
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
      if (status != null) r'status': status,
    };

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      queryParameters: _queryParameters,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    VendorBalancePageResponseDto? _responseData;

    try {
final rawData = _response.data;
_responseData = rawData == null ? null : deserialize<VendorBalancePageResponseDto, VendorBalancePageResponseDto>(rawData, 'VendorBalancePageResponseDto', growable: true);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<VendorBalancePageResponseDto>(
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

  /// A store’s ledger
  /// Admin dashboard, a store’s ledger drill-down: its entries, newest first, optionally within Riyadh days. NOT_FOUND for an unknown store. FEATURE_DISABLED while &#x60;features.finance&#x60; is off.
  ///
  /// Parameters:
  /// * [id] - The id (a UUID) of the item the path names; another value is VALIDATION_FAILED on `id`.
  /// * [cursor] - The `nextCursor` of the previous page; omit it for the first page. Opaque: never build or change it.
  /// * [limit] - How many items to return, 1 to 50.
  /// * [from] - Only entries from this Riyadh day, `yyyy-MM-dd`.
  /// * [to] - Only entries up to this Riyadh day, included, `yyyy-MM-dd`.
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [LedgerEntryPageResponseDto] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<LedgerEntryPageResponseDto>> adminListVendorLedgerEntries({ 
    required String id,
    String? cursor,
    num? limit = 20,
    DateTime? from,
    DateTime? to,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/admin/finance/vendors/{id}/entries'.replaceAll('{' r'id' '}', id.toString());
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
      if (from != null) r'from': from,
      if (to != null) r'to': to,
    };

    final _response = await _dio.request<Object>(
      _path,
      options: _options,
      queryParameters: _queryParameters,
      cancelToken: cancelToken,
      onSendProgress: onSendProgress,
      onReceiveProgress: onReceiveProgress,
    );

    LedgerEntryPageResponseDto? _responseData;

    try {
final rawData = _response.data;
_responseData = rawData == null ? null : deserialize<LedgerEntryPageResponseDto, LedgerEntryPageResponseDto>(rawData, 'LedgerEntryPageResponseDto', growable: true);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<LedgerEntryPageResponseDto>(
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

  /// Record a payout’s bank transfer
  /// Admin dashboard, «تأكيد التحويل»: records the transfer reference and time, writes the payout to the store’s ledger (its entries up to then become settled) and the audit log. The amount paid is the payout capped to the store’s balance now (oldest unpaid payout first; audited as &#x60;finance.payout.capped&#x60; when lowered). PAYOUT_NOT_PAYABLE unless the payout is scheduled (paid or on hold; &#x60;details.status&#x60;), or when the balance no longer covers any of it (&#x60;details.reason: balance&#x60;). NOT_FOUND for an unknown payout. FEATURE_DISABLED while &#x60;features.finance&#x60; is off.
  ///
  /// Parameters:
  /// * [id] - The id (a UUID) of the item the path names; another value is VALIDATION_FAILED on `id`.
  /// * [markPayoutPaidDto] 
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [PayoutResponseDto] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<PayoutResponseDto>> adminMarkPayoutPaid({ 
    required String id,
    required MarkPayoutPaidDto markPayoutPaidDto,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/admin/payouts/{id}/mark-paid'.replaceAll('{' r'id' '}', id.toString());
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
_bodyData=jsonEncode(markPayoutPaidDto);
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

    PayoutResponseDto? _responseData;

    try {
final rawData = _response.data;
_responseData = rawData == null ? null : deserialize<PayoutResponseDto, PayoutResponseDto>(rawData, 'PayoutResponseDto', growable: true);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<PayoutResponseDto>(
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

  /// Change the finance settings
  /// Admin dashboard, finance settings: replaces both; recorded in the audit log. Stores already approved keep their commission. Allowed while the &#x60;finance&#x60; flag is off.
  ///
  /// Parameters:
  /// * [updateFinanceSettingsDto] 
  /// * [cancelToken] - A [CancelToken] that can be used to cancel the operation
  /// * [headers] - Can be used to add additional headers to the request
  /// * [extras] - Can be used to add flags to the request
  /// * [validateStatus] - A [ValidateStatus] callback that can be used to determine request success based on the HTTP status of the response
  /// * [onSendProgress] - A [ProgressCallback] that can be used to get the send progress
  /// * [onReceiveProgress] - A [ProgressCallback] that can be used to get the receive progress
  ///
  /// Returns a [Future] containing a [Response] with a [FinanceSettingsResponseDto] as data
  /// Throws [DioException] if API call or serialization fails
  Future<Response<FinanceSettingsResponseDto>> adminUpdateFinanceSettings({ 
    required UpdateFinanceSettingsDto updateFinanceSettingsDto,
    CancelToken? cancelToken,
    Map<String, dynamic>? headers,
    Map<String, dynamic>? extra,
    ValidateStatus? validateStatus,
    ProgressCallback? onSendProgress,
    ProgressCallback? onReceiveProgress,
  }) async {
    final _path = r'/v1/admin/finance/settings';
    final _options = Options(
      method: r'PUT',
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
_bodyData=jsonEncode(updateFinanceSettingsDto);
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

    FinanceSettingsResponseDto? _responseData;

    try {
final rawData = _response.data;
_responseData = rawData == null ? null : deserialize<FinanceSettingsResponseDto, FinanceSettingsResponseDto>(rawData, 'FinanceSettingsResponseDto', growable: true);
    } catch (error, stackTrace) {
      throw DioException(
        requestOptions: _response.requestOptions,
        response: _response,
        type: DioExceptionType.unknown,
        error: error,
        stackTrace: stackTrace,
      );
    }

    return Response<FinanceSettingsResponseDto>(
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
