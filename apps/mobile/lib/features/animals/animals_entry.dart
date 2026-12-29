import 'package:flutter/widgets.dart';
import 'package:go_router/go_router.dart';
import 'package:jazlah/app/router/router.dart';

/// Opens a reserved animal; completes when its page is left. Callers show it only while `visits` is on.
Future<void> openAnimal(BuildContext context, String animalId) =>
    context.push(Routes.animal(Uri.encodeComponent(animalId)));
