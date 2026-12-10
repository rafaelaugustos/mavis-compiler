import 'package:mavis_compiler/mavis_compiler.dart';

class ChecklistSummary extends Component {
  final String title;
  final List<String> titles;
  final int left;
  final int total;
  final int renames;
  final void Function() onClear;

  ChecklistSummary({
    super.key,
    super.col,
    super.row,
    required this.title,
    required this.titles,
    required this.left,
    required this.total,
    required this.renames,
    required this.onClear,
  });
  int changes = 0;
  bool get isDone => (total > 0) && (left == 0);
  int get longest => titles.where((title) => title.length > 7).toList().length;

  @override
  void observe() {
    watch(() => left, (_, _) => changes++);
  }

  @override
  View build() => Stack(
    children: [
      Text('$title: $left of $total left'),
      Text('${numberText(longest)} long, $renames renamed, $changes changes'),
      if (isDone) Text('All packed'),
      if (total > 0) Button('Clear', onClick: onClear),
    ],
  );
}
