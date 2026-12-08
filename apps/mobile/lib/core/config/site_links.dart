/// Public pages on jazla-sa.com (terms, privacy, delete-account), in the app's language.
Uri sitePage(String page, String languageCode) =>
    Uri.parse('https://jazla-sa.com/${languageCode == 'en' ? 'en' : 'ar'}/$page/');

final supportEmail = Uri(scheme: 'mailto', path: 'info@jazla-sa.com');
