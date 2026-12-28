import 'dart:async';

import 'package:flutter/widgets.dart';
import 'package:go_router/go_router.dart';
import 'package:jazlah/app/router/router.dart';

/// Opens a reserved animal (the visit's animals, #169 part A). Callers show it only while `visits` is on.
void openAnimal(BuildContext context, String animalId) =>
    unawaited(context.push(Routes.animal(Uri.encodeComponent(animalId))));
