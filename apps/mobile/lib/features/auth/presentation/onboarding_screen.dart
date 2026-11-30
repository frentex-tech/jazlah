import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_svg/flutter_svg.dart';

import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/auth/presentation/onboarding_controller.dart';
import 'package:jazlah/features/auth/presentation/session_controller.dart';
import 'package:jazlah/features/auth/presentation/widgets/auth_parts.dart';
import 'package:jazlah/l10n/app_localizations.dart';

/// Onboarding slides 1–3 (Figma 199-28039, 123-2588, 123-2651). With [loading] it is the
/// start-up state while the stored session is read (Figma 123-2712).
/// «Skip» browses as a guest; «Get started» on the last slide signs in.
class OnboardingScreen extends ConsumerStatefulWidget {
  const OnboardingScreen({this.loading = false, super.key});

  final bool loading;

  @override
  ConsumerState<OnboardingScreen> createState() => _OnboardingScreenState();
}

class _OnboardingScreenState extends ConsumerState<OnboardingScreen> {
  final _pages = PageController();
  int _page = 0;

  // Each photo is cropped toward its subject (the board, the butchers, the cut on the right).
  static const List<(String, Alignment)> _photos = [
    ('assets/images/steaks-dark.jpg', Alignment(-0.1, 0)),
    ('assets/images/butchers.jpg', Alignment.center),
    ('assets/images/lamb-raw.jpg', Alignment(0.55, 0)),
  ];

  @override
  void dispose() {
    _pages.dispose();
    super.dispose();
  }

  Future<void> _finish({required bool guest}) async {
    final session = ref.read(sessionProvider.notifier);
    guest ? session.continueAsGuest() : session.startSignIn();
    await ref.read(onboardingSeenProvider.notifier).markSeen();
  }

