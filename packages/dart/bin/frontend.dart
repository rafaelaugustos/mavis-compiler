import 'dart:convert';
import 'dart:io';

import '../lib/src/frontend.dart';

Future<void> main() async {
  final request = jsonDecode(await stdin.transform(utf8.decoder).join()) as Map;
  final output = await lowerApp(
    request['root'] as String,
    List<String>.from(request['files'] as List),
  );
  stdout.write(jsonEncode(output));
}