  void _next() => _page == 2
      ? _finish(guest: false)
      : _pages.nextPage(duration: const Duration(milliseconds: 300), curve: Curves.easeOut);

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final slides = [
      (l10n.onboardingTitle1, l10n.onboardingBody1),
      (l10n.onboardingTitle2, l10n.onboardingBody2),
      (l10n.onboardingTitle3, l10n.onboardingBody3),
    ];
    final bottom = MediaQuery.paddingOf(context).bottom;
    return AnnotatedRegion<SystemUiOverlayStyle>(
      // The photo runs under the status bar, so its icons are light.
      value: widget.loading ? SystemUiOverlayStyle.dark : SystemUiOverlayStyle.light,
      child: Scaffold(
        backgroundColor: JColors.bg,
        body: widget.loading
            ? const _Loading()
            : LayoutBuilder(
                builder: (context, box) {
                  final photoHeight = box.maxHeight * 0.62;
                  return Stack(
                    children: [
                      // The whole screen swipes; only the photo moves with the page.
                      PageView.builder(
                        controller: _pages,
                        itemCount: 3,
                        onPageChanged: (i) => setState(() => _page = i),
                        itemBuilder: (context, i) => Align(
                          alignment: Alignment.topCenter,
                          child: _Photo(asset: _photos[i].$1, alignment: _photos[i].$2, height: photoHeight),
                        ),
                      ),
                      _brandRow(),
                      PositionedDirectional(
                        start: 0,
                        end: 0,
                        bottom: 0,
                        child: Padding(
                          padding: EdgeInsets.fromLTRB(JSpace.s24, 0, JSpace.s24, JSpace.s16 + bottom),
                          child: _content(slides, l10n),
                        ),
                      ),
                    ],
                  );
                },
              ),
      ),
    );
  }

  /// Language pill at the start, the gold logo at the end, over the photo's top scrim.
  Widget _brandRow() {
    final top = MediaQuery.paddingOf(context).top;
    return PositionedDirectional(
      top: top + JSpace.s12,
      start: JSpace.s16,
      end: JSpace.s16,
      child: Row(
        children: [
          const LanguagePill(onDark: true),
          const Spacer(),
          SvgPicture.asset('assets/images/logo-jazla.svg', width: 56, height: 55),
        ],
      ),
    );
  }

  Widget _content(List<(String, String)> slides, AppLocalizations l10n) {
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        // Figma's dots run left to right in both languages, at the start of the row.
        Align(
          alignment: AlignmentDirectional.centerStart,
          child: Row(
            textDirection: TextDirection.ltr,
            mainAxisSize: MainAxisSize.min,
            children: [
              for (var i = 0; i < 3; i++) ...[
                if (i > 0) const SizedBox(width: JSpace.s8),
                AnimatedContainer(
                  duration: const Duration(milliseconds: 200),
                  width: i == _page ? 28 : 8,
                  height: 8,
                  decoration: BoxDecoration(
                    color: i == _page ? JColors.ember : JColors.line,
                    borderRadius: BorderRadius.circular(JRadius.pill),
                  ),
                ),
              ],
            ],
          ),
        ),
        const SizedBox(height: JSpace.s16),
        // Room for a title and two body lines, so a shorter slide does not move the buttons.
        ConstrainedBox(
          constraints: const BoxConstraints(minHeight: 104),
          child: AnimatedSwitcher(
            duration: const Duration(milliseconds: 220),
            layoutBuilder: (current, previous) => Stack(children: [...previous, ?current]),
            child: KeyedSubtree(
              key: ValueKey(_page),
              child: TitleBlock(title: slides[_page].$1, subtitle: slides[_page].$2),
            ),
          ),
        ),
        const SizedBox(height: JSpace.s24),
        JButton(label: _page == 2 ? l10n.onboardingStart : l10n.onboardingNext, onPressed: _next, expand: true),
        const SizedBox(height: JSpace.s8),
        // The last slide has no skip (Figma 123-2651); the slot keeps its height so the layout stays still.
        Visibility(
          visible: _page < 2,
          maintainSize: true,
          maintainAnimation: true,
          maintainState: true,
          child: JButton(
            label: l10n.onboardingSkip,
            onPressed: () => _finish(guest: true),
            variant: JButtonVariant.ghost,
            expand: true,
          ),
        ),
      ],
    );
  }
}

/// A full-bleed photo: edge to edge under the status bar, a dark scrim at the top for the brand row,
/// and a fade into the cream background at the bottom so the text below sits on the page, not a box.
class _Photo extends StatelessWidget {
  const _Photo({required this.asset, required this.alignment, required this.height});

  final String asset;
  final Alignment alignment;
  final double height;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      height: height,
      width: double.infinity,
      child: Stack(
        fit: StackFit.expand,
        children: [
          Image.asset(asset, fit: BoxFit.cover, alignment: alignment, excludeFromSemantics: true),
          const DecoratedBox(
            decoration: BoxDecoration(
              gradient: LinearGradient(
                begin: Alignment.topCenter,
                end: Alignment.bottomCenter,
                colors: [Color(0xB3240709), Color(0x00240709)],
                stops: [0, 0.32],
              ),
            ),
          ),
          DecoratedBox(
            decoration: BoxDecoration(
              gradient: LinearGradient(
                begin: Alignment.topCenter,
                end: Alignment.bottomCenter,
                colors: [JColors.bg.withValues(alpha: 0), JColors.bg.withValues(alpha: 0.85), JColors.bg],
                stops: const [0.55, 0.88, 1],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _Loading extends StatelessWidget {
  const _Loading();

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Expanded(flex: 62, child: Container(color: JColors.sand)),
        const Expanded(
          flex: 38,
          child: Padding(
            padding: EdgeInsets.all(JSpace.s24),
            child: Column(
              children: [
                JSkeletonRow(),
                SizedBox(height: JSpace.s12),
                JSkeletonRow(),
              ],
            ),
          ),
        ),
      ],
    );
  }
}
